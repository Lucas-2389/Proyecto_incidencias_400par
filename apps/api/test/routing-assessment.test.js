const assert = require('node:assert/strict');
const test = require('node:test');
const { hasIncidentScope } = require('../src/auth/authorization');
const { COVERAGE_POINT_INTERSECTION } = require('../src/dispatch/coverage-point');
const { assessIncidentRouting, routingAssessment } = require('../src/dispatch/suggestions');

const rule = (institutionType) => ({ institutionType });
const target = (institutionType, values = {}) => ({
  institutionType,
  hasCoveredSite: false,
  hasAuthorizedPersonnel: false,
  hasInactiveCandidate: false,
  ...values,
});

test('clasifica destinos con regla y personal elegible para Bomberos, PNP y SAMU', () => {
  for (const institutionType of ['bomberos', 'pnp', 'samu']) {
    assert.deepEqual(routingAssessment([rule(institutionType)], [target(institutionType, {
      hasCoveredSite: 1, hasAuthorizedPersonnel: 1,
    })]), {
      status: 'covered', exception: false, reason: null,
      targets: [{ institutionType, status: 'eligible', reason: null }],
    });
  }
});

test('accidente con PNP y SAMU informa cobertura parcial sin marcarlo como sin receptor', () => {
  const result = routingAssessment([rule('pnp'), rule('samu')], [
    target('pnp', { hasCoveredSite: 1, hasAuthorizedPersonnel: 1 }),
    target('samu', { hasCoveredSite: 1 }),
  ]);
  assert.equal(result.status, 'partial');
  assert.equal(result.exception, false);
  assert.deepEqual(result.targets.map(({ institutionType, reason }) => [institutionType, reason]), [
    ['pnp', null], ['samu', 'no_authorized_personnel'],
  ]);
});

test('la evaluación distingue una derivación en curso, aceptada, rechazada y un centro disponible', () => {
  const rule = [ { institutionType: 'samu' } ];
  for (const [referralStatus, expectedStatus, expectedException] of [
    ['pending_center', 'pending_referral', false],
    ['sent', 'pending_referral', false],
    ['accepted', 'covered', false],
    ['rejected', 'unrouted', true],
  ]) {
    const result = routingAssessment(rule, [target('samu', { hasReferralCenter: true, referralStatus })]);
    assert.equal(result.status, expectedStatus);
    assert.equal(result.exception, expectedException);
  }
  assert.equal(routingAssessment(rule, [target('samu', { hasReferralCenter: true })]).reason, 'central_available');
});

test('distingue falta de regla, cobertura, sede activa y personal autorizado', () => {
  assert.equal(routingAssessment([], []).reason, 'no_active_rule');
  assert.equal(routingAssessment([rule('pnp')], [target('pnp')]).reason, 'no_coverage');
  assert.equal(routingAssessment([rule('pnp')], [target('pnp', { hasInactiveCandidate: 1 })]).reason, 'inactive_site');
  assert.equal(routingAssessment([rule('pnp')], [target('pnp', { hasCoveredSite: 1 })]).reason, 'no_authorized_personnel');
  const mixed = routingAssessment([rule('pnp'), rule('samu')], [
    target('pnp', { hasInactiveCandidate: 1 }), target('samu'),
  ]);
  assert.equal(mixed.reason, 'no_eligible_recipient');
});

test('marca una ubicación faltante como no enrutable en modo de solo lectura', async () => {
  let calls = 0;
  const pool = { execute: async () => { calls += 1; return [[{ categoryId: 1, subcategoryId: null, locationId: null, ruleId: null }]]; } };
  assert.deepEqual(await assessIncidentRouting(pool, 'incident'), {
    status: 'unrouted', exception: true, reason: 'missing_location', targets: [],
  });
  assert.equal(calls, 1);
});

test('distingue cobertura activa sin personal autorizado', async () => {
  let calls = 0;
  const pool = { execute: async () => { calls += 1; return [[{
    categoryId: 1, subcategoryId: null, locationId: 'incident', ruleId: 10, institutionType: 'pnp',
    ruleSubcategoryId: null, priority: 1, ruleReason: 'Regla de prueba',
    hasCoveredSite: 1, hasAuthorizedPersonnel: 0, hasInactiveCandidate: 0,
  }]]; } };
  assert.deepEqual(await assessIncidentRouting(pool, 'incident'), {
    status: 'unrouted', exception: true, reason: 'no_authorized_personnel',
    targets: [{ institutionType: 'pnp', status: 'unavailable', reason: 'no_authorized_personnel' }],
  });
  assert.equal(calls, 1);
});

test('superadministrador conserva acceso de supervisión global', async () => {
  assert.equal(await hasIncidentScope({ execute: async () => { throw new Error('No debe consultar ni escribir'); } }, {
    user: { id: 'super' }, roles: new Set(['SuperAdministrador']), memberships: [],
  }, 'incident'), true);
});

test('la autorización comparte el predicado fronterizo y un operador sin membresía no accede', async () => {
  const calls = [];
  const pool = { execute: async (sql, params) => {
    calls.push({ sql, params });
    return sql.includes('SELECT reporter_user_id')
      ? [[{ reporter_user_id: 'citizen', category_id: 3, subcategory_id: null }]] : [[]];
  } };
  const auth = { user: { id: 'operator' }, roles: new Set(['Operador']), memberships: [] };
  assert.equal(await hasIncidentScope(pool, auth, 'incident'), false);
  assert.equal(calls.length, 1);
  assert.equal(COVERAGE_POINT_INTERSECTION, 'ST_Intersects(z.area, l.location_point)');

  auth.memberships.push({ institution_id: 'institution', site_id: 'site', role: 'Operador' });
  assert.equal(await hasIncidentScope(pool, auth, 'incident'), false);
  assert.equal(calls.length, 3);
  assert.match(calls[2].sql, new RegExp(COVERAGE_POINT_INTERSECTION.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
  assert.match(calls[2].sql, /ST_Contains\(district_area\.area, il\.location_point\)/);
  assert.doesNotMatch(calls[2].sql, /ST_Contains\(z\.area/);
  assert.match(calls[2].sql, /ST_Intersects\(local_zone\.area, il\.location_point\)/);
  assert.deepEqual(calls[2].params.slice(0, 3), ['institution', 'site', 'site']);
});
