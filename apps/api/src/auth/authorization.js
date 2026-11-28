const { HttpError } = require('../http/errors');
const { verifyAccessToken } = require('./tokens');
const { COVERAGE_POINT_INTERSECTION } = require('../dispatch/coverage-point');

function requireAuthentication(pool, authConfig) {
  return async (req, _res, next) => {
    try {
      const header = req.get('authorization');
      const match = typeof header === 'string' && /^Bearer ([A-Za-z0-9._-]+)$/.exec(header);
      if (!match) throw new HttpError(401, 'UNAUTHORIZED', 'Autenticación requerida');
      const user = await verifyAccessToken(pool, authConfig, match[1]);
      const [roleRows] = await pool.execute('SELECT r.code FROM user_roles ur JOIN roles r ON r.id = ur.role_id WHERE ur.user_id = ?', [user.id]);
      const [memberships] = await pool.execute(
        `SELECT m.institution_id, m.site_id, r.code AS role
         FROM institution_memberships m
         JOIN roles r ON r.id = m.role_id
         JOIN institutions i ON i.id = m.institution_id AND i.active = TRUE
         WHERE m.user_id = ? AND m.active = TRUE`,
        [user.id],
      );
      req.auth = { user, roles: new Set(roleRows.map((row) => row.code)), memberships };
      if (req.auth.roles.has('SuperAdministrador') && !['GET', 'HEAD', 'OPTIONS'].includes(req.method)
          && /^\/api\/v1\/(ops\/incidents|resources\/(personnel|units))\b/.test(req.originalUrl)) {
        throw new HttpError(403, 'FORBIDDEN', 'El superadministrador supervisa; las acciones operativas corresponden al personal institucional');
      }
      next();
    } catch (error) { next(error); }
  };
}

function requireRoles(...allowed) {
  return (req, _res, next) => {
    if (!req.auth || !allowed.some((role) => req.auth.roles.has(role))) {
      return next(new HttpError(403, 'FORBIDDEN', 'Acceso no permitido'));
    }
    next();
  };
}

function hasInstitutionScope(auth, institutionId, siteId = null) {
  if (auth.roles.has('SuperAdministrador')) return true;
  return auth.memberships.some((membership) => {
    if (membership.institution_id !== institutionId) return false;
    if (membership.role === 'AdministradorInstitucional') return !siteId || !membership.site_id || membership.site_id === siteId;
    return membership.role === 'Operador' && membership.site_id !== null && (!siteId || membership.site_id === siteId);
  });
}

function requireInstitutionScope(institutionParam = 'institutionId', siteParam = 'siteId') {
  return (req, _res, next) => {
    if (!req.auth || !hasInstitutionScope(req.auth, req.params[institutionParam], req.params[siteParam])) {
      return next(new HttpError(403, 'FORBIDDEN', 'Acceso no permitido'));
    }
    next();
  };
}

async function hasIncidentScope(pool, auth, incidentId) {
  if (auth.roles.has('SuperAdministrador')) return true;
  const [incidents] = await pool.execute(
    'SELECT reporter_user_id, category_id, subcategory_id FROM incidents WHERE id = ?', [incidentId],
  );
  const incident = incidents[0];
  if (!incident) return false;
  if (incident.reporter_user_id === auth.user.id && auth.roles.has('Ciudadano')) return true;
  for (const membership of auth.memberships) {
    if (!['Operador', 'AdministradorInstitucional'].includes(membership.role)) continue;
    const siteFilter = membership.role === 'Operador' ? membership.site_id : null;
    if (membership.role === 'Operador' && !siteFilter) continue;
    const [rows] = await pool.execute(
      `SELECT s.id FROM sites s JOIN institutions inst ON inst.id = s.institution_id
       WHERE s.institution_id = ? AND s.active = TRUE AND (CAST(? AS CHAR(36)) IS NULL OR s.id = ?)
       AND (
         EXISTS (SELECT 1 FROM institution_assignments ia WHERE ia.incident_id = ? AND ia.site_id = s.id)
         OR EXISTS (
           SELECT 1 FROM incident_locations l
           JOIN site_coverage_zones z ON z.site_id = s.id AND z.active = TRUE
           JOIN routing_rules r ON r.institution_type = inst.type AND r.active = TRUE
           WHERE l.incident_id = ? AND r.category_id = ?
             AND (r.subcategory_id IS NULL OR r.subcategory_id = ?)
             AND ${COVERAGE_POINT_INTERSECTION}
         )
         OR EXISTS (
           SELECT 1 FROM incident_referrals ir
           JOIN referral_centers rc ON rc.id = ir.referral_center_id
           WHERE ir.incident_id = ? AND rc.institution_id = ?
             AND ((ir.status = 'pending_center' AND rc.site_id = s.id)
               OR (ir.destination_site_id = s.id AND ir.status IN ('sent', 'accepted', 'rejected')))
         )
         OR EXISTS (
           SELECT 1 FROM referral_centers rc JOIN incident_locations il ON il.incident_id = ?
             AND il.district_id = rc.district_id
           JOIN district_boundaries district_area ON district_area.district_id = rc.district_id
           JOIN routing_rules route ON route.institution_type = inst.type AND route.active = TRUE
             AND route.category_id = ? AND (route.subcategory_id IS NULL OR route.subcategory_id = ?)
           WHERE rc.institution_id = inst.id AND rc.site_id = s.id AND rc.active = TRUE AND rc.is_primary = TRUE
             AND ST_Contains(district_area.area, il.location_point)
             AND NOT EXISTS (
               SELECT 1 FROM sites local_site JOIN site_coverage_zones local_zone
                 ON local_zone.site_id = local_site.id AND local_zone.active = TRUE
               WHERE local_site.institution_id = inst.id AND local_site.active = TRUE
                 AND ST_Intersects(local_zone.area, il.location_point)
                 AND EXISTS (SELECT 1 FROM institution_memberships local_member
                   JOIN roles local_role ON local_role.id = local_member.role_id
                   JOIN users local_user ON local_user.id = local_member.user_id AND local_user.status = 'active'
                   WHERE local_member.institution_id = inst.id AND local_member.active = TRUE
                     AND ((local_role.code = 'AdministradorInstitucional' AND (local_member.site_id IS NULL OR local_member.site_id = local_site.id))
                       OR (local_role.code = 'Operador' AND local_member.site_id = local_site.id)))
             )
         )
       ) LIMIT 1`,
      [membership.institution_id, siteFilter, siteFilter, incidentId, incidentId, incident.category_id, incident.subcategory_id,
        incidentId, membership.institution_id, incidentId, incident.category_id, incident.subcategory_id],
    );
    if (rows.length) return true;
  }
  return false;
}

function requireIncidentScope(pool, incidentParam = 'id') {
  return async (req, _res, next) => {
    try {
      if (!req.auth || !await hasIncidentScope(pool, req.auth, req.params[incidentParam])) {
        throw new HttpError(403, 'FORBIDDEN', 'Acceso no permitido');
      }
      next();
    } catch (error) { next(error); }
  };
}

function hasAdministrativeScope(auth, institutionId, siteId = null) {
  return auth.roles.has('SuperAdministrador') || auth.memberships.some((membership) =>
    membership.role === 'AdministradorInstitucional' && membership.institution_id === institutionId
    && (!siteId || membership.site_id === null || membership.site_id === siteId));
}

module.exports = { incidentScopes, requireAuthentication, requireRoles, hasInstitutionScope, hasAdministrativeScope, requireInstitutionScope, hasIncidentScope, requireIncidentScope };

// Request-local batch authorization; uses the same predicates as hasIncidentScope.
async function incidentScopes(pool, auth, ids) {
  const visible = new Set();
  if (!ids.length) return visible;
  if (auth.roles.has('SuperAdministrador')) return new Set(ids);
  const [incidents] = await pool.execute(`SELECT id, reporter_user_id FROM incidents WHERE id IN (${ids.map(() => '?').join(',')})`, ids);
  if (auth.roles.has('Ciudadano')) for (const incident of incidents) if (incident.reporter_user_id === auth.user.id) visible.add(incident.id);
  for (const membership of auth.memberships) {
    if (!['Operador', 'AdministradorInstitucional'].includes(membership.role)) continue;
    const siteFilter = membership.role === 'Operador' ? membership.site_id : null;
    if (membership.role === 'Operador' && !siteFilter) continue;
    const [rows] = await pool.execute(`SELECT DISTINCT candidate.id AS incidentId FROM incidents candidate JOIN sites s ON TRUE JOIN institutions inst ON inst.id = s.institution_id
       WHERE s.institution_id = ? AND s.active = TRUE AND (CAST(? AS CHAR(36)) IS NULL OR s.id = ?)
       AND (
         EXISTS (SELECT 1 FROM institution_assignments ia WHERE ia.incident_id = candidate.id AND ia.site_id = s.id)
         OR EXISTS (
           SELECT 1 FROM incident_locations l
           JOIN site_coverage_zones z ON z.site_id = s.id AND z.active = TRUE
           JOIN routing_rules r ON r.institution_type = inst.type AND r.active = TRUE
           WHERE l.incident_id = candidate.id AND r.category_id = candidate.category_id
             AND (r.subcategory_id IS NULL OR r.subcategory_id = candidate.subcategory_id)
             AND ${COVERAGE_POINT_INTERSECTION}
         )
         OR EXISTS (
           SELECT 1 FROM incident_referrals ir
           JOIN referral_centers rc ON rc.id = ir.referral_center_id
           WHERE ir.incident_id = candidate.id AND rc.institution_id = ?
             AND ((ir.status = 'pending_center' AND rc.site_id = s.id)
               OR (ir.destination_site_id = s.id AND ir.status IN ('sent', 'accepted', 'rejected')))
         )
         OR EXISTS (
           SELECT 1 FROM referral_centers rc JOIN incident_locations il ON il.incident_id = candidate.id
             AND il.district_id = rc.district_id
           JOIN district_boundaries district_area ON district_area.district_id = rc.district_id
           JOIN routing_rules route ON route.institution_type = inst.type AND route.active = TRUE
             AND route.category_id = candidate.category_id AND (route.subcategory_id IS NULL OR route.subcategory_id = candidate.subcategory_id)
           WHERE rc.institution_id = inst.id AND rc.site_id = s.id AND rc.active = TRUE AND rc.is_primary = TRUE
             AND ST_Contains(district_area.area, il.location_point)
             AND NOT EXISTS (
               SELECT 1 FROM sites local_site JOIN site_coverage_zones local_zone
                 ON local_zone.site_id = local_site.id AND local_zone.active = TRUE
               WHERE local_site.institution_id = inst.id AND local_site.active = TRUE
                 AND ST_Intersects(local_zone.area, il.location_point)
                 AND EXISTS (SELECT 1 FROM institution_memberships local_member
                   JOIN roles local_role ON local_role.id = local_member.role_id
                   JOIN users local_user ON local_user.id = local_member.user_id AND local_user.status = 'active'
                   WHERE local_member.institution_id = inst.id AND local_member.active = TRUE
                     AND ((local_role.code = 'AdministradorInstitucional' AND (local_member.site_id IS NULL OR local_member.site_id = local_site.id))
                       OR (local_role.code = 'Operador' AND local_member.site_id = local_site.id)))
             )
         )
       ) AND candidate.id IN (${ids.map(() => '?').join(',')})`, [membership.institution_id, siteFilter, siteFilter, membership.institution_id, ...ids]);
    for (const row of rows) visible.add(row.incidentId);
  }
  return visible;
}
