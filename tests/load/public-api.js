// Carga sobre los endpoints públicos que consume la app ciudadana (sin autenticación).
// Uso: k6 run -e PROFILE=load tests/load/public-api.js
import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { API, BASE_URL, perEndpoint, stages, thresholds } from './lib/config.js';
import { summaryFor } from './lib/summary.js';

export const options = {
  stages: stages(2),
  thresholds: {
    ...thresholds,
    ...perEndpoint(['health', 'public_directory', 'public_alerts', 'districts']),
    'http_req_duration{endpoint:public_incidents}': ['p(95)<1000'],
  },
};

const ok = response => check(response, { 'estado 200': r => r.status === 200 });

export default function () {
  group('salud', () => {
    ok(http.get(`${BASE_URL}/api/health`, { tags: { endpoint: 'health' } }));
  });
  group('app ciudadana', () => {
    ok(http.get(`${API}/public/directory`, { tags: { endpoint: 'public_directory' } }));
    ok(http.get(`${API}/public/alerts`, { tags: { endpoint: 'public_alerts' } }));
    ok(http.get(`${API}/territory/districts`, { tags: { endpoint: 'districts' } }));
    ok(http.get(`${API}/public/incidents`, { tags: { endpoint: 'public_incidents' } }));
  });
  sleep(1);
}

export const handleSummary = summaryFor('public-api');
