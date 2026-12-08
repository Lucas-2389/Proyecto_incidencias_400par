const assert = require('node:assert/strict');
const test = require('node:test');
const express = require('express');
const { signAccessToken } = require('../src/auth/tokens');
const { createDirectoryRouter } = require('../src/directory/router');

for (const scenario of [
  { role: 'SuperAdministrador', allowed: true },
  { role: 'AdministradorInstitucional', institution: 'institution', allowed: true },
  { role: 'AdministradorInstitucional', institution: 'other', allowed: false },
  { role: 'AdministradorInstitucional', institution: 'institution', site: 'other', allowed: false },
  { role: 'Ciudadano', allowed: false },
]) {
  test(`reactivación: ${JSON.stringify(scenario)}`, async () => {
    const entry = { id: 'contact', name: 'Emergencias', phone: '105', scope: 'local',
      institutionId: 'institution', siteId: 'site', districtId: 1, active: false,
      isDemo: false, createdAt: '2026-01-01T00:00:00Z' };
    const audits = [];
    let committed = false;
    const user = { id: 'user', status: 'active', credential_version: 1 };
    const connection = {
      beginTransaction: async () => {}, commit: async () => { committed = true; },
      rollback: async () => {}, release() {},
      async execute(sql, params) {
        if (sql.startsWith('SELECT')) {
          assert.ok(sql.endsWith('FOR UPDATE'));
          return [[{ ...entry }]];
        }
        if (sql.startsWith('UPDATE directory_entries')) {
          assert.equal(sql, 'UPDATE directory_entries SET active = TRUE WHERE id = ?');
          assert.deepEqual(params, ['contact']); entry.active = true; return [{}];
        }
        if (sql.includes('INSERT INTO audit_logs')) { audits.push(params); return [{}]; }
        throw new Error(sql);
      },
    };
    const pool = { getConnection: async () => connection, async execute(sql) {
      if (sql.includes('FROM users')) return [[user]];
      if (sql.includes('FROM user_roles')) return [[{ code: scenario.role }]];
      if (sql.includes('FROM institution_memberships')) return [[{ institution_id: scenario.institution,
        site_id: scenario.site ?? null, role: scenario.role }]];
      throw new Error(sql);
    } };
    const config = { jwtSecret: 'directory-test-secret-longer-than-32-characters' };
    const app = express();
    app.use(createDirectoryRouter(pool, config));
    app.use((error, _req, res, _next) => res.status(error.status || error.statusCode || 500).json({ message: error.message }));
    const server = app.listen(0, '127.0.0.1');
    try {
      await new Promise(resolve => server.once('listening', resolve));
      const response = await fetch(`http://127.0.0.1:${server.address().port}/admin/directory/contact/reactivate`, {
        method: 'POST', headers: { authorization: `Bearer ${signAccessToken(user, config)}` },
      });
      assert.equal(response.status, scenario.allowed ? 200 : 403);
      assert.equal(entry.active, scenario.allowed);
      assert.equal(committed, scenario.allowed);
      assert.equal(audits.length, scenario.allowed ? 1 : 0);
      if (scenario.allowed) {
        assert.equal((await response.json()).active, true);
        assert.equal(audits[0][5], 'directory.reactivate');
        assert.equal(JSON.parse(audits[0][8]).active, false);
        assert.equal(JSON.parse(audits[0][9]).active, true);
      }
    } finally { await new Promise(resolve => server.close(resolve)); }
  });
}
