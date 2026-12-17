# Demostración del código en Visual Studio Code

Unos 3 minutos. Muestra en el editor que la teoría de las diapositivas existe en el código. Abre cada archivo con **Ctrl+P** (escribe el nombre) y salta a la línea con **Ctrl+G**. Sube el zoom con **Ctrl + +** para que se lea en el proyector.

| Paso | Archivo (Ctrl+P) y línea (Ctrl+G) | Qué señalar | Qué decir |
| --- | --- | --- | --- |
| 1 | Explorador (Ctrl+Shift+E): carpetas `apps/api`, `apps/admin`, `apps/mobile`, `packages/contracts`, `openspec`, `tests` | El monorepo | "Un repositorio con la API, el panel, la app, el contrato, las especificaciones y las pruebas." |
| 2 | `apps/api/src` (carpetas) | `auth`, `incidents`, `dispatch`, `territory`, `directory`… | "Monolito modular: una carpeta por dominio dentro de una sola API." |
| 3 | [apps/api/src/app.js:11](../../apps/api/src/app.js) | `createApp`; línea 19 monta `/api/v1`; línea 23 `mountFrontend` | "Aquí se compone la aplicación: rutas versionadas y el panel compilado servido por la misma API." |
| 4 | [apps/api/src/auth/authorization.js:31](../../apps/api/src/auth/authorization.js) | `requireRoles`; línea 120 `requireIncidentScope` | "Cada ruta exige rol y ámbito: así Bomberos no ve un accidente de tránsito." |
| 5 | [apps/api/src/incidents/router.js:15](../../apps/api/src/incidents/router.js) | `router.post('/')` y línea 25 `Idempotency-Key` | "El reporte ciudadano: la clave idempotente evita duplicados cuando la app reintenta sin señal." |
| 6 | [apps/api/src/dispatch/stages.js:4](../../apps/api/src/dispatch/stages.js) | `aggregateStatus` | "Lógica pura de dominio, sin Express ni MySQL: calcula el estado global a partir de las asignaciones." |
| 7 | [apps/api/src/http/public-cache.js:7](../../apps/api/src/http/public-cache.js) | `createTtlCache`; línea 48 `sendCached` | "La caché pública en memoria con vencimiento; de aquí sale la cabecera X-Cache." |
| 8 | [apps/api/migrations/017_incidents_created_index.sql](../../apps/api/migrations/017_incidents_created_index.sql) | El índice | "La migración 017: el índice que bajó la bandeja de 68,3 a 3,4 milisegundos." |
| 9 | [packages/contracts/openapi.yaml:255](../../packages/contracts/openapi.yaml) | `/incidents:` | "El contrato OpenAPI que comparten la app y el panel; es el mismo que se ve en /api/docs." |
| 10 | [openspec/specs/incident-dispatch/spec.md](../../openspec/specs/incident-dispatch/spec.md) | Un escenario *Dado / Cuando / Entonces* | "Desarrollo guiado por especificaciones: este escenario se convierte en una prueba." |
| 11 | `apps/api/tests` (carpeta) y `tests/e2e/specs` | Archivos `*.test.js` y los 3 specs de Playwright | "Pruebas unitarias, de integración y End to End." |
| 12 | [.github/workflows/ci.yml:232](../../.github/workflows/ci.yml) | Job `deploy-azure`: `needs` (234), `azure/login` (278), `webapps-deploy` (283), `Smoke test` (287) | "Y aquí el despliegue continuo: solo publica si pasan las cuatro verificaciones, entra a Azure con OIDC y comprueba la base." |

Opcional, si hay tiempo: en la terminal de VS Code (**Ctrl+ñ**) ejecuta las pruebas del panel, que son rápidas y no necesitan base de datos:

```powershell
npm test --prefix apps/admin
```

No abras `apps/api/.env`, `apps/api/.env.azure` ni la carpeta `docs/07-informe/privado`: contienen contraseñas.
