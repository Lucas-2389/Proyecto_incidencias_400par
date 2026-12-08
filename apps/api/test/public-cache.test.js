const assert = require('node:assert/strict');
const test = require('node:test');
const { createTtlCache, sendCached, invalidateOnWrite } = require('../src/http/public-cache');

test('caché pública: reutiliza el valor mientras no vence y vuelve a consultar al vencer', async () => {
  let clock = 1_000;
  let calls = 0;
  const cache = createTtlCache({ ttlMs: 100, now: () => clock });
  const loader = async () => { calls += 1; return { calls }; };
  assert.deepEqual(await cache.get('k', loader), { value: { calls: 1 }, hit: false });
  clock += 99;
  assert.deepEqual(await cache.get('k', loader), { value: { calls: 1 }, hit: true });
  clock += 1;
  assert.deepEqual(await cache.get('k', loader), { value: { calls: 2 }, hit: false });
  assert.deepEqual(cache.stats, { hits: 1, misses: 2 });
});

test('caché pública: solicitudes simultáneas comparten una sola consulta', async () => {
  let calls = 0;
  let release;
  const cache = createTtlCache({ ttlMs: 1000 });
  const loader = () => { calls += 1; return new Promise((resolve) => { release = resolve; }); };
  const pending = Array.from({ length: 50 }, () => cache.get('k', loader));
  release(['dato']);
  const results = await Promise.all(pending);
  assert.equal(calls, 1);
  assert.ok(results.every((result) => result.value[0] === 'dato'));
  assert.equal(results.filter((result) => !result.hit).length, 1);
});

test('caché pública: los errores no se guardan y el límite de entradas descarta las más antiguas', async () => {
  const cache = createTtlCache({ ttlMs: 1000, maxEntries: 2 });
  await assert.rejects(cache.get('falla', async () => { throw new Error('base caída'); }), /base caída/);
  assert.equal((await cache.get('falla', async () => 'recuperado')).value, 'recuperado');
  await cache.get('b', async () => 'b');
  await cache.get('c', async () => 'c');
  assert.equal(cache.size, 2);
  assert.equal((await cache.get('falla', async () => 'nuevo')).hit, false);
  assert.throws(() => createTtlCache({ ttlMs: 0 }), /ttlMs/);
});

test('caché pública: cabeceras para CDN y evidencia HIT/MISS', async () => {
  const cache = createTtlCache({ ttlMs: 1000 });
  const response = () => {
    const headers = {};
    return { headers, body: null, set(name, value) { headers[name] = value; }, json(value) { this.body = value; } };
  };
  const first = response();
  await sendCached(first, cache, 'k', async () => ({ ok: true }), { maxAgeSeconds: 60 });
  assert.equal(first.headers['Cache-Control'], 'public, max-age=60, s-maxage=60');
  assert.equal(first.headers['X-Cache'], 'MISS');
  const second = response();
  await sendCached(second, cache, 'k', async () => ({ ok: false }), { maxAgeSeconds: 60 });
  assert.equal(second.headers['X-Cache'], 'HIT');
  assert.deepEqual(second.body, { ok: true });
});

test('caché pública: una escritura exitosa la limpia y una lectura no', async () => {
  const cache = createTtlCache({ ttlMs: 1000 });
  const middleware = invalidateOnWrite(cache);
  const request = (method, statusCode) => {
    const listeners = {};
    const res = { statusCode, on(event, listener) { listeners[event] = listener; } };
    let nextCalled = false;
    middleware({ method }, res, () => { nextCalled = true; });
    return { finish: () => listeners.finish?.(), nextCalled };
  };
  await cache.get('k', async () => 1);
  assert.equal(request('GET', 200).nextCalled, true);
  assert.equal(cache.size, 1);
  const write = request('PATCH', 200);
  assert.equal(write.nextCalled, true);
  assert.equal(cache.size, 0);
  await cache.get('k', async () => 2);
  write.finish();
  assert.equal(cache.size, 0);
});
