const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const test = require('node:test');
const mysql = require('mysql2/promise');
const { createApp } = require('../src/app');
const { registerCitizen } = require('../src/auth/register');
const { login } = require('../src/auth/login');
const { createReport } = require('../src/incidents/report');
const { loadTestDatabaseConfig } = require('../scripts/integration-config');

const integration = process.env.RUN_MYSQL_INTEGRATION === '1' ? test : test.skip;

integration('central de derivación configurable, recepción, aceptación y aislamiento institucional', async () => {
  const pool = mysql.createPool({ ...loadTestDatabaseConfig(), connectionLimit: 4 });
  const authConfig = { jwtSecret: 'referral-test-secret-longer-than-thirty-two-characters' };
  const password = 'test-only-secret-value';
  const suffix = randomUUID();
  const codeSuffix = suffix.slice(0, 8);
  const longitude = -76 + Number.parseInt(codeSuffix.slice(0, 4), 16) / 0xffff;
  const latitude = -6 + Number.parseInt(codeSuffix.slice(4), 16) / 0xffff;
  const centerWkt = `POINT(${longitude} ${latitude})`;
  const reportLatitude = latitude + 0.001;
  const reportLongitude = longitude + 0.001;
  const districtWkt = `MULTIPOLYGON(((${longitude - 0.01} ${latitude - 0.01},${longitude + 0.01} ${latitude - 0.01},${longitude + 0.01} ${latitude + 0.01},${longitude - 0.01} ${latitude + 0.01},${longitude - 0.01} ${latitude - 0.01})))`;
  const emails = [];
  let server;
  try {
    const [[target]] = await pool.query('SELECT DATABASE() AS name');
    assert.equal(target.name, 'incidencias_test', 'guard: integration test must use isolated schema');
    const [departmentResult] = await pool.execute(
      'INSERT INTO departments (code, name, is_demo) VALUES (?, ?, TRUE)', [`T-${codeSuffix}`, `TEST ${suffix}`],
    );
    const departmentId = departmentResult.insertId;
    const [provinceResult] = await pool.execute(
      'INSERT INTO provinces (department_id, code, name, is_demo) VALUES (?, ?, ?, TRUE)', [departmentId, `T-${codeSuffix}`, `TEST ${suffix}`],
    );
    const provinceId = provinceResult.insertId;
    const [districtResult] = await pool.execute(
      'INSERT INTO districts (province_id, code, name, is_demo) VALUES (?, ?, ?, TRUE)', [provinceId, `T-${codeSuffix}`, `TEST ${suffix}`],
    );
    const districtId = districtResult.insertId;
    await pool.execute(
      `INSERT INTO district_boundaries (district_id, area, is_demo) VALUES (?, ST_GeomFromText(?, 4326, 'axis-order=long-lat'), TRUE)`,
      [districtId, districtWkt],
    );
    const institutionId = randomUUID();
    await pool.execute('INSERT INTO institutions (id, name, type, is_demo) VALUES (?, ?, \'bomberos\', TRUE)', [institutionId, `TEST Bomberos ${suffix}`]);
    const centerSiteId = randomUUID();
    const destinationSiteId = randomUUID();
    for (const [id, name] of [[centerSiteId, 'TEST Central'], [destinationSiteId, 'TEST Receptora']]) {
      await pool.execute(
        `INSERT INTO sites (id, institution_id, district_id, name, location, is_demo)
         VALUES (?, ?, ?, ?, ST_GeomFromText(?, 4326, 'axis-order=long-lat'), TRUE)`,
        [id, institutionId, districtId, `${name} ${suffix}`, centerWkt],
      );
    }
    async function actor(roleCode, siteId = null, institution = institutionId) {
      const email = `referral-${roleCode}-${randomUUID()}@example.invalid`;
      emails.push(email);
      const user = await registerCitizen(pool, { name: `TEST ${roleCode}`, email, password, acceptedTerms: true });
      const [[role]] = await pool.execute('SELECT id FROM roles WHERE code = ?', [roleCode]);
      await pool.execute('INSERT INTO user_roles (user_id, role_id) VALUES (?, ?)', [user.id, role.id]);
      if (siteId) await pool.execute(
        'INSERT INTO institution_memberships (user_id, institution_id, site_id, role_id) VALUES (?, ?, ?, ?)',
        [user.id, institution, siteId, role.id],
      );
      return { ...user, token: (await login(pool, authConfig, { email, password })).accessToken };
    }
    const superAdmin = await actor('SuperAdministrador');
    const centerAdmin = await actor('AdministradorInstitucional', centerSiteId);
    const destinationAdmin = await actor('AdministradorInstitucional', destinationSiteId);
    const unrelatedAdmin = await actor('AdministradorInstitucional', null, randomUUID());
    const [[category]] = await pool.execute("SELECT id FROM incident_categories WHERE code = 'fire'");

    const app = createApp({ checkDatabase: async () => {} }, { pool, authConfig });
    server = app.listen(0, '127.0.0.1');
    await new Promise((resolve) => server.once('listening', resolve));
    const base = `http://127.0.0.1:${server.address().port}/api/v1`;
    async function request(path, token, { method = 'GET', body } = {}) {
      const response = await fetch(`${base}${path}`, { method, headers: {
        authorization: `Bearer ${token}`, ...(body ? { 'content-type': 'application/json' } : {}),
      }, ...(body ? { body: JSON.stringify(body) } : {}) });
      return { status: response.status, body: await response.json() };
    }
    const configured = await request('/admin/referral-centers', superAdmin.token, { method: 'POST', body: {
      siteId: centerSiteId, districtId, active: true, isPrimary: true,
    } });
    assert.equal(configured.status, 201);
    assert.equal(configured.body.isPrimary, true);
    assert.equal((await request('/admin/referral-centers', unrelatedAdmin.token)).status, 403);
    assert.equal((await request('/admin/referral-centers', centerAdmin.token)).status, 403);
    const conflictingPrimary = await request('/admin/referral-centers', superAdmin.token, { method: 'POST', body: {
      siteId: destinationSiteId, districtId, active: true, isPrimary: true,
    } });
    assert.equal(conflictingPrimary.status, 409);

    const report = await createReport(pool, { categoryId: category.id, description: 'TEST sin receptor local',
      location: { latitude: reportLatitude, longitude: reportLongitude, reference: 'TEST zona aislada' } }, {
      source: 'MOBILE_APP', scopeType: 'guest', scopeId: randomUUID(), key: randomUUID(),
    });
    const incidentId = report.receipt.id;
    const [[created]] = await pool.execute('SELECT DATABASE() AS name');
    assert.equal(created.name, 'incidencias_test');
    let referrals = await request(`/ops/incidents/${incidentId}/referrals`, centerAdmin.token);
    assert.equal(referrals.status, 200);
    assert.equal(referrals.body.length, 1);
    assert.equal(referrals.body[0].status, 'pending_center');
    assert.deepEqual(referrals.body[0].destinationOptions.map((site) => site.siteId), [destinationSiteId]);
    assert.equal((await request(`/ops/incidents/${incidentId}/referrals`, unrelatedAdmin.token)).status, 403);

    const referralId = referrals.body[0].id;
    assert.equal((await request(`/admin/referral-centers/${configured.body.id}`, superAdmin.token, {
      method: 'PATCH', body: { districtId, active: false, isPrimary: true },
    })).status, 409, 'a center with a pending request cannot be deactivated');
    const circularForward = await request(`/ops/incidents/${incidentId}/referrals/${referralId}/forward`, centerAdmin.token, {
      method: 'POST', body: { destinationSiteId: centerSiteId, reason: 'TEST sin reenvío circular' },
    });
    assert.equal(circularForward.status, 422);
    const forwarded = await request(`/ops/incidents/${incidentId}/referrals/${referralId}/forward`, centerAdmin.token, {
      method: 'POST', body: { destinationSiteId, reason: 'La central coordina el distrito de prueba.' },
    });
    assert.equal(forwarded.status, 200);
    assert.equal(forwarded.body.status, 'sent');
    assert.equal((await request(`/ops/incidents/${incidentId}/referrals/${referralId}/forward`, centerAdmin.token, {
      method: 'POST', body: { destinationSiteId, reason: 'TEST reenvío duplicado' },
    })).status, 409);
    assert.equal((await request(`/ops/incidents/${incidentId}/referrals/${referralId}/decision`, centerAdmin.token, {
      method: 'PATCH', body: { decision: 'accept' },
    })).status, 403);
    const rejectedWithoutReason = await request(`/ops/incidents/${incidentId}/referrals/${referralId}/decision`, destinationAdmin.token, {
      method: 'PATCH', body: { decision: 'reject' },
    });
    assert.equal(rejectedWithoutReason.status, 422);
    const accepted = await request(`/ops/incidents/${incidentId}/referrals/${referralId}/decision`, destinationAdmin.token, {
      method: 'PATCH', body: { decision: 'accept' },
    });
    assert.equal(accepted.status, 200);
    assert.equal(accepted.body.status, 'accepted');
    assert.equal(accepted.body.assignmentId, null, 'acceptance alone must not dispatch or create an operational assignment');
    const createdAssignment = await request(`/ops/incidents/${incidentId}/assignments`, destinationAdmin.token, {
      method: 'POST', body: { institutionId, siteId: destinationSiteId, unitIds: [], personnelIds: [] },
    });
    assert.equal(createdAssignment.status, 201, createdAssignment.body.message);
    const [[assignment]] = await pool.execute(
      'SELECT id, status, operator_user_id AS operatorId FROM institution_assignments WHERE id = ?', [createdAssignment.body.id],
    );
    assert.equal(assignment.status, 'assigned');
    assert.equal(assignment.operatorId, null, 'acceptance must not dispatch a named operator or resources');
    const [[incident]] = await pool.execute('SELECT status FROM incidents WHERE id = ?', [incidentId]);
    assert.equal(incident.status, 'assigned');
    const [history] = await pool.execute('SELECT event_type AS eventType FROM incident_referral_history WHERE referral_id = ? ORDER BY id', [referralId]);
    assert.deepEqual(history.map((row) => row.eventType), ['created', 'forwarded', 'accepted']);
    const [[audit]] = await pool.execute("SELECT COUNT(*) AS total FROM audit_logs WHERE entity_type = 'incident_referral' AND entity_id = ?", [referralId]);
    assert.equal(Number(audit.total), 3);
    const superDispatch = await request(`/ops/incidents/${incidentId}/assignments`, superAdmin.token, {
      method: 'POST', body: { institutionId, siteId: destinationSiteId, unitIds: [], personnelIds: [] },
    });
    assert.equal(superDispatch.status, 403);
    referrals = await request(`/ops/incidents/${incidentId}/referrals`, superAdmin.token);
    assert.equal(referrals.body[0].status, 'accepted');

    const rejectedReport = await createReport(pool, { categoryId: category.id, description: 'TEST derivación rechazada',
      location: { latitude: reportLatitude, longitude: reportLongitude, reference: 'TEST zona aislada' } }, {
      source: 'MOBILE_APP', scopeType: 'guest', scopeId: randomUUID(), key: randomUUID(),
    });
    const rejectionList = await request(`/ops/incidents/${rejectedReport.receipt.id}/referrals`, centerAdmin.token);
    const rejectionId = rejectionList.body[0].id;
    assert.equal((await request(`/ops/incidents/${rejectedReport.receipt.id}/referrals/${rejectionId}/forward`, centerAdmin.token, {
      method: 'POST', body: { destinationSiteId, reason: 'TEST segunda solicitud' },
    })).status, 200);
    const rejected = await request(`/ops/incidents/${rejectedReport.receipt.id}/referrals/${rejectionId}/decision`, destinationAdmin.token, {
      method: 'PATCH', body: { decision: 'reject', reason: 'TEST capacidad operativa agotada' },
    });
    assert.equal(rejected.status, 200);
    assert.equal(rejected.body.status, 'rejected');
    assert.equal((await request(`/ops/incidents/${rejectedReport.receipt.id}/referrals/${rejectionId}/decision`, destinationAdmin.token, {
      method: 'PATCH', body: { decision: 'accept' },
    })).status, 409);
  } finally {
    if (server) await new Promise((resolve) => { server.close(resolve); server.closeAllConnections?.(); });
    await pool.end();
  }
});
