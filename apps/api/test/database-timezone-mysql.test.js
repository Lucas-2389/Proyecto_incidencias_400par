const assert = require('node:assert/strict');
const test = require('node:test');
const mysql = require('mysql2/promise');
const { loadTestDatabaseConfig } = require('../scripts/integration-config');

test('MySQL de pruebas interpreta DATETIME UTC sin sumar la zona local del equipo', { skip: process.env.RUN_MYSQL_INTEGRATION !== '1' }, async () => {
  const config = loadTestDatabaseConfig();
  assert.equal(config.database, 'incidencias_test');
  const connection = await mysql.createConnection(config);
  try {
    const [[identity]] = await connection.query('SELECT DATABASE() AS name');
    assert.equal(identity.name, 'incidencias_test');
    const [[row]] = await connection.query("SELECT CAST('2026-11-27 15:00:00' AS DATETIME) AS value");
    assert.equal(row.value.toISOString(), '2026-11-27T15:00:00.000Z');
  } finally { await connection.end(); }
});
