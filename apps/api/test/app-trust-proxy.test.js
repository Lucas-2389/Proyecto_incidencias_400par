const assert = require('node:assert/strict');
const test = require('node:test');
const { createApp } = require('../src/app');

test('escalado: detrás de proxies la API usa la IP real del cliente solo si TRUST_PROXY lo indica', () => {
  const health = { checkDatabase: async () => {} };
  assert.equal(createApp(health, { logger: { info() {}, error() {} } }).get('trust proxy'), false);
  assert.equal(createApp(health, { logger: { info() {}, error() {} }, httpConfig: { trustProxy: 2 } }).get('trust proxy'), 2);
});
