const assert = require('node:assert/strict');
const test = require('node:test');
const mysql = require('mysql2/promise');
const { loadTestDatabaseConfig } = require('../scripts/integration-config');

const integration = process.env.RUN_MYSQL_INTEGRATION === '1' ? test : test.skip;

integration('MySQL considera elegible el borde y conserva el exterior fuera de la cobertura', async () => {
  const connection = await mysql.createConnection(loadTestDatabaseConfig());
  try {
    const [[result]] = await connection.query(`SELECT
      ST_Intersects(area, ST_GeomFromText('POINT(0 1)', 4326, 'axis-order=long-lat')) AS boundaryIntersects,
      ST_Contains(area, ST_GeomFromText('POINT(0 1)', 4326, 'axis-order=long-lat')) AS boundaryContains,
      ST_Intersects(area, ST_GeomFromText('POINT(3 3)', 4326, 'axis-order=long-lat')) AS outsideIntersects
      FROM (SELECT ST_GeomFromText('POLYGON((0 0,2 0,2 2,0 2,0 0))', 4326, 'axis-order=long-lat') AS area) coverage`);
    assert.equal(Number(result.boundaryIntersects), 1);
    assert.equal(Number(result.boundaryContains), 0);
    assert.equal(Number(result.outsideIntersects), 0);
  } finally {
    await connection.end();
  }
});
