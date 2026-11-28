# Modernización del panel React

Validación local: 27 de noviembre de 2026. Rama `codex/preparar-fases-1-2`.

## Alcance
- Sistema visual azul institucional con shadcn/ui (Radix), Tailwind, Lucide, DM Sans y Manrope. Se mantiene React JSX y React Leaflet.
- Componentes comunes: tarjetas, campos accesibles, botones, estados, tablas paginadas, avisos, diálogos y encabezado de navegación. Menú plegable y adaptación móvil.
- Dashboard e incidentes: métricas enlazadas, listado compacto y estados legibles. Mapa con filtros laterales, búsqueda de categorías y capas seleccionables.
- Instituciones, sedes, cuentas y contactos: listado/detalle, edición contextual, confirmaciones y formularios modales donde corresponde.
- Historial y Auditoría reutilizan el mismo componente con alcance inicial diferenciado; Perfil conserva sus validaciones. Configuración presenta su alcance real sin simular ajustes editables.
- Recursos y derivaciones reutilizan botones, formularios y estados. Se conservan rutas, permisos y llamadas API.

## Evidencia
- `npm test --prefix apps/admin`: 15 archivos, 88 pruebas aprobadas. Incluye permisos, navegación, formularios, mapa, despacho, cuentas y componentes comunes; las pruebas usan servicios simulados.
- `npm run build --prefix apps/admin`: aprobado.
- `npm audit --prefix apps/admin`: 0 vulnerabilidades tras actualizar Vitest a 4.1.12.
- `git diff --check`: aprobado.
- Navegador conectado al entorno aislado: panel `http://127.0.0.1:5174`, API de pruebas en puerto 3001. Se verificaron login, Dashboard, Instituciones, Contactos, cancelación de formulario, Auditoría y mapa. Sin errores de consola al finalizar.
- Revisión responsive: 1367×768 (aproximación a 1366 por escalado de Windows), 1440×900, 1920×1080 y 391×844; sin desbordamiento horizontal del documento. Capturas finales inspeccionadas en la sesión; no se dispone de capturas anteriores equivalentes para comparación.

## Límites y pendientes
- La revisión real de navegador utilizó superadministrador; las restricciones de otros roles están cubiertas por pruebas, no por recorridos manuales completos en esta sesión.
- La base de pruebas contiene registros sintéticos y duplicados anteriores. No se limpiaron ni se reemplazaron por información ficticiamente oficial. Los selectores dependen de los catálogos existentes.
- El listado de incidentes puede demorar por la evaluación territorial de cada registro en el backend. Se recomienda paginación/consulta resumida como trabajo separado; no se modificó ese backend.
- No se ejecutaron operaciones de alta, eliminación, despacho o cambio de contraseña en el navegador. La comprobación de accesibilidad cubre etiquetas, foco y teclado, sin certificar una auditoría WCAG completa.
- No se modificaron Flutter, contratos, permisos ni datos productivos. No se realizó push ni despliegue.


## Consolidación posterior

### Matriz de cumplimiento del encargo original

| Requerimiento | Estado | Evidencia o límite |
|---|---|---|
| React JSX, Vite, Tailwind y shadcn/Radix | Completado | Configuración existente conservada, sin reinstalación |
| Diagnóstico del timeout anterior | Completado | No se reprodujo aislado; suite completa aprobada, sin aumentar tiempos |
| Azul, fuentes y tokens semánticos | Parcialmente implementado | Tokens centrales activos; subsisten reglas tradicionales utilizadas |
| Logo original | Completado | Restaurado logo.png en presentación, login y menú por solicitud expresa |
| Componentes comunes | Completado | Card, Field, Button, Alert, Dialog, Empty, Table y Popover reutilizados |
| Página pública y login | Completado | Contraste, formulario, contraseña visible y recurso original preservados |
| Navegación plegable y breadcrumbs | Parcialmente implementado | Funcional; corregido ancho móvil, pendiente nueva captura móvil final |
| Dashboard e indicadores | Parcialmente implementado | Métricas reales y enlaces; consulta reciente depende de endpoint limitado existente |
| Incidentes y prioridad | Parcialmente implementado | Consulta y detalle revisados; envío protegido contra doble clic; no E2E mutante en esta sesión |
| Mapa y filtros | Implementado con problemas | Mapa renderiza; faltan límites territoriales en entorno de pruebas y catálogo oficial utilizable |
| Instituciones, sedes y cuentas | Parcialmente implementado | Listado/detalle y edición existentes; alta y eliminación no ejecutadas manualmente |
| Contactos | Completado | Tabla, filtros y formulario modal; operaciones cubiertas por pruebas |
| Historial y auditoría | Completado | Componente compartido y paginación del servidor conservada |
| Perfil y configuración | Completado | Datos y seguridad existentes; configuración refleja alcance real, sin ajustes ficticios |
| Recursos, despachos y derivaciones | Parcialmente implementado | Administrador y detalle revisados sin escribir; mutaciones cubiertas por pruebas simuladas |
| Centro de avisos | Completado | Popover Radix, Escape, cierre externo, foco y bloqueo concurrente; lectura solo tras respuesta |
| Estados de interfaz | Parcialmente implementado | Empty común, carga, error recuperable; otros mensajes específicos conservan implementación existente |
| Eliminación completa de CSS antiguo | Pendiente | Solo se retiraron reglas demostrablemente obsoletas de Avisos; no se borraron estilos activos |
| Revisión de todos los roles/resoluciones | Parcialmente implementado | Superadmin y administrador municipal reales; operador interrumpido por pérdida de navegador |
| Accesibilidad | Parcialmente implementado | Etiquetas, foco y teclado probados; no certificación WCAG ni auditoría completa con lector |
| Build, pruebas y auditoría de dependencias | Completado | Ver resultados de ejecución entregados en la respuesta |
| Virtualización masiva | No aplicable | API actual no ofrece paginación general de incidentes; no se añadió descarga total |
| Capturas comparativas históricas | Parcialmente implementado | Evidencia local de esta sesión; no existe captura previa equivalente de cada módulo |
| Backend, DB, permisos y Flutter | No aplicable | Fuera de alcance; cambios previos ajenos preservados sin incluir en commits |

### Mejoras y mediciones
- Carga diferida de Incidentes, Instituciones, Recursos, Contactos, Historial y Perfil. Se retiró la reexportación de Organization desde Resources que acoplaba los módulos.
- JS principal: 482,80 → 357,00 kB; gzip 146,49 → 114,23 kB. Nuevo chunk común UI: 54,05 kB (19,90 gzip). Principal + UI = 411,05 kB (134,13 gzip), reducción aproximada de 14,9% / 8,4%; no es una medición de latencia ni del total descargado en todas las rutas.
- Actualizaciones simultáneas de un mismo useRemote comparten la promesa: prueba verifica 1 solicitud inicial + 1 actualización para dos llamadas concurrentes. Las actualizaciones periódicas de recursos e incidentes conservan la tabla y se suspenden con pestaña oculta.
- Reporte telefónico: bloqueo síncrono de doble envío y misma clave de idempotencia al reintentar idéntico contenido; no cambia contrato ni reglas del servidor.
- Contactos e instituciones vuelven a primera página al cambiar filtros; tablas de una sola página ya no muestran navegación inútil.
- Reemplazado el panel flotante manual de avisos por Popover Radix. Eliminadas seis reglas antiguas exclusivas de su posición, ancho y errores; no se eliminan componentes públicos reutilizables ni estilos activos.
- Navegación entre módulos reinicia posición de lectura; cambios de filtros conservan posición. Corregida la anchura del grupo de acciones móvil y los nombres largos de cuenta.

### Pruebas y evidencia
- Nuevas pruebas: cierre por Escape y foco, cierre externo sin lectura, lectura sin duplicación y fallo sin éxito ficticio, solicitudes concurrentes, error de conexión con reintento.
- Una prueba nueva presentó timeout por devolver accidentalmente un mock thenable desde beforeEach. Se corrigió el hook de preparación y se reinició el mock entre casos; no se ampliaron tiempos ni se eliminaron aserciones.
- Capturas fuera de Git: C:/Users/CompuCraft Hp i5/.codex/visualizations/2026/11/27/admin-consolidation/.
- Revisados en navegador: login, Dashboard, Instituciones, Sedes, Cuentas, Contactos, Historial, Auditoría, Configuración, Mapa, Perfil; además Unidades, Personal, recepción y detalle como administrador municipal. El entorno usa API local de pruebas, puerto 3001.
- Algunas capturas automáticas tempranas conservan transición/posición anterior; no se consideran prueba visual definitiva. Las capturas de recursos y detalle se tomaron después de comprobar encabezado específico. El navegador dejó de estar disponible antes del recorrido del operador y la comprobación del último ajuste móvil.
- Errores Vite durante HMR al separar exportaciones fueron transitorios; build posterior correcto. No se afirma consola final limpia porque no pudo repetirse tras perder acceso al navegador.
- Pendiente: confirmar operador en navegador, repetir tamaños finales, revisar todos los detalles de sedes y flujos mutantes E2E. No declarar plataforma lista para operación real por aprobar únicamente pruebas simuladas.


## Cierre de pendientes de verificación

Esta sección actualiza los pendientes de la revisión anterior; no sustituye la evidencia histórica.

- Git inicial: commit 3a1714c; cambios ajenos en admin-patterns.css, dispatch/operations.js, operational-list-performance.test.js y src.zip preservados y excluidos.
- Avisos: verificados Escape, retorno del foco al disparador y clic exterior en navegador; prueba nueva de eventos de foco simultáneos confirma una única consulta en curso. No se marca leído antes de respuesta del servidor.
- Filtros: prueba de Contactos avanza a página 2 y vuelve a resultados iniciales al filtrar. Pruebas existentes cubren filtros de instituciones, recursos, sedes, historial e incidentes; no se añadió paginación ficticia al servidor.
- Idempotencia: prueba nueva somete dos veces el formulario y verifica una sola solicitud; tras fallo de red, reintento idéntico conserva cuerpo y clave. El contrato existente exige Idempotency-Key de 1–128 caracteres y el router telefónico ya la procesa. No se alteró backend ni contrato.
- Móvil: 391×844, encabezado con controles dentro del viewport; tablas extensas desplazan su contenedor, no el documento. También revisados 1367×768, 1440×900 y 1920×1080 durante las sesiones. Sin desbordamiento del documento en las mediciones finales.
- Operador: login real DEMO, menú restringido, bandeja, detalle, control plegable, selección/limpieza de sede, mapa y perfil. No se confirmó asignación ni se alteraron incidentes en navegador.
- Administrador municipal: edición/cancelación de unidad, apertura/cancelación de registro de personal, instituciones y contactos. Funcionalidad de otros tipos institucionales comparte componentes; no se hicieron cuatro recorridos de escritura independientes.
- Superadministrador: detalle de sede con Información, Ubicación, Cobertura, Central e Historial; edición de ubicación mantiene mapa y guardar deshabilitado sin cambios; formulario de contacto abierto/cancelado; cuentas abiertas sin modificar acceso. Configuración, auditoría e historial conservan pruebas y revisión anterior.
- Corrección visual final: las sugerencias de despacho heredaban altura fija de Button y su contenido sobresalía. Ahora usan altura automática, ajuste de texto y estructura vertical; medición en navegador clientHeight=scrollHeight=121, sin recorte. Aviso de edición de recursos cambiado de éxito a información: editar no significa guardar.
- Tailwind: fuente de detección limitada a src, evitando que copias temporales de comparación contaminen clases o tiempos de compilación. No se eliminaron estilos activos.

### Medición reproducible de entrada

Comparación de commit 28a050f contra código final, usando el mismo Vite/dependencias y manifest. Baseline temporal con detección de clases limitada a src para no escanear el monorepo desde su ubicación temporal. Se recorren imports estáticos y CSS, deduplicando ficheros; no se suman rutas lazy todavía no abiertas.

| Recursos de entrada | Antes (bytes) | Después (bytes) |
|---|---:|---:|
| HTML + CSS + JS + imports compartidos | 648861 | 576643 |
| Gzip nivel 9 por archivo (estimación) | 179471 | 167167 |
| Login, incluido logo | 649227 | 578086 |
| Portada, incluida ilustración y logo | 3436985 | 3365844 |

Reducción entrada compilada: 11,1%; gzip: 6,9%. La ilustración original permanece y domina la portada. Fuentes Google externas dependen de navegador/caché y no están incluidas: esto no es una medición completa de bytes de red ni de latencia. Tampoco incluye respuestas API ni assets de mapas abiertos posteriormente. Artefacto calculado en .local/ux-modernization/final-performance.json, fuera de Git.

### Evidencia y límites del cierre

Capturas: C:/Users/CompuCraft Hp i5/.codex/visualizations/2026/11/27/admin-final/ (operador móvil/detalle/mapa/perfil; administrador edición de unidades/personal/contactos; superadministrador sedes/ubicación/cobertura/derivación/historial/cuentas/contacto/móvil).

Consola del navegador sin errores en las comprobaciones finales de Avisos y mapa operativo. El listado global de incidentes del superadministrador llegó a quedarse cargando más allá del tiempo de observación, mientras consultas institucionales cargaron; requiere diagnóstico separado de API/MySQL, no se declara resuelto ni se modifica en esta fase. Catálogos oficiales/límites faltantes en la base de pruebas siguen siendo limitación de datos, sin importarlos ni inventarlos.

Una primera ejecución completa quedó sin resultado final durante varios minutos y fue detenida; se repitió con reporter verbose para localizar progreso. No se aumentaron tiempos, eliminaron aserciones ni modificaron permisos. Los resultados de la repetición se entregan en el cierre.

Las altas, desactivaciones, despacho, avance de estado, derivación y cambios de contraseña se cubren por pruebas con API simulada; no se afirma E2E completo de escritura real. Pendientes posteriores: diagnóstico de consulta global, catálogos territoriales del entorno y una prueba operativa E2E controlada antes de uso real.

Resultado final: npm test -- --reporter=verbose: 16 archivos, 96 pruebas aprobadas, 155,67 s. Build final aprobado; npm audit: 0 vulnerabilidades; git diff --check: aprobado. No push ni migraciones.


## Validación operativa con MySQL real

### Decisiones de aislamiento y alcance

Se retomó edc6c06 sin rediseñar. MySQL confirmado mediante SELECT DATABASE(), CURRENT_USER() y VERSION(): incidencias_test, incidencias_app@localhost, 9.7.0 (el binario ejecutado difiere del 9.7.2 mencionado históricamente). Las conexiones de integración se protegieron además mediante un preload que rechaza cualquier esquema/host/puerto distinto de incidencias_test en 127.0.0.1:3306. Sin producción, migraciones ni importación territorial masiva.

Se conservaron fuera de los commits los cambios previos de admin-patterns.css, dispatch/operations.js y operational-list-performance.test.js. No se ejecutó pilot-http-flow.js porque todavía intenta acciones operativas como superadmin; tampoco pruebas de migración que contienen DROP. Las pruebas seleccionadas crean fixtures TEST identificables en el esquema aislado; sus cambios de membresías/recursos son propios de esos fixtures. No se borraron datos reales.

### Evaluación visual

Calificación técnica orientativa: **17/20**, no auditoría certificada ni ensayo con operadores reales. Jerarquía 18, consistencia 18, navegación 17, espacio 17, legibilidad 18, accesibilidad 16, adaptabilidad 17, eficiencia 15; media 17. Conserva identidad, controles comunes, foco y responsive. Penalizan formularios largos, dependencias de catálogos y demora global. La nota previa 12,5/20 fue suministrada por el usuario: no existen capturas/criterios suficientes para reproducir una comparación cuantitativa equivalente.

Capturas nuevas: C:/Users/CompuCraft Hp i5/.codex/visualizations/2026/11/27/pilot-validation/, subcarpetas operator, admin y superadmin. Se revisaron portada/login, creación y detalle operativo y supervisión del cierre; se reutiliza evidencia anterior de formularios y módulos que no cambiaron. No se afirma repetir exhaustivamente cada pantalla de todos los roles en esta fase.

### Recursos gráficos

PNG original conservado: 2787758 bytes. WebP 1200×800: 214338 bytes (-92,3%); WebP 640×427: 81662 bytes (-97,1%). Picture con srcset y sizes selecciona variante adaptada; PNG como fallback. Misma composición/ilustración y logo original sin cambios. Inspección visual del WebP y currentSrc en navegador confirman carga. La portada puede ahorrar aproximadamente 2,57 MB en escritorio; no se atribuye ese ahorro a la API.

### Fallos encontrados y corregidos

1. Reporte nuevo unverified: el select mostraba Verificado pero conservaba un valor sin opción y enviaba unverified; API devolvía 422 Verificación inválida. Se normaliza solo la selección inicial del frontend a verified, igual que pending, y se agrega regresión. El usuario aún debe guardar con motivo; no se verifica automáticamente.
2. Fechas: sesión MySQL en UTC pero mysql2 interpretaba DATETIME con zona local; reproducción: raw 2026-11-28 02:37:46 se decodificaba 07:37:46Z. timezone Z devuelve 02:37:46Z. Se configuró timezone Z en opciones del driver y se probó con MySQL real mediante SELECT de DATETIME conocido. No se reescriben fechas existentes; fixtures históricos generados con la interpretación anterior pueden conservar inconsistencias y requieren tratamiento separado.

### Diagnóstico de consulta global

GET /ops/incidents?status=reported: 200 registros, 80496 bytes, 12203,7 ms y **417 execute SQL**. Una consulta inicial tarda 8,5 ms; 200 consultas geoespaciales consumen 45364 ms acumulados (ejecutadas concurrentemente), más consultas repetidas de centros/derivaciones. Es N+1 de evaluación territorial, no el bundle React. Ya existen índices espaciales de cobertura, índices de reglas por categoría y membresías por institución/estado. La cantidad de consultas indica que solo agregar un índice no soluciona la multiplicación.

Se comparó prefiltro MBRIntersects + ST_Intersects frente a ST_Intersects en 10 registros: resultados iguales, 4398 ms contra 2337 ms acumulados. Se descartó por empeorar. La prueba EXPLAIN local no produjo un plan tabular útil en el parser de medición; no se presentan conclusiones de índice sin ese respaldo.

No se modificó el listado ni se incorporó el cambio previo ajeno de concurrencia. Propuesta posterior: evaluación por lote sobre los mismos IDs y reglas, sin filtrar antes de autorización; caché de centros solo dentro de la petición, comparación diferencial de orden/200-resultados/excepciones, y después paginación del contrato en cambio separado. Mantener permisos y respuesta exactos es requisito de aceptación. Rendimiento global sigue siendo bloqueo de piloto, no se declara corregido.

### Evidencia de integración y E2E

- Frontend: 97 pruebas aprobadas, 16 archivos; API simulada, no confundir con E2E.
- Backend inicial/final previo a actualización de dependencias: 80 aprobadas, 32 omitidas por integración opt-in. No se eliminan omisiones del resultado.
- Selección MySQL: 13/13 aprobadas (incluye pruebas puras de routing y pruebas HTTP/MySQL); adicional timezone MySQL 1/1. Cobertura fronteriza, autorización, concurrencia de asignaciones, rollback, ciclo multiinstitución y central configurable, aceptación/rechazo.
- OpenAPI: válido, 74 rutas y 4 roles.
- E2E manual real React → Express → MySQL: referencia **INC-2026-267D76D4A785**, ID 96c1faac-b9c4-4062-8a0d-b694c33cbabd, descripción E2E-PILOTO-20261127-1795833465975. Operador crea llamada de Inundación en coordenadas DEMO; distrito detectado, sugerencia municipal, verificación guardada, asignación con operador/unidad/personal, en_route → attending → resolved → closed.
- SELECT posterior confirma closed, verified, asignación cerrada, **12 eventos de historial**, **5 auditorías** y DEMO-MUN-01 available. Administrador consulta el reporte; superadmin consulta sin botón de despacho. Evidencias por rol guardadas sin contraseñas.
- Derivaciones aceptación/rechazo y recursos concurrentes: verificados mediante HTTP real + MySQL en integración; no recorrido completo equivalente con navegador. Parcialidad de destino cubierta por pruebas puras de routing; pendiente E2E completo de derivación parcial con navegador.
- Incidente sin cobertura y límites: verificados por integración/predicados y fixtures, no todos recreados manualmente en la interfaz. No se declara cubierto cada uno de los 15 escenarios a los tres niveles.

### Concurrencia y carga

Asignaciones concurrentes: HTTP/MySQL demuestra 201/409 para dos reservas incompatibles y una sola reserva activa de unidad/persona; dos instituciones compatibles pueden asignarse. Se verifican rollback y rechazo de transiciones/derivaciones repetidas. No se realizó un stress de escritura con 100 operadores.

Carga corta de /api/health/database con pool de 6 y 3 peticiones por usuario, sin pausas; datos locales, no sostenidos:

| Usuarios | Peticiones | Media ms | p95 ms | p99 ms | RPS | Errores | RSS MB |
| 1 | 3 | 3.9 | 5.7 | 5.7 | 251.2 | 0 | 82.0 |
| 10 | 30 | 14.3 | 19.3 | 19.7 | 633.9 | 0 | 82.6 |
| 30 | 90 | 30.2 | 42.6 | 48.9 | 918.6 | 0 | 91.0 |
| 50 | 150 | 37.6 | 56.4 | 61.1 | 1184.5 | 0 | 99.2 |
| 100 | 300 | 67.1 | 97.9 | 100.8 | 1340.4 | 0 | 116.1 |

La carga del endpoint operativo se detuvo con 1 usuario: 11640 ms, 0,086 RPS, sin error HTTP, por superar p95 de seguridad de 3000 ms. No se ejecutaron 10–100 sobre ese endpoint para evitar saturar el equipo. CPU del proceso de medición se registró en microsegundos/tiempo acumulado; no representa CPU total de MySQL ni porcentaje del equipo. No se midió CPU/memoria independiente de mysqld; pendiente para campaña sostenida. Resultado de health no demuestra capacidad de atención operativa ni nacional.

### Territorio

GeoJSON existente: 124 códigos únicos con formato 05xxxx y 11 provincias, descarga 2026-11-19; referenciaOnly true y geometría simplificada. Capa INDECI consultada confirma UBI_DIST/UBI_PROV, polígonos y formato GeoJSON: https://geosinpad.indeci.gob.pe/indeci/rest/services/LimitesAdministrativos/limitesAdministrativos/MapServer/0 . La fuente INEI consultada no estuvo accesible en esta sesión; no se da por contrastada la vigencia legal de cada distrito.

El esquema de pruebas mezcla fixtures y simulaciones; is_demo=FALSE por sí solo no acredita una sede real. Conteo no-DEMO encontrado: 7 departamentos, 7 provincias, 6 distritos y 130 sedes; muchos son fixtures de pruebas previas. No se consideran catálogo oficial. Pendiente: contrastar UBIGEO contra padrón INEI vigente, versionar fuente/fecha, validar topología y SRID, revisar cambios distritales y validar cada sede con institución antes de importación. Separar límite administrativo, cobertura operativa y ámbito de central. No se importó ni reemplazó ningún dato territorial.

### Dictamen

**Aún no listo para piloto operativo institucional.** Flujo municipal real cerrado y controles principales verificables; faltan resolver consulta global, catálogo/coberturas institucionales validados, E2E de derivación parcial y otros recorridos completos, campaña sostenida de carga y revisión de tiempos históricos. Requiere además revisar auditoría de dependencias final antes de despliegue. Sin despliegue ni push, sin cambios de permisos, esquema o reglas de negocio.


### Resultado final y registro de decisiones

- Frontend final: 97/97 pruebas, build aprobado.
- Backend con dependencias actualizadas: 80 aprobadas, 33 omitidas (113 totales). Una omisión adicional es la prueba UTC MySQL opt-in; su ejecución real separada aprueba.
- Integración final tras actualizar dependencias: **6/6 aprobadas**, 0 omitidas, 24,55 s (cobertura, UTC, asignación concurrente, ciclo, rollback y centrales). La selección anterior de 13 incluía ocho pruebas puras de routing: no sumar como casos MySQL distintos.
- npm audit frontend: 0. Backend: de 10 vulnerabilidades (2 altas) a **6 moderadas transitivas** tras actualizar 8 paquetes compatibles. Segundo audit fix sin force no redujo más; no se fuerzan versiones mayores. Debe revisarse la cadena Firebase/Google (glob/minimatch/rimraf/gaxios/google-gax) antes de producción.
- Cambios funcionales deliberados: solo selección inicial válida de verificación y decodificación UTC. Sin permisos nuevos, migraciones, cambios de polígonos ni despacho automático.
- Original de la ilustración y logo intactos. Datos TEST/E2E conservados e identificables para inspección; no limpieza destructiva.
- La prueba de rendimiento con filtro stats sin fechas devolvió 422; se corrigió el generador de medición agregando intervalo y devolvió 200 en 20,9 ms. No era un fallo de la API.
- No se ejecutó carga operativa 10–100 tras superar umbral con 1 usuario. Los 100 usuarios de health son una ráfaga de diagnóstico, no capacidad operativa demostrada.
- Corrección UTC verificada por SELECT real con valor fijo y prueba automatizada; no se afirma reparación retroactiva de fechas históricas.
- El diagnóstico no resuelve el N+1 global: propuesta por lotes documentada, sin implantar una reescritura no demostrada. Se descarta prefiltro espacial más lento.
- Producción queda sin tocar; no deploy ni push. Antes de piloto: resolver N+1, validar cobertura institucional y vigencia territorial, completar matriz E2E de derivación parcial y campaña de carga representativa, y aceptar/remediar avisos transitivos.


## Optimización territorial por lotes (2026-11-28)

### Implementación y límites

- GET /api/v1/ops/incidents conserva consulta, filtros, orden created_at/id y máximo de 200 resultados visibles. Se autoriza el lote antes de evaluar/enviar su routing.
- incidentScopes reutiliza literalmente las condiciones de hasIncidentScope en SQL correlacionado por conjunto: membresías por rol/sede, asignaciones existentes, ST_Intersects, reglas activas y centrales/derivaciones. Una consulta de metadatos y otra por membresía elegible, no por incidente. El control individual se conserva para otros endpoints.
- assessRoutingBatch recupera reglas, intersecciones/estado de sedes y personal, derivaciones y centrales en hasta cuatro consultas por página. Conserva especificidad/prioridad/ID de regla, estados activos y clasificación compartida routingAssessment.
- Los puntos con igual WKB **y SRID** se evalúan una vez dentro de la petición; se mantienen distrito, categoría, subcategoría y derivaciones de cada incidente por separado. El representante es una ubicación exactamente idéntica, no un centroide ni una aproximación. Sin caché global ni cambio de geometrías.
- Primera alternativa (unión espacial sobre cada incidente) excedió 20 s y fue sustituida. ONLY_FULL_GROUP_BY detectó una expresión agrupada incompleta al añadir SRID; se corrigió la expresión, sin relajar sql_mode.
- El bloque local previo de concurrencia por seis en operations.js se reemplazó por el lote como parte de este cambio; copia íntegra previa conservada en .local/batch-routing/operations-before.js. admin-patterns.css y el test local no versionado se conservan fuera del commit.

### Equivalencia y rendimiento

Comparación anterior/nueva intercalada, misma conexión local incidencias_test, mismo usuario/roles/membresías y filtros, sin escrituras durante la comparación. La referencia es el archivo local anterior (incluye concurrencia por seis), no una simulación del resultado.

- Superadmin, reported, tres repeticiones: anterior mediana 11496.8 ms (rango 11372.9–11612.0); lote mediana 2191.6 ms (rango 2076.7–2246.8). Son tiempos de servicio, sin login/transporte HTTP.
- Consultas internas: 417 → 5; 200 incidentes y 80993 bytes idénticos entre las dos versiones en la comparación final.
- HTTP medido antes: 423 consultas / 11577,4 ms. Primera medición HTTP del lote: 11 consultas / 1807,4 ms (incluye consultas de autenticación). La muestra inicial y la comparación final difieren por fixtures añadidos por integración; por eso la equivalencia estricta se fundamenta en los pares finales sobre los mismos datos, no en tamaños históricos.
- La evaluación territorial deja de hacer consultas por incidente: pruebas de 1, 10 y 200 IDs mantienen cuatro consultas. Las páginas adicionales y membresías sí pueden aumentar consultas. El coste geométrico sigue creciendo con el número de puntos distintos; no se promete tiempo constante ni inferior a 1 s.
- Objetivo inferior a 1 s **no alcanzado**. No se ejecutó carga de decenas de usuarios.
- Comparación exacta (deepEqual) de respuestas para SuperAdministrador, AdministradorInstitucional y Operador: reported, closed y reported+exception. Preserva IDs, campos, prioridades, orden, destinos y excepciones; incluye recorrido de páginas para completar los resultados autorizados.
- Comparación MySQL adicional de 40 incidentes: routing individual vs lote y acceso individual vs lote para administrador y operador. Aprobada, solo lecturas.
- Pruebas específicas: compartido PNP/SAMU, sede inactiva, falta de cobertura/ubicación, usuario sin membresía y consultas constantes. ST_Intersects se conserva; prueba MySQL de límites y pruebas reales de centrales/reserva/ciclo existentes aprobadas. No se importaron polígonos ni se ejecutaron migraciones.

### Validación y resultado pendiente

- Nuevas pruebas puras: 3/3 aprobadas. Nueva equivalencia MySQL: 1/1 aprobada.
- Integración existente seleccionada: 5/5 aprobadas (cobertura, reservas concurrentes, ciclo, rollback y centrales).
- Backend versionado + archivos nuevos: 116 pruebas, 82 aprobadas, 34 omitidas por opt-in/configuración, 0 fallidas. La prueba nueva MySQL omitida en esa ejecución se ejecutó separadamente con RUN_MYSQL_INTEGRATION=1.
- npm test sobre TODO el directorio local, antes de agregar los tests nuevos: 79 aprobadas, 33 omitidas y 1 fallida en operational-list-performance.test.js (archivo ajeno no versionado). Su mock solo reconoce la consulta individual anterior y lanza Unexpected query ante el lote. Se conserva sin sobrescribirlo ni retirar aserciones; hay que adaptar su fixture al nuevo protocolo de consultas antes de afirmar que npm test completo local está verde.
- Frontend 97/97 aprobadas, sin cambios de diseño. OpenAPI válido: 74 rutas, 4 roles. git diff --check aprobado.
- No se elimina autorización ni se cambia el contrato o la paginación. Ninguna operación en producción, migración o push. Pendientes: adaptar la prueba local ajena con su propietario y seguir reduciendo el coste geométrico para lograr <1 s.
- Evidencia local: .local/batch-routing/equivalence.json, compare-final.log, batch-mysql-final.log, backend-tracked.log, integration.log, frontend.log. Las credenciales no forman parte de estos artefactos versionados.
