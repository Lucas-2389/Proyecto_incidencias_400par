const express = require('express');
const { HttpError } = require('../http/errors');
const { createTtlCache, sendCached } = require('../http/public-cache');
const { requireAuthentication, requireRoles, hasIncidentScope, hasInstitutionScope } = require('../auth/authorization');
const { canonicalDistrictId } = require('../territory/router');

const MAX_DAYS = 90;
const MAX_ROWS = 5000;
const MIN_PUBLIC_COUNT = 3;

function positiveId(value, name) {
  if (value === undefined) return null;
  if (typeof value !== 'string' || !/^[1-9]\d*$/.test(value) || !Number.isSafeInteger(Number(value))) {
    throw new HttpError(422, 'VALIDATION_ERROR', `Filtro inválido: ${name}`);
  }
  return Number(value);
}

function parseFilters(query) {
  const from = new Date(query.from);
  const to = new Date(query.to);
  if (typeof query.from !== 'string' || typeof query.to !== 'string' || !Number.isFinite(from.getTime()) || !Number.isFinite(to.getTime())
    || to <= from || to.getTime() - from.getTime() > MAX_DAYS * 86400000) {
    throw new HttpError(422, 'VALIDATION_ERROR', 'Intervalo inválido o mayor a 90 días');
  }
  const type = query.type ?? null;
  if (type !== null && !['emergency', 'security'].includes(type)) throw new HttpError(422, 'VALIDATION_ERROR', 'Tipo inválido');
  const hour = query.hour === undefined ? null : Number(query.hour);
  if (hour !== null && (typeof query.hour !== 'string' || !/^\d{1,2}$/.test(query.hour) || hour > 23)) {
    throw new HttpError(422, 'VALIDATION_ERROR', 'Hora inválida');
  }
  const institutionId = query.institutionId ?? null;
  if (institutionId !== null && (typeof institutionId !== 'string' || !/^[0-9a-f-]{36}$/i.test(institutionId))) {
    throw new HttpError(422, 'VALIDATION_ERROR', 'Institución inválida');
  }
  return { from, to, type, hour, institutionId,
    categoryId: positiveId(query.categoryId, 'categoryId'), districtId: positiveId(query.districtId, 'districtId') };
}

function databaseDate(date) { return date.toISOString().slice(0, 23).replace('T', ' '); }

// mysql2 entrega el POINT ya decodificado en orden interno (x = longitud, y = latitud).
// Leerlo así evita ST_X/ST_Y en MySQL, que con SRID 4326 cuesta unas seis veces más
// cuando el mapa devuelve cientos de puntos (ver docs/04-pruebas/ANALISIS_BASE_DATOS.md).
function withCoordinates(row) {
  if (!row.point) return row;
  const { point, ...rest } = row;
  return { ...rest, latitude: point.y, longitude: point.x };
}

async function loadIncidentRows(pool, filters) {
  const [rows] = await pool.execute(
    `SELECT i.id, i.reference, i.status, i.priority, i.is_demo AS isDemo, i.category_id AS categoryId, i.created_at AS createdAt,
      c.family, (c.is_sensitive OR COALESCE(sc.is_sensitive, FALSE)) AS isSensitive,
      l.district_id AS districtId, l.location_point AS point
     FROM incidents i JOIN incident_locations l ON l.incident_id = i.id
     JOIN incident_categories c ON c.id = i.category_id
     LEFT JOIN incident_subcategories sc ON sc.id = i.subcategory_id
     WHERE i.created_at >= ? AND i.created_at < ?
       AND (? IS NULL OR c.family = ?) AND (? IS NULL OR i.category_id = ?)
       AND (? IS NULL OR HOUR(i.created_at) = ?) AND (? IS NULL OR l.district_id = ?)
       AND (? IS NULL OR EXISTS (SELECT 1 FROM institution_assignments ia WHERE ia.incident_id = i.id AND ia.institution_id = ?))
     ORDER BY i.created_at, i.id LIMIT ${MAX_ROWS + 1}`,
    [databaseDate(filters.from), databaseDate(filters.to), filters.type, filters.type,
      filters.categoryId, filters.categoryId, filters.hour, filters.hour,
      filters.districtId, filters.districtId, filters.institutionId, filters.institutionId],
  );
  if (rows.length > MAX_ROWS) throw new HttpError(422, 'QUERY_LIMIT', 'Consulta demasiado amplia; reduzca el intervalo');
  return rows.map(withCoordinates);
}

function aggregatePublic(rows) {
  const cells = new Map();
  for (const row of rows) {
    const sensitive = Boolean(row.isSensitive);
    const size = sensitive ? 0.2 : 0.05;
    const latitudeIndex = Math.floor(Number(row.latitude) / size);
    const longitudeIndex = Math.floor(Number(row.longitude) / size);
    const key = `${sensitive ? 's' : 'n'}:${row.categoryId}:${latitudeIndex}:${longitudeIndex}`;
    const cell = cells.get(key) ?? { cellId: key, count: 0,
      latitude: Number(((latitudeIndex + 0.5) * size).toFixed(4)),
      longitude: Number(((longitudeIndex + 0.5) * size).toFixed(4)),
      cellSizeDegrees: size };
    cell.count += 1;
    cells.set(key, cell);
  }
  return [...cells.values()].filter((cell) => cell.count >= MIN_PUBLIC_COUNT)
    .sort((a, b) => a.cellId.localeCompare(b.cellId));
}

async function operationalRows(pool, auth, rows) {
  const visible = [];
  for (const row of rows) {
    if (await hasIncidentScope(pool, auth, row.id)) visible.push(row);
  }
  return visible;
}

function publicFilters(query) {
  let { from, to } = query;
  if (from === undefined && to === undefined) {
    const now = new Date();
    to = now.toISOString();
    from = new Date(now.getTime() - 7 * 86400000).toISOString();
  }
  return parseFilters({ from, to, categoryId: query.categoryId, districtId: query.districtId });
}

function approximateCoordinate(value, limit) {
  const index = Math.max(-limit * 100, Math.min(limit * 100 - 1, Math.floor(Number(value) / 0.01)));
  return Number(((index + 0.5) * 0.01).toFixed(3));
}

function publicIncident(row) {
  return {
    id: row.id, reference: row.reference, categoryId: row.categoryId, districtId: row.districtId,
    status: row.status, createdAt: new Date(row.createdAt).toISOString(),
    location: { latitude: approximateCoordinate(row.latitude, 90), longitude: approximateCoordinate(row.longitude, 180),
      approximate: true, cellSizeDegrees: 0.01 },
  };
}

async function loadPublicIncidents(pool, { id = null, filters = null } = {}) {
  const conditions = id === null
    ? 'i.created_at >= ? AND i.created_at < ? AND (? IS NULL OR i.category_id = ?) AND (? IS NULL OR l.district_id = ?)'
    : 'i.id = ?';
  const parameters = id === null
    ? [databaseDate(filters.from), databaseDate(filters.to), filters.categoryId, filters.categoryId, filters.districtId, filters.districtId]
    : [id];
  const [rows] = await pool.execute(
    `SELECT i.id, i.reference, i.category_id AS categoryId, l.district_id AS districtId,
      i.status, i.created_at AS createdAt, l.location_point AS point
     FROM incidents i JOIN incident_locations l ON l.incident_id = i.id
     JOIN incident_categories c ON c.id = i.category_id
     LEFT JOIN incident_subcategories sc ON sc.id = i.subcategory_id
     WHERE c.is_sensitive = FALSE AND COALESCE(sc.is_sensitive, FALSE) = FALSE
       AND (${conditions})
     ORDER BY i.created_at DESC, i.id LIMIT ${id === null ? MAX_ROWS + 1 : 1}`, parameters,
  );
  if (rows.length > MAX_ROWS) throw new HttpError(422, 'QUERY_LIMIT', 'Consulta demasiado amplia; reduzca el intervalo');
  return rows.map((row) => publicIncident(withCoordinates(row)));
}

function createGeospatialRouter(pool, authConfig) {
  const router = express.Router();
  router.get('/public/incidents', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    const filters = publicFilters(req.query);
    filters.districtId = await canonicalDistrictId(pool, req.query.districtId);
    const incidents = await loadPublicIncidents(pool, { filters });
    res.json({ incidents, from: filters.from.toISOString(), to: filters.to.toISOString() });
  });
  router.get('/public/incidents/:id', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (!/^[0-9a-f-]{36}$/i.test(req.params.id)) throw new HttpError(404, 'NOT_FOUND', 'Reporte no disponible');
    const [incident] = await loadPublicIncidents(pool, { id: req.params.id });
    if (!incident) throw new HttpError(404, 'NOT_FOUND', 'Reporte no disponible');
    res.json(incident);
  });
  router.get('/public/heatmap', async (req, res) => {
    const filters = parseFilters(req.query);
    filters.districtId = await canonicalDistrictId(pool, req.query.districtId);
    res.json(aggregatePublic(await loadIncidentRows(pool, filters)));
  });
  // Sedes públicas para el ciudadano: solo referencias con ubicación revisada contra una fuente oficial.
  // No incluye sedes de simulación, personal, unidades, coberturas ni datos de reportes.
  const sitesCache = createTtlCache({ ttlMs: 300_000, maxEntries: 1 });
  router.get('/public/sites', async (_req, res) => {
    await sendCached(res, sitesCache, 'sites', async () => {
    const [rows] = await pool.execute(
      `SELECT r.id, r.name, r.institution_type AS institutionType, r.district_code AS districtCode,
        d.name AS districtName, r.address, r.latitude, r.longitude
       FROM site_references r LEFT JOIN districts d ON d.code = r.district_code
       WHERE r.reviewed_at IS NOT NULL AND r.latitude IS NOT NULL AND r.longitude IS NOT NULL
         AND r.institution_type IN ('municipalidad', 'pnp', 'samu', 'bomberos')
       ORDER BY r.institution_type, r.name LIMIT 1001`,
    );
    if (rows.length > 1000) throw new HttpError(422, 'QUERY_LIMIT', 'Demasiadas sedes de referencia');
    return { source: 'reviewed-site-references', sites: rows.map(row => ({
      id: row.id, name: row.name, institutionType: row.institutionType, districtCode: row.districtCode,
      districtName: row.districtName ?? null, address: row.address ?? null,
      latitude: Number(row.latitude), longitude: Number(row.longitude),
    })) };
    }, { maxAgeSeconds: 300 });
  });
  const secure = [requireAuthentication(pool, authConfig), requireRoles('SuperAdministrador', 'AdministradorInstitucional', 'Operador')];
  // Shared reference layer: no personnel, contacts, assignments or coverage polygons.
  router.get('/ops/map/sites', ...secure, async (_req, res) => {
    const [rows] = await pool.execute(
      `SELECT s.id, s.name, i.name AS institutionName, i.type AS institutionType,
        s.is_demo AS isDemo, d.code AS districtCode, d.name AS districtName,
        ST_X(s.location) AS latitude, ST_Y(s.location) AS longitude
       FROM sites s JOIN institutions i ON i.id = s.institution_id
       JOIN districts d ON d.id = s.district_id
       WHERE s.active = TRUE AND i.active = TRUE AND d.code LIKE '05%'
         AND i.type IN ('municipalidad', 'pnp', 'samu', 'bomberos')
       ORDER BY i.type, s.name LIMIT 5001`,
    );
    if (rows.length > 5000) throw new HttpError(422, 'QUERY_LIMIT', 'Demasiadas sedes de referencia');
    res.set('Cache-Control', 'no-store');
    res.json({ source: 'registered-sites', completeDirectory: false,
      sites: rows.map(row => ({ ...row, isDemo: Boolean(row.isDemo), latitude: Number(row.latitude), longitude: Number(row.longitude) })) });
  });
  router.get('/ops/map', ...secure, async (req, res) => {
    const filters = parseFilters(req.query);
    filters.districtId = await canonicalDistrictId(pool, req.query.districtId);
    if (filters.institutionId && !hasInstitutionScope(req.auth, filters.institutionId)) {
      throw new HttpError(403, 'FORBIDDEN', 'Acceso no permitido');
    }
    const incidents = await operationalRows(pool, req.auth, await loadIncidentRows(pool, filters));
    const [sites] = await pool.execute(
      `SELECT s.id, s.institution_id AS institutionId, s.district_id AS districtId, s.name,
        ST_X(s.location) AS latitude, ST_Y(s.location) AS longitude
       FROM sites s WHERE s.active = TRUE AND (? IS NULL OR s.institution_id = ?)
       AND (? IS NULL OR s.district_id = ?) ORDER BY s.name LIMIT 501`,
      [filters.institutionId, filters.institutionId, filters.districtId, filters.districtId],
    );
    if (sites.length > 500) throw new HttpError(422, 'QUERY_LIMIT', 'Demasiadas sedes');
    res.json({ incidents: incidents.map((row) => ({ id: row.id, reference: row.reference, status: row.status,
      categoryId: row.categoryId, priority: row.priority, isDemo: Boolean(row.isDemo), latitude: Number(row.latitude), longitude: Number(row.longitude) })),
    sites: sites.filter((site) => hasInstitutionScope(req.auth, site.institutionId, site.id))
      .map((site) => ({ ...site, latitude: Number(site.latitude), longitude: Number(site.longitude) })) });
  });
  router.get('/ops/stats', ...secure, async (req, res) => {
    const filters = parseFilters(req.query);
    filters.districtId = await canonicalDistrictId(pool, req.query.districtId);
    if (filters.institutionId && !hasInstitutionScope(req.auth, filters.institutionId)) {
      throw new HttpError(403, 'FORBIDDEN', 'Acceso no permitido');
    }
    const rows = await operationalRows(pool, req.auth, await loadIncidentRows(pool, filters));
    const byStatus = {};
    const byCategory = {};
    for (const row of rows) {
      byStatus[row.status] = (byStatus[row.status] ?? 0) + 1;
      byCategory[row.categoryId] = (byCategory[row.categoryId] ?? 0) + 1;
    }
    const ids = rows.map((row) => row.id);
    let averageAssignmentMinutes = null;
    if (ids.length) {
      const [times] = await pool.query(
        `SELECT ia.institution_id AS institutionId, ia.site_id AS siteId,
           TIMESTAMPDIFF(SECOND, i.created_at, ia.assigned_at) / 60 AS minutes
         FROM institution_assignments ia JOIN incidents i ON i.id = ia.incident_id
         WHERE ia.incident_id IN (${ids.map(() => '?').join(',')})
           AND (? IS NULL OR ia.institution_id = ?)`, [...ids, filters.institutionId, filters.institutionId],
      );
      const visibleTimes = times.filter((time) => hasInstitutionScope(req.auth, time.institutionId, time.siteId));
      if (visibleTimes.length) averageAssignmentMinutes = Number((visibleTimes.reduce((sum, time) => sum + Number(time.minutes), 0) / visibleTimes.length).toFixed(2));
    }
    res.json({ total: rows.length, byStatus, byCategory, averageAssignmentMinutes });
  });
  return router;
}

module.exports = { createGeospatialRouter, parseFilters, aggregatePublic, loadIncidentRows };
