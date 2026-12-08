const { EventEmitter } = require('node:events');
const { createTtlCache, sendCached, invalidateOnWrite } = require('../src/http/public-cache');

describe('Caché pública en memoria', () => {
  it('exige un TTL finito y positivo', () => {
    for (const ttlMs of [undefined, 0, -1, Infinity, NaN]) expect(() => createTtlCache({ ttlMs })).toThrow();
    expect(() => createTtlCache()).toThrow();
  });
  it('reutiliza hasta el vencimiento exacto del TTL', async () => {
    let time = 0;
    const cache = createTtlCache({ ttlMs: 100, now: () => time });
    const loader = jest.fn().mockResolvedValue('dato');
    expect(await cache.get('a', loader)).toEqual({ value: 'dato', hit: false });
    time = 99;
    expect((await cache.get('a', loader)).hit).toBe(true);
    time = 100;
    expect((await cache.get('a', loader)).hit).toBe(false);
    expect(loader).toHaveBeenCalledTimes(2);
    expect(cache.stats).toEqual({ hits: 1, misses: 2 });
  });
  it('comparte una consulta pendiente para la misma clave', async () => {
    const cache = createTtlCache({ ttlMs: 100 });
    let resolve;
    const loader = jest.fn(() => new Promise((done) => { resolve = done; }));
    const first = cache.get('a', loader);
    const second = cache.get('a', loader);
    expect(loader).toHaveBeenCalledTimes(1);
    resolve({ id: 1 });
    expect(await first).toEqual({ value: { id: 1 }, hit: false });
    expect(await second).toEqual({ value: { id: 1 }, hit: true });
  });
  it('no guarda errores y permite reintentar después de un rechazo compartido', async () => {
    const cache = createTtlCache({ ttlMs: 100 });
    const error = new Error('consulta fallida');
    const loader = jest.fn().mockRejectedValueOnce(error).mockResolvedValueOnce('recuperado');
    const results = await Promise.allSettled([cache.get('a', loader), cache.get('a', loader)]);
    expect(results.map((r) => r.reason)).toEqual([error, error]);
    expect(cache.size).toBe(0);
    expect(await cache.get('a', loader)).toEqual({ value: 'recuperado', hit: false });
  });
  it('no guarda excepciones síncronas del cargador', async () => {
    const cache = createTtlCache({ ttlMs: 100 });
    await expect(cache.get('a', () => { throw new Error('fallo'); })).rejects.toThrow('fallo');
    expect((await cache.get('a', () => 2)).value).toBe(2);
  });
  it('expulsa la entrada más antigua al superar el límite', async () => {
    const cache = createTtlCache({ ttlMs: 100, maxEntries: 2 });
    for (const key of ['a', 'b', 'c']) await cache.get(key, () => key);
    expect(cache.size).toBe(2);
    expect((await cache.get('b', () => 'nuevo')).hit).toBe(true);
    expect((await cache.get('a', () => 'nuevo')).hit).toBe(false);
  });
  it('clear elimina las entradas almacenadas', async () => {
    const cache = createTtlCache({ ttlMs: 100 });
    await cache.get('a', () => 1);
    cache.clear();
    expect(cache.size).toBe(0);
    expect((await cache.get('a', () => 2)).value).toBe(2);
  });
  it('sendCached entrega JSON y cabeceras MISS y HIT', async () => {
    const cache = createTtlCache({ ttlMs: 1000 });
    const res = { set: jest.fn(), json: jest.fn() };
    const loader = jest.fn(() => ({ dato: 1 }));
    await sendCached(res, cache, 'a', loader, { maxAgeSeconds: 30 });
    expect(res.set).toHaveBeenCalledWith('X-Cache', 'MISS');
    expect(res.set).toHaveBeenCalledWith('Cache-Control', 'public, max-age=30, s-maxage=30');
    expect(res.json).toHaveBeenCalledWith({ dato: 1 });
    await sendCached(res, cache, 'a', loader, { maxAgeSeconds: 30 });
    expect(res.set).toHaveBeenLastCalledWith('X-Cache', 'HIT');
    expect(loader).toHaveBeenCalledTimes(1);
  });
  it('no invalida con métodos de lectura', () => {
    for (const method of ['GET', 'HEAD', 'OPTIONS']) {
      const cache = { clear: jest.fn() };
      const next = jest.fn();
      invalidateOnWrite(cache)({ method }, {}, next);
      expect(cache.clear).not.toHaveBeenCalled();
      expect(next).toHaveBeenCalledTimes(1);
    }
  });
  it('invalida todas las cachés antes y después de escribir con éxito', () => {
    const caches = [{ clear: jest.fn() }, { clear: jest.fn() }];
    const res = Object.assign(new EventEmitter(), { statusCode: 201 });
    const next = jest.fn();
    invalidateOnWrite(...caches)({ method: 'POST' }, res, next);
    for (const cache of caches) expect(cache.clear).toHaveBeenCalledTimes(1);
    res.emit('finish');
    for (const cache of caches) expect(cache.clear).toHaveBeenCalledTimes(2);
    expect(next).toHaveBeenCalledTimes(1);
  });
  it('una escritura fallida solo invalida al inicio', () => {
    const cache = { clear: jest.fn() };
    const res = Object.assign(new EventEmitter(), { statusCode: 400 });
    invalidateOnWrite(cache)({ method: 'PATCH' }, res, jest.fn());
    res.emit('finish');
    expect(cache.clear).toHaveBeenCalledTimes(1);
  });
});
