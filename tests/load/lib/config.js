// Configuración compartida de las pruebas de carga k6.
// Por defecto el entorno local; BASE_URL permite medir un despliegue propio, nunca servicios de terceros.
export const BASE_URL = __ENV.BASE_URL || 'http://127.0.0.1:3000';
export const API = `${BASE_URL}/api/v1`;

// Perfiles: smoke (verificación rápida), load (carga esperada), stress (por encima de lo esperado).
const profiles = {
  smoke: [{ duration: '30s', target: 2 }],
  load: [
    { duration: '30s', target: 10 },
    { duration: '1m', target: 25 },
    { duration: '30s', target: 0 },
  ],
  stress: [
    { duration: '30s', target: 25 },
    { duration: '1m', target: 60 },
    { duration: '1m', target: 100 },
    { duration: '30s', target: 0 },
  ],
};

export const PROFILE = __ENV.PROFILE || 'load';

export function stages(scale = 1) {
  const selected = profiles[PROFILE];
  if (!selected) throw new Error(`Perfil desconocido: ${PROFILE}. Usa smoke, load o stress.`);
  return selected.map(stage => ({ ...stage, target: Math.max(1, Math.round(stage.target * scale)) }));
}

// Umbrales de aceptación del piloto (RNF de rendimiento).
export const thresholds = {
  http_req_failed: ['rate<0.01'],
  http_req_duration: ['p(95)<800', 'p(99)<1500'],
  checks: ['rate>0.99'],
};

// Un umbral por endpoint hace que k6 calcule su latencia por separado y aparezca en el resumen.
export function perEndpoint(names, limit = 'p(95)<800') {
  return Object.fromEntries(names.map(name => [`http_req_duration{endpoint:${name}}`, [limit]]));
}
