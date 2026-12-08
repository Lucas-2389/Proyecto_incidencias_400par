# Arquitectura y patrones implementados

Revisión del código disponible al 8 de diciembre de 2026. Este documento complementa el [SDD](SDD.md) y las [especificaciones funcionales](../03-implementacion/ESPECIFICACIONES_FUNCIONALES.md). Las rutas de archivo son relativas a la raíz del proyecto. Se describe la implementación, sin atribuirle una separación que todavía no tiene.

## Estilo arquitectónico

El sistema usa **cliente-servidor en tres capas**, con una API organizada como **monolito modular** y dos clientes: el panel web React y la app Android Flutter.

| Capa | Implementación | Responsabilidad |
| --- | --- | --- |
| Presentación | `apps/admin/src` y `apps/mobile/lib` | Mostrar formularios, mapas y resultados; enviar solicitudes HTTP. |
| Aplicación y negocio | `apps/api/src` | Autenticar, validar, registrar reportes, controlar el despacho y publicar información permitida. |
| Datos | MySQL, `apps/api/src/db` y migraciones en `apps/api/migrations` | Persistir cuentas, territorio, incidentes, recursos y trazabilidad. Solo la API se conecta a MySQL. |

Son capas de responsabilidad, no tres servidores obligatorios. `apps/api/src/app.js`, función `createApp`, monta los routers y sirve el panel compilado en producción mediante `mountFrontend` de `frontend.js`. La API comparte proceso, pool y base de datos; sus carpetas separan dominios como incidentes, despacho, instituciones y directorio.

Esta solución se eligió porque el equipo es pequeño y puede mantener un solo despliegue del servicio API/panel. Separar módulos por dominio permite ubicar cada cambio sin administrar servicios independientes. La app Android se distribuye por separado y usa el mismo contrato HTTP.

Se descartó dividir el backend en microservicios para este alcance: habría que coordinar despliegues, comunicación entre servicios y consistencia de datos para operaciones que hoy se resuelven con una transacción MySQL. El código revisado no contiene servicios de dominio desplegados de forma independiente. Esta justificación explica la decisión de diseño del proyecto; el tamaño del equipo no es algo demostrable por una función.

## Patrón arquitectónico y organización real

La API sigue una **arquitectura en capas por dominio, inspirada parcialmente en Clean Architecture**. No corresponde afirmar que implementa Clean Architecture completa ni un MVC clásico con modelos y controladores uniformes.

| Parte | Evidencia concreta | Alcance real |
| --- | --- | --- |
| Presentación y controladores HTTP | `incidents/router.js`, `directory/router.js`, `alerts/router.js`; fábricas de routers Express | Definen rutas, permisos, lectura de entrada y respuestas JSON. El controlador suele ser la función de la ruta, sin una carpeta separada de controladores. |
| Funciones de aplicación y dominio | `incidents/report.js`: `validateReport`, `createReport`; `dispatch/lifecycle.js`: `verifyIncident`, `advanceIncident`; `dispatch/suggestions.js`: `routingAssessment`, `suggestSites` | Separan parte del flujo respecto de las rutas. Algunas funciones son puras; otras mezclan negocio, SQL y transacciones. |
| Persistencia | `db/pool.js`: `getPool`; `db/transaction.js`: `transaction`; consultas con `execute` en routers y servicios | Usa `mysql2/promise` y conexiones transaccionales. No existe una capa uniforme de repositorios para los dominios de la API. |
| Elementos transversales | `auth/authorization.js`, `http/errors.js`, `http/security.js`, `http/public-cache.js` | Centralizan autenticación y ámbito, errores seguros, cabeceras/CORS y caché pública. |
| Configuración y composición | `config/env.js`, `config/index.js`, `app.js`: `createApp` | Cargan y validan configuración; reciben dependencias como pool, almacén de evidencias y emisor de notificaciones. |

Hay coincidencias con Clean Architecture: `dispatch/stages.js`, función `aggregateStatus`, calcula el estado sin conocer Express ni MySQL; `routingAssessment` evalúa datos recibidos sin consultar la base. En esos casos la lógica interna no depende de infraestructura. La validación reutilizable está separada en `http/validation.js`, y la configuración se centraliza en `config/`.

La separación es parcial: `directory/router.js` y `alerts/router.js` consultan MySQL directamente; `createReport` también ejecuta SQL e importa `resolvePoint` desde `territory/router.js`. Además, `db/transaction.js` conoce `HttpError`. Inyectar el pool facilita las pruebas, pero no elimina la dependencia de SQL. Faltan puertos de persistencia y repositorios formales si se quisiera adoptar Clean Architecture estricta.

### Panel React

`apps/admin/src/pages` agrupa pantallas como `Incidents.jsx`, `MapView.jsx`, `Organization.jsx` e `History.jsx`. `components/` contiene partes reutilizables: por ejemplo `incidents/IncidentLocation.jsx`, `incidents/IncidentTriage.jsx` y componentes comunes de interfaz. `hooks/useIncidentOperations.js` encapsula carga, actualización periódica, cancelación y descarte de respuestas anteriores; `hooks/useDispatchOperators.js` obtiene operadores por sede. `api/client.js`, función `createApiClient`, concentra HTTP y renovación de sesión.

Se aproxima al patrón **contenedor/presentación con hooks**: las páginas coordinan datos y acciones, y los componentes representan partes de la pantalla. La separación tampoco es absoluta: `IncidentTriage.jsx` contiene `TriageForm`, que guarda cambios por API, por lo que no todos los componentes son solo presentación.

### App Flutter

`apps/mobile/lib/screens` contiene las pantallas, entre ellas `report.dart`, `map_view.dart`, `directory.dart` y `alerts.dart`. `core/api.dart` implementa el cliente HTTP; `core/config.dart` concentra el origen de API; `core/pending.dart` contiene `PendingReport`, `PendingRepository`, `SharedPendingRepository` y `SubmissionService` para conservar pendientes y reintentar. `widgets/common.dart` reúne widgets compartidos.

La organización separa pantallas, servicios comunes y widgets. La cola sin conexión conserva contenido y clave del reporte; no equivale a un historial privado. No se observa una estructura completa de entidades, casos de uso y repositorios para toda la app, aunque sí existe la abstracción `PendingRepository` para los pendientes.

## Principios SOLID

SOLID orienta el diseño; esta tabla señala ejemplos y límites, sin declarar cumplimiento total.

| Principio | Ejemplo del código | Límite observado |
| --- | --- | --- |
| S: responsabilidad única | `apps/api/src/http/validation.js`: `requireText` y `requireInteger` validan valores; `apps/api/src/db/pool.js`: `getPool` administra la conexión compartida. | `incidents/report.js`: `createReport` reúne persistencia, territorio, derivaciones, historial y avisos. Los routers de directorio y alertas también agrupan varias responsabilidades. |
| O: abierto a extensión | `apps/api/src/notifications/sender.js`: `NotificationSender.send` delega en un proveedor recibido; puede variar el envío sin cambiar el flujo principal. | Un nuevo proveedor de evidencias exige ampliar `createEvidenceStorage` en `incidents/evidence-storage.js`; no hay registro extensible automático. |
| L: sustitución de Liskov | `apps/mobile/lib/core/pending.dart`: `SharedPendingRepository.all/save/remove` implementa el contrato de `PendingRepository`, consumido por `SubmissionService.submit`. | Es un ejemplo acotado de sustitución por contrato. No demuestra Liskov para todo el sistema. En API, los almacenes de fotos no devuelven exactamente el mismo tipo en `put`: `evidence.js` normaliza cadena local u objeto Cloudinary. |
| I: segregación de interfaces | `apps/mobile/lib/core/pending.dart`: `PendingRepository` expone solo `all`, `save` y `remove`, las operaciones de persistencia de pendientes. | La API no declara interfaces formales por repositorio; pasar el pool completo a servicios permite acceder a más operaciones de las necesarias. |
| D: inversión de dependencias | `apps/api/src/app.js`: `createApp` recibe `pool`, `evidenceStore` y `notificationSender`; `SubmissionService` en Flutter recibe un `PendingRepository`. | La inyección de objetos no equivale por sí sola a una arquitectura invertida: `createReport` depende de SQL concreto y los servicios importan utilidades HTTP. |

## Patrones de diseño presentes

| Patrón | Archivo y función | Aplicación y límite |
| --- | --- | --- |
| Middleware / cadena de responsabilidad | `apps/api/src/auth/authorization.js`: `requireAuthentication`, `requireRoles`, `requireIncidentScope`; `app.js`: `createApp` | Las solicitudes atraviesan controles que llaman a `next` o interrumpen el flujo con error. `http/errors.js` y `http/security.js` completan el tratamiento transversal. |
| Factory, mediante funciones de creación | `apps/api/src/app.js`: `createApp`; `dispatch/suggestions.js`: `createSuggestionsRouter`; `http/public-cache.js`: `createTtlCache` | Construyen aplicaciones, routers y cachés con dependencias o parámetros. Son fábricas de objetos, sin afirmar que exista una jerarquía GoF de Factory Method. |
| Strategy / Adapter de almacenamiento | `apps/api/src/incidents/evidence-storage.js`: `createEvidenceStorage`; `evidence-store.js`: `createEvidenceStore`; `cloudinary-store.js`: `createCloudinaryEvidenceStore` | La configuración selecciona el proveedor activo y la fachada delega `put/read/remove`. `evidence-store.js` es solo el proveedor local; `evidence.js` adapta la diferencia del resultado de `put`. |
| Singleton del pool por proceso | `apps/api/src/db/pool.js`: `getPool`, `closePool` | Una variable de módulo conserva el pool y evita crearlo en cada petición. No es una única conexión ni un singleton compartido entre servidores. |
| Cache-aside y single-flight | `apps/api/src/http/public-cache.js`: `createTtlCache().get`, `sendCached` | Ante ausencia o vencimiento carga el dato y lo conserva; `inflight` comparte una promesa para la misma clave. Un error no se guarda como respuesta válida. |
| Idempotency Key | `apps/api/src/incidents/report.js`: `requestKey`, `priorRequest`, `createReport` | La clave y el hash del contenido se guardan en `client_requests`; el reintento idéntico recupera el comprobante y otro contenido produce 409. |
| Unidad de trabajo mediante transacción | `apps/api/src/db/transaction.js`: `transaction` | Agrupa operaciones en una conexión con inicio, commit, rollback y liberación. Es una unidad de trabajo transaccional, sin seguimiento de entidades de un ORM; `createReport` y `advanceIncident` administran sus propias transacciones. |
| Observer basado en eventos | `apps/api/src/http/public-cache.js`: `invalidateOnWrite` | Registra `res.on('finish')` para limpiar la caché local al terminar una escritura con estado menor a 400. También la limpia antes de continuar la escritura; no es un bus de eventos distribuido. |
| Máquina de estados | `apps/api/src/dispatch/stages.js`: `assignmentNext`, `assignmentStages`, `aggregateStatus`; `dispatch/lifecycle.js`: `advanceIncident` | La tabla permite solo el siguiente hito de cada asignación y el agregado toma la etapa menos avanzada. No requiere clases distintas por estado. |

La caché pertenece a cada instancia. Alertas usa 30 segundos; directorio, 60; sedes públicas y catálogo, 300; consultas territoriales cacheadas, 600. La invalidación está conectada a escrituras de alertas, directorio y catálogo; no se observa invalidación inmediata de sedes públicas desde el router de referencias. Las respuestas individuales de `/public/incidents` conservan `no-store`.

## Cómo respeta el código las decisiones documentadas

Las pruebas siguientes contienen comprobaciones automatizadas relacionadas con el [SDD](SDD.md). Su existencia no equivale a una ejecución nueva ni garantiza cobertura completa de cada decisión.

| Decisión documentada | Evidencia automatizada y qué comprueba |
| --- | --- |
| El permiso lo aplica el servidor, según rol y ámbito (SDD 2.2 y 6). | `apps/api/test/dispatch-assignment.test.js` rechaza despacho ajeno y escritura operativa del superadministrador. `tests/e2e/specs/01-acceso-y-roles.spec.js` comprueba navegación por rol; esa comprobación de menú complementa la de API. |
| Los reintentos no crean dos reportes y el invitado puede reportar (SDD 4.4–4.5). | `apps/api/test/incident-report-api.test.js` compara claves/contenido y persistencia; `tests/e2e/specs/02-reporte-ciudadano-a-panel.spec.js` crea por HTTP un reporte sin sesión y lo busca en el panel. No ejecuta Flutter. |
| Las fotografías requieren controles propios y admiten proveedor local/Cloudinary (SDD 4.4). | `apps/api/test/guest-evidence.test.js`, `evidence-api.test.js` y `cloudinary-store.test.js` verifican permiso de invitado, límites/acceso y comportamiento del adaptador. |
| Cada sede avanza de forma independiente y el estado global es consistente (SDD 3.3 y 7.5). | `apps/api/test/incident-lifecycle.test.js` comprueba etapas, incorporación de otra sede y liberación de recursos; `apps/admin/src/test/dispatch-interface.test.jsx` comprueba tarjetas, vista parcial y recuperación de conflictos. |
| El mapa público minimiza datos y excluye sensibles (SDD 4.5). | `apps/api/test/public-map-api.test.js` comprueba proyección mínima, exclusión SQL, celdas y límites; `public-map-mysql.test.js` contrasta el comportamiento con MySQL real cuando se habilita. |
| La lectura pública cacheada reduce consultas sin cachear errores (SDD 7.3). | `apps/api/test/public-cache.test.js` comprueba TTL, 50 lecturas simultáneas con un solo cargador, errores, límite, cabeceras e invalidación; `map-references.test.js` comprueba reutilización HTTP en `/public/sites`. |

## Límites de la evidencia

No hay repositorios formales de dominio en la API ni aislamiento completo del negocio frente a HTTP/MySQL. La caché local no coordina instancias ni purga por sí misma el CDN; otras copias pueden mantenerse hasta su vencimiento. La selección de referencias públicas exige revisión y coordenadas en SQL, pero no filtra un método de revisión exclusivamente oficial: no se debe presentar toda ubicación publicada como certificada por una institución.

Las specs históricas y las tareas completadas deben leerse junto al código actual. Las diferencias concretas se indican en las [especificaciones funcionales](../03-implementacion/ESPECIFICACIONES_FUNCIONALES.md#alcance-y-diferencias-encontradas).

En esta revisión se ejecutaron `public-cache.test.js` y `map-references.test.js` mediante `node --test`: ocho pruebas aprobadas, sin fallos ni omisiones. Las demás pruebas de las tablas se inspeccionaron como evidencia existente; no se ejecutaron integraciones MySQL ni recorridos E2E.
