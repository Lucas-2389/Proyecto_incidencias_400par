// Comportamiento de una persona que usa la app ciudadana durante una emergencia.
// Lo comparten los escenarios de 10 000 usuarios y el progresivo hasta 2 000 usuarios virtuales.
import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';
import { API, BASE_URL } from './config.js';

// Proporción de respuestas servidas desde la caché pública (cabecera X-Cache: HIT).
const cacheHits = new Rate('cache_publica_hit');
const tiempoApertura = new Trend('apertura_app_ms', true);

export const umbralesCiudadanos = {
  http_req_failed: ['rate<0.01'],
  http_req_duration: ['p(95)<800', 'p(99)<1500'],
  checks: ['rate>0.99'],
  'http_req_duration{endpoint:public_incidents}': ['p(95)<1000'],
};

function get(path, endpoint) {
  const response = http.get(`${API}${path}`, { tags: { endpoint } });
  check(response, { 'estado 200': r => r.status === 200 });
  const cache = response.headers['X-Cache'];
  if (cache) cacheHits.add(cache === 'HIT');
  return response;
}

export function comprobarApi(mensaje) {
  const health = http.get(`${BASE_URL}/api/health`);
  if (health.status !== 200) throw new Error(`La API no responde en ${BASE_URL} (estado ${health.status})`);
  console.log(`${mensaje} en ${BASE_URL}`);
}

// Solo lecturas: no crea reportes.
export function personaCiudadana() {
  group('abrir la app', () => {
    const inicio = Date.now();
    get('/public/directory', 'public_directory');
    get('/public/alerts', 'public_alerts');
    get('/territory/districts', 'districts');
    tiempoApertura.add(Date.now() - inicio);
  });
  sleep(2 + Math.random() * 3);
  group('mirar el mapa', () => {
    get('/public/sites', 'public_sites');
    get('/public/incidents', 'public_incidents');
  });
  sleep(3 + Math.random() * 10);
  // Una de cada cuatro personas abre el formulario de reporte y carga las categorías.
  if (Math.random() < 0.25) {
    group('preparar un reporte', () => { get('/catalog/categories', 'categories'); });
    sleep(5 + Math.random() * 10);
  }
}
