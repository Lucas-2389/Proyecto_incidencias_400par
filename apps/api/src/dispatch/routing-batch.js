const { routingAssessment } = require('./suggestions');

// No cache survives the request. Each batch is bounded by the existing page size.
async function assessRoutingBatch(pool, ids) {
  const result = new Map();
  if (!ids.length) return result;
  const placeholders = ids.map(() => '?').join(',');
  const [rows] = await pool.execute(`SELECT i.id, l.incident_id AS locationId, l.district_id AS districtId, CONCAT(ST_SRID(l.location_point), ':', HEX(ST_AsWKB(l.location_point))) AS pointKey,
    r.id AS ruleId, r.institution_type AS institutionType
    FROM incidents i LEFT JOIN incident_locations l ON l.incident_id=i.id
    LEFT JOIN routing_rules r ON r.category_id=i.category_id AND r.active=TRUE
      AND (r.subcategory_id IS NULL OR r.subcategory_id=i.subcategory_id)
    WHERE i.id IN (${placeholders})
    ORDER BY i.id, (r.subcategory_id IS NOT NULL) DESC, r.priority ASC, r.id ASC`, ids);
  const [coverage] = await pool.execute(`SELECT points.pointKey, inst.type AS institutionType,
    MAX(inst.active=TRUE AND s.active=TRUE) AS hasCoveredSite,
    MAX(inst.active=TRUE AND s.active=TRUE AND authorized.siteId IS NOT NULL) AS hasAuthorizedPersonnel,
    MAX(inst.active=FALSE OR s.active=FALSE) AS hasInactiveCandidate
    FROM (SELECT CONCAT(ST_SRID(location_point), ':', HEX(ST_AsWKB(location_point))) AS pointKey, ST_SRID(location_point) AS srid, MIN(incident_id) AS representative
      FROM incident_locations WHERE incident_id IN (${placeholders}) GROUP BY CONCAT(ST_SRID(location_point), ':', HEX(ST_AsWKB(location_point))), ST_SRID(location_point)) points
    STRAIGHT_JOIN incident_locations l ON l.incident_id=points.representative
    STRAIGHT_JOIN site_coverage_zones z ON z.active=TRUE AND ST_Intersects(z.area,l.location_point)
    JOIN sites s ON s.id=z.site_id JOIN institutions inst ON inst.id=s.institution_id
    LEFT JOIN (
      SELECT DISTINCT target.id AS siteId FROM sites target
      JOIN institution_memberships m ON m.institution_id=target.institution_id AND m.active=TRUE
      JOIN roles role ON role.id=m.role_id JOIN users u ON u.id=m.user_id AND u.status='active'
      WHERE (role.code='AdministradorInstitucional' AND (m.site_id IS NULL OR m.site_id=target.id))
        OR (role.code='Operador' AND m.site_id=target.id)
    ) authorized ON authorized.siteId=s.id
    GROUP BY points.pointKey,points.srid,inst.type`, ids);
  const [referrals] = await pool.execute(`SELECT incident_id AS incidentId,institution_type AS institutionType,status FROM incident_referrals WHERE incident_id IN (${placeholders})`,ids);
  const districts=[...new Set(rows.map(row=>row.districtId).filter(Boolean))];
  const centers= districts.length ? (await pool.execute(`SELECT DISTINCT rc.district_id AS districtId,i.type AS institutionType FROM referral_centers rc
    JOIN institutions i ON i.id=rc.institution_id AND i.active=TRUE JOIN sites s ON s.id=rc.site_id AND s.active=TRUE
    WHERE rc.active=TRUE AND rc.is_primary=TRUE AND rc.district_id IN (${districts.map(()=>'?').join(',')})`,districts))[0] : [];
  for (const row of rows) {
    let entry=result.get(row.id);
    if (!entry) { entry={locationId:row.locationId,districtId:row.districtId,rules:[],targets:[]};result.set(row.id,entry); }
    if (!row.ruleId || entry.rules.some(rule=>rule.institutionType===row.institutionType)) continue;
    entry.rules.push({institutionType:row.institutionType});
    const covered=coverage.find(item=>item.pointKey===row.pointKey && item.institutionType===row.institutionType) || {};
    entry.targets.push({...covered,institutionType:row.institutionType,
      referralStatus:row.districtId ? referrals.find(item=>item.incidentId===row.id && item.institutionType===row.institutionType)?.status : null,
      hasReferralCenter:row.districtId && centers.some(item=>item.districtId===row.districtId && item.institutionType===row.institutionType)});
  }
  for (const [id,entry] of result) result.set(id,entry.locationId ? routingAssessment(entry.rules,entry.targets) : {status:'unrouted',exception:true,reason:'missing_location',targets:[]});
  return result;
}
module.exports={assessRoutingBatch};
