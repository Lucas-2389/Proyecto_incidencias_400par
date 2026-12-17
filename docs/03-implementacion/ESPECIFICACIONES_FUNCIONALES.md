# Especificaciones de las funcionalidades implementadas

Fuente principal: [OpenSpec](../../openspec/), sus [especificaciones vigentes](../../openspec/specs/) y [tareas de cambios](../../openspec/changes/). Este documento complementa el [SDD](../02-diseno/SDD.md) y la [arquitectura implementada](../02-diseno/ARQUITECTURA_Y_PATRONES.md), con una revisión del código disponible al 8 de diciembre de 2026.

Los criterios adaptan escenarios reales a Dado/Cuando/Entonces. Cuando una función reciente no tiene una spec dedicada, se indica su respaldo en código y pruebas. Las tareas técnicas describen trabajo implementado y sus artefactos, no nuevas tareas por ejecutar. Las rutas HTTP funcionales usan el prefijo `/api/v1` del [contrato OpenAPI](../../packages/contracts/openapi.yaml); las rutas de archivo parten de la raíz del proyecto.

Las pruebas citadas existen y contienen comprobaciones relacionadas. Las integraciones API que dependen de MySQL requieren `RUN_MYSQL_INTEGRATION=1` y una base aislada; citarlas no significa que se hayan ejecutado en esta revisión documental. Los E2E web tampoco sustituyen el recorrido con un dispositivo Android.

## 1. Reporte ciudadano

**Historia:** Como ciudadano quiero comunicar un incidente con ubicación y foto opcional para que una institución pueda revisarlo sin exigirme una cuenta.

Fuentes: [incident-reporting](../../openspec/specs/incident-reporting/spec.md), [medical-triage](../../openspec/specs/medical-triage/spec.md), [operational-mvp, tareas 6 y 11](../../openspec/changes/operational-mvp/tasks.md) y pruebas del flujo invitado.

| Elemento | Especificación y evidencia |
| --- | --- |
| CA1: recepción | Dado un invitado con categoría activa, descripción, ubicación válida y clave de solicitud, cuando envía el reporte, entonces recibe una referencia preliminar y el estado `reported`, sin que eso constituya verificación institucional. |
| CA2: clasificación | Dada una categoría seleccionada, cuando se envía un subtipo perteneciente a otra categoría, entonces la API rechaza el reporte con 422. |
| CA3: idempotencia | Dado un reporte confirmado, cuando se repiten clave y contenido, entonces se recupera la referencia original; si cambia el contenido con la misma clave, se responde 409. |
| CA4: conexión | Dado un envío que queda pendiente por pérdida de red, cuando se recupera la conexión y se reintenta, entonces se conservan cuerpo y `clientRequestId` para evitar otra alta. |
| CA5: fotografía | Dado un reporte invitado confirmado y su permiso de subida, cuando se adjunta una foto válida, entonces se guarda como evidencia de ese reporte; si falla la foto, se conserva la referencia para reintentar. El permiso no concede lectura privada. |
| Tareas HTTP | Implementar `POST /incidents`, `GET /catalog/categories`, `GET /catalog/categories/{id}/subcategories` y `POST /incidents/{id}/evidence`; mantener validación, clave idempotente y permiso de evidencia en `incidents/router.js`, `report.js`, `guest-evidence.js` y `evidence.js`. |
| Tareas de datos | Migraciones `003_resources_catalogs.sql`, `004_incidents.sql`, `005_operations_public.sql`, `006_rate_limits.sql`, `011_cloudinary_evidence.sql` y `012_medical_triage.sql`: catálogos, `incidents`, `incident_locations`, `client_requests`, `evidence`, historial y límites. El binario se guarda fuera de MySQL. |
| Tareas de cliente | `apps/mobile/lib/screens/report.dart`, `core/api.dart` y `core/pending.dart`: captura, envío, comprobante y cola; `apps/admin/src/pages/Incidents.jsx`: recepción institucional. |
| Pruebas | API: `apps/api/test/incident-report-api.test.js`, `catalog-api.test.js`, `guest-evidence.test.js`, `evidence-api.test.js`. Flutter: `apps/mobile/test/report_test.dart`, `submission_test.dart`, `guest_api_test.dart`. E2E: `tests/e2e/specs/02-reporte-ciudadano-a-panel.spec.js`. |

## 2. Verificación y triaje

**Historia:** Como operador institucional quiero verificar el reporte y completar observaciones iniciales para priorizar la atención con datos comprensibles.

Fuentes: [medical-triage](../../openspec/specs/medical-triage/spec.md), [admin-incident-detail](../../openspec/specs/admin-incident-detail/spec.md), [tareas del cuestionario móvil, sección 2](../../openspec/changes/archive/2026-12-02-mobile-report-triage-and-map/tasks.md) y `dispatch/lifecycle.js`.

| Elemento | Especificación y evidencia |
| --- | --- |
| CA1: significado | Dadas observaciones de conciencia falsa, respiración verdadera, sangrado desconocido y cero afectados, cuando se consulta el detalle autorizado, entonces se conservan No, Sí, No informado y cero, sin confundir falso o cero con ausencia. |
| CA2: cuestionario | Dada la selección móvil de `medical_emergency` o `traffic_accident`, cuando se abre el bloque SAMU, entonces aparecen tres preguntas opcionales con No sé inicial; al cambiar de categoría se limpian observaciones, subtipo y cantidad. |
| CA3: validación | Dado un campo clínico enviado como texto o número en lugar de booleano/null, cuando la API valida el reporte o la actualización de triaje, entonces responde 422. |
| CA4: verificación | Dado un reporte abierto y un operador con ámbito, cuando guarda un resultado admitido con motivo y prioridad válida opcional, entonces se actualizan verificación/prioridad y se registran historial y auditoría; la verificación es distinta del estado de atención. |
| CA5: completar triaje | Dado un reporte abierto con observaciones desconocidas, cuando el operador autorizado las completa con un motivo, entonces se conservan valores nuevos e historial/auditoría; un ciudadano o una escritura operativa de superadministrador reciben 403. |
| Tareas HTTP | Implementar `PATCH /ops/incidents/{id}/verification` y `PATCH /ops/incidents/{id}/triage`; reutilizar `validateReport`, `verifyIncident` y `updateTriage`, validando motivo, tipos y reporte no cerrado. |
| Tareas de datos | `004_incidents.sql` y `012_medical_triage.sql`: verificación, prioridad, afectados y observaciones anulables en `incidents`; `005_operations_public.sql`: `incident_history` y `audit_logs`. Guardar cambio y trazabilidad en la misma transacción. |
| Tareas de cliente | `apps/mobile/lib/screens/report.dart`: bloque SAMU y subtipo; `apps/admin/src/components/incidents/IncidentTriage.jsx` y `pages/Incidents.jsx`: lectura legible, edición y control de verificación. |
| Pruebas | API: `apps/api/test/incident-report-api.test.js`, `incident-lifecycle.test.js`. Panel: `apps/admin/src/test/dispatch-interface.test.jsx`. Flutter: `apps/mobile/test/triage_test.dart`, `report_test.dart`, `submission_test.dart`. |

## 3. Despacho y asignación

**Historia:** Como operador quiero asignar una sede autorizada y un operador opcional para iniciar la atención por una o varias instituciones.

Fuentes: [incident-dispatch](../../openspec/specs/incident-dispatch/spec.md), [operational-mvp, sección 7](../../openspec/changes/operational-mvp/tasks.md) y [tareas de operación administrativa, secciones 1 y 5](../../openspec/changes/archive/2026-11-17-admin-dispatch-operations-and-cleanup/tasks.md).

| Elemento | Especificación y evidencia |
| --- | --- |
| CA1: asignación mínima | Dado un incidente atendible y una sede válida dentro del ámbito, cuando se confirma sin `unitIds` ni `personnelIds`, entonces se crea la asignación con 201 y ambos arreglos normalizados a vacíos. Puede quedar operador pendiente. |
| CA2: operador elegible | Dada una sede autorizada, cuando se consultan operadores, entonces solo se devuelven identificador y nombre de operadores activos de esa sede; uno inactivo o ajeno no puede recibir la asignación. |
| CA3: corrección | Dada una sede autorizada fuera de la sugerencia, cuando se realiza una corrección manual, entonces se exige motivo y la decisión queda trazada. |
| CA4: concurrencia | Dadas dos sesiones que confirman sedes distintas del mismo caso, cuando terminan sus transacciones, entonces ambas asignaciones coexisten; si el destino es la misma sede, solo una se confirma y la otra recibe conflicto. |
| CA5: recursos opcionales | Dada una solicitud que sí incluye un recurso, cuando está ocupado o pertenece a otra sede, entonces se responde 409 y se revierte la asignación y sus reservas, sin escrituras parciales. |
| Tareas HTTP | Implementar `GET /ops/incidents/{id}/suggestions`, `GET /ops/incidents/{id}/operators` y `GET/POST /ops/incidents/{id}/assignments`; `dispatch/suggestions.js`, `operations.js` y `assignments.js` resuelven reglas, ámbito, operador y reservas. |
| Tareas de datos | `002_territory_institutions.sql`, `003_resources_catalogs.sql`, `005_operations_public.sql`: coberturas, `routing_rules`, `institution_assignments`, `unit_assignments`, `personnel_assignments`, historial y auditoría. Bloquear filas durante la reserva. `016_referral_centers.sql` añade el circuito separado de centrales de derivación. |
| Tareas de cliente | `apps/admin/src/pages/Incidents.jsx`, `hooks/useDispatchOperators.js`, `hooks/useIncidentOperations.js`: seleccionar sede/operador, recursos opcionales y recuperar conflictos conservando edición. `components/incidents/ReferralFlow.jsx` muestra el circuito de derivación. |
| Pruebas | API: `apps/api/test/dispatch-assignment.test.js`, `suggestions-api.test.js`, `coverage-boundary.test.js`, `referral-centers-api.test.js`. Panel: `apps/admin/src/test/dispatch-interface.test.jsx`, `referral-flow.test.jsx`. E2E: `tests/e2e/specs/03-verificacion-y-despacho.spec.js`. |

## 4. Estados de atención

**Historia:** Como operador de una sede quiero registrar el avance de mi asignación para coordinar la atención sin alterar el avance de otras sedes.

Fuentes: [incident-dispatch](../../openspec/specs/incident-dispatch/spec.md), [operational-mvp, sección 7](../../openspec/changes/operational-mvp/tasks.md) y la máquina de estados de `dispatch/stages.js`.

| Elemento | Especificación y evidencia |
| --- | --- |
| CA1: transición | Dada una asignación autorizada, cuando se registra su siguiente hito con nota, entonces avanza en el orden `assigned → en_route → attending → resolved → closed`; un salto o repetición recibe 409. El paso inicial del incidente `reported → verifying` es independiente. |
| CA2: independencia | Dadas dos sedes participantes, cuando una avanza o cierra, entonces la otra conserva su estado y el global representa la etapa menos avanzada. |
| CA3: incorporación | Dado un incidente en atención, cuando se incorpora otra sede en Asignado, entonces el global vuelve a Asignado y se conserva el estado de las participaciones previas; un incidente resuelto o cerrado rechaza nuevas asignaciones. |
| CA4: liberación | Dada una asignación con recursos reservados, cuando alcanza Cerrado, entonces se liberan reservas de unidades y personal y la unidad termina Disponible, conservando el historial de estados. |
| CA5: conflicto de pantalla | Dado un cambio concurrente que produce 409, cuando el panel recibe la respuesta, entonces informa el conflicto y recarga el estado sin borrar la edición ni reenviar automáticamente la acción. |
| Tareas HTTP | Implementar `PATCH /ops/incidents/{id}/status` y `GET /ops/incidents/{id}/history`; `dispatch/lifecycle.js`: `advanceIncident` y `setUnitStatuses`; `dispatch/stages.js`: tabla de transiciones y agregado. |
| Tareas de datos | `004_incidents.sql`, `005_operations_public.sql` y `007_unit_status_history.sql`: estado global, estado de asignaciones, `incident_history`, liberación de reservas y `unit_status_history`. Actualizar todo bajo transacción. |
| Tareas de cliente | `apps/admin/src/pages/Incidents.jsx` y `hooks/useIncidentOperations.js`: tarjetas por sede, acciones individuales, actualización en pestaña visible y control de solicitudes pendientes. |
| Pruebas | API: `apps/api/test/incident-lifecycle.test.js`, `dispatch-assignment.test.js`. Panel: `apps/admin/src/test/dispatch-interface.test.jsx`. E2E: `tests/e2e/specs/03-verificacion-y-despacho.spec.js`. |

## 5. Mapa público y sedes

**Historia:** Como ciudadano quiero ubicar incidentes aproximados y sedes de referencia para consultar información útil sin acceder a datos privados.

Fuentes: [public-incident-map](../../openspec/specs/public-incident-map/spec.md), [operational-incident-map](../../openspec/specs/operational-incident-map/spec.md), [tareas del mapa móvil, secciones 1, 3 y 4](../../openspec/changes/archive/2026-12-02-mobile-report-triage-and-map/tasks.md). Sedes públicas se contrasta con `geospatial/router.js` y `map-references.test.js`.

| Elemento | Especificación y evidencia |
| --- | --- |
| CA1: privacidad | Dado un invitado que consulta un incidente público elegible, cuando recibe listado o detalle, entonces solo obtiene la proyección pública permitida y el centro estable de una celda de 0,01 grados, sin descripción, contacto, fotos ni triaje. |
| CA2: sensibles | Dado un caso con categoría o subtipo sensible, cuando se consulta el mapa o su ID directamente, entonces no aparece en el listado y el detalle devuelve 404 indistinguible de un ID inexistente, incluso tras una reclasificación. |
| CA3: límites | Dada una consulta sin fechas, cuando se carga el mapa, entonces usa los últimos siete días; si se envía una sola fecha, un intervalo inválido o mayor a 90 días, o se superan 5000 incidentes elegibles, responde 422 sin truncar silenciosamente. |
| CA4: favoritos | Dado un favorito público guardado por ID, cuando queda fuera del intervalo del mapa, entonces el detalle público permite consultar su estado vigente; si se vuelve sensible, deja de estar disponible. El favorito local conserva solo el identificador. |
| CA5: sedes | Dada una consulta a `/public/sites`, cuando se carga la capa, entonces recibe referencias con revisión y coordenadas registradas, nombre, tipo, distrito y dirección, sin contactos, personal ni asignaciones. Esa revisión no equivale por sí sola a una certificación oficial. |
| Tareas HTTP | Implementar `GET /public/incidents`, `GET /public/incidents/{id}`, `GET /public/sites` y conservar `GET /public/heatmap`. Separar `GET /ops/map` y `GET /ops/map/sites` autenticados. `geospatial/router.js` aplica proyección y exclusión SQL; `territory/router.js` sirve límites y catálogos. |
| Tareas de datos | `002_territory_institutions.sql`, `003_resources_catalogs.sql`, `004_incidents.sql`, `014_metropolitan_territory.sql`, `015_site_references.sql`: geometrías, clasificación sensible, ubicaciones y referencias revisadas. No convertir una referencia documental en sede operativa asignable. |
| Tareas de cliente | Flutter: `screens/map_view.dart`, `screens/public_incident.dart`, `core/public_favorites.dart`. Panel institucional: `pages/MapView.jsx`. La capa móvil de sedes usa `/public/sites`, no el endpoint operativo. |
| Pruebas | API: `apps/api/test/public-map-api.test.js`, `public-map-mysql.test.js`, `map-references.test.js`, `geospatial-directory-api.test.js`. Flutter: `apps/mobile/test/public_map_test.dart`, `public_favorites_test.dart`. Panel: `apps/admin/src/test/dispatch-interface.test.jsx`. |

## 6. Directorio y alertas

**Historia:** Como ciudadano quiero consultar teléfonos y alertas de mi distrito para decidir a qué contacto llamar y conocer avisos vigentes.

Fuentes: [emergency-directory](../../openspec/specs/emergency-directory/spec.md), [operational-mvp, secciones 8 y 9](../../openspec/changes/operational-mvp/tasks.md) y pruebas de alertas.

| Elemento | Especificación y evidencia |
| --- | --- |
| CA1: ámbito | Dado un distrito seleccionado, cuando se consulta el directorio, entonces se reciben contactos nacionales activos y locales activos de ese distrito; sin distrito se mantienen los nacionales. |
| CA2: administración | Dado un administrador institucional, cuando crea o modifica un contacto, entonces solo puede gestionar su ámbito y una sede de su institución; una asociación ajena se rechaza y el cambio permitido queda auditado. |
| CA3: sin conexión | Dada una actualización nacional confirmada en la app, cuando falla una consulta posterior, entonces se muestra la última lista nacional almacenada; en la primera apertura sin datos se usan números de respaldo y se informa la situación. |
| CA4: llamada | Dado un contacto visible, cuando la persona pulsa Llamar, entonces se abre el marcador para su confirmación, o se informa que el dispositivo no pudo abrirlo. |
| CA5: alertas | Dadas alertas activas y vencidas de distintos distritos, cuando se carga una entrada fresca de la consulta pública, entonces solo se incluyen las vigentes y aplicables al distrito o globales; entre actualizaciones puede conservarse una respuesta hasta el TTL de 30 segundos. |
| Tareas HTTP | Implementar `GET /public/directory`, `GET/POST /admin/directory`, `PATCH/DELETE /admin/directory/{id}`, `POST /admin/directory/{id}/reactivate`, `GET /public/alerts`, `GET/POST /admin/alerts` y `PATCH/DELETE /admin/alerts/{id}`. Validar ámbito, asociación y vigencia en los routers de directorio/alertas. |
| Tareas de datos | `005_operations_public.sql`: `directory_entries`, `alerts`, `notifications`, `audit_logs`. Invalidar la caché local de directorio/alertas desde sus escrituras; no depender de FCM para consultar información pública. |
| Tareas de cliente | `apps/mobile/lib/screens/directory.dart`, `screens/alerts.dart`, `core/national_contacts_cache.dart`; `apps/admin/src/pages/Directory.jsx` administra contactos. No se atribuye al panel una pantalla específica de administración de alertas. |
| Pruebas | API: `apps/api/test/geospatial-directory-api.test.js`, `directory-reactivate.test.js`, `alerts-notifications-audit.test.js`, `admin-clarity.test.js`. Flutter: `apps/mobile/test/national_contacts_test.dart`, `phone_test.dart`. Panel: `apps/admin/src/test/directory-reactivate.test.jsx`. |

## 7. Organización y cuentas

**Historia:** Como administrador autorizado quiero organizar instituciones, sedes y cuentas individuales para que cada persona opere dentro de su ámbito.

Fuentes: [institutional-organization](../../openspec/specs/institutional-organization/spec.md), [institutional-profile](../../openspec/specs/institutional-profile/spec.md) y [operational-mvp, secciones 3 y 4](../../openspec/changes/operational-mvp/tasks.md).

| Elemento | Especificación y evidencia |
| --- | --- |
| CA1: alta por sede | Dado un administrador con permisos sobre una sede, cuando crea un usuario válido, entonces se guardan cuenta, rol, membresía y auditoría consistentemente y la cuenta puede iniciar sesión con ese ámbito. |
| CA2: privilegios | Dado un administrador institucional, cuando intenta crear otro administrador o gestionar una cuenta ajena, entonces la API deniega la operación; puede administrar operadores de sus sedes autorizadas. |
| CA3: recuperación del alta | Dada una sede creada correctamente, cuando falla el alta posterior de su usuario, entonces el panel indica Sede creada. Usuario pendiente y permite reintentar sobre la sede existente. |
| CA4: desactivación | Dada una cuenta autorizada, cuando se desactiva, entonces permanece visible como inactiva, pierde acceso conforme a la autenticación vigente y conserva su historial. |
| CA5: repetición DEMO | Dada una base de desarrollo con datos DEMO previos, cuando se ejecuta de nuevo el seed explícito, entonces se conservan identidades y contraseñas existentes sin duplicar sedes ni membresías; el arranque habitual no ejecuta ese seed. |
| Tareas HTTP | Implementar `GET/POST /admin/institutions`, `PATCH/DELETE /admin/institutions/{id}`, `GET/POST /admin/sites`, `PATCH/DELETE /admin/sites/{id}`, `GET/POST /admin/users`, `PATCH /admin/users/{id}` y las rutas de cobertura del contrato. Acceso y perfil usan `POST /auth/login`, `GET/PATCH /auth/me` y `POST /auth/password/change`. |
| Tareas de datos | `001_identity.sql`, `002_territory_institutions.sql`, `005_operations_public.sql`, `013_user_phone.sql`, `014_metropolitan_territory.sql`: `users`, `roles`, `user_roles`, tokens, instituciones, sedes, coberturas y `institution_memberships`; hash de contraseñas y auditoría sin secretos. |
| Tareas de cliente | `apps/admin/src/pages/Organization.jsx` (incluye la función `SiteForm`), `Profile.jsx`, `Login.jsx` y `components/organization/SiteManager.jsx`: formularios, cuentas por sede y recuperación de errores. |
| Pruebas | API: `apps/api/test/institutions-api.test.js`, `admin-clarity.test.js`, `seed-demo.test.js`, `institutional-profile.test.js`, `login.test.js`, `authorization.test.js`. Panel: `apps/admin/src/test/site-form.test.jsx`, `profile.test.jsx`, `access-boundary.test.jsx`. E2E: `tests/e2e/specs/01-acceso-y-roles.spec.js`. |

## 8. Auditoría

**Historia:** Como administrador autorizado quiero consultar quién cambió cada registro y sus valores para reconstruir las decisiones del sistema.

Fuentes: [audit-trail](../../openspec/specs/audit-trail/spec.md), [incident-dispatch](../../openspec/specs/incident-dispatch/spec.md) y [operational-mvp, tareas 9.4–9.6](../../openspec/changes/operational-mvp/tasks.md).

| Elemento | Especificación y evidencia |
| --- | --- |
| CA1: cambio legible | Dado un teléfono modificado, cuando se consulta su evento autorizado, entonces se muestran actor y contacto disponibles, fecha, ámbito y valores anterior y nuevo; si faltan nombres históricos se indica su indisponibilidad sin inventarlos. |
| CA2: filtros | Dados eventos de distintas fechas, acciones y sedes, cuando se combinan filtros y se avanza de página, entonces se conserva el filtro y el orden estable, con indicación de continuidad. |
| CA3: consistencia | Dada una modificación administrativa transaccional, cuando falla su persistencia o auditoría, entonces no se confirma un cambio que carezca de su evento correspondiente. |
| CA4: secretos | Dada el alta de una cuenta con contraseña, cuando se registra la auditoría, entonces se guardan identidad y membresía permitidas y se excluyen contraseña, hash y tokens. |
| CA5: ámbito | Dado un administrador que busca un objeto ajeno, cuando se autoriza y enriquece la consulta, entonces se excluyen sus eventos, nombres y metadatos de navegación; el cierre de un incidente no elimina su historial autorizado. |
| Tareas HTTP | Implementar `GET /admin/audit` y `GET /ops/incidents/{id}/history`. `audit/router.js` filtra y enriquece; `audit/write.js` limita campos; `audit/middleware.js` elimina secretos del registro transversal. |
| Tareas de datos | `005_operations_public.sql`: `audit_logs` e `incident_history`; `014_metropolitan_territory.sql` amplía el soporte territorial. Asociar escritura administrativa y auditoría a la misma conexión transaccional; preservar contexto de asignación en el historial. |
| Tareas de cliente | `apps/admin/src/pages/History.jsx`: filtros, paginación, nombres y detalle de campos; `pages/Incidents.jsx`: historial contextualizado por sede y estado global. |
| Pruebas | API: `apps/api/test/admin-clarity.test.js`, `alerts-notifications-audit.test.js`, `incident-lifecycle.test.js`. Panel: `apps/admin/src/test/admin-clarity.test.jsx`, `dispatch-interface.test.jsx`. |

## 9. Caché pública

**Historia:** Como usuario de las consultas públicas quiero obtener respuestas frecuentes con menos espera para consultar información sin generar una consulta MySQL por cada lectura repetida.

Fuente directa: [implementación](../../apps/api/src/http/public-cache.js) y [pruebas](../../apps/api/test/public-cache.test.js). No se encontró un requisito o `tasks.md` dedicado a esta caché en OpenSpec; no se le asigna uno ficticio. Las tareas 1.5, 6.1, 8 y 9 de [operational-mvp](../../openspec/changes/operational-mvp/tasks.md) dan contexto de rutas y privacidad, pero no especifican este mecanismo nuevo.

| Elemento | Especificación y evidencia |
| --- | --- |
| CA1: TTL | Dada una clave con valor no vencido, cuando vuelve a consultarse, entonces se reutiliza sin ejecutar el cargador; al vencer se carga de nuevo y se actualizan estadísticas de aciertos/fallos. |
| CA2: concurrencia | Dadas 50 consultas simultáneas para la misma clave ausente, cuando esperan el cargador, entonces comparten una sola ejecución y reciben el mismo valor. |
| CA3: error y capacidad | Dado un cargador que falla, cuando se reintenta la clave, entonces puede cargar un valor válido porque el error no quedó almacenado; al superar `maxEntries` se descartan las entradas más antiguas. |
| CA4: cabeceras | Dada una respuesta enviada por `sendCached`, cuando se sirve por primera vez y luego se reutiliza, entonces publica `X-Cache: MISS` y después `HIT`, junto con `Cache-Control: public, max-age=N, s-maxage=N`. |
| CA5: invalidación local | Dada una caché enlazada a `invalidateOnWrite`, cuando ocurre una escritura, entonces se limpia antes de continuar y otra vez en `finish` si el estado es menor a 400; GET, HEAD y OPTIONS no la invalidan. No implica purga del CDN ni de otras instancias. |
| Tareas HTTP | Integrar `createTtlCache`, `sendCached` e `invalidateOnWrite`. No se crea endpoint nuevo: se aplican a `GET /public/alerts` (30 s), `/public/directory` (60 s), `/public/sites` (300 s), `/catalog/categories` y subcategorías (300 s), y consultas territoriales cacheadas (600 s). Las rutas individuales de `/public/incidents` siguen con `no-store`. |
| Tareas de datos | No hay tabla ni migración de caché: se usan `Map` de valores y de promesas en memoria. Las claves incluyen filtros según el router. Cada proceso mantiene su copia; el vencimiento limita su antigüedad. |
| Tareas de integración | Cambios en `alerts/router.js`, `directory/router.js`, `incidents/catalog.js`, `territory/router.js` y `geospatial/router.js`. La invalidación de escritura está conectada a alertas, directorio y catálogo; sedes públicas se renueva por TTL. No requiere componente visual nuevo en React/Flutter. |
| Pruebas | `apps/api/test/public-cache.test.js`: cinco casos unitarios sobre TTL, single-flight, error/capacidad, cabeceras e invalidación. `apps/api/test/map-references.test.js`: prueba HTTP de `/public/sites` con MISS/HIT y una consulta compartida. No se encontró una prueba de invalidación distribuida entre instancias o CDN. |

## Alcance y diferencias encontradas

- `production-api-runtime/spec.md` conserva una restricción histórica de almacenamiento exclusivamente local y una regla general contra cachés compartidas. El código actual admite Cloudinary y habilita caché para las rutas públicas indicadas. No se extrapola la regla histórica a esas rutas nuevas.
- `citizen-mobile/spec.md` conserva requisitos de perfil y sesión ciudadana. La app actual ofrece reporte sin cuenta, pendientes técnicos y favoritos públicos. La existencia de rutas antiguas de cuentas o archivos de pantalla no demuestra que sigan formando parte de su navegación actual.
- `/public/sites` filtra referencias revisadas con coordenadas, pero su SQL no exige un método de revisión oficial concreto. La revisión documental o una corrección de usuario no acredita por sí sola verificación institucional ni disponibilidad operativa.
- Las casillas de `tasks.md` son antecedentes de implementación. El cambio archivado `admin-dispatch-operations-and-cleanup` conserva comprobaciones visuales sin marcar; `operational-mvp` mantiene pendiente la tarea 12.3 del recorrido completo Android → API → MySQL → panel → Android. Esta documentación no da por realizadas esas verificaciones.
- La cobertura citada combina pruebas unitarias, HTTP con dependencias simuladas, integración MySQL y pruebas de interfaz. Debe distinguirse su ejecución efectiva al presentar resultados del proyecto.

## Comprobación de esta revisión documental

Se ejecutó `node --test apps/api/test/public-cache.test.js apps/api/test/map-references.test.js`: ocho pruebas aprobadas, sin fallos ni omisiones. Esta ejecución comprueba la utilidad de caché y las rutas de referencias con dependencias simuladas; no acredita integración MySQL, purga del CDN ni un recorrido Android. Las demás pruebas se revisaron como evidencia existente, sin volver a ejecutar sus suites.
