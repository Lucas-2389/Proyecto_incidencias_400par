// Analiza con EXPLAIN las consultas más frecuentes de la API y muestra el tamaño de las tablas.
// Solo lectura. Uso: node scripts/analyze-queries.js            (base de la aplicación, apps/api/.env)
//                   node scripts/analyze-queries.js --target=test (base de pruebas, por ejemplo con volumen)
// La salida es Markdown para copiarla como evidencia en docs/04-pruebas/ANALISIS_BASE_DATOS.md.
const { loadConfig } = require('../src/config');
const mysql = require('mysql2/promise');
const { getPool, closePool } = require('../src/db/pool');
const { loadTestDatabaseConfig } = require('./integration-config');

const now = new Date();
const weekAgo = new Date(now.getTime() - 7 * 24 * 3600 * 1000);
const sqlDate = (date) => date.toISOString().slice(0, 23).replace('T', ' ');

// Mismas consultas que ejecutan los endpoints (copiadas de los routers), con parámetros típicos.
const queries = [
  {
    name: 'Bandeja del panel (/ops/incidents, sin filtros)',
    sql: `SELECT i.id, i.reference, i.category_id, c.name, i.status, i.verification_status, i.priority, i.created_at, l.district_id
      FROM incidents i LEFT JOIN incident_categories c ON c.id = i.category_id
      LEFT JOIN incident_locations l ON l.incident_id = i.id
      WHERE (? IS NULL OR i.status = ? OR (? = 'in_progress' AND i.status IN ('assigned', 'en_route', 'attending'))) AND (? IS NULL OR l.district_id = ?)
        AND (? IS NULL OR i.created_at >= ?) AND (? IS NULL OR i.created_at < ?)
      ORDER BY i.created_at DESC, i.id DESC LIMIT 200 OFFSET 0`,
    params: [null, null, null, null, null, null, null, null, null],
  },
  {
    name: 'Bandeja del panel filtrada por estado «reportado»',
    sql: `SELECT i.id FROM incidents i LEFT JOIN incident_locations l ON l.incident_id = i.id
      WHERE (? IS NULL OR i.status = ? OR (? = 'in_progress' AND i.status IN ('assigned', 'en_route', 'attending'))) AND (? IS NULL OR l.district_id = ?)
      ORDER BY i.created_at DESC, i.id DESC LIMIT 200`,
    params: ['reported', 'reported', 'reported', null, null],
  },
  {
    name: 'Mapa público (/public/incidents, últimos 7 días)',
    sql: `SELECT i.id, i.reference, i.category_id, l.district_id, i.status, i.created_at,
        l.location_point AS point
      FROM incidents i JOIN incident_locations l ON l.incident_id = i.id
      JOIN incident_categories c ON c.id = i.category_id
      LEFT JOIN incident_subcategories sc ON sc.id = i.subcategory_id
      WHERE c.is_sensitive = FALSE AND COALESCE(sc.is_sensitive, FALSE) = FALSE
        AND (i.created_at >= ? AND i.created_at < ? AND (? IS NULL OR i.category_id = ?) AND (? IS NULL OR l.district_id = ?))
      ORDER BY i.created_at DESC, i.id LIMIT 1001`,
    params: [sqlDate(weekAgo), sqlDate(now), null, null, null, null],
  },
  {
    name: 'Historial de un incidente (/ops/incidents/{id}/history)',
    sql: 'SELECT id, event_type, created_at FROM incident_history WHERE incident_id = ? ORDER BY id',
    params: ['00000000-0000-0000-0000-000000000000'],
  },
  {
    name: 'Asignaciones de un incidente',
    sql: 'SELECT id, institution_id, site_id, status FROM institution_assignments WHERE incident_id = ? ORDER BY assigned_at, id',
    params: ['00000000-0000-0000-0000-000000000000'],
  },
  {
    name: 'Directorio público (/public/directory, nacional)',
    sql: `SELECT id, name, phone FROM directory_entries WHERE active = TRUE
      AND (scope = 'national' OR (? IS NOT NULL AND scope = 'local' AND district_id = ?)) ORDER BY scope, name, id LIMIT 201`,
    params: [null, null],
  },
  {
    name: 'Alertas vigentes (/public/alerts)',
    sql: `SELECT id, title FROM alerts WHERE active = TRUE AND valid_from <= UTC_TIMESTAMP(3) AND valid_until > UTC_TIMESTAMP(3)
      AND (district_id IS NULL OR (? IS NOT NULL AND district_id = ?)) ORDER BY valid_from DESC, id DESC LIMIT 100`,
    params: [null, null],
  },
  {
    name: 'Login: usuario por correo',
    sql: 'SELECT id, password_hash FROM users WHERE email = ?',
    params: ['nadie@example.invalid'],
  },
];

const tables = ['incidents', 'incident_locations', 'incident_history', 'institution_assignments', 'users', 'audit_logs',
  'directory_entries', 'alerts', 'site_references', 'sites', 'units', 'personnel', 'notifications'];

async function main() {
  const testTarget = process.argv.includes('--target=test');
  const database = testTarget ? loadTestDatabaseConfig() : loadConfig().database;
  const pool = testTarget ? mysql.createPool({ ...database, connectionLimit: 2 }) : getPool(database);
  try {
    const [[version]] = await pool.query('SELECT VERSION() AS version');
    console.log(`# Análisis de consultas · MySQL ${version.version} · base ${database.database} · ${now.toISOString()}\n`);
    console.log('## Tamaño de las tablas\n\n| Tabla | Filas | Índices |\n| --- | --- | --- |');
    for (const table of tables) {
      const [[count]] = await pool.query(`SELECT COUNT(*) AS total FROM \`${table}\``);
      const [indexes] = await pool.query(`SHOW INDEX FROM \`${table}\``);
      const names = [...new Set(indexes.map((index) => index.Key_name))];
      console.log(`| ${table} | ${count.total} | ${names.join(', ')} |`);
    }
    console.log('\n## Planes de ejecución\n');
    for (const query of queries) {
      const [plan] = await pool.query(`EXPLAIN FORMAT=TRADITIONAL ${query.sql}`, query.params);
      const started = process.hrtime.bigint();
      for (let i = 0; i < 20; i += 1) await pool.query(query.sql, query.params);
      const averageMs = Number(process.hrtime.bigint() - started) / 1e6 / 20;
      console.log(`### ${query.name}\n\nTiempo medio (20 ejecuciones): ${averageMs.toFixed(2)} ms\n`);
      console.log('| Tabla | Tipo de acceso | Índice usado | Filas estimadas | Extra |\n| --- | --- | --- | --- | --- |');
      for (const row of plan) {
        console.log(`| ${row.table} | ${row.type ?? '—'} | ${row.key ?? 'ninguno'} | ${row.rows ?? '—'} | ${(row.Extra ?? '').replace(/\|/g, '/')} |`);
      }
      console.log('');
    }
  } finally {
    if (testTarget) await pool.end(); else await closePool();
  }
}

main().catch((error) => {
  console.error(`No se pudo analizar: ${error.message}`);
  process.exitCode = 1;
});
