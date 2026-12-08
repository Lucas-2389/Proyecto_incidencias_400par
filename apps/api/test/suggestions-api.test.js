const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const test = require('node:test');
const mysql = require('mysql2/promise');
const { createApp } = require('../src/app');
const { registerCitizen } = require('../src/auth/register');
const { login } = require('../src/auth/login');
const { applicableRules, assessIncidentRouting } = require('../src/dispatch/suggestions');
const { loadTestDatabaseConfig } = require('../scripts/integration-config');

const integration = process.env.RUN_MYSQL_INTEGRATION === '1' ? test : test.skip;

integration('reglas determinísticas y coberturas sugieren sedes o excepción', async () => {
  const pool = mysql.createPool({ ...loadTestDatabaseConfig(), connectionLimit: 2 });
  const [[fire]] = await pool.execute("SELECT id FROM incident_categories WHERE code = 'fire'");
  const [[medical]] = await pool.execute("SELECT id FROM incident_categories WHERE code = 'medical_emergency'");
  const [[robbery]] = await pool.execute("SELECT id FROM incident_categories WHERE code = 'robbery'");
  const [[traffic]] = await pool.execute("SELECT id FROM incident_categories WHERE code = 'traffic_accident'");
  const [[district]] = await pool.execute("SELECT id FROM districts WHERE code = 'DEMO-AYA-CENTRO'");
  assert.deepEqual((await applicableRules(pool, fire.id, null)).map((rule) => rule.institutionType), ['bomberos']);
  assert.deepEqual((await applicableRules(pool, medical.id, null)).map((rule) => rule.institutionType), ['samu']);
  assert.deepEqual((await applicableRules(pool, robbery.id, null)).map((rule) => rule.institutionType), ['pnp']);
  assert.deepEqual((await applicableRules(pool, traffic.id, null)).map((rule) => rule.institutionType), ['pnp', 'samu']);
  const password = 'test-only-secret-value';
  const email = `suggestions-super-${randomUUID()}@example.invalid`;
  const user = await registerCitizen(pool, { name: 'Super sugerencias', email, password, acceptedTerms: true });
  const [[role]] = await pool.execute("SELECT id FROM roles WHERE code = 'SuperAdministrador'");
  await pool.execute('INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)', [user.id, role.id]);
  const token = (await login(pool, { jwtSecret: 'sentinel-test-secret-longer-than-thirty-two-characters' }, { email, password })).accessToken;
  const app = createApp({ checkDatabase: async () => {} }, { pool,
    authConfig: { jwtSecret: 'sentinel-test-secret-longer-than-thirty-two-characters' }, logger: { info() {}, error() {} } });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise((resolve) => server.once('listening', resolve));
    const base = `http://127.0.0.1:${server.address().port}/api/v1/ops/incidents`;
    const get = (id) => fetch(`${base}/${id}/suggestions`, { headers: { authorization: `Bearer ${token}` } });
    const [demo] = await pool.execute("SELECT reference, id FROM incidents WHERE reference IN ('DEMO-AY-001','DEMO-AY-002','DEMO-AY-003')");
    const byReference = new Map(demo.map((row) => [row.reference, row.id]));
    const fireResult = await (await get(byReference.get('DEMO-AY-001'))).json();
    assert.equal(fireResult.exception, false);
    assert.ok(fireResult.suggestions.some((row) => row.institutionType === 'bomberos' && row.reason.includes('Derivación por categoría')));
    assert.equal((await assessIncidentRouting(pool, byReference.get('DEMO-AY-001'))).status, 'covered');
    const medicalResult = await (await get(byReference.get('DEMO-AY-002'))).json();
    assert.ok(medicalResult.suggestions.some((row) => row.institutionType === 'samu'));
    assert.equal((await assessIncidentRouting(pool, byReference.get('DEMO-AY-002'))).status, 'covered');
    const trafficResult = await (await get(byReference.get('DEMO-AY-003'))).json();
    assert.ok(trafficResult.suggestions.some((row) => row.institutionType === 'pnp'));
    assert.ok(trafficResult.suggestions.some((row) => row.institutionType === 'samu'));
    assert.equal((await assessIncidentRouting(pool, byReference.get('DEMO-AY-003'))).status, 'covered');
    const robberyId = randomUUID();
    await pool.execute("INSERT INTO incidents (id, reference, category_id, source, description, occurred_at, created_at) VALUES (?, ?, ?, 'PHONE', 'Prueba de robo en cobertura', UTC_TIMESTAMP(3), UTC_TIMESTAMP(3))",
      [robberyId, `TEST-${randomUUID().slice(0, 12)}`, robbery.id]);
    await pool.execute("INSERT INTO incident_locations (incident_id, location_point, district_id) VALUES (?, ST_GeomFromText('POINT(-74.22 -13.16)', 4326, 'axis-order=long-lat'), ?)",
      [robberyId, district.id]);
    const robberyResult = await (await get(robberyId)).json();
    assert.ok(robberyResult.suggestions.some((row) => row.institutionType === 'pnp'));
    assert.equal((await assessIncidentRouting(pool, robberyId)).status, 'covered');
    const outsideId = randomUUID();
    await pool.execute("INSERT INTO incidents (id, reference, category_id, source, description, occurred_at) VALUES (?, ?, ?, 'PHONE', 'Sin cobertura', UTC_TIMESTAMP(3))",
      [outsideId, `TEST-${randomUUID().slice(0, 12)}`, fire.id]);
    await pool.execute("INSERT INTO incident_locations (incident_id, location_point) VALUES (?, ST_GeomFromText('POINT(-72 -12)', 4326, 'axis-order=long-lat'))", [outsideId]);
    const outside = await (await get(outsideId)).json();
    assert.equal(outside.exception, true);
    assert.deepEqual(outside.suggestions, []);
    assert.deepEqual(await assessIncidentRouting(pool, outsideId), {
      status: 'unrouted', exception: true, reason: 'no_coverage', targets: [
        { institutionType: 'bomberos', status: 'unavailable', reason: 'no_coverage' },
      ],
    });
    const exceptionInbox = await (await fetch(`${base}?exception=true`, { headers: { authorization: `Bearer ${token}` } })).json();
    assert.ok(exceptionInbox.some((item) => item.id === outsideId && item.exception));

    const [[edge]] = await pool.query(`SELECT ST_Intersects(area, ST_PointN(ST_ExteriorRing(ST_GeometryN(area,1)),1)) AS intersects,
      ST_Contains(area, ST_PointN(ST_ExteriorRing(ST_GeometryN(area,1)),1)) AS contains
      FROM site_coverage_zones WHERE active=TRUE LIMIT 1`);
    assert.equal(Number(edge.intersects), 1);
    assert.equal(Number(edge.contains), 0);

    const blockedDispatch = await fetch(`${base}/${outsideId}/status`, {
      method: 'PATCH', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'verifying', note: 'No debe operar desde supervisión' }),
    });
    assert.equal(blockedDispatch.status, 403);
    const [[unchanged]] = await pool.execute('SELECT status FROM incidents WHERE id = ?', [outsideId]);
    const [[noAssignments]] = await pool.execute('SELECT COUNT(*) AS total FROM institution_assignments WHERE incident_id = ?', [outsideId]);
    assert.equal(unchanged.status, 'reported');
    assert.equal(Number(noAssignments.total), 0);
  } finally {
    await new Promise((resolve) => server.close(resolve));
    await pool.end();
  }
});
