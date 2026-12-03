# Evaluación del sistema por actor

Fecha: 2 de diciembre de 2026 · Entorno local (API, panel y app Android en un TECNO KJ6 por depuración Wi‑Fi).

## Método

Cada módulo se recorrió como lo usaría cada actor, en tres frentes:

- **Recorrido real:** la app en el teléfono, con capturas de pantalla, y el panel web en el navegador.
- **Revisión de código por rol:** apoyada por Codex (dos revisiones de solo lectura y dos tareas de corrección acotadas, revisadas antes de aceptarlas) y contrastada contra las especificaciones de OpenSpec antes de cambiar nada.
- **Pruebas automáticas:** 100 del panel, 50 de la app, 88 de la API y 5 escenarios E2E.

Estados: **Corregido** (cambiado y probado), **Por diseño** (la especificación lo exige así) y **Pendiente**.

## Actores y lo que necesitan

| Actor | Dónde trabaja | Tarea principal |
| --- | --- | --- |
| Ciudadano | App Android, sin cuenta | Reportar con ubicación y foto, ver el mapa público, llamar a contactos de emergencia |
| Operador | Panel web | Atender incidentes de su sede, registrar llamadas, avanzar la atención |
| Administrador institucional | Panel web | Verificar y priorizar, asignar sedes, gestionar sedes, unidades, personal y contactos |
| Supervisión (SuperAdministrador) | Panel web | Ver todo el territorio, auditar, administrar instituciones y cuentas |

## Ciudadano (app Android)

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

## Operador (panel web)

| Hallazgo | Impacto | Estado |
| --- | --- | --- |
| Puede verificar, priorizar y asignar sedes. | — | Por diseño: el escenario «Selección por operador institucional» de `openspec/specs/incident-dispatch` lo permite. |
| El mapa le ofrecía «Revisar referencias institucionales», que lleva a una pantalla que tiene prohibida. | Media | Corregido: el enlace solo aparece para administración. |
| El Dashboard no se actualizaba mientras estaba abierto. | Media | Corregido: se renueva cada 30 s con la pestaña visible. |

## Administrador institucional (panel web)

| Hallazgo | Impacto | Estado |
| --- | --- | --- |
| Una unidad fuera de servicio no se podía recuperar y no había forma de enviarla a mantenimiento. | Alta | Corregido: acciones «Reactivar», «Mantenimiento» y «Marcar disponible» según las transiciones de la API. |
| «Desactivar» aparecía en unidades en servicio, y la API lo rechazaba. | Media | Corregido: solo se ofrece en unidades disponibles o en mantenimiento; en servicio se explica por qué no. |
| El personal desactivado no se podía reactivar. | Media | Corregido: botón «Reactivar». |
| Un contacto de emergencia desactivado no se podía volver a publicar. | Media | Corregido: `POST /admin/directory/{id}/reactivate` con auditoría y botón «Publicar nuevamente», documentado en OpenAPI y con pruebas de API y panel. |
| Si una cuenta administra varias instituciones, al editar un recurso se ofrecen sedes de otra institución, que la API rechaza. | Baja | Corregido: al editar solo se ofrecen sedes de la institución del recurso. |
| El menú dice «Instituciones», aunque ahí también se gestionan sedes y accesos. | Baja | Corregido: «Sedes y accesos» para la administración institucional; pruebas E2E actualizadas. |

## Supervisión (SuperAdministrador)

| Hallazgo | Impacto | Estado |
| --- | --- | --- |
| El detalle de incidente es de solo consulta para este rol. | — | Por diseño: la supervisión no opera la atención. |
| Panel sin delimitación clara entre zonas y con color en exceso. | Media | Corregido: patrón «inset» de shadcn/ui con superficies neutras. |

## Pendientes fuera del alcance de esta revisión

- Prueba física completa Android → panel → Android con GPS, cámara y notificaciones (tarea 12.3 de `operational-mvp`).
- Despliegue con dominio, CDN y CD: el proyecto se trabaja solo en local.
