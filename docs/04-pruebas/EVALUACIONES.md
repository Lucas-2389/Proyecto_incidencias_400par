# Evaluaciones del sistema

Consolidación documental: 8 de diciembre de 2026. Cada sección conserva sus resultados y límites de ejecución; las cifras históricas no describen la suite actual.

## Piloto de octubre — 6 y 7 de octubre de 2026

El flujo histórico incluía login e historial ciudadano; sus pendientes corresponden a aquella ejecución, no a una nueva comprobación del estado actual.

Fechas de ejecución: 2026-10-06 y 2026-10-07. Cambio OpenSpec: `operational-mvp`. Esta evidencia corresponde a bases `_test` aisladas y datos ficticios de Ayacucho; la base operativa `incidencias` no recibió migraciones ni seeds.

### Comprobaciones ejecutadas

| Comprobación | Resultado observado |
| --- | --- |
| `docker compose ps` | MySQL 9.7.2 en `127.0.0.1:3307`, contenedor `healthy`. |
| `db:migrate:test` sobre `incidencias_full_test` | `0/10` migraciones nuevas; checksums ya aplicados. |
| Seeds de referencia y DEMO sobre esa base | 4 roles, 16 categorías, 4 instituciones y 3 incidentes DEMO. |
| `RUN_MYSQL_INTEGRATION=1`, `DB_TEST_NAME=incidencias_full_test`, `npm --prefix apps/api test` | 57/57 pruebas aprobadas, 0 omitidas. Incluye health checks, autenticación, RBAC, GIS, fotos, idempotencia, concurrencia, auditoría y rollback. |
| `npm --prefix apps/admin test` y `npm --prefix apps/admin run build` | 4/4 pruebas aprobadas y build Vite completo. |
| `flutter analyze --no-pub` y `flutter test --no-pub` en `apps/mobile` | Sin problemas de análisis y 6/6 pruebas aprobadas. GPS, ubicación manual, referencia, foto pendiente y navegación. |
| `npm --prefix apps/api run contract:check` | OpenAPI válido: 58 rutas, 4 roles. |
| `openspec validate operational-mvp --strict` | Cambio válido. |
| API real en puerto 3107 contra `incidencias_full_test` | `/api/health` devolvió `ok`; `/api/health/database` devolvió `connected`; catálogo 23 entradas y directorio público 6 en esta base de pruebas. |
| `flutter build apk --debug --no-pub --dart-define=API_BASE_URL=http://10.0.2.2:3000/api/v1` | APK de depuración construido con JDK 17 y Android SDK local. Gradle usa 2 GB y Kotlin incremental desactivado porque el caché Pub está en `C:` y el proyecto en `D:`. |
| Emulador `Medium_Phone_API_37.0` | ADB confirmó `sys.boot_completed=1`; APK instalado (`Success`), `MainActivity` activa y pantalla Inicio/Invitado visible. El AVD mostró ANR de Pixel Launcher y System UI durante los siguientes pasos. |

Las pruebas de health checks simularon MySQL inaccesible y credenciales erróneas y comprobaron HTTP 503 genérico sin exponer la contraseña; la suite integrada también rechazó acceso cruzado y foto inválida. Las pruebas Flutter simularon pérdida y retorno de red con el mismo `clientRequestId`, sin crear un segundo pendiente. Los logs HTTP omiten cuerpos, consultas, tokens y encabezados.

El 2026-10-07 se repitieron las verificaciones tras ajustar la compilación Android: `flutter analyze` sin problemas, `flutter test` 6/6, API/MySQL 57/57, panel React 4/4, OpenAPI 58 rutas y `openspec validate operational-mvp --strict` válido. El APK compiló y abrió en el AVD, con la limitación de memoria descrita abajo.

### Recorrido HTTP integrado

Se creó `incidencias_e2e2_test` como base vacía separada. `incidencias_app` recibió permisos solo para esa base. Se aplicaron 10/10 migraciones y el seed DEMO explícito: 4 instituciones y 3 incidentes iniciales. Una contraseña DEMO y un `JWT_SECRET` aleatorios se guardaron exclusivamente en `apps/api/.local/e2e-credentials.json`, ignorado por Git. El backend usó `incidencias_app`, no `root`. La base `incidencias_e2e_test` también quedó migrada y sembrada tras un primer intento: login respondió 503 porque faltaba `JWT_SECRET`; no se borró ni se reutilizó para el segundo intento.

`node apps/api/scripts/pilot-http-flow.js`, con `DB_TEST_NAME=incidencias_e2e2_test` y esas dos variables locales, verificó por HTTP:

1. Login ciudadano y SuperAdministrador DEMO, categoría de incendio y tres reportes con coordenadas, precisión y `clientRequestId` distintos. La corrección de ubicación en la interfaz Flutter se verificó por prueba de widget.
2. Reenvío idéntico de uno de los reportes con la misma referencia, sin duplicarlo.
3. Foto PNG válida adjunta tras confirmar; reporte visible solo en el historial propio.
4. Sugerencia de Bomberos, verificación, asignación de sede, Operador, unidad y personal.
5. Estados `reported → verifying → assigned → en_route → attending → resolved → closed`; detalle ciudadano final `closed` y avisos internos.
6. Bandeja institucional, mapa con puntos autorizados, mapa de calor público agregado, directorio nacional DEMO y auditoría de estados.

Salida observada: referencia `INC-2026-E6A5D564AA9C`, estado `closed`, 1 evidencia, 10 avisos, 9 incidentes visibles en mapa operativo, 1 celda pública, 1 contacto y 6 eventos de auditoría para el incidente. La interfaz React tiene pruebas de flujo independientes; este recorrido usó sus endpoints, sin controlar una sesión visual de React. La app Flutter tiene pruebas de interacción, pero tampoco participó como cliente Android real en este recorrido.

El recorrido se repitió sin reiniciar ni vaciar la base y volvió a cerrar otro incidente (`INC-2026-DAAC155DA7D1`); quedaron 1 evidencia, 1 celda pública, 1 contacto y 6 eventos de auditoría asociados a ese segundo incidente.

### Pendiente para cerrar las 105 tareas

La tarea 12.3 permanece abierta: ejecutar de principio a fin **en Android**, conectando la app Flutter, API, MySQL y panel React, y confirmar visualmente el retorno al móvil. Android SDK y el AVD ya están instalados. El APK compiló, se instaló y abrió. El AVD API 37 con Play Store mostró ANR de Pixel Launcher/System UI en este equipo de 8 GB; un segundo arranque con `-memory 1536` volvió a mostrar ANR.

El 2026-10-07 se usó un TECNO SPARK 20 Pro con Android 13 mediante ADB inalámbrico y `adb reverse tcp:3000 tcp:3000`. La app se instaló, registró una cuenta ciudadana de prueba y cargó catálogo, directorio y mapa desde la API real. En Android se seleccionó GPS (la interfaz mostró 5 m de precisión), categoría Incendio, una descripción marcada DEMO y una imagen sintética de prueba. La API confirmó el reporte `INC-2026-4EBE7E23588C` con estado `reported`. La primera subida de foto devolvió 503 porque el proceso API de esa sesión carecía de `EVIDENCE_DIR`; la app mantuvo la referencia y mostró una foto pendiente de reintento. No se registran aquí las coordenadas reales del teléfono. Después se reinició la API con `EVIDENCE_DIR`, pero aún faltan verificar en el teléfono el reintento de foto, la clasificación/asignación/estados en el panel y el retorno final a **Mis reportes**. Por ello 12.3 sigue sin marcar.

Comprobación adicional del equipo HP Laptop 15-dy5xxx: Windows informa `HypervisorPresent=True`, WSL 2 `docker-desktop` funciona y `emulator-check.exe accel` indicó que WHPX está instalado y utilizable. No se requiere un cambio de BIOS para este AVD. Para terminar 12.3 se necesita un teléfono Android con depuración USB o un AVD más ligero en un equipo con memoria suficiente; repetir el recorrido descrito arriba y registrar referencia, foto, estados y retorno visual al móvil.

No se ejecutó `openspec archive`; no se alteró el volumen ni se eliminó ninguna base. Antes de usar datos reales o despliegue público siguen pendientes la validación legal, límites oficiales, almacenamiento compartido de fotos y prueba de carga; son riesgos posteriores al piloto descritos en el SDD.

## Mapa y referencias — 19 de noviembre de 2026

### Preparación reproducible

Fecha de esta evaluación: 19 de noviembre de 2026. Con MySQL local disponible y `apps/api/.env` configurado para desarrollo, usuario `incidencias_app` y base `incidencias`:

```powershell
npm.cmd run db:migrate:app --prefix apps/api
node apps/api/scripts/prepare-local-evaluation.js --apply-local
npm.cmd start --prefix apps/api
# En otra terminal:
npm.cmd run dev --prefix apps/admin
```

El preparador rechaza hosts remotos y producción. Es idempotente: no sobrescribe registros existentes. No genera notificaciones ni asignaciones. No utilizarlo para producción.

### Ocho casos ficticios

Todos llevan `is_demo=true`, referencia EVAL y descripción SIMULACIÓN DE EVALUACIÓN. No representan emergencias reales. Comparten un punto aproximado deliberado para probar agrupación; no acredita la ubicación de ningún suceso.

| Referencia | Caso | Evaluación manual sugerida |
|---|---|---|
| EVAL-AY-001 | Agua acumulada, prioridad alta | Verificar, priorizar y ensayar coordinación municipal. |
| EVAL-AY-002 | Tierra y piedras en vía, alta | Comprobar acceso y registrar el motivo de la verificación. |
| EVAL-AY-003 | Humo en comercio, crítica | Revisar derivación a Bomberos, sin despacho real. |
| EVAL-AY-004 | Posible dificultad respiratoria, crítica | Practicar coordinación SAMU sin paciente ni llamada real. |
| EVAL-AY-005 | Colisión, alta | Revisar coordinación interinstitucional y disponibilidad de recursos. |
| EVAL-AY-006 | Sustracción ficticia, normal | Revisar competencia PNP y permisos de acceso. |
| EVAL-AY-007 | Aviso incompleto de humo, normal | Practicar conclusión no verificable con motivo explícito. |
| EVAL-AY-008 | Segundo aviso de agua, normal | Contrastar con 001 antes de marcar duplicado. |

En Mapa, escoger un periodo que incluya la preparación y activar Reportes. Comprobar número del grupo, símbolos de categorías, alerta de prioridad alta/crítica y etiqueta de simulación en el popup. Cambiar categorías sin perder zoom ni desplazamiento. La visibilidad sigue los permisos del perfil; no se amplía para la evaluación.

### Referencias institucionales

Se incorporan siete candidatos documentales, separados de las sedes operativas. Sus direcciones y fuentes necesitan revisión; ninguna coordenada se inventa. No se incluye una base SAMU sin evidencia ni se convierte DIRESA en SAMU. La información de Bomberos histórica no demuestra vigencia actual.

En Instituciones o Directorio se consultan fuentes y pendientes. Solo el superadministrador registra una ubicación con coordenadas, método, URL de evidencia y notas. La API exige coincidencia inequívoca con el distrito de la cartografía operativa cargada; los límites regionales de consulta no habilitan por sí solos nuevos distritos operativos. Una revisión se audita y puede retirarse sin borrar la referencia. No guardar coordenadas ficticias para hacer aparecer sedes.

Una ubicación revisada aparece al actualizar el mapa y activar su entidad; continúa siendo referencia documental y no permite despachar recursos. No equivale a certificación legal ni confirma disponibilidad institucional.

### Verificación ejecutada — 19 de noviembre de 2026

- Backend: 94 pruebas, 64 aprobadas, 30 omitidas por configuración de integración y 0 fallidas. Las omitidas no se consideran aprobadas.
- Panel: 68 pruebas aprobadas; compilación de producción correcta.
- Contrato OpenAPI: 68 rutas válidas. `git diff --check` sin errores.
- MySQL local: migración 015 aplicada; segunda ejecución del preparador agrega 0 referencias y 0 incidentes, sin notificaciones.
- HTTP local: ambos health checks 200; referencias sin sesión 401; consulta municipal 200 con siete pendientes; intento de revisión municipal 403; coordenadas inválidas del superadministrador 422.
- Edge mediante Playwright (plugin Browser no disponible): consulta de siete fichas pendientes y activación de Reportes con marcador agrupado y alerta de prioridad. Sin errores JavaScript; ancho móvil de 390 px sin desbordamiento horizontal. La cuenta municipal vio tres reportes autorizados; no se amplió su acceso para mostrar los ocho escenarios.
- No se ejecutó despliegue, commit ni push, ni se verificaron coordenadas reales mediante esta prueba.

### Ampliación municipal regional — 19 de noviembre de 2026

Se incorporó el inventario de 124 municipalidades del directorio INEI 2026, con direcciones e identificación distrital. La fuente informa vigencia de datos al 13/03/2026; las páginas de sedes se consultaron el 19/11/2026. Las coordenadas de capitales del Excel no se utilizaron para ubicar sedes.

- Vista previa contra MySQL local: 33 puntos publicados dentro del distrito, dos en conflicto y 89 sin coordenadas extraíbles. Los 91 pendientes del inventario permanecen sin marcador.
- Primera carga: 120 fichas creadas, tres actualizadas y una revisión previa conservada, con 123 eventos de auditoría. Segunda carga: cero altas y cero actualizaciones; 33 revisiones conservadas. Cero notificaciones.
- Consulta SQL posterior: 126 fichas municipales en 124 distritos (incluye dos sedes secundarias de Carmen Alto previas), 33 con ubicación. No se reemplazaron las sedes operativas ni los ejemplos.
- Backend: 98 pruebas, 68 aprobadas, 30 omitidas por configuración de integración y cero fallidas. Panel: 68 aprobadas. Build de React y contrato de 68 rutas correctos. Health y database health locales: 200. `git diff --check` sin errores.
- Edge/Playwright: 33 marcadores municipales con simulación desactivada, cuatro al seleccionar Huanta; búsqueda «Andres Avelino» encuentra una ficha revisada, filtros de revisión y lotes de 12 fichas operativos. Escritorio y móvil 390 px, sin desbordamiento, errores JavaScript, errores de consola ni overlay de Vite. Se esperó la carga de teselas antes de capturar el mapa.
- La validación de referencias usa el interior del polígono regional con `ST_Contains`; la cobertura de atención y asignaciones conserva su lógica operativa independiente. La revisión documental no es certificación legal ni confirmación de disponibilidad.
- Todo se ejecutó en desarrollo local con `incidencias_app`. No hubo importación en Aiven, despliegue, commit ni push.

## Evaluación por actor — 2 de diciembre de 2026

Fecha: 2 de diciembre de 2026 · Entorno local (API, panel y app Android en un TECNO KJ6 por depuración Wi‑Fi).

### Método

Cada módulo se recorrió como lo usaría cada actor, en tres frentes:

- **Recorrido real:** la app en el teléfono, con capturas de pantalla, y el panel web en el navegador.
- **Revisión de código por rol:** apoyada por Codex (dos revisiones de solo lectura y dos tareas de corrección acotadas, revisadas antes de aceptarlas) y contrastada contra las especificaciones de OpenSpec antes de cambiar nada.
- **Pruebas automáticas:** 100 del panel, 50 de la app, 88 de la API y 5 escenarios E2E.

Estados: **Corregido** (cambiado y probado), **Por diseño** (la especificación lo exige así) y **Pendiente**.

### Actores y lo que necesitan

| Actor | Dónde trabaja | Tarea principal |
| --- | --- | --- |
| Ciudadano | App Android, sin cuenta | Reportar con ubicación y foto, ver el mapa público, llamar a contactos de emergencia |
| Operador | Panel web | Atender incidentes de su sede, registrar llamadas, avanzar la atención |
| Administrador institucional | Panel web | Verificar y priorizar, asignar sedes, gestionar sedes, unidades, personal y contactos |
| Supervisión (SuperAdministrador) | Panel web | Ver todo el territorio, auditar, administrar instituciones y cuentas |

### Ciudadano (app Android)

| Hallazgo | Impacto | Estado |
| --- | --- | --- |
| En Reportar, el mapa capturaba el desplazamiento: si el dedo caía sobre él, el formulario no se movía. | Alta | Corregido: un dedo desplaza la pantalla; un toque marca el punto; dos dedos acercan o mueven el mapa. |
| La confirmación mostraba «Estado: reported», un código interno en inglés. | Alta | Corregido: muestra el estado en español. |
| Los pasos «1 · Describe…» eran etiquetas fijas y ocupaban cuatro filas. | Media | Corregido: barra de avance de cuatro tramos que se completa en verde. |
| El formulario era una sola columna sin zonas. | Media | Corregido: secciones «1 · ¿Qué pasó?», «2 · ¿Dónde ocurrió?», «3 · Foto (opcional)». |
| La ayuda de «Usar mi ubicación» iba en 11 px junto al botón; las etiquetas largas se cortaban con texto grande. | Media | Corregido: botón a lo ancho, ayuda legible debajo y etiquetas más cortas. |
| En Mapa, «Lugar seleccionado» era una franja aparte con su propio desplazamiento, y los avisos cambiaban el tamaño del mapa. | Alta | Corregido: el mapa ocupa todo el espacio, el punto tocado lleva un pin y la información flota encima. |
| Mensajes como «No se pudo conectar con la PC» llegaban al ciudadano. | Media | Corregido: textos para el usuario final. |
| Faltaban 110 (Policía de Carreteras) y 115 (Defensa Civil) sin conexión. | Media | Corregido, con fuente oficial en [FUENTES_OFICIALES.md](../06-anexos/FUENTES_OFICIALES.md). |
| En Contactos, la indicación decía «Toca un teléfono», pero solo respondía el ícono de llamada. | Alta | Corregido: toda la tarjeta abre el marcador. |
| «Tus envíos» mostraba lo mismo mientras cargaba, si fallaba o si no había envíos, y no se actualizaba tras un reintento automático. | Alta | Corregido: estados de carga, error con «Reintentar» y vacío; la lista se refresca al terminar el reintento. |
| Alertas y Mis reportes podían mostrar datos anteriores como actuales al cambiar de distrito o recargar. | Alta | Corregido: indicador de actualización y sin datos viejos. |
| El selector de fechas del mapa aparecía en inglés. | Media | Corregido: localización en español. |
| Un reporte público retirado solo decía «No disponible», y «Restablecer favoritos» borraba todo sin confirmar. | Media | Corregido: mensaje claro con opción de quitarlo y confirmación antes de borrar. |
| Notificaciones vacías sin explicación; estados desconocidos mostrados como código. | Baja | Corregido: «Aún no tienes notificaciones» y «Estado pendiente de actualizar». |
| La presentación indicaba «Abre Contactos» sin acceso directo. | Media | Corregido: botón «Ver contactos de emergencia». |
| En Alertas, Perfil, Presentación y Mis reportes desaparece la barra inferior y Atrás puede cerrar la app. | Media | Corregido: Atrás vuelve a Inicio y esas secciones tienen una flecha «Inicio». |
| El título de la barra se cortaba con texto grande («Contac…»). | Baja | Corregido: el título se ajusta al espacio. |

### Operador (panel web)

| Hallazgo | Impacto | Estado |
| --- | --- | --- |
| Puede verificar, priorizar y asignar sedes. | — | Por diseño: el escenario «Selección por operador institucional» de `openspec/specs/incident-dispatch` lo permite. |
| El mapa le ofrecía «Revisar referencias institucionales», que lleva a una pantalla que tiene prohibida. | Media | Corregido: el enlace solo aparece para administración. |
| El Dashboard no se actualizaba mientras estaba abierto. | Media | Corregido: se renueva cada 30 s con la pestaña visible. |

### Administrador institucional (panel web)

| Hallazgo | Impacto | Estado |
| --- | --- | --- |
| Una unidad fuera de servicio no se podía recuperar y no había forma de enviarla a mantenimiento. | Alta | Corregido: acciones «Reactivar», «Mantenimiento» y «Marcar disponible» según las transiciones de la API. |
| «Desactivar» aparecía en unidades en servicio, y la API lo rechazaba. | Media | Corregido: solo se ofrece en unidades disponibles o en mantenimiento; en servicio se explica por qué no. |
| El personal desactivado no se podía reactivar. | Media | Corregido: botón «Reactivar». |
| Un contacto de emergencia desactivado no se podía volver a publicar. | Media | Corregido: `POST /admin/directory/{id}/reactivate` con auditoría y botón «Publicar nuevamente», documentado en OpenAPI y con pruebas de API y panel. |
| Si una cuenta administra varias instituciones, al editar un recurso se ofrecen sedes de otra institución, que la API rechaza. | Baja | Corregido: al editar solo se ofrecen sedes de la institución del recurso. |
| El menú dice «Instituciones», aunque ahí también se gestionan sedes y accesos. | Baja | Corregido: «Sedes y accesos» para la administración institucional; pruebas E2E actualizadas. |

### Supervisión (SuperAdministrador)

| Hallazgo | Impacto | Estado |
| --- | --- | --- |
| El detalle de incidente es de solo consulta para este rol. | — | Por diseño: la supervisión no opera la atención. |
| Panel sin delimitación clara entre zonas y con color en exceso. | Media | Corregido: patrón «inset» de shadcn/ui con superficies neutras. |

### Pendientes fuera del alcance de esta revisión

- Prueba física completa Android → panel → Android con GPS, cámara y notificaciones (tarea 12.3 de `operational-mvp`).
- Despliegue con dominio, CDN y CD: el proyecto se trabaja solo en local.
