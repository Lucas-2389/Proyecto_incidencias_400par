// Escenario de atributo de calidad «rendimiento y escalabilidad»: subir progresivamente hasta
// 2 000 usuarios virtuales concurrentes (requisito de la consigna) para ver en qué escalón cambia la latencia.
//
// Escalones: 250 → 500 → 1 000 → 1 500 → 2 000 usuarios virtuales; en cada uno sube en 1 minuto y se
// mantiene ESCALON minutos (2 por defecto). Mismo comportamiento ciudadano que el escenario de 10 000 usuarios.
//
// Uso (PowerShell, desde la raíz del repositorio):
//   k6 run tests/load/progresivo-2000.js
//   k6 run -e BASE_URL=https://gestionincidencias.cfd tests/load/progresivo-2000.js
//   k6 run -e MAXIMO=400 -e ESCALON=0.5 tests/load/progresivo-2000.js   (ensayo corto)
import { comprobarApi, personaCiudadana, umbralesCiudadanos } from './lib/ciudadano.js';
import { summaryFor } from './lib/summary.js';

const MAXIMO = Number(__ENV.MAXIMO || 2000);
const ESCALON = Number(__ENV.ESCALON || 2);
const escalones = [0.125, 0.25, 0.5, 0.75, 1].map((parte) => Math.max(1, Math.round(MAXIMO * parte)));

export const options = {
  scenarios: {
    progresivo: {
      executor: 'ramping-vus',
      startVUs: 0,
      stages: [
        ...escalones.flatMap((target) => [
          { duration: '1m', target },
          { duration: `${Math.round(ESCALON * 60)}s`, target },
        ]),
        { duration: '1m', target: 0 },
      ],
      gracefulRampDown: '30s',
    },
  },
  thresholds: umbralesCiudadanos,
  tags: { escenario: `progresivo-${MAXIMO}` },
};

export function setup() {
  comprobarApi(`Subiendo por escalones ${escalones.join(' → ')} usuarios virtuales`);
}

export default personaCiudadana;

export const handleSummary = summaryFor('progresivo-2000', `hasta-${MAXIMO}`);
