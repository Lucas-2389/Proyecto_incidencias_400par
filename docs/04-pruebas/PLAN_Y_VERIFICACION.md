# Plan de trabajo, trazabilidad y verificación

Actualización documental: 8 de diciembre de 2026. Este plan describe las comprobaciones disponibles y separa la evidencia histórica de las ejecuciones pendientes. No registra una nueva campaña de pruebas ni una comprobación remota.

## 1. Responsabilidad documental

| Etapa | Referencia | Para qué sirve |
| --- | --- | --- |
| Requisitos | [SRS](../01-requisitos/SRS.md) | Alcance, actores, reglas y aceptación. |
| Diseño | [SDD](../02-diseno/SDD.md) | Arquitectura, diagramas, datos, interfaces, seguridad y despliegue. |
| Implementación | [Especificaciones funcionales](../03-implementacion/ESPECIFICACIONES_FUNCIONALES.md) y [OpenSpec](../../openspec/) | Comportamiento verificable, diseño de cada cambio y tareas. |
| Verificación | [Evaluaciones](EVALUACIONES.md) y [prueba manual](PRUEBA_MANUAL.md) | Resultados fechados, recorridos y limitaciones. |

Las tareas se mantienen en los `tasks.md` de OpenSpec. Una actualización documental no cierra tareas ni acredita aprobación académica u operación institucional.

## 2. Trazabilidad resumida

| Necesidad | Diseño | Comprobación |
| --- | --- | --- |
| Reporte, ubicación, foto y reintentos | SDD 3, 4.4 y 5.1 | API, Flutter y contrato; recorrido físico completo pendiente en la evidencia histórica. |
| Identidad, roles y ámbito | SDD 4.1 y 6 | Pruebas de autorización y recorridos por actor. |
| Cobertura, recursos, derivaciones y estados | SDD 4.2, 4.6 y 4.7 | Pruebas puras y MySQL aislado; E2E de panel. |
| Mapa, directorio y alertas | SDD 4.5 y 7.4–7.7 | Proyección pública, permisos y referencias documentales. |
| Persistencia, TLS y evidencias externas | SDD 3, 6 y 7 | [Informe Aiven](../05-despliegue/MIGRACIONES_AIVEN.md) y pruebas de adaptadores. |
| Escalabilidad y caché | SDD 7.3.1 | Pruebas de caché, k6 y presupuesto de conexiones por instancia. |

Las specs vigentes están en `openspec/specs/` y los deltas activos en `openspec/changes/`. El cambio `operational-mvp` conserva su tarea 12.3 pendiente; los cambios archivados mantienen su evidencia original.

## 3. Suites y comandos reproducibles

Ejecutar desde la raíz con dependencias instaladas. MySQL de integración debe usar una base aislada; una suite con omisiones no acredita acceso real a la base.

| Comprobación | Comando o referencia | Alcance y límite |
| --- | --- | --- |
| API con node:test | `npm test --prefix apps/api` | Unitarias y HTTP; integración MySQL opcional con `RUN_MYSQL_INTEGRATION=1` y configuración de prueba. Revisar omisiones. |
| API con Jest y cobertura | `npm run test:coverage --prefix apps/api` | 63 pruebas en `apps/api/jest`. GitHub Actions conserva `apps/api/coverage` como artefacto `api-coverage` durante 14 días. No sustituye integración MySQL. |
| Panel con Vitest y Testing Library | `npm test --prefix apps/admin` | Componentes, interacción y permisos con servicios simulados. |
| Compilación del panel | `npm run build --prefix apps/admin` | Compilación Vite; no sustituye un recorrido de navegador. |
| Flutter | Desde `apps/mobile`: `flutter analyze` y `flutter test` | Análisis y pruebas de app; CI también compila el APK. |
| Playwright E2E | Desde `tests/e2e`: `npm test` | Navegador y API con MySQL aislado. Preparación en [la guía E2E](../../tests/e2e/README.md); no ejecuta Flutter físico. |
| Contrato OpenAPI | `npm run contract:check --prefix apps/api` | Comprueba el contrato versionado; Swagger UI en `/api/docs` y JSON en `/api/docs/openapi.json`. |
| Carga k6 | [Guía de carga](../../tests/load/README.md) | Incluye `public-api.js`, `panel-api.js`, `usuarios-10000.js` y `progresivo-2000.js`. Revisar perfiles, variables, umbrales e informes antes de ejecutar. |
| Formato | `git diff --check` | Detecta errores de espacios en el diff. |

`usuarios-10000.js` modela una hipótesis de 1 000 usuarios simultáneos sobre una población de 10 000. `progresivo-2000.js` evalúa carga progresiva hasta 2 000 usuarios virtuales. Los resúmenes fechados están en `tests/load/results/`; su presencia no demuestra capacidad en Azure ni carga sostenida de escritura institucional.

El workflow [ci.yml](../../.github/workflows/ci.yml) ejecuta compilación móvil, backend y panel, integración MySQL y E2E/carga. Conserva informes de E2E y carga aun ante fallos. La publicación y la aplicación de migraciones requieren un procedimiento separado; CI no despliega en Render ni Azure.

## 4. Estado y límites al 8 de diciembre

| Área | Estado documental |
| --- | --- |
| Piloto de octubre | API/MySQL 57/57, panel 4/4 y Flutter 6/6 en las ejecuciones registradas. El recorrido físico completo quedó pendiente. |
| Mapa y referencias de noviembre | Resultados locales conservados por fecha en Evaluaciones; una referencia documental no es una sede operativa validada. |
| Evaluación por actor | Informe del 2 de diciembre: 100 pruebas de panel, 50 de app, 88 de API y 5 escenarios E2E. No son resultados nuevos del día 8. |
| Esquema | Inventario 001–017 en SDD 3.2; la 017 añade `(created_at, id)` para la bandeja sin filtro. Versionar el SQL no acredita aplicación productiva. |
| Escalabilidad | Caché pública, `TRUST_PROXY` y `DB_CONNECTION_LIMIT` documentados. Azure con 1–3 instancias sigue siendo objetivo; toda conclusión de capacidad requiere informe y entorno. |
| Operación real | Pendientes el recorrido físico completo y la validación institucional de sedes y coberturas antes de un piloto con datos reales. |

## 5. Registro de evidencia

Registrar fecha, revisión del código, entorno aislado, comando, resultado, omisiones y limitaciones. Separar pruebas simuladas, HTTP con MySQL y navegador o teléfono real. No incluir contraseñas, tokens ni datos personales.

Los resultados completos están en [Evaluaciones](EVALUACIONES.md). Consultar [Colaboración](../03-implementacion/COLABORACION.md) y [Operación Render](../05-despliegue/OPERACION_RENDER.md) para preparar el entorno. Las pruebas remotas que escriben datos requieren un entorno autorizado para ello.
