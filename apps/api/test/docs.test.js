const assert = require('node:assert/strict');
const test = require('node:test');
const { createApp } = require('../src/app');
const { createDocsRouter } = require('../src/http/docs');

test('documentación: Swagger UI y contrato JSON se sirven desde /api/docs', async () => {
  const app = createApp({ checkDatabase: async () => {} }, { logger: { info() {}, error() {} } });
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise((resolve) => server.once('listening', resolve));
    const base = `http://127.0.0.1:${server.address().port}/api/docs`;
    const contract = await fetch(`${base}/openapi.json`);
    assert.equal(contract.status, 200);
    const spec = await contract.json();
    assert.equal(spec.openapi, '3.0.3');
    assert.equal(spec.servers[0].url, '/api/v1');
    assert.ok(spec.paths['/ops/incidents/{id}/triage']);
    assert.ok(spec.paths['/public/sites']);
    const page = await fetch(`${base}/`);
    assert.equal(page.status, 200);
    assert.match(await page.text(), /swagger-ui/i);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('documentación: si falta el contrato responde 503 sin detener la API', async () => {
  const errors = [];
  const router = createDocsRouter({ contractPath: 'no-existe.yaml', logger: { error: (entry) => errors.push(entry) } });
  const express = require('express');
  const app = express().use('/api/docs', router);
  const server = app.listen(0, '127.0.0.1');
  try {
    await new Promise((resolve) => server.once('listening', resolve));
    const response = await fetch(`http://127.0.0.1:${server.address().port}/api/docs/openapi.json`);
    assert.equal(response.status, 503);
    assert.equal(errors[0].event, 'docs.unavailable');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
