// Carga los contactos de emergencia oficiales (data/ayacucho-emergency-contacts.json) en directory_entries.
// Por defecto solo muestra el plan; con --apply-local escribe en la base local y deja auditoría.
// Uso: node scripts/load-emergency-contacts.js [--apply-local --reviewer-email=superadmin@demo.invalid]
const { randomUUID } = require('node:crypto');
const mysql = require('mysql2/promise');
const { loadConfig } = require('../src/config');
const { createConnectionOptions } = require('../src/db/pool');
const { transaction } = require('../src/db/transaction');
const { writeAudit } = require('../src/audit/write');
const { assertLocal } = require('./import-ayacucho-municipalities');
const dataset = require('../data/ayacucho-emergency-contacts.json');

const PHONE = /^\+?[0-9 ()-]{3,40}$/;
const digits = phone => phone.replace(/\D/g, '');

function validate(contacts) {
  for (const item of contacts) {
    if (!item.name || item.name.length > 150) throw new Error(`Nombre inválido: ${item.name}`);
    if (!PHONE.test(item.phone)) throw new Error(`Teléfono inválido: ${item.phone}`);
    if (!['national', 'local'].includes(item.scope)) throw new Error(`Ámbito inválido: ${item.name}`);
    if ((item.scope === 'local') !== Boolean(item.districtCode)) throw new Error(`Distrito incoherente: ${item.name}`);
    if (!dataset.sources[item.source]) throw new Error(`Fuente desconocida: ${item.source}`);
  }
}

async function plan(connection) {
  const [districts] = await connection.execute('SELECT id, code FROM districts');
  const byCode = new Map(districts.map(row => [row.code, row.id]));
  const [existing] = await connection.execute('SELECT id, name, phone, scope, district_id AS districtId, active FROM directory_entries');
  return dataset.contacts.map(item => {
    const districtId = item.scope === 'local' ? byCode.get(item.districtCode) : null;
    if (item.scope === 'local' && !districtId) throw new Error(`Distrito ${item.districtCode} no cargado; ejecuta la carga territorial`);
    // Un contacto es el mismo si coincide en ámbito, distrito y dígitos del teléfono.
    const match = existing.find(row => row.scope === item.scope && (row.districtId ?? null) === districtId && digits(row.phone) === digits(item.phone));
    const action = !match ? 'create' : (match.name !== item.name || match.phone !== item.phone || !match.active) ? 'update' : 'unchanged';
    return { ...item, districtId, match, action };
  });
}

async function main() {
  validate(dataset.contacts);
  const config = loadConfig(); assertLocal(config);
  const apply = process.argv.includes('--apply-local');
  const email = process.argv.find(arg => arg.startsWith('--reviewer-email='))?.slice('--reviewer-email='.length);
  const pool = mysql.createPool(createConnectionOptions(config.database));
  try {
    const rows = await plan(pool);
    const summary = { consultedOn: dataset.consultedOn, total: rows.length,
      create: rows.filter(row => row.action === 'create').length, update: rows.filter(row => row.action === 'update').length,
      unchanged: rows.filter(row => row.action === 'unchanged').length, applied: apply };
    if (!apply) { console.log(JSON.stringify(summary)); return; }
    if (!email) throw new Error('Indica --reviewer-email de un superadministrador local para la auditoría');
    const [[reviewer]] = await pool.execute(`SELECT u.id FROM users u JOIN user_roles ur ON ur.user_id=u.id
      JOIN roles r ON r.id=ur.role_id WHERE u.email=? AND u.status='active' AND r.code='SuperAdministrador'`, [email]);
    if (!reviewer) throw new Error('El revisor debe ser un superadministrador local activo');
    await transaction(pool, async connection => {
      const context = { auth: { user: reviewer }, correlationId: randomUUID() };
      for (const row of rows) {
        const after = { name: row.name, phone: row.phone, scope: row.scope, districtId: row.districtId, source: dataset.sources[row.source], consultedOn: dataset.consultedOn };
        if (row.action === 'create') {
          const id = randomUUID();
          await connection.execute(`INSERT INTO directory_entries (id, name, phone, scope, district_id, active, is_demo)
            VALUES (?, ?, ?, ?, ?, TRUE, FALSE)`, [id, row.name, row.phone, row.scope, row.districtId]);
          await writeAudit(connection, context, 'directory', 'directory.import', { id, ...after });
        } else if (row.action === 'update') {
          await connection.execute('UPDATE directory_entries SET name = ?, phone = ?, active = TRUE, is_demo = FALSE WHERE id = ?',
            [row.name, row.phone, row.match.id]);
          await writeAudit(connection, context, 'directory', 'directory.import', { id: row.match.id, ...after },
            { id: row.match.id, name: row.match.name, phone: row.match.phone, active: Boolean(row.match.active) });
        }
      }
    });
    console.log(JSON.stringify(summary));
  } finally { await pool.end(); }
}

if (require.main === module) main().catch(error => {
  console.error(error.message || 'No se pudieron cargar los contactos'); process.exitCode = 1;
});
module.exports = { validate, plan };
