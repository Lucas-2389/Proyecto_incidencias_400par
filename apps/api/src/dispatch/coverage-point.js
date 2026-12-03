// ST_Intersects intentionally includes points on a coverage boundary. Use this
// same predicate for routing, suggestions and authorization; it does not make
// inactive sites or zones eligible.
const COVERAGE_POINT_INTERSECTION = 'ST_Intersects(z.area, l.location_point)';

module.exports = { COVERAGE_POINT_INTERSECTION };
