const express = require('express');
const { randomUUID } = require('node:crypto');
const { HttpError } = require('../http/errors');
const { requireAuthentication, requireRoles, requireIncidentScope } = require('../auth/authorization');
const { requireObject, requireText, requireInteger } = require('../http/validation');
const { writeAudit } = require('../audit/write');
const { sendBestEffort } = require('../notifications/sender');
const { COVERAGE_POINT_INTERSECTION } = require('./coverage-point');

const institutionTypes = new Set(['municipalidad', 'pnp', 'samu', 'bomberos']);
const operationalRoles = ['AdministradorInstitucional', 'Operador'];

function actorCanUseSite(auth, institutionId, siteId) {
  return auth.memberships.some((membership) => membership.institution_id === institutionId
    && ((membership.role === 'AdministradorInstitucional' && (!membership.site_id || membership.site_id === siteId))
      || (membership.role === 'Operador' && membership.site_id === siteId)));
}

function referralPayload(row) {
  return { id: row.id, incidentId: row.incidentId, reference: row.reference, institutionType: row.institutionType,
    status: row.status, centerId: row.centerId, centerSiteId: row.centerSiteId, centerSiteName: row.centerSiteName,
    institutionId: row.institutionId, destinationSiteId: row.destinationSiteId, destinationSiteName: row.destinationSiteName,
    districtId: row.districtId, districtName: row.districtName, forwardingReason: row.forwardingReason,
    decisionReason: row.decisionReason, createdAt: new Date(row.createdAt).toISOString(),
    updatedAt: new Date(row.updatedAt).toISOString() };
}

async function createReferralRequests(connection, incidentId, { actorUserId = null, institutionTypes: allowedTypes = null } = {}) {
  const [[incident]] = await connection.execute(
    `SELECT i.category_id AS categoryId, i.subcategory_id AS subcategoryId, l.district_id AS districtId,
       l.location_point AS locationPoint, i.reference
     FROM incidents i LEFT JOIN incident_locations l ON l.incident_id = i.id WHERE i.id = ?`, [incidentId],
  );
  if (!incident) throw new HttpError(404, 'NOT_FOUND', 'Reporte no encontrado');
  if (!incident.districtId || !incident.locationPoint) return [];
  const [rules] = await connection.execute(
    `SELECT r.institution_type AS institutionType FROM routing_rules r
     WHERE r.category_id = ? AND r.active = TRUE AND (r.subcategory_id IS NULL OR r.subcategory_id = ?)
     ORDER BY (r.subcategory_id IS NOT NULL) DESC, r.priority ASC, r.id ASC`,
    [incident.categoryId, incident.subcategoryId],
  );
  const seen = new Set();
  const created = [];
  for (const rule of rules) {
    const type = rule.institutionType;
    if (seen.has(type) || (allowedTypes && !allowedTypes.has(type))) continue;
    seen.add(type);
    const [[existingAssignment]] = await connection.execute(
      `SELECT ia.id FROM institution_assignments ia JOIN institutions i ON i.id = ia.institution_id
       WHERE ia.incident_id = ? AND i.type = ? LIMIT 1`, [incidentId, type],
    );
    if (existingAssignment) continue;
    const [[localRecipient]] = await connection.execute(
      `SELECT s.id FROM sites s JOIN institutions i ON i.id = s.institution_id AND i.active = TRUE AND i.type = ?
       JOIN site_coverage_zones z ON z.site_id = s.id AND z.active = TRUE
       JOIN incident_locations l ON l.incident_id = ?
       WHERE s.active = TRUE AND ${COVERAGE_POINT_INTERSECTION}
         AND EXISTS (SELECT 1 FROM institution_memberships m JOIN roles r ON r.id = m.role_id
           JOIN users u ON u.id = m.user_id AND u.status = 'active'
           WHERE m.institution_id = i.id AND m.active = TRUE
             AND ((r.code = 'AdministradorInstitucional' AND (m.site_id IS NULL OR m.site_id = s.id))
               OR (r.code = 'Operador' AND m.site_id = s.id))) LIMIT 1`, [type, incidentId],
    );
    if (localRecipient) continue;
    const [[center]] = await connection.execute(
      `SELECT rc.id, rc.site_id AS siteId, rc.institution_id AS institutionId, rc.district_id AS districtId
       FROM referral_centers rc JOIN sites s ON s.id = rc.site_id AND s.active = TRUE
       JOIN institutions i ON i.id = rc.institution_id AND i.active = TRUE AND i.type = ?
       JOIN district_boundaries b ON b.district_id = rc.district_id
       JOIN incident_locations l ON l.incident_id = ?
       WHERE rc.active = TRUE AND rc.is_primary = TRUE AND rc.district_id = ?
         AND ST_Contains(b.area, l.location_point)
       ORDER BY rc.id LIMIT 1`, [type, incidentId, incident.districtId],
    );
    if (!center) continue;
    const id = randomUUID();
    try {
      await connection.execute(
        `INSERT INTO incident_referrals (id, incident_id, institution_type, referral_center_id)
         VALUES (?, ?, ?, ?)`, [id, incidentId, type, center.id],
      );
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') continue;
      throw error;
    }
    await connection.execute(
      `INSERT INTO incident_referral_history (referral_id, actor_user_id, event_type, new_status)
       VALUES (?, ?, 'created', 'pending_center')`, [id, actorUserId],
    );
    await connection.execute(
      `INSERT INTO incident_history (incident_id, actor_user_id, event_type, new_value, note)
       VALUES (?, ?, 'referral.created', ?, 'Pendiente de revisión por central de derivación')`,
      [incidentId, actorUserId, type],
    );
    await connection.execute(
      `INSERT INTO audit_logs (actor_user_id, institution_id, site_id, action, entity_type, entity_id, after_data)
       VALUES (?, ?, ?, 'referral.created', 'incident_referral', ?, ?)`,
      [actorUserId, center.institutionId, center.siteId, id, JSON.stringify({ incidentId, institutionType: type, status: 'pending_center' })],
    );
    const [recipients] = await connection.execute(
      `SELECT DISTINCT u.id AS userId FROM institution_memberships m JOIN roles r ON r.id = m.role_id
       JOIN users u ON u.id = m.user_id AND u.status = 'active'
       WHERE m.institution_id = ? AND m.active = TRUE
         AND ((r.code = 'AdministradorInstitucional' AND (m.site_id IS NULL OR m.site_id = ?))
           OR (r.code = 'Operador' AND m.site_id = ?))`, [center.institutionId, center.siteId, center.siteId],
    );
    for (const recipient of recipients) {
      const notificationId = randomUUID();
      await connection.execute(
        `INSERT INTO notifications (id, user_id, incident_id, type, title, message)
         VALUES (?, ?, ?, 'incident_referral', 'Reporte pendiente de derivación', ?)`,
        [notificationId, recipient.userId, incidentId, `El reporte ${incident.reference} requiere revisión de la central.`],
      );
      created.push({ id, userId: recipient.userId, incidentId, type: 'incident_referral',
        title: 'Reporte pendiente de derivación', message: `El reporte ${incident.reference} requiere revisión de la central.` });
    }
    if (!recipients.length) created.push({ id, userId: null, incidentId, type, centerId: center.id });
  }
  return created;
}

async function centerRows(pool, districtId = null) {
  const [rows] = await pool.execute(
    `SELECT rc.id, rc.site_id AS siteId, rc.institution_id AS institutionId, i.name AS institutionName,
       i.type AS institutionType, s.name AS siteName, rc.district_id AS districtId, d.name AS districtName,
       rc.active, rc.is_primary AS isPrimary, rc.created_at AS createdAt, rc.updated_at AS updatedAt
     FROM referral_centers rc JOIN institutions i ON i.id = rc.institution_id
     JOIN sites s ON s.id = rc.site_id JOIN districts d ON d.id = rc.district_id
     WHERE (? IS NULL OR rc.district_id = ?) ORDER BY i.type, d.name, rc.is_primary DESC, s.name`, [districtId, districtId],
  );
  return rows.map((row) => ({ ...row, active: Boolean(row.active), isPrimary: Boolean(row.isPrimary),
    createdAt: new Date(row.createdAt).toISOString(), updatedAt: new Date(row.updatedAt).toISOString() }));
}

async function saveCenter(pool, req, body, centerId = null) {
  const auth = req.auth;
  const isUpdate = Boolean(centerId);
  const input = requireObject(body);
  const siteId = centerId ? null : requireText(input.siteId, 'siteId', { max: 36 });
  const districtId = requireInteger(input.districtId, 'districtId', { min: 1 });
  const active = input.active === undefined ? true : input.active;
  const isPrimary = input.isPrimary === undefined ? false : input.isPrimary;
  if (typeof active !== 'boolean' || typeof isPrimary !== 'boolean') throw new HttpError(422, 'VALIDATION_ERROR', 'Estado de central inválido');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    let site;
    if (centerId) {
      const [[current]] = await connection.execute(
        `SELECT id, site_id AS siteId, institution_id AS institutionId, district_id AS districtId,
           active, is_primary AS isPrimary FROM referral_centers WHERE id = ? FOR UPDATE`, [centerId],
      );
      if (!current) throw new HttpError(404, 'NOT_FOUND', 'Central de derivación no encontrada');
      site = { id: current.siteId, institutionId: current.institutionId };
      const [[district]] = await connection.execute('SELECT id FROM districts WHERE id = ?', [districtId]);
      if (!district) throw new HttpError(422, 'VALIDATION_ERROR', 'Distrito no encontrado');
      if (Number(current.districtId) !== districtId) {
        const [[pending]] = await connection.execute(
          `SELECT id FROM incident_referrals WHERE referral_center_id = ? AND status IN ('pending_center', 'sent') LIMIT 1`, [centerId],
        );
        if (pending) throw new HttpError(409, 'CONFLICT', 'Resuelve las derivaciones pendientes antes de cambiar el territorio de la central');
      }
      const [[siteState]] = await connection.execute('SELECT active FROM sites WHERE id = ? FOR UPDATE', [site.id]);
      if (!active && current.active) {
        const [[pending]] = await connection.execute(
          `SELECT id FROM incident_referrals WHERE referral_center_id = ? AND status IN ('pending_center', 'sent') LIMIT 1`, [centerId],
        );
        if (pending) throw new HttpError(409, 'CONFLICT', 'Resuelve las derivaciones pendientes antes de desactivar esta central');
      }
      if (!siteState?.active && active) throw new HttpError(409, 'CONFLICT', 'Activa la sede antes de habilitarla como central');
      await connection.execute('SELECT id FROM institutions WHERE id = ? FOR UPDATE', [site.institutionId]);
      if (active && isPrimary) {
        const [[conflict]] = await connection.execute(
          `SELECT id FROM referral_centers WHERE institution_id = ? AND district_id = ? AND active = TRUE AND is_primary = TRUE AND id <> ? LIMIT 1`,
          [site.institutionId, districtId, centerId],
        );
        if (conflict) throw new HttpError(409, 'CONFLICT', 'Ya existe una central principal activa para esta institución y distrito');
      }
      await connection.execute(
        `UPDATE referral_centers SET district_id = ?, active = ?, is_primary = ?, updated_by_user_id = ? WHERE id = ?`,
        [districtId, active, isPrimary, auth.user.id, centerId],
      );
    } else {
      const [[siteRow]] = await connection.execute(
        `SELECT s.id, s.institution_id AS institutionId, s.active AS siteActive, i.type AS institutionType,
           i.active AS institutionActive FROM sites s JOIN institutions i ON i.id = s.institution_id WHERE s.id = ? FOR UPDATE`, [siteId],
      );
      if (!siteRow || !siteRow.siteActive || !siteRow.institutionActive || !institutionTypes.has(siteRow.institutionType)) {
        throw new HttpError(422, 'VALIDATION_ERROR', 'La central requiere una sede activa de Municipalidad, PNP, SAMU o Bomberos');
      }
      site = siteRow;
      const [[district]] = await connection.execute('SELECT id FROM districts WHERE id = ?', [districtId]);
      if (!district) throw new HttpError(422, 'VALIDATION_ERROR', 'Distrito no encontrado');
      await connection.execute('SELECT id FROM institutions WHERE id = ? FOR UPDATE', [site.institutionId]);
      const [[existing]] = await connection.execute(
        'SELECT id FROM referral_centers WHERE site_id = ? AND district_id = ? FOR UPDATE', [site.id, districtId],
      );
      if (existing) throw new HttpError(409, 'CONFLICT', 'Esta sede ya está configurada para ese distrito');
      if (active && isPrimary) {
        const [[conflict]] = await connection.execute(
          `SELECT id FROM referral_centers WHERE institution_id = ? AND district_id = ? AND active = TRUE AND is_primary = TRUE LIMIT 1`,
          [site.institutionId, districtId],
        );
        if (conflict) throw new HttpError(409, 'CONFLICT', 'Ya existe una central principal activa para esta institución y distrito');
      }
      const id = randomUUID();
      await connection.execute(
        `INSERT INTO referral_centers (id, site_id, institution_id, district_id, active, is_primary, created_by_user_id, updated_by_user_id)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`, [id, site.id, site.institutionId, districtId, active, isPrimary, auth.user.id, auth.user.id],
      );
      centerId = id;
    }
    const [[district]] = await connection.execute('SELECT name FROM districts WHERE id = ?', [districtId]);
    const [[saved]] = await connection.execute(
      `SELECT rc.id, rc.site_id AS siteId, rc.institution_id AS institutionId, rc.district_id AS districtId,
       rc.active, rc.is_primary AS isPrimary, i.type AS institutionType, i.name AS institutionName, s.name AS siteName,
       ? AS districtName FROM referral_centers rc JOIN institutions i ON i.id = rc.institution_id
       JOIN sites s ON s.id = rc.site_id WHERE rc.id = ?`, [district.name, centerId],
    );
    await writeAudit(connection, req, 'referral_center', isUpdate ? 'referral_center.update' : 'referral_center.create',
      { ...saved, isPrimary: Boolean(saved.isPrimary), active: Boolean(saved.active) });
    await connection.commit();
    return { ...saved, active: Boolean(saved.active), isPrimary: Boolean(saved.isPrimary) };
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'CONFLICT', 'La central ya está configurada para ese distrito');
    throw error;
  } finally { connection.release(); }
}

async function listIncidentReferrals(pool, incidentId) {
  const [rows] = await pool.execute(
    `SELECT ir.id, ir.incident_id AS incidentId, i.reference, ir.institution_type AS institutionType,
       ir.status, ir.referral_center_id AS centerId, c.site_id AS centerSiteId, cs.name AS centerSiteName,
       c.institution_id AS institutionId, ir.destination_site_id AS destinationSiteId, ds.name AS destinationSiteName,
       c.district_id AS districtId, d.name AS districtName, ir.forwarding_reason AS forwardingReason,
       ir.decision_reason AS decisionReason, ir.created_at AS createdAt, ir.updated_at AS updatedAt
     FROM incident_referrals ir JOIN incidents i ON i.id = ir.incident_id
     JOIN referral_centers c ON c.id = ir.referral_center_id JOIN sites cs ON cs.id = c.site_id
     JOIN districts d ON d.id = c.district_id LEFT JOIN sites ds ON ds.id = ir.destination_site_id
     WHERE ir.incident_id = ? ORDER BY ir.created_at, ir.id`, [incidentId],
  );
  const results = [];
  for (const row of rows) {
    const [history] = await pool.execute(
      `SELECT h.event_type AS eventType, h.previous_status AS previousStatus, h.new_status AS newStatus,
       h.destination_site_id AS destinationSiteId, s.name AS destinationSiteName, h.reason,
       h.created_at AS createdAt, u.name AS actorName FROM incident_referral_history h
       LEFT JOIN sites s ON s.id = h.destination_site_id LEFT JOIN users u ON u.id = h.actor_user_id
       WHERE h.referral_id = ? ORDER BY h.id`, [row.id],
    );
    results.push({ ...referralPayload(row), history: history.map((entry) => ({ ...entry, createdAt: new Date(entry.createdAt).toISOString() })) });
  }
  return results;
}

async function forwardReferral(pool, incidentId, referralId, auth, body, correlationId) {
  const input = requireObject(body);
  const destinationSiteId = requireText(input.destinationSiteId, 'destinationSiteId', { max: 36 });
  const reason = requireText(input.reason, 'reason', { max: 1000 });
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[row]] = await connection.execute(
      `SELECT ir.id, ir.status, ir.institution_type AS institutionType, ir.incident_id AS incidentId,
       ir.referral_center_id AS centerId, rc.site_id AS centerSiteId, rc.institution_id AS institutionId,
       rc.district_id AS districtId, i.status AS incidentStatus
       FROM incident_referrals ir JOIN referral_centers rc ON rc.id = ir.referral_center_id
       JOIN incidents i ON i.id = ir.incident_id WHERE ir.id = ? AND ir.incident_id = ? FOR UPDATE`, [referralId, incidentId],
    );
    if (!row) throw new HttpError(404, 'NOT_FOUND', 'Derivación no encontrada');
    if (!actorCanUseSite(auth, row.institutionId, row.centerSiteId)) throw new HttpError(403, 'FORBIDDEN', 'Acceso no permitido a la central');
    if (row.status !== 'pending_center') throw new HttpError(409, 'CONFLICT', 'La derivación ya fue atendida por la central');
    if (['resolved', 'closed'].includes(row.incidentStatus)) throw new HttpError(409, 'CONFLICT', 'No se puede derivar un reporte finalizado');
    const [[destination]] = await connection.execute(
      `SELECT s.id, s.name, s.institution_id AS institutionId FROM sites s
       JOIN institutions i ON i.id = s.institution_id AND i.active = TRUE AND i.type = ?
       WHERE s.id = ? AND s.institution_id = ? AND s.district_id = ? AND s.active = TRUE`,
      [row.institutionType, destinationSiteId, row.institutionId, row.districtId],
    );
    if (!destination || destination.id === row.centerSiteId) throw new HttpError(422, 'VALIDATION_ERROR', 'Destino fuera del ámbito autorizado de la central');
    const [[staff]] = await connection.execute(
      `SELECT m.id FROM institution_memberships m JOIN roles r ON r.id = m.role_id
       JOIN users u ON u.id = m.user_id AND u.status = 'active'
       WHERE m.institution_id = ? AND m.site_id = ? AND m.active = TRUE
         AND r.code IN ('AdministradorInstitucional', 'Operador') LIMIT 1`, [row.institutionId, destination.id],
    );
    if (!staff) throw new HttpError(409, 'CONFLICT', 'El destino no tiene personal institucional autorizado activo');
    await connection.execute(
      `UPDATE incident_referrals SET destination_site_id = ?, status = 'sent', forwarding_reason = ?,
       forwarded_by_user_id = ? WHERE id = ?`, [destination.id, reason, auth.user.id, referralId],
    );
    await connection.execute(
      `INSERT INTO incident_referral_history (referral_id, actor_user_id, event_type, previous_status, new_status, destination_site_id, reason)
       VALUES (?, ?, 'forwarded', 'pending_center', 'sent', ?, ?)`, [referralId, auth.user.id, destination.id, reason],
    );
    await connection.execute(
      `INSERT INTO audit_logs (actor_user_id, institution_id, site_id, district_id, correlation_id, action, entity_type, entity_id, after_data)
       VALUES (?, ?, ?, ?, ?, 'referral.forward', 'incident_referral', ?, ?)`,
      [auth.user.id, row.institutionId, row.centerSiteId, row.districtId, correlationId, referralId,
        JSON.stringify({ incidentId, destinationSiteId: destination.id, reason })],
    );
    const [recipients] = await connection.execute(
      `SELECT DISTINCT u.id AS userId FROM institution_memberships m JOIN roles r ON r.id = m.role_id
       JOIN users u ON u.id = m.user_id AND u.status = 'active'
       WHERE m.institution_id = ? AND m.site_id = ? AND m.active = TRUE AND r.code IN ('AdministradorInstitucional', 'Operador')`,
      [row.institutionId, destination.id],
    );
    for (const recipient of recipients) await connection.execute(
      `INSERT INTO notifications (id, user_id, incident_id, type, title, message)
       VALUES (?, ?, ?, 'incident_referral', 'Nueva derivación recibida', 'Una central derivó un reporte a esta sede.')`,
      [randomUUID(), recipient.userId, incidentId],
    );
    await connection.commit();
    return { id: referralId, incidentId, destinationSiteId: destination.id, status: 'sent', reason };
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}

async function decideReferral(pool, incidentId, referralId, auth, body, correlationId) {
  const input = requireObject(body);
  const decision = input.decision;
  if (!['accept', 'reject'].includes(decision)) throw new HttpError(422, 'VALIDATION_ERROR', 'Decisión inválida');
  const reason = input.reason == null ? null : requireText(input.reason, 'reason', { max: 1000 });
  if (decision === 'reject' && !reason) throw new HttpError(422, 'VALIDATION_ERROR', 'El rechazo requiere motivo');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[row]] = await connection.execute(
      `SELECT ir.id, ir.status, ir.institution_type AS institutionType, ir.incident_id AS incidentId,
       ir.referral_center_id AS centerId, ir.destination_site_id AS destinationSiteId,
       ir.forwarding_reason AS forwardingReason, rc.institution_id AS institutionId, rc.site_id AS centerSiteId,
       rc.district_id AS districtId, i.status AS incidentStatus
       FROM incident_referrals ir JOIN referral_centers rc ON rc.id = ir.referral_center_id
       JOIN incidents i ON i.id = ir.incident_id WHERE ir.id = ? AND ir.incident_id = ? FOR UPDATE`, [referralId, incidentId],
    );
    if (!row) throw new HttpError(404, 'NOT_FOUND', 'Derivación no encontrada');
    if (!row.destinationSiteId || !actorCanUseSite(auth, row.institutionId, row.destinationSiteId)) {
      throw new HttpError(403, 'FORBIDDEN', 'Acceso no permitido a la sede receptora');
    }
    if (row.status !== 'sent') throw new HttpError(409, 'CONFLICT', 'La derivación no está pendiente de respuesta');
    if (['resolved', 'closed'].includes(row.incidentStatus)) throw new HttpError(409, 'CONFLICT', 'No se puede resolver una derivación de un reporte finalizado');
    const nextStatus = decision === 'accept' ? 'accepted' : 'rejected';
    const assignmentId = null;
    await connection.execute(
      'UPDATE incident_referrals SET status = ?, decision_reason = ?, decided_by_user_id = ? WHERE id = ?',
      [nextStatus, reason, auth.user.id, referralId],
    );
    await connection.execute(
      `INSERT INTO incident_referral_history (referral_id, actor_user_id, event_type, previous_status, new_status, destination_site_id, reason)
       VALUES (?, ?, ?, 'sent', ?, ?, ?)`,
      [referralId, auth.user.id, decision === 'accept' ? 'accepted' : 'rejected', nextStatus, row.destinationSiteId, reason],
    );
    await connection.execute(
      `INSERT INTO incident_history (incident_id, actor_user_id, event_type, new_value, note)
       VALUES (?, ?, 'referral.decision', ?, ?)`,
      [incidentId, auth.user.id, nextStatus, reason],
    );
    await connection.execute(
      `INSERT INTO audit_logs (actor_user_id, institution_id, site_id, district_id, correlation_id, action, entity_type, entity_id, after_data)
       VALUES (?, ?, ?, ?, ?, ?, 'incident_referral', ?, ?)`,
      [auth.user.id, row.institutionId, row.destinationSiteId, row.districtId, correlationId,
        `referral.${decision}`, referralId, JSON.stringify({ incidentId, decision, reason, assignmentId })],
    );
    await connection.commit();
    return { id: referralId, incidentId, status: nextStatus, assignmentId, reason };
  } catch (error) { await connection.rollback(); throw error; }
  finally { connection.release(); }
}

function createReferralAdminRouter(pool, authConfig) {
  const router = express.Router();
  router.use(requireAuthentication(pool, authConfig), requireRoles('SuperAdministrador'));
  router.get('/', async (req, res) => {
    const districtId = req.query.districtId === undefined ? null : requireInteger(Number(req.query.districtId), 'districtId', { min: 1 });
    res.json(await centerRows(pool, districtId));
  });
  router.post('/', async (req, res) => res.status(201).json(await saveCenter(pool, req, req.body, null)));
  router.patch('/:id', async (req, res) => res.json(await saveCenter(pool, req, req.body, req.params.id)));
  return router;
}

function createReferralOperationsRouter(pool, authConfig, notificationSender = null) {
  const router = express.Router();
  router.use(requireAuthentication(pool, authConfig), requireRoles('SuperAdministrador', ...operationalRoles));
  router.get('/:id/referrals', requireIncidentScope(pool), async (req, res) => {
    const referrals = await listIncidentReferrals(pool, req.params.id);
    const visible = req.auth.roles.has('SuperAdministrador') ? referrals : referrals.filter((item) =>
      actorCanUseSite(req.auth, item.institutionId, item.centerSiteId)
      || (item.destinationSiteId && actorCanUseSite(req.auth, item.institutionId, item.destinationSiteId)));
    for (const referral of visible) {
      if (!referral.destinationSiteId && referral.status === 'pending_center'
          && actorCanUseSite(req.auth, referral.institutionId, referral.centerSiteId)) {
        const [destinations] = await pool.execute(
          `SELECT s.id AS siteId, s.name AS siteName FROM sites s
           WHERE s.institution_id = ? AND s.district_id = ? AND s.active = TRUE AND s.id <> ?
             AND EXISTS (SELECT 1 FROM institution_memberships m JOIN roles r ON r.id = m.role_id
               JOIN users u ON u.id = m.user_id AND u.status = 'active'
               WHERE m.institution_id = s.institution_id AND m.site_id = s.id AND m.active = TRUE
                 AND r.code IN ('AdministradorInstitucional', 'Operador'))
           ORDER BY s.name`, [referral.institutionId, referral.districtId, referral.centerSiteId],
        );
        referral.destinationOptions = destinations;
      }
    }
    res.json(visible);
  });
  router.post('/:id/referrals/prepare', requireRoles(...operationalRoles), requireIncidentScope(pool), async (req, res) => {
    const allowedTypes = new Set();
    for (const membership of req.auth.memberships) {
      const [[institution]] = await pool.execute('SELECT type FROM institutions WHERE id = ? AND active = TRUE', [membership.institution_id]);
      if (institution && institutionTypes.has(institution.type)) allowedTypes.add(institution.type);
    }
    const connection = await pool.getConnection();
    let notifications;
    try {
      await connection.beginTransaction();
      notifications = await createReferralRequests(connection, req.params.id, { actorUserId: req.auth.user.id, institutionTypes: allowedTypes });
      await connection.commit();
    } catch (error) { await connection.rollback(); throw error; }
    finally { connection.release(); }
    await Promise.all(notifications.filter((item) => item.userId).map((item) => sendBestEffort(notificationSender, item)));
    res.status(notifications.some((item) => item.id) ? 201 : 200).json(await listIncidentReferrals(pool, req.params.id));
  });
  router.post('/:id/referrals/:referralId/forward', requireRoles(...operationalRoles), requireIncidentScope(pool), async (req, res) => {
    res.json(await forwardReferral(pool, req.params.id, req.params.referralId, req.auth, req.body, req.correlationId));
  });
  router.patch('/:id/referrals/:referralId/decision', requireRoles(...operationalRoles), requireIncidentScope(pool), async (req, res) => {
    res.json(await decideReferral(pool, req.params.id, req.params.referralId, req.auth, req.body, req.correlationId));
  });
  return router;
}

module.exports = { createReferralRequests, createReferralAdminRouter, createReferralOperationsRouter,
  centerRows, listIncidentReferrals, forwardReferral, decideReferral };
