// Caché en memoria para consultas públicas de solo lectura (contactos, alertas, sedes, territorio, catálogo).
// Cada instancia de la API tiene la suya: con varias instancias, un cambio se ve en las demás al vencer el TTL,
// por eso los TTL son cortos donde el dato cambia (alertas) y largos donde casi no cambia (territorio).
// Las solicitudes simultáneas por la misma clave comparten una sola consulta a la base (evita la avalancha
// de consultas cuando vence una entrada durante un pico de usuarios).

function createTtlCache({ ttlMs, maxEntries = 500, now = Date.now } = {}) {
  if (!Number.isFinite(ttlMs) || ttlMs <= 0) throw new Error('ttlMs debe ser positivo');
  const entries = new Map();
  const inflight = new Map();
  const stats = { hits: 0, misses: 0 };

  function evictOverflow() {
    while (entries.size > maxEntries) entries.delete(entries.keys().next().value);
  }

  async function get(key, loader) {
    const entry = entries.get(key);
    if (entry && entry.expiresAt > now()) {
      stats.hits += 1;
      return { value: entry.value, hit: true };
    }
    if (entry) entries.delete(key);
    if (inflight.has(key)) {
      stats.hits += 1;
      return { value: await inflight.get(key), hit: true };
    }
    stats.misses += 1;
    const pending = (async () => loader())();
    inflight.set(key, pending);
    try {
      const value = await pending;
      entries.set(key, { value, expiresAt: now() + ttlMs });
      evictOverflow();
      return { value, hit: false };
    } finally {
      inflight.delete(key);
    }
  }

  function clear() { entries.clear(); }

  return { get, clear, stats, get size() { return entries.size; } };
}

// Responde desde la caché y deja evidencia en X-Cache (HIT/MISS) para las pruebas de carga.
// s-maxage permite que el CDN (Cloudflare) también guarde la respuesta pública.
async function sendCached(res, cache, key, loader, { maxAgeSeconds }) {
  const { value, hit } = await cache.get(key, loader);
  res.set('Cache-Control', `public, max-age=${maxAgeSeconds}, s-maxage=${maxAgeSeconds}`);
  res.set('X-Cache', hit ? 'HIT' : 'MISS');
  res.json(value);
}

// Toda escritura exitosa del router borra su caché local (antes y al terminar, por si una lectura
// simultánea la volvió a llenar con el dato anterior).
function invalidateOnWrite(...caches) {
  return (req, res, next) => {
    if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') return next();
    for (const cache of caches) cache.clear();
    res.on('finish', () => { if (res.statusCode < 400) for (const cache of caches) cache.clear(); });
    next();
  };
}

module.exports = { createTtlCache, sendCached, invalidateOnWrite };
