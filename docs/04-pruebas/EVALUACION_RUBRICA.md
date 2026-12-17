# Autoevaluación frente a la rúbrica del curso

Fecha: 8 de diciembre de 2026 · Rama: `codex/preparar-fases-1-2`

Leyenda: **Cubierto** = hay evidencia en el repositorio. **Parcial** = existe la base, pero falta evidencia o una parte. **Falta** = no hay implementación ni evidencia.

| N° | Criterio | Estado | Evidencia en el repositorio | Qué falta |
| --- | --- | --- | --- | --- |
| 1 | Identificación del problema y requerimientos | Cubierto | [SRS](../01-requisitos/SRS.md) con requisitos funcionales, no funcionales y reglas de negocio. | — |
| 2 | Análisis y diseño del sistema | Cubierto | [SDD](../02-diseno/SDD.md) y [diagramas](../02-diseno/SDD.md): casos de uso por actor, secuencias de reporte y despacho, estados del incidente. | — |
| 3 | Arquitectura de bajo y alto nivel | Cubierto | [Diagramas](../02-diseno/SDD.md) 2 a 5: alto nivel, módulos internos de la API, componentes del panel y la app, modelo entidad-relación; SDD sección 2. | — |
| 4 | Desarrollo basado en SDD | Cubierto | [OpenSpec](../../openspec/) con capacidades, requisitos y cambios archivados; contrato [OpenAPI](../../packages/contracts/openapi.yaml) validado en CI (77 rutas) y publicado con Swagger UI en `/api/docs`. | Archivar el cambio `operational-mvp` al cerrar la prueba en Azure. |
| 5 | Pruebas unitarias e integración | Cubierto | API: 131 pruebas con `node --test` (incluida la integración con MySQL aislado) y 66 pruebas Jest con cobertura del 63 % de líneas y umbral exigido en CI. Panel: 108 pruebas con Vitest. Android: 59 pruebas con `flutter test`. | — |
| 6 | Pruebas End to End | Cubierto | Playwright en [`tests/e2e/`](../../tests/e2e/README.md): acceso por rol, reporte ciudadano hasta la bandeja y ciclo verificación → asignación → cierre; corre en el job `e2e-and-load` del CI. | — |
| 7 | Interfaz y experiencia de usuario | Cubierto | Panel con shadcn/ui, colores por etapa, formularios que se abren solo al crear o editar, menú adaptable a celular. App Android con Material 3, mapa de sedes de emergencia y llamada directa. | Capturas para el informe. |
| 8 | Escalabilidad del frontend y backend | Cubierto | API sin estado (JWT, caché, fotos en `/home` compartido), `TRUST_PROXY` y `DB_CONNECTION_LIMIT`. En Azure, el autoescalado pasó de 1 a 3 instancias S1 durante la prueba de 2 000 usuarios (20:08 y 20:14 UTC). Ver [Operación Azure](../05-despliegue/OPERACION_AZURE.md). | Capturas de Azure Monitor para el informe. |
| 9 | Escalabilidad de la base de datos | Cubierto en local | [Análisis de la base de datos](ANALISIS_BASE_DATOS.md) con 50 773 incidentes: índice 017 (bandeja de 68 ms a 3,4 ms), mapa público de 145 ms a 41 ms, pool configurable y caché que retira la lectura pública de MySQL. | Repetir la medición en Azure Database for MySQL. |
| 10 | Dominio, subdominio, DNS y CDN | Cubierto | `app.gestionincidencias.cfd` en Cloudflare (CNAME con proxy, modo Full strict) hacia Azure App Service con certificado gestionado; archivos del panel en caché del CDN (`cf-cache-status: HIT`). Ver [Operación Azure](../05-despliegue/OPERACION_AZURE.md). | Capturas para el informe. |
| 11 | Implementación de caché | Cubierto | Caché HTTP (archivos `immutable`, HTML `no-cache`, privados `no-store`) y caché de datos en la API para consultas públicas con vencimiento, consulta compartida e invalidación ([public-cache.js](../../apps/api/src/http/public-cache.js)); cabecera `X-Cache` medida por k6. | — |
| 12 | CI/CD | Cubierto | CI en GitHub Actions (API, panel, contrato, MySQL, APK, `flutter test`, E2E, k6) y CD: job `deploy-azure` que publica en Azure App Service con OIDC solo si todo pasa. | Cargar los secretos de Azure en GitHub y guardar la captura de la primera ejecución. |
| 13 | Pruebas de carga con k6 | Cubierto | Local: `usuarios-10000.js` (1 000 VUs, p95 8,9 ms) y `progresivo-2000.js` (2 000 VUs, 0 % de errores). **Azure:** `progresivo-2000.js` desde una VM en la misma región, 363 626 solicitudes, p95 415,6 ms, 2,45 % de errores durante la saturación previa al escalado. Ver [resultados](../../tests/load/results/azure-progresivo-2000-2026-12-12.txt). | — |
| 14 | Código fuente y base de datos en GitHub | Cubierto | `github.com/Lucas-2389/Proyecto_incidencias_400par`; esquema en `apps/api/migrations` y semillas. | — |
| 15 | Informe final | Falta | SRS, SDD, diagramas y resultados de pruebas ya sirven como base. | Documento único con portada, resumen, resultados, capturas y conclusiones. |
| 16 | Presentación y dominio del tema | Falta | — | Diapositivas, demostración ensayada y reparto de temas entre los integrantes. |

## Orden de trabajo

1. **Azure (8, 9, 10, 12, 13):** App Service con escalado automático, Azure Database for MySQL, dominio en Cloudflare apuntando a Azure, publicación automática desde GitHub Actions y la prueba de 10 000 usuarios con capturas.
2. **Informe final (15)** con la evidencia anterior.
3. **Presentación (16)** y ensayo de la demostración.
