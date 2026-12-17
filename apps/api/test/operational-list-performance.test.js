const assert = require('node:assert/strict');
const test = require('node:test');
const { listOperational } = require('../src/dispatch/operations');

test('listado conserva orden y evalúa el enrutamiento en un solo lote por página', async () => {
  const rows = Array.from({ length: 12 }, (_, i) => ({ id: `incident-${i}`, createdAt: new Date('2026-11-01T12:00:00Z') }));
  const batches = [];
  const pool = { async execute(sql, params) {
    if (sql.includes('LIMIT 200 OFFSET')) return [rows];
    if (sql.includes('LEFT JOIN routing_rules')) { batches.push(params); return [params.map(id => ({ id, locationId: null }))]; }
    if (sql.includes('AS hasCoveredSite') || sql.includes('FROM incident_referrals')) return [[]];
    throw new Error(`Unexpected query: ${sql.slice(0, 60)}`);
  } };
  const result = await listOperational(pool, { roles: new Set(['SuperAdministrador']) }, {});
  assert.deepEqual(result.map(item => item.id), rows.map(item => item.id));
  assert.equal(batches.length, 1);
  assert.deepEqual(batches[0], rows.map(item => item.id));
  assert.ok(result.every(item => item.exception && item.exceptionReason === 'missing_location'));
});
