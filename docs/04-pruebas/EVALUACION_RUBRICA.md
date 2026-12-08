# Autoevaluación frente a la rúbrica del curso

Fecha: 8 de diciembre de 2026 · Rama: `codex/preparar-fases-1-2`

Leyenda: **Cubierto** = hay evidencia en el repositorio. **Parcial** = existe la base, pero falta evidencia o una parte. **Falta** = no hay implementación ni evidencia.

| N° | Criterio | Estado | Evidencia en el repositorio | Qué falta |
| --- | --- | --- | --- | --- |
| 1 | Identificación del problema y requerimientos | Cubierto | [SRS](../01-requisitos/SRS.md) con requisitos funcionales, no funcionales y reglas de negocio. | — |
| 2 | Análisis y diseño del sistema | Cubierto | [SDD](../02-diseno/SDD.md) y [diagramas](../02-diseno/SDD.md): casos de uso por actor, secuencias de reporte y despacho, estados del incidente. | — |
| 3 | Arquitectura de bajo y alto nivel | Cubierto | [Diagramas](../02-diseno/SDD.md) 2 a 5: alto nivel, módulos internos de la API, componentes del panel y la app, modelo entidad-relación; SDD sección 2. | — |
| 4 | Desarrollo basado en SDD | Cubierto | [OpenSpec](../../openspec/) con capacidades, requisitos y cambios archivados; contrato [OpenAPI](../../packages/contracts/openapi.yaml) validado en CI (77 rutas). | Archivar el cambio `operational-mvp` al cerrar la prueba en Azure. |
| 5 | Pruebas unitarias e integración | Cubierto | API: 130 pruebas con `node --test`, incluidas las de integración con MySQL aislado. Panel: 104 pruebas con Vitest. Android: 54 pruebas con `flutter test`. Todas corren en CI. | Opcional: reporte de cobertura en porcentaje. |
| 6 | Pruebas End to End | Cubierto | Playwright en [`tests/e2e/`](../../tests/e2e/README.md): acceso por rol, reporte ciudadano hasta la bandeja y ciclo verificación → asignación → cierre; corre en el job `e2e-and-load` del CI. | — |
| 7 | Interfaz y experiencia de usuario | Cubierto | Panel con shadcn/ui, colores por etapa, formularios que se abren solo al crear o editar, menú adaptable a celular. App Android con Material 3, mapa de sedes de emergencia y llamada directa. | Capturas para el informe. |
| 8 | Escalabilidad del frontend y backend | Cubierto en diseño, pendiente la medición en la nube | API sin estado (JWT, límites e idempotencia en MySQL, fotos en Cloudinary), `TRUST_PROXY` y `DB_CONNECTION_LIMIT` para varias instancias, panel estático con CDN. SDD 7.3.1. | Desplegar en Azure con escalado automático de 1 a 3 instancias y registrar capturas. |
| 9 | Escalabilidad de la base de datos | Parcial | Índices en las migraciones, consultas con `LIMIT`, pool configurable y caché que retira la lectura pública de MySQL. | Medir en Azure Database for MySQL y explicar el escalado vertical o la réplica de lectura con datos de la prueba. |
| 10 | Dominio, subdominio, DNS y CDN | Parcial | `gestionincidencias.cfd` en Cloudflare con proxy, certificado SSL y caché de archivos estáticos. | Apuntar el dominio al despliegue de Azure y guardar capturas de DNS, SSL y caché del CDN. |
| 11 | Implementación de caché | Cubierto | Caché HTTP (archivos `immutable`, HTML `no-cache`, privados `no-store`) y caché de datos en la API para consultas públicas con vencimiento, consulta compartida e invalidación ([public-cache.js](../../apps/api/src/http/public-cache.js)); cabecera `X-Cache` medida por k6. | — |
| 12 | CI/CD | Parcial | CI en GitHub Actions: API, panel, contrato, integración MySQL, compilación del APK, `flutter test`, E2E y k6 de humo. | CD: publicación automática en Azure App Service al fusionar en `main`. |
| 13 | Pruebas de carga con k6 | Cubierto en local | [`tests/load/`](../../tests/load/README.md): perfiles smoke, load y stress, y el escenario de 10 000 usuarios (`usuarios-10000.js`). | Repetir el escenario de 10 000 usuarios contra Azure. |
| 14 | Código fuente y base de datos en GitHub | Cubierto | `github.com/Lucas-2389/Proyecto_incidencias_400par`; esquema en `apps/api/migrations` y semillas. | — |
| 15 | Informe final | Falta | SRS, SDD, diagramas y resultados de pruebas ya sirven como base. | Documento único con portada, resumen, resultados, capturas y conclusiones. |
| 16 | Presentación y dominio del tema | Falta | — | Diapositivas, demostración ensayada y reparto de temas entre los integrantes. |

## Orden de trabajo

1. **Azure (8, 9, 10, 12, 13):** App Service con escalado automático, Azure Database for MySQL, dominio en Cloudflare apuntando a Azure, publicación automática desde GitHub Actions y la prueba de 10 000 usuarios con capturas.
2. **Informe final (15)** con la evidencia anterior.
3. **Presentación (16)** y ensayo de la demostración.
