# Guía definitiva para exponer

**Plataforma de gestión de incidencias Ayacucho** · 40 diapositivas · unos 23 minutos (con la demo de código)

Cómo usarla: lee el texto de cada diapositiva con tus palabras, mirando al público. Los recuadros **EN VIVO** dicen exactamente qué abrir y dónde hacer clic. Orden: **los 14 criterios en orden (2–37), cada uno con su evidencia** → **demostración en vivo (38)** → **cierre (39–40)**.

## Antes de empezar (15 minutos antes)

- Azure encendido: abre https://app.gestionincidencias.cfd/api/health/database → debe decir `"database":"connected"`.
- Pestañas abiertas en el navegador:
  1. Panel: https://app.gestionincidencias.cfd (una ventana de incógnito por cuenta: superadmin, operator-pnp, operator-samu, operator-bomberos).
  2. Cloudflare: dominio gestionincidencias.cfd.
  3. Portal de Azure: grupo de recursos rg-incidencias.
  4. GitHub: repositorio Lucas-2389/Proyecto_incidencias_400par → pestaña Actions.

- Visual Studio Code abierto con el proyecto y las pestañas de la demo de código.
- Terminales de VS Code con las pruebas de **Vitest** y **Flutter** ya ejecutadas (tardan 1,5 min y 70 s).
- Celular con la app instalada y su pantalla en la laptop (scrcpy).
- No recargues el panel con F5 (se pierde la sesión). No muestres contraseñas, variables de entorno de la Web App ni secretos de GitHub.

## Cuentas DEMO

Contraseña de todas las cuentas: se entrega en la versión privada de esta guía (no se publica en GitHub).

| Cuenta | Rol | Para qué la usas |
| --- | --- | --- |
| `superadmin@demo.invalid` | Superadministrador | Dashboard, bandeja, mapa, auditoría, instituciones |
| `operator-pnp@demo.invalid` | Operador PNP | Recibe, verifica y asigna el reporte |
| `operator-samu@demo.invalid` | Operador SAMU | También recibe el accidente de tránsito |
| `operator-bomberos@demo.invalid` | Operador Bomberos | Demuestra que **no** ve el reporte |
| `admin-pnp@demo.invalid` | Administración PNP | Historial, unidades, personal, directorio |

---

## Guion por diapositiva (orden de los 14 criterios)

Cada criterio empieza con su etiqueta y termina con una **diapositiva de evidencia real**. Lee el texto entre comillas con tus palabras.


### 1. Portada

"Presentamos nuestra Plataforma de gestión de incidencias Ayacucho, un piloto académico para conectar el reporte ciudadano con una gestión institucional organizada. Nosotros buscamos que un aviso tenga descripción, ubicación y una referencia que permita reconocerlo durante su atención. Trabajamos con una aplicación Android para la ciudadanía y un panel web para el personal autorizado. Durante esta exposición explicaremos el problema, nuestras decisiones de arquitectura, el funcionamiento y las pruebas documentadas. También mostraremos las limitaciones encontradas. Aclaramos desde el inicio que usamos datos de demostración y que nuestra plataforma no sustituye los canales oficiales de emergencia ni acredita acuerdos con instituciones reales."


### 2. Contenido: los 14 criterios

"La exposición sigue el orden de los 14 criterios de evaluación. Para cada criterio explico la teoría y muestro una diapositiva de evidencia con capturas reales: resultados de pruebas ejecutadas, el sistema publicado, GitHub, Azure y Cloudflare. Al final hago la demostración en vivo."


## Criterio 1. Identificación del problema y requerimientos


### 3. La situación de las incidencias y cómo la resolvemos

"En Ayacucho intervienen varias instituciones ante una emergencia: el Serenazgo, la Policía, los Bomberos y el SAMU. Identificamos tres problemas principales. Primero, el aviso no siempre llega a la institución que debe atenderlo: el ciudadano no sabe a quién le toca, y nuestro sistema envía el caso solo a las instituciones que corresponden, por ejemplo un choque llega a la PNP y al SAMU. Segundo, no es fácil saber dónde ocurrió, porque el lugar se describe de palabra; con nuestro sistema el ciudadano marca el lugar con el GPS y puede corregirlo en el mapa. Tercero, el ciudadano no sabe qué pasó con su aviso; nosotros le damos una referencia y cada caso muestra su estado hasta el cierre, con todo registrado."


### 4. Objetivos

"Nuestro objetivo general es desarrollar y evaluar un piloto para registrar incidencias ciudadanas y gestionar su atención con ubicación, permisos y trazabilidad. Cuando hablamos de trazabilidad, nos referimos a poder revisar qué cambió y quién realizó cada acción. Como objetivos específicos, nosotros permitimos reportar sin cuenta desde Android, conservar envíos pendientes y evitar duplicaciones al reintentar. También buscamos ofrecer un panel para verificar, priorizar, asignar y seguir los casos dentro de cada sede. Separamos los datos públicos de los privados y evaluamos consultas, caché y carga. Distinguimos estos objetivos de los resultados efectivamente medidos, porque todavía quedan verificaciones y mejoras pendientes."


### 5. Evidencia: requerimientos documentados (SRS)

"Esta es la especificación de requisitos publicada en el repositorio: propósito, alcance, actores y los requisitos funcionales y no funcionales con sus códigos."


**Qué hacer:** señala en la captura el dato que demuestra el criterio (el número de pruebas aprobadas, el HIT, la regla, el job en verde). Si hay tiempo, muéstralo en vivo con los pasos de "Cómo mostrar las pruebas en vivo" o de la sección 0.2 de la guía de exposición.


## Criterio 2. Análisis y diseño del sistema


### 6. Actores y requerimientos

"Nosotros distinguimos al ciudadano invitado, al operador, al administrador institucional, al superadministrador y al responsable técnico. El ciudadano puede enviar un reporte sin iniciar sesión y consultar información pública. El operador verifica y gestiona casos dentro de su institución, sede y jurisdicción autorizadas. El administrador institucional también organiza cuentas y recursos de su ámbito. El superadministrador configura y supervisa, pero no le atribuimos permiso para realizar el despacho operativo. El responsable técnico mantiene la publicación y la configuración. Nuestros requerimientos principales combinan ubicación corregible, foto opcional, asignaciones e historial. Además, exigimos privacidad y control de acceso en el servidor, no solamente botones ocultos en pantalla."


**Cómo explicar el diagrama (casos de uso):** se lee de izquierda a derecha. A la izquierda están los cuatro actores y a la derecha lo que cada uno puede hacer.

- **Ciudadano:** reportar con ubicación y foto, y consultar el mapa público, el directorio y las alertas.
- **Operador:** registrar un reporte telefónico, verificar y completar el triaje, asignar sede y recursos, y avanzar la atención.
- **Administrador institucional:** gestionar sedes, cobertura, cuentas, recursos, directorio y alertas **de su institución**.
- **Superadministrador:** configurar instituciones, sedes, cuentas y catálogo; supervisar incidentes y consultar la auditoría.
- Si el docente señala "consultar reportes propios con sesión": "Ese caso venía del diseño original; en la versión final el ciudadano reporta sin cuenta y sigue su caso con la referencia INC-…".


### 7. Manejo de usuarios y accesos

"El sistema maneja cuatro tipos de usuario. El ciudadano no necesita cuenta. El operador trabaja solo con los casos de su sede; el administrador institucional gestiona además los recursos, contactos e historial de su institución; y el superadministrador administra todo el sistema. Las cuentas las crea el superadministrador desde Instituciones: crea la sede y, en el mismo paso, el usuario con su rol y una contraseña inicial de 8 a 128 caracteres. Las contraseñas se guardan con bcrypt, la sesión usa un JWT de 15 minutos con renovación, hay un límite de 5 intentos de inicio de sesión cada 15 minutos, y lo más importante: los permisos se verifican en la API por rol y por ámbito, no solo en el menú. Todo queda en la auditoría."


### 8. Del reporte al cierre

"Nosotros diferenciamos la verificación del contenido y el avance de la atención. El incidente puede estar reportado o en verificación antes de recibir su primera asignación. Cada asignación avanza por asignada, en camino, en atención, resuelta y cerrada. Resolver significa iniciar el retorno; cerrar libera los recursos y conserva el historial. Si participan varias sedes, calculamos el estado global con la etapa menos avanzada. Por eso incorporar otra asignación antes de resolver puede devolver el resumen a asignado. Nosotros no lo interpretamos como pérdida de trabajo. Los saltos o repeticiones de etapas producen conflicto. En la demostración seguimos cada paso permitido y revisamos el historial."


**Cómo explicar el diagrama de estados:** se lee de arriba hacia abajo. Un incidente pasa por **Reportado → En verificación → Asignado → En camino → En atención → Resuelto → Cerrado**. Las etiquetas de las flechas dicen qué lo hace avanzar. Por ejemplo, pasa a "Asignado" con la **primera asignación**, y a "En camino" cuando **todas las asignaciones alcanzan ese hito**. Las flechas que vuelven a "Asignado" significan que **se añadió otra institución** al caso. A la derecha, la captura del panel muestra la misma línea de estados de un incidente real. También puedes usarlo en la demo en vivo, al avanzar los estados del reporte.

---


## Criterio 3. Arquitectura de bajo y alto nivel


### 9. Estilo y patrón arquitectónico

"Nosotros usamos cliente-servidor en tres capas: presentación, aplicación y negocio, y datos. Son responsabilidades del software; no significan que debamos tener tres servidores. Organizamos la API como un monolito modular: un servicio con módulos por temas, como incidentes y despacho. Elegimos este enfoque porque simplifica el despliegue y permite resolver operaciones relacionadas mediante una transacción de base de datos. Los microservicios agregarían comunicación remota y coordinación entre despliegues. Nuestro diseño se inspira parcialmente en Clean Architecture, que busca separar reglas e infraestructura. Sin embargo, todavía tenemos SQL en algunas rutas y servicios, por lo que nosotros no afirmamos una separación completa."


**Cómo explicar la diapositiva:** las tres franjas de colores son las tres capas, de arriba hacia abajo. **Naranja = presentación** (lo que el usuario ve: app Flutter y panel React). **Azul = negocio** (la API Node.js con Express, donde están las reglas). **Verde = datos** (MySQL). Cada capa solo habla con la de abajo: la app nunca toca la base de datos directamente.


### 10. Arquitectura de alto nivel (C2)

"En esta vista nosotros mostramos las piezas principales y sus comunicaciones. La aplicación Android está hecha con Flutter y el panel web con React. Ambos envían solicitudes por HTTPS hacia la API de Node.js y Express, pasando por Cloudflare en el acceso publicado. La API se ejecuta en Azure App Service y es la única que consulta MySQL. El mismo servicio entrega los archivos compilados del panel. Las fotografías del despliegue Azure se guardan en el almacenamiento compartido de App Service. También tenemos un emisor de notificaciones, cuyo envío mediante Firebase depende de su configuración. Nosotros no presentamos esa integración opcional como garantizada."


**Cómo explicar el diagrama C2 (contenedores):** cada caja es un programa o servicio que se ejecuta por separado; cada flecha, una comunicación.

- La **app Android** y el **panel web** (izquierda) envían HTTPS a **Cloudflare**.
- Cloudflare reenvía a la **API en Azure App Service** (centro).
- La API es la única que llega a **MySQL** ("Consultas con TLS"), guarda las **fotos** en el almacenamiento de App Service y, si está configurado, avisa por **Firebase**.
- La flecha "Sirve el panel compilado" significa que el mismo servidor de la API entrega los archivos del panel: un solo despliegue para los dos.
- Las tres etiquetas de abajo resumen el diseño: un contrato para dos clientes, solo la API accede a MySQL y Cloudflare va delante de Azure.


### 11. Arquitectura de bajo nivel (C3)

"Dentro de la API nosotros distribuimos responsabilidades entre autenticación, incidentes, despacho, territorio, organización, recursos, directorio y otros módulos. Un router recibe la solicitud y la dirige a la operación correspondiente. Los controles de identidad, rol y ámbito protegen las rutas que lo necesitan. Compartimos un pool, es decir, un conjunto reutilizable de conexiones con MySQL. También centralizamos errores seguros, auditoría y caché pública. Como ejemplo de separación, calculamos el estado global mediante una función que no necesita conocer Express ni MySQL. Aplicamos principios SOLID en partes concretas, pero reconocemos funciones que aún mezclan negocio y persistencia. Nuestros módulos no son microservicios independientes."


**Cómo explicar el diagrama C3 (componentes de la API):** muestra el interior de la caja "API" del diagrama anterior.

- Arriba, el **router de versión uno** (`/api/v1`) recibe todas las solicitudes y las envía al módulo que corresponde: autenticación, incidentes, despacho, territorio, instituciones, recursos, directorio, alertas, notificaciones y auditoría.
- Abajo están las piezas compartidas que usan todos los módulos: **autenticación, roles y ámbito**, **caché pública local**, **almacén de evidencias**, **escritura de auditoría** y el **pool MySQL compartido**, que es un conjunto de conexiones reutilizables a la base.
- Muchas flechas llegan al pool MySQL y a "autenticación, roles y ámbito": todos los módulos comparten la misma base y la misma seguridad. Eso es el **monolito modular**: módulos separados en el código, pero un solo proceso.


### 12. Arquitectura actual del sistema (imagen resumen)

"Al presentar la imagen resumen recorremos tres capas: presentación, aplicación y datos. A un lado están la app Android del ciudadano y el panel web del personal institucional. Los dos envían solicitudes HTTP al mismo backend. En el despliegue Azure, Express sirve también los archivos compilados del panel. Dentro de la API agrupamos dominios como incidentes, despacho, instituciones y directorio. La API valida entradas, aplica permisos y coordina transacciones antes de consultar MySQL; los clientes no se conectan directamente a la base. Las fotos quedan fuera de MySQL, aunque sus metadatos permanecen relacionados con los reportes. Cloudflare se sitúa delante del acceso público. Las notificaciones push son opcionales y no equivalen a una integración móvil demostrada. Cerramos aclarando que son capas de responsabilidad: no necesitamos tres servidores separados ni afirmamos una Clean Architecture completa."


**Cómo explicar la imagen, zona por zona** (señala con el puntero):

1. **Arriba, Clientes:** la app del ciudadano y el panel de las instituciones.
2. **Franja naranja, Cloudflare:** DNS y subdominio, CDN, proxy inverso y SSL. Debajo dice qué se cachea: **solo los JS y CSS con código en el nombre (HIT)**; la API y el HTML pasan sin caché (**DYNAMIC**). El recuadro "Sin API Gateway dedicado" explica que Cloudflare más Express hacen ese papel.
3. **Recuadro azul, Azure:** el **balanceador integrado** reparte entre la **instancia 1** (siempre activa) y las **instancias 2 y 3** (borde punteado: las crea el autoescalado cuando la CPU pasa de 40 %). Cada instancia tiene su caché en memoria.
4. **Abajo, dentro de Azure:** el almacenamiento `/home` compartido, donde van las fotos, y **un único MySQL**: sin réplicas, con respaldos automáticos.
5. **Columna izquierda:** el despliegue continuo, de GitHub a la prueba de humo.
6. **Columna derecha:** los tres niveles de caché y las mejoras futuras.


### 13. Decisiones tecnológicas

"En esta diapositiva explicamos las responsabilidades de cada tecnología. Usamos Flutter para la aplicación Android, donde el ciudadano registra una ubicación y puede adjuntar fotografías. El panel institucional utiliza React con Vite y componentes compartidos. Para los mapas combinamos flutter_map y Leaflet con OpenStreetMap. Ambos clientes hablan con la misma API Node.js y Express; solo esa API consulta MySQL. Elegimos una organización de monolito modular para separar funciones sin administrar servicios independientes. MySQL conserva relaciones, transacciones y geometrías con SRID 4326. JWT y refresh tokens gestionan las sesiones, mientras bcrypt protege las contraseñas mediante hash. OpenAPI describe las rutas y OpenSpec organiza escenarios y cambios. Las versiones mostradas son declaraciones del repositorio; los rangos no representan instalaciones exactas verificadas."


**Cómo explicar la tabla:** se lee por filas. **Capa** dice qué parte del sistema es, **Tecnología** qué usamos y **Por qué la elegimos** la razón práctica. Elige dos o tres filas para ampliar. Por ejemplo, en **Seguridad**: "Con JWT el servidor no guarda la sesión en memoria; por eso, cuando Azure crea una segunda instancia, el usuario no pierde su sesión".


### 14. Componentes en la nube

"Aquí seguimos el recorrido de acceso al sistema. Cloudflare resuelve el subdominio público, actúa como proxy y conserva archivos estáticos permitidos en su CDN. Su modo Full strict valida el certificado del origen. Azure App Service ejecuta la API y sirve el panel; MySQL Flexible guarda los datos mediante conexión TLS. Las fotos se almacenan en el directorio persistente compartido de App Service. Usamos Chile Central porque la guía la identifica como la región permitida más cercana a Ayacucho en nuestra suscripción estudiantil. El plan habitual es B1. Para probar escalado habilitamos S1 y reglas de CPU entre una y tres instancias; después volvimos a B1 y detuvimos recursos para cuidar crédito. GitHub Actions publica tras pasar controles y utiliza identidad federada OIDC con Microsoft Entra ID."


**Cómo explicar las tarjetas:** cada tarjeta es un servicio en la nube que está funcionando ahora. Recórrelas en el orden en que viaja una solicitud: **Cloudflare** (entrada) → **App Service** (ejecuta la API y el panel) → **MySQL** (datos) → **almacenamiento /home** (fotos) → **Azure Monitor** (vigila y escala) → **GitHub Actions con Entra ID** (publica versiones nuevas). La franja azul de abajo explica por qué elegimos Azure en Chile Central.


## Criterio 4. Desarrollo basado en SDD


### 15. Desarrollo guiado por especificaciones

"Nosotros usamos OpenSpec para ordenar propuestas, requisitos, escenarios, decisiones y tareas de cada cambio. Así podemos relacionar lo que esperamos del sistema con su implementación y sus pruebas. OpenAPI cumple otra función: describe el contrato HTTP, es decir, las rutas, entradas y respuestas que comparten Android y el panel. Publicamos ese contrato con Swagger para poder consultarlo. La rúbrica registra setenta y siete rutas en su corte documental. Aclaramos que validar una especificación no ejecuta la aplicación. También reconocemos documentación histórica y verificaciones visuales pendientes; parte del SRS se formalizó retrospectivamente. Nosotros no afirmamos que toda la documentación se escribió antes del código."


**Cómo explicar el diagrama (ciclo OpenSpec):** se lee de izquierda a derecha.

- **Proponer** (`proposal.md`): por qué hace falta el cambio.
- **Especificar** (specs): escenarios "Dado / Cuando / Entonces".
- **Diseñar** (`design.md`): cómo se implementa.
- **Implementar y registrar** (`tasks.md`): las tareas y su avance.
- **Validar y ejecutar pruebas.**
- El rombo **"¿Quedan verificaciones pendientes?"**: si la respuesta es **sí**, la flecha vuelve a implementar; si es **no**, se **archiva** y la especificación pasa a la versión principal.


### 16. Evidencia: especificación y contrato

"A la izquierda, una especificación OpenSpec real: un requisito con sus escenarios. A la derecha, la documentación Swagger publicada en Azure, generada desde el contrato OpenAPI que comparten la app y el panel."


**Qué hacer:** señala en la captura el dato que demuestra el criterio (el número de pruebas aprobadas, el HIT, la regla, el job en verde). Si hay tiempo, muéstralo en vivo con los pasos de "Cómo mostrar las pruebas en vivo" o de la sección 0.2 de la guía de exposición.


## Criterio 5. Pruebas unitarias e integración


### 17. Pruebas: unitarias, integración y E2E

"Nosotros verificamos el sistema en distintos niveles. Las pruebas unitarias revisan piezas pequeñas, como validaciones y cálculo de estados. Las de integración comprueban que varias partes funcionen juntas, incluyendo MySQL aislado cuando está habilitado. Las E2E recorren acciones del panel con Playwright. La rúbrica registra 131 pruebas con node:test, 66 con Jest, 108 del panel y 59 de Flutter. Son cifras documentales y no una ejecución nueva. La cobertura del 63 % de líneas corresponde a los módulos seleccionados para Jest, no a todo el proyecto. El recorrido ciudadano E2E crea por HTTP y no controla Flutter; nosotros mantenemos pendiente la evidencia física completa."


**Cómo explicar las cifras:** cada tarjeta es un tipo de prueba automática, y todas se ejecutan en cada push.

- **131 node:test:** prueban la API, incluida la conexión real con MySQL.
- **66 Jest:** pruebas de la API que además miden la **cobertura**; el 63 % de las líneas de los módulos medidos se ejecuta durante las pruebas.
- **108 Vitest:** prueban los componentes del panel React.
- **59 Flutter:** prueban la app Android.
- **11 E2E con Playwright:** un navegador real recorre el sistema completo: roles, reporte, despacho, derivación por institución, idempotencia, validación, seguridad y privacidad.
- **k6 de humo:** una carga corta para detectar si algo se volvió lento.

> **EN VIVO · Pruebas (2 minutos)** — ver la sección "Cómo mostrar las pruebas en vivo": Jest con cobertura (19 s) y su reporte HTML, la pestaña ya lista de Vitest y Flutter, y Playwright con `--headed`.


### 18. Evidencia: pruebas unitarias y cobertura

"Este es el resultado real de las pruebas unitarias de la API con Jest: 66 pruebas aprobadas y la tabla de cobertura por archivo. A la derecha, el reporte HTML de cobertura: cada fila es un módulo y la barra verde indica cuánto se ejecuta durante las pruebas."


**Qué hacer:** señala en la captura el dato que demuestra el criterio (el número de pruebas aprobadas, el HIT, la regla, el job en verde). Si hay tiempo, muéstralo en vivo con los pasos de "Cómo mostrar las pruebas en vivo" o de la sección 0.2 de la guía de exposición.


### 19. Evidencia: API, panel, app e integración

"Aquí están las demás pruebas, ejecutadas en mi PC: la API con node:test, el panel con Vitest y la app Android con Flutter. Las pruebas de integración con MySQL aparecen como omitidas en local porque necesitan una base aislada; se ejecutan en GitHub Actions, en el job mysql-integration."


**Qué hacer:** señala en la captura el dato que demuestra el criterio (el número de pruebas aprobadas, el HIT, la regla, el job en verde). Si hay tiempo, muéstralo en vivo con los pasos de "Cómo mostrar las pruebas en vivo" o de la sección 0.2 de la guía de exposición.


## Criterio 6. Pruebas End to End


### 20. Evidencia: pruebas End to End

"Las pruebas End to End usan un navegador real contra el panel, la API y MySQL. Son 11: acceso por roles, el reporte que llega al panel, la verificación, asignación y cierre, que un accidente de tránsito llegue a PNP y SAMU pero no a Bomberos, que un reporte repetido no se duplique, la validación, la seguridad sin sesión y que un caso sensible no aparezca en el mapa público."


**Qué hacer:** señala en la captura el dato que demuestra el criterio (el número de pruebas aprobadas, el HIT, la regla, el job en verde). Si hay tiempo, muéstralo en vivo con los pasos de "Cómo mostrar las pruebas en vivo" o de la sección 0.2 de la guía de exposición.


## Criterio 7. Interfaz y experiencia de usuario


### 21. App ciudadana (Android)

"En el celular nosotros abrimos la aplicación y entramos a Reportar sin crear una cuenta. Elegimos una categoría, escribimos una descripción de demostración y revisamos la ubicación. Podemos usar el GPS y corregir el punto, porque el lugar del incidente puede ser distinto del lugar donde está el teléfono. La fotografía es opcional. Al enviar, buscamos el comprobante que confirma la recepción, sin confundirlo con una atención real. Si la conexión falla, conservamos el envío pendiente para reintentarlo con la misma clave. La app también ofrece mapa público, contactos y alertas. Nosotros distinguimos esos pendientes técnicos de un historial privado de reportes ciudadanos."


### 22. Panel institucional (web)

"Nosotros abrimos el panel publicado y usamos una sesión de operación preparada para la demostración. Buscamos el reporte por su referencia y abrimos su detalle. Allí revisamos descripción, ubicación y los datos que nuestro ámbito permite consultar. Después registramos la verificación y revisamos la prioridad y las sugerencias de sede. La asignación debe respetar cobertura, permisos y disponibilidad de recursos. Si ocurre un conflicto, actualizamos los datos antes de continuar. El servidor aplica estas reglas aunque alguien intente enviar una solicitud fuera de la interfaz. Nosotros utilizamos datos DEMO y una cuenta operativa; la cuenta de supervisión no reemplaza el permiso necesario para despachar."


## Criterio 8. Escalabilidad del frontend y backend


### 23. Azure en operación

"Ahora explicamos cómo manejamos Azure en el día a día. Todo vive en un grupo de recursos llamado rg-incidencias, en la región Chile Central: el plan de App Service, la Web App que ejecuta la API y el panel, y el servidor MySQL Flexible. La salud se vigila con Always On y un health check en /api/health; además, /api/health/database confirma que la base responde. Azure Monitor registra CPU, solicitudes y errores, y una regla de autoescalado agrega instancias cuando la CPU supera 40 %. Cada versión llega por GitHub Actions con identidad federada, y las tareas de base de datos, como migraciones, se ejecutan de forma controlada desde la consola Kudu. Para cuidar el crédito de estudiante, mantenemos el plan B1 y apagamos la Web App y MySQL cuando no hay demostración."


**Cómo explicar las tarjetas:** son las seis tareas de operación del día a día. Recórrelas en este orden:

- **Recursos:** qué tenemos.
- **Salud:** cómo sabemos que funciona. El health check `/api/health` lo consulta Azure; si falla, Azure puede reiniciar la instancia.
- **Monitoreo y escala:** cómo crece.
- **Despliegue:** cómo llegan las versiones.
- **Seguridad:** TLS hasta MySQL; las contraseñas viven como configuración de la Web App y no en el código.
- **Costo:** B1 normalmente; S1 solo cuando hace falta el autoescalado.

> **EN VIVO · Azure (1 minuto)**
> Portal → **rg-incidencias** → Web App **incidencias-ayacucho** → Información general (*En ejecución*) → **Dominios personalizados** (certificado administrado) → **Escalado horizontal**: regla de autoescalado activa (mín. 1, máx. 3).


### 24. Azure Monitor: la prueba en métricas reales

"Estas son las métricas reales de Azure Monitor durante la prueba k6 del 12 de diciembre, minuto a minuto y en hora UTC. A la izquierda, las solicitudes por minuto: subieron por escalones hasta más de 25 000 por minuto con 2 000 usuarios virtuales. A la derecha, la CPU promedio del plan: llegó a 99 % a las 20:10, y en ese minuto se registraron 154 respuestas 5xx, mientras arrancaba la segunda instancia. Después de las 20:15, con tres instancias, la CPU bajó a 44 % aunque la carga siguió alta. Esto muestra que el autoescalado funciona, pero que reacciona con algunos minutos de retraso; por eso recomendamos empezar con más capacidad cuando se espera un pico."


**Cómo explicar las dos gráficas** (son datos reales de Azure Monitor, minuto a minuto, hora UTC):

- **Izquierda, solicitudes por minuto (línea azul):** el eje horizontal es la hora y el vertical, cuántas solicitudes recibió el sistema en cada minuto. Sube por escalones porque k6 fue agregando usuarios: unas **5 600 por minuto** al inicio, **11 000**, **19 000** y hasta **más de 25 000 por minuto** con 2 000 usuarios. Al final cae a cero cuando termina la prueba.
- **Derecha, CPU promedio (línea naranja):** el eje vertical va de 0 a 100 %. Fíjate en el **pico de 99 % a las 20:10**: una sola instancia estaba saturada, y en ese minuto hubo **154 errores 5xx**. Después baja y vuelve a subir. A partir de las **20:15**, con tres instancias, baja hasta **44 %** aunque la carga sigue alta.
- **Las cuatro etiquetas de abajo** son la historia en orden: 20:08:54 se pide la segunda instancia → 20:10 saturación y errores → 20:14:56 tercera instancia → 20:15 en adelante la CPU baja.
- **El mensaje:** el autoescalado funciona, pero una instancia nueva tarda unos minutos en estar lista. Por eso recomendamos empezar con más capacidad si se espera un pico.


### 25. Balanceador de carga: reparto entre instancias

"Aquí vemos el balanceador de carga en acción con datos reales de Azure Monitor. Cada color es una instancia distinta de nuestra API. Al inicio, la instancia 1 atendió sola hasta 19 000 solicitudes por minuto. El autoescalado creó la segunda instancia y, desde las 20:11, el balanceador integrado de App Service empezó a repartir: cada instancia atendió entre 11 000 y 12 800 solicitudes por minuto, casi la mitad cada una. A las 20:18 entró la tercera. No configuramos un balanceador aparte: App Service lo incluye. La afinidad ARR mantiene a cada navegador en la misma instancia mediante una cookie, y como nuestra sesión usa JWT sin estado, cualquier instancia puede atender a cualquier usuario."


**Cómo explicar la gráfica de barras apiladas:**

- **Cada barra** es un minuto; su **altura total**, cuántas solicitudes atendió todo el sistema en ese minuto. **Cada color** es una instancia: **azul = instancia 1**, **verde = instancia 2**, **naranja = instancia 3**.
- **Hasta las 20:10** las barras son solo azules: una instancia atendió todo, hasta **19 000 por minuto**.
- **Desde las 20:11** aparece el verde y la barra se parte casi **por la mitad**: entre **11 000 y 12 800** solicitudes por minuto cada una. Ese es el **balanceador** repartiendo.
- **Desde las 20:18** aparece el naranja: la tercera instancia empieza a recibir su parte.
- **Las tarjetas de la derecha** explican tres cosas. El balanceador viene integrado en App Service. Una instancia nueva tarda unos minutos en recibir tráfico. Y la **afinidad ARR** mantiene a cada navegador en la misma instancia mediante una cookie, aunque gracias a JWT cualquier instancia podría atenderlo.

> **EN VIVO · Balanceador (1 minuto)**
> Web App → **Supervisión → Métricas** → **Solicitudes**, agregación **Suma** → rango personalizado **12 dic 2026, 19:58–20:24, UTC**, granularidad 1 minuto → **Aplicar división → Instancia**.
> Di: "Cada línea es una copia de la API; así se ve el balanceador repartiendo."


### 26. Evidencia: escalado configurado en Azure

"Esta es la configuración real consultada en Azure: el plan S1, el autoescalado habilitado con mínimo una y máximo tres instancias, y las dos reglas por CPU. También se ve que la Web App está en ejecución en Chile Central con HTTPS obligatorio."


**Qué hacer:** señala en la captura el dato que demuestra el criterio (el número de pruebas aprobadas, el HIT, la regla, el job en verde). Si hay tiempo, muéstralo en vivo con los pasos de "Cómo mostrar las pruebas en vivo" o de la sección 0.2 de la guía de exposición.


## Criterio 9. Escalabilidad de base de datos


### 27. Modelo de datos

"Nosotros organizamos los datos en identidad, instituciones, territorio, incidentes, asignaciones y trazabilidad. Un incidente puede tener varias asignaciones a sedes, y cada asignación puede relacionarse con unidades y personal. El reportante puede quedar vacío porque aceptamos invitados. Guardamos ubicación, historial y claves de reintento vinculados con el incidente. Las fotografías permanecen fuera de MySQL; dentro conservamos sus metadatos. Las migraciones permiten cambiar el esquema de forma versionada. Para mejorar la bandeja añadimos un índice por fecha de creación e identificador. En la medición local documentada, con 50 773 incidentes, la consulta pasó de 68,3 a 3,4 milisegundos; no trasladamos ese resultado automáticamente a Azure."


**Cómo explicar el diagrama y las cifras:**

- **El diagrama entidad-relación:** cada caja es una tabla con sus columnas principales; PK es la clave primaria y FK la clave foránea. Las líneas son relaciones, por ejemplo, un usuario pertenece a una institución mediante "membresías institucionales", y una sede tiene zonas de cobertura.
- **Tarjeta "17":** las migraciones, que son archivos SQL numerados que construyen la base paso a paso, siempre en el mismo orden.
- **Tarjeta "4326":** el sistema de coordenadas GPS estándar (latitud y longitud) en que guardamos puntos y polígonos.
- **Tarjetas verdes:** el efecto del índice de la migración 017, medido con 50 773 incidentes de prueba. La bandeja pasó de **68,3 a 3,4 ms** (unas 20 veces más rápida) y el mapa de **145,2 a 40,8 ms** (unas 3,5 veces).


### 28. Evidencia: base de datos versionada

"Estas son las migraciones en el repositorio: archivos SQL numerados que construyen y evolucionan la base de datos en el mismo orden en cualquier entorno, incluida la 017 con el índice de rendimiento."


**Qué hacer:** señala en la captura el dato que demuestra el criterio (el número de pruebas aprobadas, el HIT, la regla, el job en verde). Si hay tiempo, muéstralo en vivo con los pasos de "Cómo mostrar las pruebas en vivo" o de la sección 0.2 de la guía de exposición.


## Criterio 10. Dominio, subdominio, DNS y CDN


### 29. Despliegue: Azure, dominio y CDN

"Nosotros publicamos el panel y la API en Azure App Service y usamos Azure Database for MySQL para los datos. El acceso de demostración es app.gestionincidencias.cfd. El subdominio app tiene un registro CNAME hacia el origen Azure y pasa por el proxy de Cloudflare. DNS ayuda a encontrar el destino; el CDN reutiliza archivos estáticos desde su red. La guía documenta HIT para archivos del panel y DYNAMIC para API y HTML comprobados. HTTPS protege la comunicación y Full strict valida el certificado del origen. Nosotros distinguimos el plan habitual B1 del S1 usado para autoescalado; después de la prueba se detuvieron los servicios para cuidar el crédito."


**Cómo funciona de verdad el CDN y la entrada al sistema (explícalo así):**

Cuando alguien abre **app.gestionincidencias.cfd**, pasa esto:

1. **DNS:** el navegador pregunta dónde está `app.gestionincidencias.cfd`. Cloudflare responde con la dirección de **su propio servidor más cercano**, no con la de Azure, porque el registro `app` tiene la **nube naranja (proxy)**. Así la dirección del servidor de Azure no queda expuesta al usuario.
2. **HTTPS hasta Cloudflare:** el navegador se conecta cifrado a Cloudflare con el **certificado de borde** de Cloudflare.
3. **Cloudflare decide según lo que se pide.** Hay tres casos reales en nuestro sistema:

| Lo que se pide | Ejemplo | Cabecera de nuestro servidor | Qué hace Cloudflare | Resultado |
| --- | --- | --- | --- | --- |
| Archivos del panel (JS y CSS) | `/assets/index-BJU5LDAN.js` | `Cache-Control: public, max-age=31536000, immutable` (1 año) | Lo guarda en su CDN | **HIT**: se entrega desde Cloudflare sin tocar Azure |
| La página (HTML) | `/login` | `Cache-Control: no-cache` | No lo guarda | **DYNAMIC**: siempre va a Azure, así siempre llega la versión más nueva |
| La API (datos JSON) | `/api/v1/catalog/categories` | `public, max-age=300` | No guarda JSON (Cloudflare solo cachea archivos estáticos por defecto) | **DYNAMIC** en Cloudflare, pero nuestra API responde `X-Cache: HIT` o `MISS` con su propia caché de 300 s |

4. **De Cloudflare a Azure, también cifrado:** con el modo **SSL Full (strict)**, Cloudflare se conecta a Azure por HTTPS y **comprueba que el certificado de Azure sea válido**. Es el certificado administrado que Azure emitió para `app.gestionincidencias.cfd`. Si alguien intentara suplantar el servidor, Cloudflare rechazaría la conexión.
5. **En Azure:** el balanceador integrado envía la solicitud a una instancia. Express decide si es una página del panel (la entrega) o una ruta de la API (aplica permisos y consulta MySQL o su caché).

**Por qué el nombre de los JS lleva un código (`BJU5LDAN`):** el código cambia cada vez que cambia el contenido. Por eso podemos decirle al CDN que lo guarde **un año** sin miedo. Cuando publicamos una versión nueva, el HTML (que no se cachea) apunta a archivos con **otro** nombre, y Cloudflare los busca solos. Nunca hay que limpiar la caché a mano.

**Cómo explicar el diagrama de la diapositiva:** se lee de izquierda a derecha. Usuario → app o navegador → **Cloudflare** → **App Service** → **MySQL** y almacenamiento de fotos. Abajo, **GitHub Actions** publica el paquete en App Service. Las tres filas de abajo resumen dominio y subdominio, CDN y SSL, y Azure en Chile Central.

**Qué aporta cada tecnología de Cloudflare a nuestro sistema:**

- **DNS:** publica el subdominio `app`; el dominio raíz sigue apuntando al perfil anterior.
- **Proxy:** oculta el origen y permite el CDN y la protección.
- **CDN:** el panel carga rápido desde cualquier lugar y Azure recibe menos solicitudes.
- **SSL Full (strict):** cifrado de punta a punta, validando el certificado de Azure.
- **Protección DDoS:** viene incluida al usar el proxy.
- **Analítica:** cuántas solicitudes llegan y cuántas salen de la caché.

> **EN VIVO · Cloudflare (1 minuto)**
> 1. Cloudflare → gestionincidencias.cfd → **DNS → Registros**: señala el CNAME `app` con la **nube naranja (Proxied)**.
> 2. **SSL/TLS → Información general**: modo **Full (strict)**.
> 3. En el panel, **F12 → Red** → recarga → clic en un `.js` de `/assets/`: **`cf-cache-status: HIT`** (si sale MISS, recarga otra vez). Clic en una llamada `/api/v1/...`: **`DYNAMIC`** y **`X-Cache`**.
> Di: "El frontend sale del CDN; la API siempre llega al origen, donde está nuestra propia caché."


### 30. Evidencia: DNS y CDN reales

"A la izquierda, la resolución DNS real: app.gestionincidencias.cfd responde con direcciones de Cloudflare, porque el proxy está activo; el origen de Azure está en Chile Central. A la derecha, las cabeceras reales: el archivo JS sale del CDN con HIT y caché de un año, y el HTML no se cachea."


**Qué hacer:** señala en la captura el dato que demuestra el criterio (el número de pruebas aprobadas, el HIT, la regla, el job en verde). Si hay tiempo, muéstralo en vivo con los pasos de "Cómo mostrar las pruebas en vivo" o de la sección 0.2 de la guía de exposición.


## Criterio 11. Implementación de caché


### 31. Escalabilidad y caché

"Nosotros escalamos horizontalmente cuando añadimos instancias del mismo servicio para repartir solicitudes. Para hacerlo, mantenemos idempotencia y controles persistentes en MySQL, y las fotos en almacenamiento compartido. Cada instancia conserva su propia caché pública: una copia temporal para evitar consultas repetidas. Si varias solicitudes piden la misma clave, compartimos la consulta en curso. Sin embargo, borrar una copia no borra inmediatamente las de otras instancias. Además, diferenciamos la caché de la API de la caché del CDN para archivos estáticos. Los datos privados llevan no-store. Nosotros proponemos medir escrituras, base remota y coherencia entre copias antes de afirmar capacidad general o alta disponibilidad."


**Cómo explicar la diapositiva:**

- **Las tres tarjetas** dicen cómo escala cada parte. El **frontend**, con el CDN de Cloudflare. El **backend**, agregando instancias, posible porque la sesión JWT no se guarda en el servidor. La **base de datos**, con índices.
- **La tabla de caché:** cada fila es un tipo de dato público con el tiempo que lo guarda la API en memoria. Por ejemplo, las **alertas, 30 segundos**, porque cambian seguido; el **territorio, 600 segundos**, porque casi nunca cambia. Los **datos privados nunca se guardan** (`no-store`).
- **La cabecera X-Cache:** la API responde **HIT** si sacó el dato de la memoria y **MISS** si tuvo que ir a MySQL.


### 32. Evidencia: caché en funcionamiento

"Aquí se ve la caché funcionando: la primera consulta a las alertas públicas responde X-Cache MISS porque va a la base; la segunda responde HIT porque sale de la memoria de la API, que la guarda 30 segundos. Y el archivo del panel sale del CDN de Cloudflare."


**Qué hacer:** señala en la captura el dato que demuestra el criterio (el número de pruebas aprobadas, el HIT, la regla, el job en verde). Si hay tiempo, muéstralo en vivo con los pasos de "Cómo mostrar las pruebas en vivo" o de la sección 0.2 de la guía de exposición.


## Criterio 12. CI/CD

> **EN VIVO · Código en Visual Studio Code (3 minutos)** — antes de pasar a la diapositiva 33
> Tienes las pestañas ya abiertas. Atajos: **Ctrl+P** abrir archivo, **Ctrl+G** ir a línea, **Ctrl + +** agrandar letra.
> 1. **Explorador**: `apps/api`, `apps/admin`, `apps/mobile`, `packages/contracts`, `openspec`, `tests`. "Un repositorio con todo el sistema."
> 2. **apps/api/src**: carpetas `auth`, `incidents`, `dispatch`, `territory`… "Monolito modular: una carpeta por dominio."
> 3. **app.js** línea 11 (`createApp`): "Aquí se arma la API: rutas /api/v1 y el panel compilado."
> 4. **auth/authorization.js** línea 31 (`requireRoles`) y 120 (`requireIncidentScope`): "Rol y ámbito en cada ruta: por eso Bomberos no ve el accidente."
> 5. **incidents/router.js** línea 15 y 25 (`Idempotency-Key`): "El reporte ciudadano; la clave evita duplicados al reintentar sin señal."
> 6. **dispatch/stages.js** línea 4 (`aggregateStatus`): "Lógica pura de dominio, sin Express ni MySQL."
> 7. **http/public-cache.js** línea 7 (`createTtlCache`): "La caché en memoria con vencimiento; de aquí sale X-Cache."
> 8. **migrations/017_incidents_created_index.sql**: "El índice que bajó la bandeja de 68,3 a 3,4 ms."
> 9. **packages/contracts/openapi.yaml** línea 255 (`/incidents`): "El contrato que comparten app y panel."
> 10. **openspec/specs/incident-dispatch/spec.md**: un escenario *Dado / Cuando / Entonces*. "Cada escenario se vuelve una prueba."
> 11. **apps/api/tests** y **tests/e2e/specs**: "Pruebas unitarias, de integración y End to End."
> 12. **.github/workflows/ci.yml** línea 232 (`deploy-azure`): "Y aquí empieza el despliegue continuo." → pasa a la diapositiva 33.
>
> Opcional: terminal (**Ctrl+ñ**) → `npm test --prefix apps/admin` (108 pruebas del panel, rápidas).
> **No abras** `apps/api/.env`, `apps/api/.env.azure` ni `docs/07-informe/privado`: tienen contraseñas.


### 33. Integración y despliegue continuos

"Nosotros usamos GitHub Actions para ejecutar verificaciones y publicar cambios. La integración continua comprueba Android, API, panel, contrato, integración con MySQL, recorridos E2E y carga de humo. El despliegue requiere los cuatro trabajos de verificación aprobados y un push a las ramas configuradas. Después construimos el paquete para Azure y comprobamos la conexión con la base en el origen. Para autenticarnos usamos OIDC: GitHub presenta una identidad federada que Azure reconoce, sin guardar una contraseña de Azure en GitHub. Los secretos de la aplicación siguen configurados en el servidor. Nosotros aclaramos que publicar el paquete no ejecuta automáticamente migraciones ni reemplaza las pruebas remotas de carga."


**Cómo explicar el diagrama del pipeline:** se lee de arriba hacia abajo.

- **Arriba:** el evento que lo inicia, que es un push o un pull request.
- **La primera fila:** los **4 jobs** que corren a la vez, con lo que prueba cada uno.
- **El rombo "Push y cuatro jobs aprobados":** la condición; solo si se cumple, sigue hacia abajo.
- **La columna de abajo:** `deploy-azure` → login con OIDC → `webapps-deploy` → prueba de humo en el origen.
- **Las cajas laterales punteadas:** los informes que se guardan 14 días (la cobertura y los resultados de E2E y carga).
- **A la derecha** están los cuatro pasos numerados, que dicen lo mismo en palabras. El recuadro verde "5 de 5 jobs" es la evidencia de que funcionó.

> **EN VIVO · GitHub (1 minuto)** — si necesitas repasar, lee al final "CI/CD explicado de principio a fin" y "Dónde está el despliegue continuo en GitHub".
> GitHub → **Actions** → ejecución en verde → muestra el grafo de los 5 jobs → clic en **deploy-azure** → pasos *azure/login* y *Smoke test after deploy*.



---


### 34. Evidencia: pipeline en GitHub Actions

"A la izquierda, una ejecución real en GitHub Actions: los cuatro jobs de verificación y deploy-azure, todos en verde, en 7 minutos 49 segundos. A la derecha, el archivo ci.yml en la línea donde empieza el job de despliegue."


**Qué hacer:** señala en la captura el dato que demuestra el criterio (el número de pruebas aprobadas, el HIT, la regla, el job en verde). Si hay tiempo, muéstralo en vivo con los pasos de "Cómo mostrar las pruebas en vivo" o de la sección 0.2 de la guía de exposición.


## Criterio 13. Pruebas de carga k6


### 35. Prueba de carga con k6 y autoescalado

"Nosotros usamos k6 para simular recorridos de consulta pública con usuarios virtuales. En Azure, el 12 de diciembre de 2026, alcanzamos 2 000 usuarios virtuales y registramos 363 626 solicitudes. El percentil noventa y cinco fue de 415,6 milisegundos: aproximadamente ese porcentaje de solicitudes tuvo una duración igual o menor. También registramos 2,45 % de errores, por encima del umbral general menor al 1 %. El autoescalado pasó de una a tres instancias y la guía relaciona errores con saturación antes de su incorporación. Nosotros no afirmamos cumplimiento integral: el informe registra tres umbrales fallidos. Esta prueba de lecturas cacheadas no demuestra igual capacidad para escrituras o fotografías."


**Cómo explicar las cifras y la gráfica:**

- **Las cuatro tarjetas:**
  - **2 000** usuarios virtuales, que son programas que simulan personas consultando el sistema;
  - **363 626** solicitudes en total;
  - **415,6 ms de p95**, es decir, el 95 % de las respuestas tardó 415,6 ms o menos;
  - **2,45 %** de errores, en rojo porque superó nuestra meta de 1 %.
- **La gráfica de barras:** el **eje horizontal** es la hora (UTC) con las instancias activas en ese tramo y el **eje vertical**, los usuarios virtuales. Sube por escalones: 250, 500, 1 000, 1 500 y 2 000 usuarios. Las etiquetas debajo muestran que las instancias pasaron de 1 a 2 y luego a 3 mientras crecía la carga.
- **El mensaje:** el sistema aguantó 2 000 usuarios con respuestas rápidas. Los errores aparecieron en los minutos en que una instancia sola estaba saturada, antes de que llegara la ayuda del autoescalado.

> **EN VIVO · k6 (30 segundos)** — prueba corta contra Azure; ver la sección "Cómo mostrar las pruebas en vivo", paso 5.


### 36. Evidencia: k6 contra Azure

"Este es un resultado real de k6 contra el sistema publicado: todos los umbrales en OK y cero por ciento de errores. La prueba grande de 2 000 usuarios la mostramos con las métricas reales de Azure Monitor y del balanceador."


**Qué hacer:** señala en la captura el dato que demuestra el criterio (el número de pruebas aprobadas, el HIT, la regla, el job en verde). Si hay tiempo, muéstralo en vivo con los pasos de "Cómo mostrar las pruebas en vivo" o de la sección 0.2 de la guía de exposición.


## Criterio 14. Código fuente y base de datos en GitHub


### 37. Evidencia: código y base de datos en GitHub

"Todo el proyecto está en GitHub: el código de la API, el panel y la app; el contrato OpenAPI; las especificaciones; las pruebas; la documentación; y la base de datos como migraciones y semillas versionadas."


**Qué hacer:** señala en la captura el dato que demuestra el criterio (el número de pruebas aprobadas, el HIT, la regla, el job en verde). Si hay tiempo, muéstralo en vivo con los pasos de "Cómo mostrar las pruebas en vivo" o de la sección 0.2 de la guía de exposición.


Di para cerrar la teoría: "Con esto cubrimos los 14 criterios; ahora lo vemos funcionando en vivo."


## Demostración en vivo y cierre


### 38. Demostración en vivo

"Hasta aquí explicamos la teoría: el problema, la arquitectura, las tecnologías, la nube, las pruebas y el despliegue. Ahora lo vemos funcionando. Vamos a enviar un reporte real desde el celular y seguirlo por el panel: veremos que llega solo a las instituciones competentes, cómo se verifica, se asigna y se cierra, y cómo queda registrado en el historial y la auditoría."


> **EN VIVO · Recorrido completo (4 minutos)**
> 1. **Celular**: Crear reporte → **Accidente de tránsito** → Colisión → corrige el pin en la Plaza de Armas → descripción "Prueba en vivo de la exposición" → foto → Enviar → muestra la referencia **INC-…**.
>    "El ciudadano reporta sin cuenta; si no hay señal, el reporte queda en cola y se reenvía sin duplicarse."
> 2. **superadmin → Dashboard**: sube el contador de *Reportado*. **Incidentes**: busca la referencia y filtra por distrito Ayacucho. **Mapa**: filtra por Accidente de tránsito.
> 3. **operator-pnp → Incidentes**: el reporte aparece. Ábrelo → **Verificar** → triaje (prioridad) → **Asignar** a su comisaría → *Unidad en camino* → *En atención*.
>    "Llega a la PNP porque la regla de tránsito incluye a la PNP."
> 4. **operator-samu → Incidentes**: el mismo reporte aparece también. Asigna su base y avanza.
>    "Un incidente puede tener varias instituciones, cada una con su propio avance."
> 5. **operator-bomberos → Incidentes**: busca la referencia → **no aparece**.
>    "Bomberos no lo ve porque no es de su competencia."
> 6. **Celular → Mapa**: filtra Accidente de tránsito → se ve el estado público.
> 7. **PNP y SAMU**: *Resuelto* → *Cerrar*. "Cerrar libera unidades y personal."
> 8. **admin-pnp → Historial / Unidades / Personal**; **superadmin → Auditoría**: cada acción registrada con usuario y hora.


### 39. Cumplimiento de los 14 criterios

"Nosotros relacionamos cada criterio de la rúbrica con documentos, implementación y pruebas. Tenemos evidencia de requisitos, diseño, arquitectura, interfaces, contrato, pruebas, caché y despliegue. Sin embargo, cubierto significa que existe evidencia; no equivale a una nota docente ni garantiza cumplimiento de todos los objetivos. La escalabilidad de la base se midió con volumen en local y falta repetirla en Azure. La carga remota tuvo errores y umbrales fallidos. La rúbrica histórica marcaba el informe como faltante; el informe posterior ya lo registra cubierto y mantiene la presentación en preparación. Nosotros debemos mostrar las capturas y resultados disponibles, sin reemplazar evidencia pendiente con una afirmación verbal."


### 40. Conclusiones

"Nosotros concluimos que el piloto integra reporte ciudadano y gestión institucional mediante una API común, permisos y trazabilidad. El monolito modular nos permite mantener un despliegue sencillo y evolucionar por módulos. Las pruebas muestran resultados útiles, pero también límites: en Azure hubo errores durante la reacción del autoescalado y la carga evaluada fue principalmente de lectura cacheada. Como siguientes pasos proponemos completar la evidencia física Android, medir escrituras y MySQL remoto, anticipar el escalado, mejorar la separación del código y comprobar restauraciones. Antes de operar con datos reales necesitamos validación institucional. Nosotros presentamos un aprendizaje técnico verificable y quedamos atentos a sus preguntas sobre decisiones, resultados y limitaciones."

---

## Cómo mostrar las pruebas en vivo (criterios 5, 6, 12 y 13)

Todo se ejecuta en la **terminal de VS Code** (**Ctrl + ñ**), parado en la carpeta del proyecto `D:\gestion de incidencais`. Los tiempos son los medidos en esta PC el 16 de diciembre.

**Antes de exponer:** las dos pruebas lentas (panel y Flutter) ejecútalas **antes** y deja abierta su pestaña de terminal con el resultado en verde. En la exposición solo cambias de pestaña. Para abrir varias terminales, usa el **+** del panel de terminal.

### Resumen rápido

| Criterio | Qué mostrar | Comando | Tiempo | Resultado esperado |
| --- | --- | --- | --- | --- |
| 5. Unitarias | Pruebas de la API con cobertura (Jest) | `npm run test:coverage --prefix apps/api` | 19 s | **66 passed**, tabla de cobertura **63 %** |
| 5. Unitarias e integración | Pruebas de la API (node:test) | `npm test --prefix apps/api` | 30 s | **98 pass, 0 fail, 34 skipped** (ver nota) |
| 5. Unitarias (panel) | Pruebas del panel React (Vitest) | `npm test --prefix apps/admin` | 1,5 min ⚠ antes | **108 passed** en 18 archivos |
| 5. Unitarias (app) | Pruebas de la app Flutter | `cd apps/mobile` y luego `C:\src\flutter\bin\flutter.bat test` | 70 s ⚠ antes | **All tests passed** (59) |
| 6. End to End | Navegador real recorriendo el sistema (Playwright) | `cd tests/e2e` y luego `npx playwright test --headed` | 1 min | **11 passed**; se ve el navegador moviéndose |
| 13. Carga | k6 contra Azure (prueba corta) | ver abajo | 32 s | Todos los umbrales **OK** |
| 12. CI/CD | Todas juntas en GitHub | Pestaña **Actions** | — | 5 jobs en verde |

### 1. Pruebas unitarias con cobertura (Jest): la más vistosa

```powershell
npm run test:coverage --prefix apps/api
```

- Al terminar muestra **Tests: 66 passed** y una **tabla por archivo**: cada fila es un archivo del código y cada columna, qué porcentaje se ejecutó durante las pruebas (sentencias, ramas, funciones, líneas). La fila **All files** dice **63 %**.
- **Reporte visual** en el navegador, con colores por archivo:

```powershell
Start-Process "apps\api\coverage\lcov-report\index.html"
```

Haz clic en un archivo, por ejemplo `dispatch`: las líneas **verdes** se probaron y las **rojas**, no.

Di: "Estas son pruebas unitarias: prueban funciones sueltas, como el cálculo de estados, sin levantar el servidor ni la base de datos. Además medimos la cobertura, y el CI exige un mínimo."

### 2. Pruebas de la API e integración (node:test)

```powershell
npm test --prefix apps/api
```

Al final verás `tests 132`, `pass 98`, `fail 0` y `skipped 34`.

**Nota importante (si el docente pregunta por los 34 skipped):** "Esas 34 son las **pruebas de integración con MySQL**. Necesitan una base de datos de prueba aislada, que levantamos automáticamente en GitHub Actions, en el job **mysql-integration**. En mi PC se saltan para no tocar mi base local. Para verlas ejecutadas, voy a GitHub."

→ Muéstralas en GitHub: **Actions → ejecución en verde → job `mysql-integration` → paso de pruebas de integración**. Ahí aparecen ejecutadas contra un MySQL real.

### 3. Pruebas del panel (Vitest) y de la app (Flutter)

Ejecútalas antes de exponer (tardan) y deja las pestañas abiertas:

```powershell
npm test --prefix apps/admin
```

```powershell
cd apps/mobile; C:\src\flutter\bin\flutter.bat test; cd ../..
```

Di: "El panel tiene 108 pruebas de componentes con Vitest, y la app Android, 59 pruebas de Flutter; por ejemplo, que los contactos de emergencia sigan visibles sin internet."

### 4. Pruebas End to End (Playwright): se ve el navegador

Requisito: el servicio **MySQL97** de la PC encendido (ya lo está; si no, se inicia desde Servicios de Windows). Playwright levanta solo la API y el panel locales.

```powershell
cd tests/e2e; npx playwright test --headed; cd ../..
```

- `--headed` **abre el navegador** y se ve cómo escribe, inicia sesión, crea un reporte, verifica, asigna y cierra, todo solo.
- Resultado: **11 passed** (comprobado el 16 de diciembre).
- **Reporte visual** con cada paso:

```powershell
cd tests/e2e; npx playwright show-report report; cd ../..
```

Di: "Una prueba End to End usa el sistema como una persona: navegador, panel, API y base de datos. Si cualquiera de las piezas falla, la prueba falla."

### 5. Prueba de carga con k6 (contra Azure, corta y segura)

```powershell
& "C:\Program Files\k6\k6.exe" run -e PROFILE=smoke -e BASE_URL=https://app.gestionincidencias.cfd tests/load/public-api.js
```

- Dura unos **30 segundos** y genera poca carga. No es la prueba de 2 000 usuarios: **esa no la repitas en vivo**, porque dura 20 minutos y satura el servidor.
- Al final aparecen los **umbrales** con **OK**: p95 < 800 ms, errores < 1 %, checks > 99 %.
- Para la prueba grande, muestra el resultado guardado:

```powershell
code tests/load/results/azure-progresivo-2000-2026-12-12.txt
```

Di: "Esta es una prueba de humo de carga contra Azure; la prueba completa con 2 000 usuarios la hicimos el 12 de diciembre y sus resultados están en las diapositivas 35, 24 y 25."

### 6. Todo junto: GitHub Actions (criterio 12)

**GitHub → Actions → ejecución en verde** → el grafo con los 5 jobs. Haz clic en cualquiera para ver sus pruebas ejecutadas: `backend-and-web` (node:test, Jest y Vitest), `mysql-integration` (integración), `e2e-and-load` (Playwright y k6) y `mobile-build` (Flutter).

Di: "Todas estas pruebas se ejecutan solas en cada cambio; si una falla, no se despliega."

### Si algo falla en vivo

- **No improvises arreglos:** muestra la ejecución en verde de GitHub Actions; es la misma evidencia.
- Si Playwright no arranca porque el puerto está ocupado, cierra otras terminales que tengan la API o el panel corriendo.
- No abras `apps/api/.env` ni `.env.azure` aunque un error los mencione.

## CI/CD explicado de principio a fin (para leer y entender)

Idea en una frase: **cada cambio que subo a GitHub se prueba solo y, si todo pasa, se publica solo en Azure; Cloudflare entrega la versión nueva sin que yo toque nada.**

### El recorrido de un cambio, paso a paso

**1. Hago un cambio en mi PC.**

Edito código en VS Code (por ejemplo, un texto del panel o una regla de la API) y lo guardo con Git:

```powershell
git add .
git commit -m "describo el cambio"
git push
```

`git push` sube el cambio a GitHub. **Ese es el único paso manual.**

**2. GitHub detecta el push y arranca GitHub Actions (CI).**

El archivo `.github/workflows/ci.yml` dice "ejecútate en cada push". GitHub enciende máquinas virtuales temporales (Ubuntu) y corre **4 verificaciones al mismo tiempo**:

| Job | Qué hace | Por qué importa |
| --- | --- | --- |
| `mobile-build` | Ejecuta las pruebas Flutter y compila el APK | La app Android sigue funcionando |
| `backend-and-web` | Pruebas de la API (node:test y Jest con cobertura), pruebas del panel (Vitest), valida el contrato OpenAPI y compila el panel | La lógica y la interfaz no se rompieron |
| `mysql-integration` | Levanta un MySQL de prueba, aplica las migraciones y las semillas, y prueba la API contra esa base | La base de datos y las consultas reales funcionan |
| `e2e-and-load` | Abre un navegador real con Playwright (panel → API → MySQL) y lanza una carga corta con k6 | El sistema completo funciona como lo usaría una persona |

Si **cualquiera falla**, el proceso se detiene ahí: **no se publica nada** y Azure sigue con la versión anterior, que funciona. GitHub marca la ejecución en rojo y avisa.

**3. Si las 4 pasan, empieza el despliegue (CD): el job `deploy-azure`.**

- **Compila el panel React** (`npm run build`). Los archivos JS y CSS salen con un **nombre nuevo que incluye un código** (por ejemplo, `index-BJU5LDAN.js`). Ese código cambia cada vez que cambia el contenido.
- **Arma el paquete**: copia la API, el panel compilado, el contrato y las dependencias para Linux, y lo comprime en `deploy.zip`.
- **Entra en Azure sin contraseña (OIDC)**: GitHub le pide a Azure un **permiso temporal**. Azure lo acepta solo porque viene de **este repositorio y su entorno `azure`**, tal como se configuró en Microsoft Entra ID. Ese permiso vence en minutos y solo permite publicar en la Web App.
- **Publica** el `deploy.zip` en la Web App `incidencias-ayacucho` con `azure/webapps-deploy`.
- Solo puede haber **un despliegue a la vez** (`concurrency: deploy-azure`): si subo dos cambios seguidos, no se pisan.

**4. Azure actualiza la aplicación.**

- App Service recibe el paquete, lo coloca en su almacenamiento compartido y **reinicia la aplicación** con el código nuevo.
- Como el almacenamiento es compartido, **todas las instancias** (1, 2 o 3, según el autoescalado) quedan con la misma versión.
- El **health check** (`/api/health`) vigila que la app responda.
- La **base de datos no cambia**: las migraciones no las aplica el pipeline; se aplican aparte y de forma controlada (desde Kudu).

**5. GitHub comprueba que quedó bien (prueba de humo).**

El último paso consulta `/api/health/database` hasta 30 veces, cada 10 segundos. Si Azure responde `"database":"connected"`, la ejecución termina **en verde**. Si no, queda **en rojo** y se ve en la pestaña Actions.

**6. Cloudflare entrega la versión nueva a los usuarios, sin hacer nada a mano.**

- **El DNS no cambia**: `app.gestionincidencias.cfd` sigue apuntando a la misma Web App.
- **El HTML no se guarda en caché** (`Cache-Control: no-cache`, `cf-cache-status: DYNAMIC`): el navegador siempre pide la página nueva.
- Esa página nueva apunta a los **JS y CSS con nombre nuevo**. Como Cloudflare nunca los ha visto, la primera vez salen **MISS** (los busca en Azure) y desde la segunda vez salen **HIT** (los entrega desde el CDN).
- Los archivos viejos simplemente dejan de pedirse. Por eso **no hay que limpiar la caché de Cloudflare** en cada despliegue.
- **La API nunca pasa por la caché del CDN** (`DYNAMIC`): los cambios de la API se ven de inmediato. Solo queda la caché interna de la API, que vence en 30 a 600 segundos.
- Cloudflare sigue cifrando todo con **SSL Full (strict)** y protegiendo el sitio.

**7. Resultado.**

En la ejecución en verde del 14 de diciembre, **todo el recorrido tardó unos 8 minutos**, desde el push hasta la prueba de humo. Nadie entró al portal de Azure ni a Cloudflare.

### El flujo en una línea

`git push` → **GitHub Actions**: 4 verificaciones → **deploy-azure**: compila, empaqueta, entra con OIDC y publica → **Azure App Service**: reinicia con el código nuevo en todas las instancias → **prueba de humo** en verde → **Cloudflare**: DNS igual, HTML sin caché y archivos nuevos al CDN → **el usuario ve la versión nueva**.

### Qué se está usando en cada parte

| Parte | Servicio | Qué aporta al CI/CD |
| --- | --- | --- |
| Código | **GitHub** (repositorio) | Guarda el código y dispara el proceso con cada push |
| Automatización | **GitHub Actions** | Ejecuta las verificaciones y el despliegue en máquinas temporales |
| Identidad | **Microsoft Entra ID** (credencial federada OIDC) | Deja que GitHub entre a Azure sin contraseñas guardadas |
| Hosting | **Azure App Service** (Linux, Node.js 22) | Recibe el paquete, reinicia la app y la reparte entre instancias |
| Base de datos | **Azure Database for MySQL** | No la toca el despliegue; la usa la prueba de humo para confirmar la conexión |
| Entrega | **Cloudflare** (DNS, proxy, CDN, SSL) | Sirve la versión nueva sin pasos manuales gracias a los nombres con código y al HTML sin caché |

### Si el docente pregunta

- **"¿Qué pasa si una prueba falla?"** → "No se despliega. Azure sigue con la versión anterior, que funciona, y el error queda marcado en rojo en GitHub Actions."
- **"¿Cómo vuelven atrás si algo sale mal?"** → "Revertimos el commit con `git revert` y hacemos push: el mismo pipeline publica la versión anterior. También se puede volver a ejecutar un despliegue verde anterior desde Actions."
- **"¿Dónde está la contraseña de Azure?"** → "No existe en GitHub. Solo hay tres identificadores (cliente, tenant y suscripción). La confianza la da la credencial federada OIDC, limitada a este repositorio y a la Web App."
- **"¿Tienen que limpiar la caché de Cloudflare al desplegar?"** → "No. Los archivos del panel cambian de nombre en cada compilación y el HTML no se cachea, así que Cloudflare pide los nuevos solo."
- **"¿El pipeline cambia la base de datos?"** → "No. Las migraciones se aplican aparte y de forma controlada, para no modificar el esquema de producción sin revisión."
- **"¿Cuánto tarda?"** → "Unos 8 minutos desde el push hasta la versión publicada y verificada."

## Dónde está el despliegue continuo en GitHub

Si el docente pregunta "¿dónde está implementado?", muestra estos cuatro lugares, en este orden:

**1. El código del pipeline (en el repositorio)**

- Archivo: `.github/workflows/ci.yml`.
- En GitHub: repositorio → carpeta **.github → workflows → ci.yml**.
- Partes que debes señalar:

| Línea aprox. | Qué es | Qué decir |
| --- | --- | --- |
| 3–7 | `on: pull_request / push` | "Se ejecuta en cada pull request a main y en cada push a main o a la rama del piloto." |
| 17, 43, 82 y 140 | jobs `mobile-build`, `backend-and-web`, `mysql-integration`, `e2e-and-load` | "Las cuatro verificaciones (CI)." |
| 232 | job `deploy-azure` | "Aquí empieza el despliegue continuo (CD)." |
| 233 | `if: github.event_name == 'push'` | "Solo despliega en un push, no en un pull request." |
| 234 | `needs: [...]` con los 4 jobs | "Solo despliega si las cuatro verificaciones pasan." |
| 237 | `environment: azure` | "Usa el entorno protegido *azure* de GitHub." |
| 242 | `id-token: write` | "Permite pedir un token OIDC temporal a GitHub." |
| 278 | `azure/login@v2` con `secrets.AZURE_CLIENT_ID` | "Entra en Azure con identidad federada, sin contraseña." |
| 283 | `azure/webapps-deploy@v3` | "Publica el paquete en la Web App." |
| 287 | `Smoke test after deploy` | "Comprueba /api/health/database en Azure; si falla, el despliegue falla." |

**2. Las ejecuciones (pestaña Actions)**

- Repositorio → **Actions** → workflow **Repository checks** → ejecución en verde (por ejemplo, la 49185696670).
- Muestra el **grafo**: los 4 jobs en paralelo y `deploy-azure` al final, dependiendo de todos.
- Clic en **deploy-azure** → despliega los pasos *azure/login*, *azure/webapps-deploy* y *Smoke test after deploy* con sus tiempos.

**3. La configuración en GitHub (Settings)**

- **Settings → Environments → azure**: el entorno que usa el despliegue (con la URL del sitio).
- **Settings → Secrets and variables → Actions**: muestra **solo los nombres** `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`. "Son identificadores, no contraseñas."

**4. El otro extremo, en Azure**

- **Microsoft Entra ID → Registros de aplicaciones → gh-deploy-incidencias-ayacucho → Certificados y secretos → Credenciales federadas**: Azure confía solo en este repositorio y su entorno *azure*.
- Web App → **Centro de implementación → Registros**: aparece cada despliegue que hizo GitHub Actions.

Frase para responder: "El despliegue continuo está en el job deploy-azure de .github/workflows/ci.yml. Depende de los cuatro jobs de verificación, se autentica en Azure con OIDC mediante una credencial federada de Entra ID, publica con azure/webapps-deploy y termina con una prueba de humo."

Límite que conviene decir: "Las migraciones de base de datos no las aplica el pipeline; se ejecutan de forma controlada desde Kudu para no cambiar el esquema sin revisión."

## Después de exponer

- Pedir que Azure vuelva a **B1** y se **desactive el autoescalado** (ahora está en S1, que consume más crédito).
- Apagar la Web App y MySQL si ya no habrá más demostraciones.
