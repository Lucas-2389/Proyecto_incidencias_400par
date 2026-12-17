# Guía de prueba manual: del reporte ciudadano a la respuesta de la entidad

## 1. Preparación

| Persona | Preparación y tarea | Resultado (OK / Falla / Observación) |
| --- | --- | --- |
| Responsable del entorno | Dejar la PC encendida, la API y el panel funcionando, la base de datos disponible y los seeds `seed-reference.js` y `seed-demo.js` aplicados. Compartir las direcciones de acceso y la contraseña DEMO por separado. | |
| Ciudadano | Usar un teléfono Android con la app instalada y conexión a la API. Crear reportes ficticios. Consultar recepción y seguimiento. | |
| Persona institucional | Usar el panel en la PC. Cambiar de cuenta según la entidad. Verificar, priorizar, asignar y avanzar la atención. No hacen falta cinco personas. | |
| Ambas personas | Coordinar cada paso antes de avanzar. Anotar la referencia de cada reporte. Usar descripciones como «PRUEBA MANUAL: incendio simulado». No usar datos personales. | |

Marcar el punto en el mapa de Reportar, cerca de la Plaza de Armas de Ayacucho: latitud aproximada **-13.1588**, longitud **-74.2239**. Las zonas de cobertura del piloto incluyen ese punto. No usar la ubicación real del teléfono si está fuera de esa zona. Las coordenadas son una referencia para ubicar el punto; no se presupone un campo para escribirlas.

Ejecutar PNP como invitado. Antes de los otros cuatro casos, iniciar sesión ciudadana desde Perfil. Así se prueban ambos modos. Reportar permite enviar sin cuenta. La foto y el teléfono son opcionales. En Emergencia médica y Accidente de tránsito, el cuestionario SAMU es opcional.

| Comprobación inicial en Android | Resultado esperado | Resultado (OK / Falla / Observación) |
| --- | --- | --- |
| Abrir Mapa público y centrar Ayacucho. | Carga los reportes públicos. Por defecto consulta los últimos 7 días. Revisar filtros de categoría, distrito y fechas si falta un reporte. | |
| Abrir Contactos. | Permite consultar el directorio. No realizar llamadas durante la prueba. | |
| Abrir Alertas. Pulsar Actualizar alertas. | Muestra publicaciones vigentes generales y del distrito seleccionado, si existen. Esta pantalla no es el seguimiento del reporte. | |
| Abrir Perfil e iniciar sesión cuando corresponda. | Muestra la cuenta ciudadana. Mis reportes permite consultar reportes propios y notificaciones. | |

## 2. Cuentas de prueba

Para todas las filas, contraseña: **«la contraseña DEMO compartida por el responsable»**. No copiar el archivo de entorno ni sus valores a esta guía o a las evidencias.

| Uso / entidad | Correo | Sede del operador |
| --- | --- | --- |
| Ciudadano con sesión (casos 2 a 5) | citizen@demo.invalid | No aplica |
| PNP: administrador institucional | admin-pnp@demo.invalid | Comisaría PNP Ayacucho A |
| PNP: operador | operator-pnp@demo.invalid | Comisaría PNP Ayacucho A |
| SAMU: administrador institucional | admin-samu@demo.invalid | SAMU Ayacucho |
| SAMU: operador | operator-samu@demo.invalid | SAMU Ayacucho |
| Bomberos: administrador institucional | admin-bomberos@demo.invalid | Compañía de Bomberos Ayacucho n.º 63 |
| Bomberos: operador | operator-bomberos@demo.invalid | Compañía de Bomberos Ayacucho n.º 63 |
| Municipalidad: administrador institucional | admin-municipalidad@demo.invalid | Base Serenazgo Huamanga |
| Municipalidad: operador | operator-municipalidad@demo.invalid | Base Serenazgo Huamanga |
| Supervisión operativa | superadmin@demo.invalid | SuperAdministrador |

## 3. Casos de prueba

### Pasos comunes de atención y seguimiento

Aplicar esta tabla completa a **cada caso**. Registrar el resultado por paso, con el identificador del caso. No omitir etapas.

| Paso | Ciudadano en Android | Persona institucional en el panel | Qué debe ver el ciudadano | Resultado (OK / Falla / Observación) |
| --- | --- | --- | --- | --- |
| A. Crear | Abrir Reportar. Elegir la categoría del caso. Escribir la descripción ficticia. Tocar el mapa en el punto indicado. Enviar reporte. Guardar la referencia. | Iniciar sesión con el administrador de la entidad. Abrir la bandeja de incidentes. Localizar la referencia y abrir el detalle. Actualizar si hace falta. | «Reporte enviado» y referencia de recepción; después, «Reporte confirmado» con estado Reportado (`reported`). «Envío pendiente» significa que todavía no fue recibido. | |
| B. Iniciar verificación | Esperar el aviso de la persona institucional y actualizar el seguimiento. | Abrir «Control · Verificar y priorizar». Escribir un motivo ficticio. Pulsar «Iniciar verificación». | En verificación (`verifying`). Si el reporte se envió con sesión ciudadana, se registra una notificación de cambio de estado. | |
| C. Verificar y priorizar | Consultar el estado. | Elegir Resultado «Verificado» y la prioridad acordada. Escribir el motivo. Pulsar «Guardar verificación». Confirmar el resultado guardado. | El estado sigue En verificación. Guardar verificación y prioridad no envía recursos ni genera una notificación ciudadana. La consulta pública no muestra esos campos. | |
| D. Asignar | Actualizar el seguimiento tras la confirmación. | En «Derivación sugerida», seleccionar la sede del caso y su operador. Pulsar «Confirmar asignación». Revisar «Asignaciones visibles». Si se elige una sede no sugerida, completar el motivo de corrección. | Asignado (`assigned`). La asignación avisa al operador elegido; esta acción no crea una notificación al ciudadano. | |
| E. Salir | Actualizar el seguimiento. | En la tarjeta de la asignación, pulsar «Pasar a Unidad en camino». | Unidad en camino (`en_route`). Se registra notificación ciudadana si cambia el estado global y el reporte tiene autor con sesión. | |
| F. Atender | Actualizar el seguimiento. | Pulsar «Pasar a En atención». | En atención (`attending`), con la misma condición para notificaciones. | |
| G. Resolver | Actualizar el seguimiento. | Pulsar «Pasar a Resuelto». | Resuelto (`resolved`), con la misma condición para notificaciones. | |
| H. Cerrar | Actualizar el seguimiento. | Pulsar «Pasar a Cerrado». Revisar el historial. | Cerrado (`closed`), con la misma condición para notificaciones. El cierre no excluye por sí solo un reporte del mapa público. | |

Las unidades y el personal son opcionales al asignar. Para esta prueba basta con sede y operador. Si se seleccionan recursos, deben estar disponibles. El código permite «Operador pendiente»; en estos casos elegir expresamente el operador DEMO.

| Canal ciudadano | Cómo comprobar cada cambio | Límites reales |
| --- | --- | --- |
| Recepción y seguimiento | Al enviar, anotar la referencia. La tarjeta «Reporte confirmado» ofrece «Ver el seguimiento de mi reporte», que abre la ficha pública con el estado actual; el reporte queda guardado en Favoritos del mapa. | Funciona sin cuenta. Las categorías sensibles (por ejemplo Agresión) no se publican: la ficha avisa que no está disponible y el ciudadano conserva solo su referencia. |
| Mapa público | Abrir o volver a cargar el mapa. Localizar el marcador aproximado; si agrupa varios reportes, elegir la referencia. | Solo categorías y subcategorías no sensibles. No muestra la ubicación exacta. |
| Consulta pública | Desde «Ver el seguimiento de mi reporte», desde Favoritos del mapa o tocando el marcador. Usar Actualizar o deslizar para refrescar. | Muestra referencia, categoría, estado, fecha y aviso de ubicación aproximada. No muestra descripción, prioridad, operador ni historial institucional. Se consulta por el reporte elegido en el mapa; no se presupone búsqueda escrita por referencia. |
| Mis reportes | Con sesión, refrescar la lista y abrir el reporte propio. Refrescar Seguimiento para ver estado y línea de tiempo. | Solo reportes vinculados al usuario. Iniciar sesión después de enviar como invitado no vincula ese reporte a la cuenta. |
| Notificaciones de Mis reportes | Refrescar y comprobar «Estado del reporte». Tocar una notificación y comprobar que queda leída. | Requieren que el reporte se haya enviado con sesión. El invitado no recibe notificaciones. No exigir un aviso push del sistema Android. |

### Caso 1. PNP — Robo, sin cuenta

| Ciudadano | Persona institucional | Comprobación esperada | Resultado (OK / Falla / Observación) |
| --- | --- | --- | --- |
| Cerrar sesión desde Perfil. Crear «PRUEBA MANUAL PNP: robo simulado», categoría **Robo**, en el punto DEMO. Ejecutar A–H como invitado. | Usar admin-pnp@demo.invalid. Seguir A–H. Asignar Comisaría PNP Ayacucho A y operator-pnp. | Destino por regla: PNP. Seguir todas las etapas por mapa y ficha pública. No aparece como propio en Mis reportes ni genera notificaciones ciudadanas. | |

**Agresión** también se dirige a PNP, pero es una categoría sensible: no debe aparecer en mapa ni consulta pública. No usarla como sustituto de Robo si se desea comprobar el seguimiento público del invitado.

### Caso 2. SAMU — Emergencia médica, con sesión

| Ciudadano | Persona institucional | Comprobación esperada | Resultado (OK / Falla / Observación) |
| --- | --- | --- | --- |
| Iniciar sesión con citizen@demo.invalid antes de enviar. Crear «PRUEBA MANUAL SAMU: emergencia simulada», categoría **Emergencia médica**. Ejecutar A–H. | Usar admin-samu@demo.invalid. Seguir A–H. Asignar SAMU Ayacucho y operator-samu. | Destino por regla: SAMU. Comprobar estados públicos, Mis reportes, línea de tiempo y notificaciones según la tabla común. | |

### Caso 3. Bomberos — Incendio, con sesión

| Ciudadano | Persona institucional | Comprobación esperada | Resultado (OK / Falla / Observación) |
| --- | --- | --- | --- |
| Con sesión ciudadana, crear «PRUEBA MANUAL BOMBEROS: incendio simulado», categoría **Incendio**. Ejecutar A–H. | Usar admin-bomberos@demo.invalid. Seguir A–H. Asignar Compañía de Bomberos Ayacucho n.º 63 y operator-bomberos. | Destino por regla: Bomberos. Comprobar estados públicos, Mis reportes, línea de tiempo y notificaciones según la tabla común. | |

### Caso 4. Municipalidad — Inundación, con sesión

| Ciudadano | Persona institucional | Comprobación esperada | Resultado (OK / Falla / Observación) |
| --- | --- | --- | --- |
| Con sesión ciudadana, crear «PRUEBA MANUAL MUNICIPALIDAD: inundación simulada», categoría **Inundación**. Ejecutar A–H. | Usar admin-municipalidad@demo.invalid. Seguir A–H. Asignar Base Serenazgo Huamanga y operator-municipalidad. | Destino por regla: Municipalidad. Comprobar estados públicos, Mis reportes, línea de tiempo y notificaciones según la tabla común. | |

**Deslizamiento** y **Vandalismo** también se dirigen a Municipalidad. Son categorías distintas; pueden repetirse como variantes con referencias nuevas.

### Caso 5. Varias entidades — Accidente de tránsito, con sesión

Crear **un solo reporte**, categoría **Accidente de tránsito**. La regla contempla PNP y SAMU. La sugerencia no crea asignaciones automáticas. La persona del panel cambia de cuenta para atender ambas entidades.

| Paso | Ciudadano | Persona institucional | Qué debe ver el ciudadano | Resultado (OK / Falla / Observación) |
| --- | --- | --- | --- | --- |
| A–C | Con citizen@demo.invalid, enviar «PRUEBA MANUAL MULTI: accidente simulado». Guardar referencia. | Con admin-pnp, localizar la referencia, iniciar verificación y guardar resultado y prioridad. Con admin-samu, comprobar la misma referencia y la verificación guardada; no intentar iniciar verificación otra vez. | Reportado → En verificación. El reporte y su verificación son compartidos. | |
| D, PNP | Actualizar el seguimiento. | Con admin-pnp, asignar Comisaría PNP Ayacucho A y operator-pnp. | Asignado. Puede ocurrir aunque SAMU todavía no tenga asignación. | |
| D, SAMU | Actualizar el seguimiento. | Con admin-samu, asignar SAMU Ayacucho y operator-samu antes de avanzar o finalizar PNP. | Sigue Asignado. La regla por sí sola no garantiza dos asignaciones: hay que confirmar ambas. | |
| E | Actualizar después de cada acción. | Pasar PNP a Unidad en camino. Cambiar a SAMU y hacer lo mismo. | Con PNP en camino y SAMU asignado: Asignado. Con ambas en camino: Unidad en camino. | |
| F | Actualizar después de cada acción. | Pasar cada asignación a En atención, cambiando de cuenta. | Sigue Unidad en camino hasta que ambas estén En atención. | |
| G | Actualizar después de cada acción. | Pasar cada asignación a Resuelto. | Sigue En atención hasta que ambas estén Resuelto. | |
| H | Actualizar lista, ficha pública, Seguimiento y notificaciones. | Pasar cada asignación a Cerrado. Revisar historial. | Sigue Resuelto hasta que ambas estén Cerrado. Se notifica al ciudadano cuando cambia el estado global. | |

El estado global usa la etapa menos avanzada de las **asignaciones existentes**. Cada institución ve las asignaciones permitidas por su alcance; no exigir que vea la tarjeta de la otra entidad.

## 4. Casos de permisos

La frase «el operador solo ve lo asignado a su sede» no describe todo el código: también tiene acceso por categoría y cobertura de su sede, y existen accesos por derivación. No marcar como falla que vea un reporte todavía sin asignar si cumple esas reglas.

| Caso | Pasos de la persona institucional | Resultado esperado | Resultado (OK / Falla / Observación) |
| --- | --- | --- | --- |
| Operador de la sede receptora | Iniciar sesión con operator-pnp. Abrir el Robo del caso 1. Revisar bandeja, detalle y asignaciones. | Puede consultar el reporte de su sede. El alcance es por sede, no exclusivamente por el operador seleccionado. | |
| Operador de otra entidad | Guardar la dirección del detalle del Robo. Cambiar a operator-municipalidad. Buscarlo en la bandeja y abrir esa dirección. | No debe ver ni operar el Robo: es de PNP. Puede mostrar acceso denegado o reporte no disponible. | |
| Entidad distinta | Con admin-samu, buscar el Robo exclusivo de PNP e intentar abrir su dirección de detalle. | No debe consultar ni modificar ese reporte sin una regla, asignación o derivación que autorice el acceso. | |
| Excepción multiinstitución | Abrir el Accidente de tránsito con PNP y después con SAMU. | Ambas pueden consultar el mismo reporte por su regla y cobertura. No es una fuga entre entidades. | |
| Supervisión | Con superadmin@demo.invalid, consultar bandeja, detalle, asignaciones e historial de los casos. | Puede supervisar. El detalle no ofrece control operativo de verificación, despacho ni avance. La API bloquea escrituras operativas de incidentes y recursos para este rol. Esto no implica que todo el panel sea de solo lectura. | |

## 5. Qué anotar si algo falla

| Dato | Qué registrar |
| --- | --- |
| Momento | Fecha, hora local de Lima y paso exacto. |
| Caso | Número del caso, categoría y modo invitado o con sesión. |
| Referencia | Referencia INC del reporte y etapa esperada. |
| Contexto institucional | Entidad, rol y sede usados. No registrar contraseña ni tokens. |
| Evidencia | Captura del mensaje o estado. Ocultar correos, teléfonos, nombres y otros datos personales. |
| Diferencia | Qué se esperaba y qué ocurrió. Copiar el mensaje de error sin secretos. |
| Reintento | Indicar si se actualizó la pantalla y si había conexión. Ante envío pendiente, esperar o reintentar el envío existente antes de crear otro. |

### Base de contraste y pendientes

| Tema | Código consultado |
| --- | --- |
| Categorías, reglas, cuentas y cobertura | `apps/api/scripts/seed-reference.js`; `apps/api/scripts/seed-demo.js` |
| Alcances y supervisión | `apps/api/src/auth/authorization.js`; `apps/api/src/dispatch/operations.js` |
| Asignación, etapas y avisos | `apps/api/src/dispatch/assignments.js`; `lifecycle.js`; `stages.js`; `suggestions.js`; `apps/api/src/incidents/report.js` |
| Consulta pública | `apps/api/src/geospatial/router.js`; `apps/mobile/lib/screens/map_view.dart`; `public_incident.dart` |
| Envío y seguimiento ciudadano | `apps/mobile/lib/core/api.dart`; `apps/mobile/lib/screens/report.dart`; `mine.dart`; `profile.dart`; `alerts.dart` |
| Acciones del panel | `apps/admin/src/pages/Incidents.jsx`; `apps/admin/src/lib/incidentLabels.js` |

Pendiente de prueba en el entorno: direcciones reales de API y panel, conectividad del teléfono, seeds efectivamente aplicados y estado actual de cuentas y sedes. El código no confirma la entrega efectiva de avisos push en ese teléfono. Cuentas, sedes y cobertura contrastadas con la base local el 02/12/2026. El enrutamiento de los cinco casos y el avance de etapas visto por el ciudadano se verificaron contra la API ese mismo día; esta guía sirve para repetirlo a mano.

## 6. Ejecución de referencia (02/12/2026)

Las instituciones y sedes usan sus nombres oficiales; las cuentas `@demo.invalid` y las zonas de cobertura siguen siendo datos de piloto (marcados internamente como simulados).

Prueba hecha antes de entregar esta guía, en el entorno local:

| Paso | Cómo | Resultado |
| --- | --- | --- |
| Enrutamiento | Cinco reportes por la API pública: Robo, Emergencia médica, Incendio, Inundación y Accidente de tránsito. | Cada uno llegó solo a su entidad: PNP, SAMU, Bomberos, Municipalidad, y PNP más SAMU. |
| Reporte desde el teléfono | TECNO KJ6, sin cuenta, categoría Robo, punto en el mapa del centro. | Recibido con referencia INC-2026-92120D34B1F6. |
| Respuesta de la entidad | Cuenta admin-pnp: verificación, asignación a Comisaría PNP Ayacucho A y avance hasta Cerrado, mediante la API que usa el panel. | Cada etapa se reflejó al instante en la consulta pública. |
| Seguimiento ciudadano | «Ver el seguimiento de mi reporte» en el teléfono. | La ficha mostró «Estado: Cerrado». |

La atención en esta ejecución se hizo por la API. El mismo recorrido con los botones del panel está cubierto por la prueba E2E `03-verificacion-y-despacho`. Falta repetirlo a mano con dos personas usando esta guía.
