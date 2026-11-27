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
