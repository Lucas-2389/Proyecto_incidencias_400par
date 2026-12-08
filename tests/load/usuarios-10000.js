// Escenario de 10 000 usuarios de la app ciudadana durante una emergencia.
//
// Supuesto (documentado en tests/load/README.md): de 10 000 usuarios registrados, en el momento de mayor
// uso está activo alrededor del 10 %. Cada usuario virtual de k6 representa a una persona que abre la app,
// mira contactos, alertas y el mapa, y espera entre 5 y 15 segundos antes de volver a consultar
// (como una persona real). Por eso PICO = 1 000 usuarios virtuales simultáneos equivale a 10 000 usuarios.
//
// Uso (PowerShell, desde la raíz del repositorio):
//   k6 run tests/load/usuarios-10000.js                                  (local)
//   k6 run -e BASE_URL=https://gestionincidencias.cfd tests/load/usuarios-10000.js   (despliegue propio)
//   k6 run -e PICO=200 -e MINUTOS=1 tests/load/usuarios-10000.js         (ensayo corto)
import { comprobarApi, personaCiudadana, umbralesCiudadanos } from './lib/ciudadano.js';
import { summaryFor } from './lib/summary.js';

const PICO = Number(__ENV.PICO || 1000);
const MINUTOS = Number(__ENV.MINUTOS || 5);
const USUARIOS_REPRESENTADOS = Number(__ENV.USUARIOS || 10000);

export const options = {
  scenarios: {
    emergencia: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        { duration: '1m', target: Math.round(PICO * 0.25) },
        { duration: '2m', target: PICO },
        { duration: `${MINUTOS}m`, target: PICO },
        { duration: '1m', target: 0 },
      ],
      gracefulRampDown: '30s',
    },
  },
  thresholds: umbralesCiudadanos,
  tags: { escenario: `usuarios-${USUARIOS_REPRESENTADOS}` },
};

export function setup() {
  comprobarApi(`Simulando ${USUARIOS_REPRESENTADOS} usuarios con ${PICO} usuarios virtuales simultáneos`);
}

export default personaCiudadana;

export const handleSummary = summaryFor('usuarios-10000', `pico-${PICO}`);
