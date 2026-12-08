// Carga incidentes sintéticos de volumen SOLO en la base de pruebas (DB_TEST_NAME, termina en _test),
// para analizar cómo se comportan los índices con miles de filas. Nunca toca la base de la aplicación.
// Uso: node scripts/seed-volume.js --rows=50000      (cargar)
//      node scripts/seed-volume.js --clean           (borrar lo cargado)
const { randomUUID } = require('node:crypto');
const mysql = require('mysql2/promise');
const { loadTestDatabaseConfig } = require('./integration-config');

const PREFIX = 'VOL-';
const statuses = ['reported', 'reported', 'verifying', 'assigned', 'en_route', 'attending', 'resolved', 'closed', 'closed', 'closed'];
const priorities = ['low', 'normal', 'normal', 'normal', 'high', 'critical'];
const pick = (list) => list[Math.floor(Math.random() * list.length)];
const sqlDate = (date) => date.toISOString().slice(0, 23).replace('T', ' ');

async function clean(pool) {
  const [locations] = await pool.query(
    `DELETE l FROM incident_locations l JOIN incidents i ON i.id = l.incident_id WHERE i.reference LIKE '${PREFIX}%'`);
  const [incidents] = await pool.query(`DELETE FROM incidents WHERE reference LIKE '${PREFIX}%'`);
  console.log(`Borrados ${incidents.affectedRows} incidentes y ${locations.affectedRows} ubicaciones de volumen.`);
}

async function load(pool, rows) {
  const [categories] = await pool.query('SELECT id FROM incident_categories WHERE active = TRUE');
  const [districts] = await pool.query(
    "SELECT d.id FROM districts d JOIN territory_scope_districts t ON t.district_id = d.id");
  if (!categories.length) throw new Error('La base de pruebas no tiene categorías: ejecuta las semillas de referencia');
  const [[existing]] = await pool.query(`SELECT COUNT(*) AS total FROM incidents WHERE reference LIKE '${PREFIX}%'`);
  const now = Date.now();
  const batch = 1000;
  for (let start = 0; start < rows; start += batch) {
    const incidentValues = [];
    const locationValues = [];
    for (let i = start; i < Math.min(rows, start + batch); i += 1) {
      const id = randomUUID();
      const created = new Date(now - Math.random() * 180 * 24 * 3600 * 1000);
      const number = String(existing.total + i + 1).padStart(7, '0');
      incidentValues.push([id, `${PREFIX}${number}`, pick(categories).id, 'MOBILE_APP', 'Incidente sintético de volumen',
        sqlDate(created), pick(statuses), pick(priorities), true, sqlDate(created)]);
      const latitude = -13.16 + (Math.random() - 0.5) * 0.08;
      const longitude = -74.22 + (Math.random() - 0.5) * 0.08;
      locationValues.push([id, `POINT(${latitude} ${longitude})`, districts.length ? pick(districts).id : null]);
    }
    await pool.query(
      `INSERT INTO incidents (id, reference, category_id, source, description, occurred_at, status, priority, is_demo, created_at) VALUES ?`,
      [incidentValues]);
    await pool.query(
      `INSERT INTO incident_locations (incident_id, location_point, district_id)
       VALUES ${locationValues.map(() => '(?, ST_GeomFromText(?, 4326), ?)').join(', ')}`,
      locationValues.flat());
    process.stdout.write(`\r${Math.min(rows, start + batch)} / ${rows}`);
  }
  await pool.query('ANALYZE TABLE incidents, incident_locations');
  console.log(`\nCargados ${rows} incidentes de volumen en la base de pruebas.`);
}

async function main() {
  const pool = mysql.createPool({ ...loadTestDatabaseConfig(), connectionLimit: 2 });
  try {
    if (process.argv.includes('--clean')) return await clean(pool);
    const rows = Number(process.argv.find((arg) => arg.startsWith('--rows='))?.split('=')[1] ?? 50000);
    if (!Number.isInteger(rows) || rows < 1 || rows > 500000) throw new Error('--rows debe estar entre 1 y 500000');
    await load(pool, rows);
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(`No se pudo cargar el volumen: ${error.message}`);
  process.exitCode = 1;
});
