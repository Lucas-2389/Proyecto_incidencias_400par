# Autoevaluación frente a la rúbrica del curso

Fecha: 2 de diciembre de 2026 · Rama: `codex/preparar-fases-1-2`

**Contexto:** por ahora el sistema se desarrolla y prueba solo en local. No hay un despliegue activo, así que los criterios que dependen de un servicio publicado (dominio, CDN y despliegue continuo) se evalúan como pendientes, aunque exista configuración o documentación previa.

Leyenda: **Cubierto** = hay evidencia en el repositorio. **Parcial** = existe la base, pero falta evidencia o una parte. **Falta** = no hay implementación ni evidencia.

| N° | Criterio | Estado | Evidencia en el repositorio | Qué falta |
| --- | --- | --- | --- | --- |
| 1 | Identificación del problema y requerimientos | Cubierto | [SRS](../01-entrega/SRS.md) con RF/RNF/RN. | — |
| 2 | Análisis y diseño del sistema | Cubierto | [SDD](../01-entrega/SDD.md), secciones 2–6; modelo de datos en las migraciones 001–016. | Diagramas UML de casos de uso y de secuencia (despacho y reporte). |
| 3 | Arquitectura de bajo y alto nivel | Parcial | Diagrama de alto nivel en el SDD (sección 2) y [diagrama SVG](../arquitectura-operational-mvp.svg). | Diagrama de bajo nivel: módulos de la API (`auth`, `incidents`, `dispatch`…), componentes React y diagrama entidad-relación. |
| 4 | Desarrollo basado en SDD | Cubierto | [OpenSpec](../../openspec/): 17 capacidades y 108 requisitos, 9 cambios archivados; SDD sección 8. | Archivar `operational-mvp` después de la prueba E2E (tarea 12.3). |
| 5 | Pruebas unitarias e integración | Cubierto | API: 117 pruebas (`node --test`; 34 de integración con MySQL ejecutadas en CI). Panel: 97 pruebas (Vitest). Android: 22 pruebas (`flutter test`). | Reporte de cobertura (`--experimental-test-coverage`, `vitest --coverage`) como evidencia numérica. |
| 6 | Pruebas End to End | Cubierto | Playwright en [`tests/e2e/`](../../tests/e2e/README.md): acceso y permisos por rol, reporte ciudadano → bandeja → detalle, y ciclo completo verificación → asignación → cierre, comprobado también en la base. | Automatizar la interfaz Android con `integration_test` de Flutter y registrar la prueba física de la tarea 12.3; la suite E2E ya corre en el CI. |
| 7 | Interfaz y experiencia de usuario | Cubierto | Panel con shadcn/ui y tokens únicos (SDD 7.6), Android con Material 3 (SDD 7.8), accesibilidad con foco visible. | Capturas del panel y la app para el informe. |
| 8 | Escalabilidad del frontend y backend | Parcial | API sin estado con JWT; límites de solicitudes en MySQL (compartidos entre instancias); rutas del panel con carga diferida (`lazy`); assets con hash. | Demostrar más de una instancia y documentar la estrategia; el SDD 7.3.1 la declara pendiente. |
| 9 | Escalabilidad de la base de datos | Parcial | Índices en las migraciones; pool de 10 conexiones; consultas paginadas (`LIMIT`); Aiven MySQL gestionado. | Plan de réplicas de lectura o escalado vertical, y medición de las consultas lentas (`EXPLAIN`). |
| 10 | Dominio, subdominio, DNS y CDN | Falta | Solo hay antecedentes: una configuración anterior con `gestionincidencias.cfd`, Cloudflare y Render ([diagnóstico histórico](../04-historial/DIAGNOSTICO_CACHE_WEB.md)). Hoy no hay despliegue activo. | Publicar el sistema, apuntar el dominio o un subdominio (por ejemplo `panel.` y `api.`) con DNS en Cloudflare y proxy/CDN activo, y guardar capturas de los registros DNS y del certificado SSL. |
| 11 | Implementación de caché | Parcial | Caché HTTP en la API: assets `max-age=31536000, immutable`, HTML `no-cache`, datos privados `no-store`. | Caché de datos en la API para consultas públicas (contactos, límites territoriales, mapa público), en memoria o con Redis; al desplegar, una regla de caché en el CDN. |
| 12 | CI/CD | Parcial | CI en GitHub Actions ([ci.yml](../../.github/workflows/ci.yml)): pruebas de API y panel, contrato OpenAPI, integración con MySQL aislado, compilación del APK y un job `e2e-and-load` que prepara un MySQL efímero y ejecuta los 5 escenarios E2E (Playwright) y las pruebas smoke de k6, guardando los informes como artefactos. | CD: no hay despliegue activo. Falta un paso de despliegue automático tras el CI. Las pruebas de Flutter (`flutter test`) quedan fuera del CI hasta corregir 5 fallos previos en `public_map_test` y `report_test`. |
| 13 | Pruebas de carga con k6 | Cubierto | Scripts y resultados en [`tests/load/`](../../tests/load/README.md). Hasta 200 usuarios virtuales en la API pública (507 solicitudes/s, p(95) 4,4 ms) y 100 en el panel (240 solicitudes/s, p(95) 37,7 ms), con 0 % de errores y todos los umbrales cumplidos. | Medición solo local: al desplegar, repetir el perfil `load` contra el servidor publicado y con más datos. |
| 14 | Código fuente y base de datos en GitHub | Cubierto | `github.com/Lucas-2389/Proyecto_incidencias_400par`; esquema versionado en `apps/api/migrations` y semillas. | Commitear y subir los cambios locales pendientes. |
| 15 | Informe final | Parcial | SRS, SDD y [plan y verificación](../01-entrega/PLAN_Y_VERIFICACION.md). | Un solo informe final (PDF o Word) con portada, resumen, resultados de pruebas, k6, E2E, capturas y conclusiones. |
| 16 | Presentación y dominio del tema | Falta | — | Diapositivas y demostración ensayada; repartir los temas entre los integrantes. |

## Prioridad sugerida

1. **Caché de datos (11)** y **arquitectura de bajo nivel (3)**: completan criterios que hoy están a medias.
2. **Escalabilidad (8, 9)**: documentar la estrategia y respaldarla con los resultados de k6.
3. **Despliegue (10, 12)**: publicar el sistema con dominio, CDN y despliegue automático; mientras se trabaje solo en local, estos criterios siguen pendientes.
4. **Informe final (15)** y **presentación (16)**: armarlos al final con la evidencia de los puntos anteriores.
