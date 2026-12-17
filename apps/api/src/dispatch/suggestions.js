const express = require('express');
const { HttpError } = require('../http/errors');
const { requireAuthentication, requireRoles, requireIncidentScope, hasInstitutionScope } = require('../auth/authorization');
const { COVERAGE_POINT_INTERSECTION } = require('./coverage-point');

async function applicableRules(pool, categoryId, subcategoryId) {
  const [rules] = await pool.execute(
    `SELECT id, institution_type AS institutionType, subcategory_id AS subcategoryId,
     priority, reason FROM routing_rules
     WHERE category_id = ? AND active = TRUE AND (subcategory_id IS NULL OR subcategory_id = ?)
     ORDER BY (subcategory_id IS NOT NULL) DESC, priority ASC, id ASC`,
    [categoryId, subcategoryId],
  );
  const byType = new Map();
  for (const rule of rules) if (!byType.has(rule.institutionType)) byType.set(rule.institutionType, rule);
  return [...byType.values()];
}

function routingAssessment(rules, targets) {
  if (!rules.length) return { status: 'no_rule', exception: true, reason: 'no_active_rule', targets: [] };
  const assessed = rules.map((rule) => {
    const result = targets.find((item) => item.institutionType === rule.institutionType) ?? {};
    const reason = result.hasAuthorizedPersonnel ? null
      : result.referralStatus === 'pending_center' ? 'central_pending'
        : result.referralStatus === 'sent' ? 'central_sent'
          : result.referralStatus === 'accepted' ? null
            : result.referralStatus === 'rejected' ? 'central_rejected'
              : result.hasReferralCenter ? 'central_available'
      : result.hasCoveredSite ? 'no_authorized_personnel'
        : result.hasInactiveCandidate ? 'inactive_site' : 'no_coverage';
    const status = result.hasAuthorizedPersonnel ? 'eligible'
      : result.referralStatus === 'pending_center' ? 'central_pending'
        : result.referralStatus === 'sent' ? 'sent'
          : result.referralStatus === 'accepted' ? 'referred'
            : result.referralStatus === 'rejected' ? 'rejected'
              : result.hasReferralCenter ? 'central_available' : 'unavailable';
    return { institutionType: rule.institutionType, status, reason };
  });
  const eligible = assessed.filter((item) => ['eligible', 'central_pending', 'sent', 'referred'].includes(item.status)).length;
  const missing = assessed.filter((item) => !['eligible', 'central_pending', 'sent', 'referred'].includes(item.status));
  const missingReasons = [...new Set(missing.map((item) => item.reason))];
  const pendingReferral = assessed.some((item) => ['central_pending', 'sent'].includes(item.status));
  const reason = pendingReferral ? 'central_pending' : eligible ? null : missingReasons.length === 1 ? missingReasons[0] : 'no_eligible_recipient';
  return {
    status: pendingReferral ? 'pending_referral' : eligible === 0 ? 'unrouted' : missing.length ? 'partial' : 'covered',
    exception: eligible === 0,
    reason,
    targets: assessed,
  };
}

async function assessIncidentRouting(pool, incidentId) {
  const [rows] = await pool.execute(
    `SELECT i.category_id AS categoryId, i.subcategory_id AS subcategoryId, l.incident_id AS locationId,
       l.district_id AS districtId,
       r.id AS ruleId, r.institution_type AS institutionType, r.subcategory_id AS ruleSubcategoryId,
       r.priority, r.reason AS ruleReason,
       EXISTS (SELECT 1 FROM institutions targetInst
         JOIN sites targetSite ON targetSite.institution_id = targetInst.id AND targetSite.active = TRUE
         JOIN site_coverage_zones z ON z.site_id = targetSite.id AND z.active = TRUE
         WHERE targetInst.type = r.institution_type AND targetInst.active = TRUE
           AND ${COVERAGE_POINT_INTERSECTION}) AS hasCoveredSite,
       EXISTS (SELECT 1 FROM institutions targetInst
         JOIN sites targetSite ON targetSite.institution_id = targetInst.id AND targetSite.active = TRUE
         JOIN site_coverage_zones z ON z.site_id = targetSite.id AND z.active = TRUE
         WHERE targetInst.type = r.institution_type AND targetInst.active = TRUE
           AND ${COVERAGE_POINT_INTERSECTION}
           AND EXISTS (SELECT 1 FROM institution_memberships m
             JOIN roles membership_role ON membership_role.id = m.role_id
             JOIN users u ON u.id = m.user_id AND u.status = 'active'
             WHERE m.institution_id = targetInst.id AND m.active = TRUE
               AND ((membership_role.code = 'AdministradorInstitucional' AND (m.site_id IS NULL OR m.site_id = targetSite.id))
                 OR (membership_role.code = 'Operador' AND m.site_id = targetSite.id)))) AS hasAuthorizedPersonnel,
       EXISTS (SELECT 1 FROM institutions targetInst JOIN sites targetSite ON targetSite.institution_id = targetInst.id
         JOIN site_coverage_zones z ON z.site_id = targetSite.id AND z.active = TRUE
         WHERE targetInst.type = r.institution_type AND (targetInst.active = FALSE OR targetSite.active = FALSE)
           AND ${COVERAGE_POINT_INTERSECTION}) AS hasInactiveCandidate
     FROM incidents i LEFT JOIN incident_locations l ON l.incident_id = i.id
     LEFT JOIN routing_rules r ON r.category_id = i.category_id AND r.active = TRUE
       AND (r.subcategory_id IS NULL OR r.subcategory_id = i.subcategory_id)
     WHERE i.id = ?
     ORDER BY (r.subcategory_id IS NOT NULL) DESC, r.priority ASC, r.id ASC`, [incidentId],
  );
  if (!rows.length) throw new HttpError(404, 'NOT_FOUND', 'Reporte no encontrado');
  if (!rows[0].locationId) return { status: 'unrouted', exception: true, reason: 'missing_location', targets: [] };
  const rules = [];
  const targets = [];
  const assessedTypes = new Set();
  for (const row of rows) {
    if (!row.ruleId || assessedTypes.has(row.institutionType)) continue;
    assessedTypes.add(row.institutionType);
    rules.push({ institutionType: row.institutionType });
    targets.push({ institutionType: row.institutionType, hasCoveredSite: row.hasCoveredSite,
      hasAuthorizedPersonnel: row.hasAuthorizedPersonnel, hasInactiveCandidate: row.hasInactiveCandidate });
  }
  if (rows[0].districtId && targets.length) {
    const [referrals] = await pool.execute(
      `SELECT ir.institution_type AS institutionType, ir.status FROM incident_referrals ir
       WHERE ir.incident_id = ?`, [incidentId],
    );
    const [centers] = await pool.execute(
      `SELECT DISTINCT i.type AS institutionType FROM referral_centers rc
       JOIN institutions i ON i.id = rc.institution_id AND i.active = TRUE
       JOIN sites s ON s.id = rc.site_id AND s.active = TRUE
       WHERE rc.district_id = ? AND rc.active = TRUE AND rc.is_primary = TRUE`, [rows[0].districtId],
    );
    for (const target of targets) {
      target.referralStatus = referrals.find((item) => item.institutionType === target.institutionType)?.status ?? null;
      target.hasReferralCenter = centers.some((item) => item.institutionType === target.institutionType);
    }
  }
  return routingAssessment(rules, targets);
}

async function suggestSites(pool, incidentId, auth) {
  const [[incident]] = await pool.execute(
    'SELECT id, category_id AS categoryId, subcategory_id AS subcategoryId FROM incidents WHERE id = ?', [incidentId],
  );
  if (!incident) throw new HttpError(404, 'NOT_FOUND', 'Reporte no encontrado');
  const rules = await applicableRules(pool, incident.categoryId, incident.subcategoryId);
  const suggestions = [];
  for (const rule of rules) {
    const [sites] = await pool.execute(
      `SELECT DISTINCT s.id AS siteId, s.name AS siteName, i.id AS institutionId,
       i.name AS institutionName, i.type AS institutionType
       FROM sites s JOIN institutions i ON i.id = s.institution_id AND i.active = TRUE
       JOIN site_coverage_zones z ON z.site_id = s.id AND z.active = TRUE
       JOIN incident_locations l ON l.incident_id = ?
       WHERE s.active = TRUE AND i.type = ? AND ${COVERAGE_POINT_INTERSECTION}
       ORDER BY s.name`, [incidentId, rule.institutionType],
    );
    for (const site of sites) {
      if (!hasInstitutionScope(auth, site.institutionId, site.siteId)) continue;
      suggestions.push({ ...site, ruleId: rule.id, priority: rule.priority, reason: rule.reason });
    }
  }
  const result = { incidentId, suggestions, exception: suggestions.length === 0 };
  if (auth.roles.has('SuperAdministrador')) result.routing = await assessIncidentRouting(pool, incidentId);
  return result;
}

function createSuggestionsRouter(pool, authConfig) {
  const router = express.Router();
  router.get('/:id/suggestions', requireAuthentication(pool, authConfig),
    requireRoles('SuperAdministrador', 'AdministradorInstitucional', 'Operador'),
    requireIncidentScope(pool), async (req, res) => {
      res.json(await suggestSites(pool, req.params.id, req.auth));
    });
  return router;
}

module.exports = { applicableRules, routingAssessment, assessIncidentRouting, suggestSites, createSuggestionsRouter };
