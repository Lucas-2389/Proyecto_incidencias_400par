// Carga sobre los endpoints del panel institucional (autenticados).
// El login tiene un límite de 5 intentos por ventana, así que se inicia sesión una sola vez en setup()
// y todos los usuarios virtuales reutilizan el token.
// Uso: k6 run -e PROFILE=load -e K6_EMAIL=superadmin@demo.invalid -e K6_PASSWORD=... tests/load/panel-api.js
import http from 'k6/http';
import { check, fail, group, sleep } from 'k6';
import { API, perEndpoint, stages, thresholds } from './lib/config.js';
import { summaryFor } from './lib/summary.js';

export const options = {
  stages: stages(1),
  thresholds: {
    ...thresholds,
    ...perEndpoint(['ops_stats', 'notifications', 'ops_map', 'ops_map_sites']),
    'http_req_duration{endpoint:ops_incidents}': ['p(95)<1200'],
  },
};

export function setup() {
  const email = __ENV.K6_EMAIL;
  const password = __ENV.K6_PASSWORD;
  if (!email || !password) fail('Define K6_EMAIL y K6_PASSWORD con una cuenta DEMO local.');
  const response = http.post(`${API}/auth/login`, JSON.stringify({ email, password }), {
    headers: { 'Content-Type': 'application/json' },
    tags: { endpoint: 'login' },
  });
  if (response.status !== 200) fail(`Login falló con estado ${response.status}`);
  return { token: response.json('accessToken') };
}

const ok = response => check(response, { 'estado 200': r => r.status === 200 });

export default function ({ token }) {
  const params = endpoint => ({ headers: { Authorization: `Bearer ${token}` }, tags: { endpoint } });
  // Mismo periodo que usa el panel por defecto: últimos siete días.
  const to = new Date();
  const range = `from=${new Date(to.getTime() - 7 * 86400000).toISOString()}&to=${to.toISOString()}`;
  group('bandeja y dashboard', () => {
    ok(http.get(`${API}/ops/incidents`, params('ops_incidents')));
    ok(http.get(`${API}/ops/stats?${range}`, params('ops_stats')));
    ok(http.get(`${API}/notifications/mine`, params('notifications')));
  });
  group('mapa operativo', () => {
    ok(http.get(`${API}/ops/map?${range}`, params('ops_map')));
    ok(http.get(`${API}/ops/map/sites`, params('ops_map_sites')));
  });
  sleep(1);
}

export const handleSummary = summaryFor('panel-api');
