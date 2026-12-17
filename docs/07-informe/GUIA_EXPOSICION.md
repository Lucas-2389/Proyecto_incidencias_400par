# Guía de exposición: Plataforma de gestión de incidencias Ayacucho

## 0. Cuentas DEMO para la demostración

Panel: **https://app.gestionincidencias.cfd** · App Android: ciudadano **sin cuenta**.

Todas las cuentas DEMO usan **la misma contraseña**: se entrega aparte en la versión privada de esta guía (no se publica en GitHub).

| Cuenta (correo) | Rol | Institución / sede | Qué ve en el panel |
| --- | --- | --- | --- |
| `superadmin@demo.invalid` | Superadministrador | Todo el sistema | Dashboard, Incidentes, Mapa, Historial, Instituciones, Sedes, Cuentas y accesos, Contactos de emergencia, Auditoría, Configuración. Supervisa todo el sistema. |
| `admin-pnp@demo.invalid` | Administrador institucional | PNP · Comisaría PNP Ayacucho A | Incidentes y despacho de su institución, Mapa, Historial, Unidades, Personal, Directorio. |
| `admin-samu@demo.invalid` | Administrador institucional | SAMU Ayacucho | Igual que arriba, para SAMU. |
| `admin-bomberos@demo.invalid` | Administrador institucional | Compañía de Bomberos n.º 63 | Igual que arriba, para Bomberos. |
| `admin-municipalidad@demo.invalid` | Administrador institucional | Municipalidad Provincial de Huamanga · Serenazgo | Igual que arriba, para la Municipalidad. |
| `operator-pnp@demo.invalid` | Operador | Comisaría PNP Ayacucho A | Dashboard, Incidentes de su sede, Mapa, Mi perfil. Atiende las asignaciones. |
| `operator-samu@demo.invalid` | Operador | SAMU Ayacucho | Igual, para SAMU. |
| `operator-bomberos@demo.invalid` | Operador | Compañía de Bomberos n.º 63 | Igual, para Bomberos. |
| `operator-municipalidad@demo.invalid` | Operador | Base Serenazgo Huamanga | Igual, para Serenazgo. |

Otras cuentas de operador por sede (misma contraseña): `operator-pnp-sjb`, `operator-pnp-carmen-alto`, `operator-pnp-chacco`, `operator-pnp-aacd`, `operator-pnp-depincri`, `operator-pnp-familia`, `operator-bomberos-222`, `operator-serenazgo-sjb`, `operator-serenazgo-carmen-alto`, `operator-serenazgo-jesus-nazareno`, `operator-serenazgo-aacd` (todas terminan en `@demo.invalid`).

Consejos:
- Abre **una ventana de incógnito por cuenta** (o perfiles distintos del navegador): así tienes superadmin, PNP, SAMU y Bomberos abiertos a la vez sin cerrar sesión.
- **No recargues** el panel con F5: la sesión vive en memoria y se pierde; navega con el menú.
- Al escribir la contraseña frente al público, hazlo antes de proyectar o tapa ese momento.

## 0.1 Demostración en vivo: un reporte que recorre todos los módulos

Idea central para el docente: **un solo reporte del celular llega solo a las instituciones que corresponden, y cada rol ve únicamente lo que le toca.**

Reglas de derivación por categoría (las usa la API para decidir a quién llega):

| Categoría | Instituciones que lo reciben |
| --- | --- |
| Accidente de tránsito | PNP y SAMU |
| Emergencia médica | SAMU |
| Incendio | Bomberos |
| Robo, asalto, pelea, actividad sospechosa | PNP |
| Inundación, deslizamiento, daños por sismo, vandalismo | Municipalidad |
| Agresión, acoso, violencia | PNP (casos **sensibles**: no aparecen en el mapa público) |

Recomendado: **Accidente de tránsito** en la Plaza de Armas de Ayacucho, porque muestra dos instituciones a la vez (PNP y SAMU) y una que **no** lo ve (Bomberos).

| Paso | Quién / dónde | Qué haces | Qué dices |
| --- | --- | --- | --- |
| 1 | Celular (scrcpy en pantalla) | Inicio → **Crear reporte** → Accidente de tránsito → subtipo Colisión → ubicación GPS (corrige el pin en la Plaza de Armas) → descripción "Prueba en vivo de la exposición" → foto → **Enviar**. Muestra el comprobante con la referencia `INC-…`. | "El ciudadano reporta sin crear cuenta y recibe una referencia. Si no hubiera señal, el reporte queda en cola y se reenvía sin duplicarse." |
| 2 | `superadmin` → **Dashboard** | Pulsa Actualizar: sube el contador de "Reportado" y aparece en Incidentes recientes. | "La supervisión ve todo el sistema en tiempo real." |
| 3 | `superadmin` → **Incidentes** | Busca la referencia `INC-…`; filtra por distrito Ayacucho y estado Reportado. | "La bandeja se filtra por distrito, estado y prioridad." |
| 4 | `superadmin` → **Mapa** | Filtra Tipo = Accidente de tránsito; aparece el punto en la Plaza de Armas. | "El mapa operativo agrupa los reportes cercanos." |
| 5 | `operator-pnp` → **Incidentes** | El reporte aparece en su bandeja. Ábrelo: **Verificar** y completa el **Triaje rápido** (prioridad). | "La PNP lo recibe porque la regla de tránsito incluye a la PNP." |
| 6 | `operator-pnp` (o `admin-pnp`) → detalle | **Asignar** a su sede (Comisaría PNP Ayacucho A), con unidad y personal si hay. Avanza: Unidad en camino → En atención. | "Cada sede avanza su propia asignación; la API bloquea saltos de estado." |
| 7 | `operator-samu` → **Incidentes** | El mismo reporte aparece también para SAMU; asigna su base y avanza a En atención. | "Un incidente puede tener varias instituciones, cada una con su avance." |
| 8 | `operator-bomberos` → **Incidentes** | Busca la referencia: **no aparece**. | "Bomberos no lo ve: no es de su competencia. Así protegemos el ámbito de cada institución." |
| 9 | Celular → **Mapa** | Filtra categoría Accidente de tránsito: aparece el reporte con su estado público. | "El ciudadano consulta el estado sin ver datos privados." |
| 10 | `operator-pnp` y `operator-samu` | **Resolver** y luego **Cerrar** cada asignación. | "Cerrar libera unidades y personal para otro caso." |
| 11 | `admin-pnp` → **Historial**, **Unidades**, **Personal**, **Directorio** | Muestra el historial del caso y los recursos de la institución. | "La administración institucional gestiona sus recursos y revisa lo actuado." |
| 12 | `superadmin` → **Auditoría** | Muestra las acciones registradas (verificación, asignación, cierres) con usuario y hora. | "Toda acción queda auditada, sin guardar contraseñas ni tokens." |
| 13 | `superadmin` → **Instituciones**, **Sedes**, **Cuentas y accesos** | Recorrido rápido. | "Solo el superadministrador crea instituciones, sedes y cuentas." |

Plan B (si falla internet o Azure): muestra el video grabado o las capturas de la presentación, y explica el mismo recorrido.

> Ensaya esta demo una vez completa antes de la exposición: confirma que el reporte aparece para PNP y SAMU y no para Bomberos en el entorno de Azure.

---

## 0.2 Mostrar Cloudflare y Azure en vivo (diapositivas 16–19)

Orden: **primero Cloudflare** (lo que ve el usuario al entrar) y **después Azure** (dónde corre el sistema). Unos 3 minutos en total. Ten ambas consolas abiertas e iniciadas antes de exponer.

> No muestres en pantalla: valores de registros TXT, la pestaña de variables de entorno o configuración de la Web App (contiene contraseñas y claves), ni los secretos de GitHub.

### A. Cloudflare: funcionalidades que usamos

| Funcionalidad | Para qué la usamos | Dónde se muestra |
| --- | --- | --- |
| **DNS** | Publica el subdominio `app.gestionincidencias.cfd` | DNS → Registros |
| **Proxy (nube naranja)** | Todo el tráfico pasa por Cloudflare antes de llegar a Azure; oculta la IP del origen al usuario | Icono naranja "Proxied" en el registro `app` |
| **CDN (caché en el borde)** | Sirve JS y CSS del panel desde el servidor de Cloudflare más cercano | Cabecera `cf-cache-status: HIT` |
| **SSL/TLS Full (strict)** | Cifra usuario → Cloudflare y Cloudflare → Azure, validando el certificado de Azure | SSL/TLS → Información general |
| **Certificado de borde** | Certificado HTTPS que ve el navegador | SSL/TLS → Certificados perimetrales |
| **Protección DDoS básica** | Incluida al usar el proxy | (se menciona; no requiere configuración) |
| **Analítica** | Solicitudes, ancho de banda y porcentaje en caché | Analítica y registros → Tráfico |

Pasos para mostrarlo:

1. Abre el panel de Cloudflare → dominio **gestionincidencias.cfd**.
2. **DNS → Registros**: señala el registro **CNAME `app` → incidencias-ayacucho.azurewebsites.net** con la **nube naranja (Proxied)**.
   - Di: "El subdominio apunta a Azure, pero pasa por el proxy de Cloudflare."
   - Existe también un **TXT `asuid.app`** que Azure usa para verificar que el dominio es nuestro; no muestres su valor.
3. **SSL/TLS → Información general**: señala el modo **Full (strict)**.
   - Di: "El tráfico va cifrado de extremo a extremo y Cloudflare valida el certificado administrado de Azure."
4. **Comprobar el CDN en el navegador** (lo más convincente):
   - Abre https://app.gestionincidencias.cfd → F12 → pestaña **Red (Network)** → recarga.
   - Haz clic en un archivo `.js` de `/assets/`: cabecera **`cf-cache-status: HIT`** y `cache-control: ... immutable`. Si aparece **MISS**, recarga una vez: la primera solicitud llena la caché del CDN y la siguiente sale **HIT** (comprobado el 15 de diciembre).
   - Haz clic en una llamada a `/api/v1/...`: **`cf-cache-status: DYNAMIC`** y, si es pública, **`x-cache: HIT` o `MISS`** de la caché de la API.
   - Di: "El frontend estático sale del CDN; la API siempre llega al origen, y ahí tenemos nuestra propia caché con vencimiento."
5. **Analítica → Tráfico** (opcional): muestra solicitudes y el porcentaje servido desde caché.

Frase de cierre: "Cloudflare nos da DNS, CDN, HTTPS y protección delante de Azure. Por eso no necesitamos un API Gateway dedicado: el proxy y nuestra API Express cubren rutas, autenticación, CORS y límites."

### B. Azure: cómo está funcionando

1. Portal de Azure → **Grupos de recursos → rg-incidencias**: muestra los 3 recursos (plan, Web App y MySQL) en **Chile Central**.
2. **Web App incidencias-ayacucho → Información general**: estado **En ejecución**, plan y dominio predeterminado.
3. **Dominios personalizados**: `app.gestionincidencias.cfd` con **certificado administrado** de Azure (SNI SSL).
4. **Escalado horizontal (Scale out)**: la regla de autoescalado (CPU > 40 % suma una instancia; < 25 % quita; mínimo 1, máximo 3).
   - Si el plan está en B1 y la regla desactivada, dilo: "Para la prueba subimos a S1 y la activamos; fuera de la prueba volvemos a B1 para cuidar el crédito."
5. **Supervisión → Métricas**: CPU y solicitudes; elige el 12 de diciembre, 19:55–20:35 UTC, para ver el mismo pico de la diapositiva 18.
6. **Centro de implementación (Deployment Center) → Registros**: aparece cada despliegue que hizo GitHub Actions.
7. **Comprobación de estado (Health check)**: ruta `/api/health`.
8. **Azure Database for MySQL → mysql-incidencias-ayacucho → Información general**: nivel **Burstable B1ms**, versión 8.0, estado **Listo**.
   - **Redes**: firewall de la base.
   - **Copias de seguridad**: respaldos automáticos del servicio (no hemos probado una restauración).
9. (Opcional) **Microsoft Entra ID → Registros de aplicaciones → gh-deploy-incidencias-ayacucho → Certificados y secretos → Credenciales federadas**: así GitHub entra a Azure sin contraseña.

Frase de cierre: "Azure ejecuta la API y el panel en App Service, guarda los datos en MySQL Flexible, escala por CPU y recibe cada versión desde GitHub con una identidad federada."

### C. Balanceador de carga en vivo

1. Web App **incidencias-ayacucho → Supervisión → Métricas**.
2. Métrica **Solicitudes** (Requests), agregación **Suma**.
3. Rango de tiempo **personalizado**: 12 de diciembre de 2026, 19:58 a 20:24, zona **UTC**; granularidad **1 minuto**.
4. Pulsa **Aplicar división (Apply splitting)** → **Instancia (Instance)**: aparece una línea por instancia. Es el mismo gráfico de la diapositiva 19.
   - Di: "Cada línea es una copia de la API; el balanceador integrado repartió las solicitudes casi en partes iguales desde que la segunda instancia estuvo lista."
5. Muestra el **autoescalado activo**: **Configuración → Escalado horizontal (App Service plan)** → **Escalado automático basado en reglas** con la regla de CPU (mín. 1, máx. 3). También en **Monitor → Escalado automático → autoscale-incidencias** (estado *Habilitado*) → **Historial de ejecución** con el mismo rango del 12 de diciembre.
6. **Configuración → Configuración general → Afinidad ARR**: *Activada* (cada navegador queda fijo a una instancia por cookie).
7. (Opcional) **Herramientas de desarrollo → Explorador de procesos**: lista las instancias activas en este momento (normalmente 1 sin carga).

> Estado actual: el plan está en **S1** con el autoescalado **habilitado** desde el 15 de diciembre. Después de exponer, hay que **volver a B1 y deshabilitar el autoescalado** para cuidar el crédito.

Plan B (sin internet o sin acceso al portal): usa las diapositivas 16 a 19 y las capturas del informe.

## A. Cómo usar esta guía y reparto sugerido

Estudien primero las ideas clave y después ensayen el texto en voz alta. Los tiempos siguientes son una propuesta de ensayo, no mediciones del sistema. Objetivo: unos 19 minutos, incluida una demostración breve; las preguntas del docente se atienden después. Memoricen el sentido, miren al público y señalen en pantalla solo el elemento que están explicando. Si se atrasan, acorten explicaciones secundarias sin ocultar limitaciones ni cifras desfavorables.

| Bloque | Diapositivas | Tiempo sugerido | Contenido |
| --- | --- | --- | --- |
| Introducción | 1–4 | 2 minutos | Problema, objetivos y actores |
| Arquitectura | 5–12 | 5 minutos | Arquitectura, decisiones tecnológicas, nube, especificaciones y datos |
| Calidad | 13–15 | 3 minutos | Pruebas, carga con k6, escalabilidad y caché |
| Despliegue | 16–20 | 5 minutos | Despliegue, Azure, métricas, balanceador, demo de código y CI/CD |
| Demostración y cierre | 21–26 | 5 minutos | Demostración en vivo, rúbrica, conclusiones y preguntas |

Expositor: **Jhon Kenedi Martínez León** (cód. 27220503), exposición individual. Asignatura IS488 Arquitectura de Software; docente Richard Zapata Casaverde.

Orden: **primero toda la teoría (1–20) y al final el sistema funcionando (21–24)**, luego rúbrica y cierre.

En las diapositivas 21–24, hablen mientras realizan las acciones: la demostración ocupa ese bloque y no se suma como otra presentación. La sección C es el procedimiento de preparación y ejecución; no se lee completa ante el público. Las secciones D y E sirven para estudiar. Ensayen el cambio de expositor con la transición de cada diapositiva.

### Fuentes y reglas de precisión

Esta guía usa únicamente [informe final](INFORME_FINAL.md), [guion del video](GUION_VIDEO.md), [arquitectura y patrones](../02-diseno/ARQUITECTURA_Y_PATRONES.md), [rúbrica](../04-pruebas/EVALUACION_RUBRICA.md), [operación Azure](../05-despliegue/OPERACION_AZURE.md) y [guía k6](../../tests/load/README.md). Las cifras son resultados documentados, no nuevas ejecuciones ni comprobación de disponibilidad actual. El informe consolida evidencia hasta el 12 de diciembre de 2026.

Cuando las fuentes difieren, conserven fecha, entorno y alcance. La rúbrica histórica marca informe y presentación como faltantes; el informe posterior registra el informe cubierto y la presentación en preparación. El README de carga contiene una frase general sobre umbrales cumplidos que no debe extenderse a Azure: el informe precisa tres umbrales fallidos allí. Una demostración exitosa hoy no convierte una tarea histórica pendiente en evidencia archivada sin registrar el recorrido.

## B. Guion por diapositiva

### 1. Portada: Plataforma de gestión de incidencias Ayacucho

**Qué decir**

Presentamos nuestra Plataforma de gestión de incidencias Ayacucho, un piloto académico para conectar el reporte ciudadano con una gestión institucional organizada. Nosotros buscamos que un aviso tenga descripción, ubicación y una referencia que permita reconocerlo durante su atención. Trabajamos con una aplicación Android para la ciudadanía y un panel web para el personal autorizado. Durante esta exposición explicaremos el problema, nuestras decisiones de arquitectura, el funcionamiento y las pruebas documentadas. También mostraremos las limitaciones encontradas. Aclaramos desde el inicio que usamos datos de demostración y que nuestra plataforma no sustituye los canales oficiales de emergencia ni acredita acuerdos con instituciones reales.

**Ideas clave**

- Piloto académico para Ayacucho.
- Android ciudadano y panel institucional.
- Datos DEMO y alcance limitado.

**Transición:** Primero explicaremos qué necesidad buscamos atender.

### 2. El problema

**Qué decir**

Nosotros partimos de una necesidad concreta: para gestionar un aviso necesitamos saber qué ocurrió, dónde ocurrió y quién puede intervenir. Una descripción incompleta o una ubicación confusa dificulta organizar la respuesta. Cuando participan varias instituciones, también necesitamos conservar responsables y cambios de estado. Por eso planteamos un registro común con acceso según el ámbito de cada usuario. No contamos con una medición de tiempos reales de atención ni de pérdidas ocasionadas por falta de coordinación. En consecuencia, nosotros no afirmamos que hayamos reducido daños o tiempos en un porcentaje. Nuestro aporte es demostrar un flujo organizado y verificable dentro del piloto.

**Ideas clave**

- Descripción y ubicación claras.
- Responsables e historial compartido con permisos.
- Sin estadísticas de impacto inventadas.

**Transición:** A partir de esta necesidad definimos nuestros objetivos.

### 3. Objetivos

**Qué decir**

Nuestro objetivo general es desarrollar y evaluar un piloto para registrar incidencias ciudadanas y gestionar su atención con ubicación, permisos y trazabilidad. Cuando hablamos de trazabilidad, nos referimos a poder revisar qué cambió y quién realizó cada acción. Como objetivos específicos, nosotros permitimos reportar sin cuenta desde Android, conservar envíos pendientes y evitar duplicaciones al reintentar. También buscamos ofrecer un panel para verificar, priorizar, asignar y seguir los casos dentro de cada sede. Separamos los datos públicos de los privados y evaluamos consultas, caché y carga. Distinguimos estos objetivos de los resultados efectivamente medidos, porque todavía quedan verificaciones y mejoras pendientes.

**Ideas clave**

- Reporte sencillo y reintento seguro.
- Gestión autorizada y trazable.
- Objetivos separados de resultados.

**Transición:** Ahora veremos quién usa el sistema y qué puede hacer.

### 4. Actores y requerimientos

**Qué decir**

Nosotros distinguimos al ciudadano invitado, al operador, al administrador institucional, al superadministrador y al responsable técnico. El ciudadano puede enviar un reporte sin iniciar sesión y consultar información pública. El operador verifica y gestiona casos dentro de su institución, sede y jurisdicción autorizadas. El administrador institucional también organiza cuentas y recursos de su ámbito. El superadministrador configura y supervisa, pero no le atribuimos permiso para realizar el despacho operativo. El responsable técnico mantiene la publicación y la configuración. Nuestros requerimientos principales combinan ubicación corregible, foto opcional, asignaciones e historial. Además, exigimos privacidad y control de acceso en el servidor, no solamente botones ocultos en pantalla.

**Ideas clave**

- Invitado sin acceso privado.
- Roles y ámbito institucional.
- Supervisión distinta de despacho.

**Transición:** Estas responsabilidades nos llevaron a elegir nuestra arquitectura.

### 5. Estilo y patrón arquitectónico

**Qué decir**

Nosotros usamos cliente-servidor en tres capas: presentación, aplicación y negocio, y datos. Son responsabilidades del software; no significan que debamos tener tres servidores. Organizamos la API como un monolito modular: un servicio con módulos por temas, como incidentes y despacho. Elegimos este enfoque porque simplifica el despliegue y permite resolver operaciones relacionadas mediante una transacción de base de datos. Los microservicios agregarían comunicación remota y coordinación entre despliegues. Nuestro diseño se inspira parcialmente en Clean Architecture, que busca separar reglas e infraestructura. Sin embargo, todavía tenemos SQL en algunas rutas y servicios, por lo que nosotros no afirmamos una separación completa.

**Ideas clave**

- Tres capas de responsabilidad.
- Un backend con módulos por dominio.
- Clean Architecture parcial.

**Transición:** En la vista de alto nivel veremos cómo se conectan las partes.

### 6. Arquitectura de alto nivel (C2)

**Qué decir**

En esta vista nosotros mostramos las piezas principales y sus comunicaciones. La aplicación Android está hecha con Flutter y el panel web con React. Ambos envían solicitudes por HTTPS hacia la API de Node.js y Express, pasando por Cloudflare en el acceso publicado. La API se ejecuta en Azure App Service y es la única que consulta MySQL. El mismo servicio entrega los archivos compilados del panel. Las fotografías del despliegue Azure se guardan en el almacenamiento compartido de App Service. También tenemos un emisor de notificaciones, cuyo envío mediante Firebase depende de su configuración. Nosotros no presentamos esa integración opcional como garantizada.

**Ideas clave**

- Dos clientes y un contrato HTTP.
- Solo la API accede a MySQL.
- Fotos compartidas y notificaciones condicionadas.

**Transición:** Ahora acercaremos la vista para explicar los componentes internos.

### 7. Arquitectura de bajo nivel (C3)

**Qué decir**

Dentro de la API nosotros distribuimos responsabilidades entre autenticación, incidentes, despacho, territorio, organización, recursos, directorio y otros módulos. Un router recibe la solicitud y la dirige a la operación correspondiente. Los controles de identidad, rol y ámbito protegen las rutas que lo necesitan. Compartimos un pool, es decir, un conjunto reutilizable de conexiones con MySQL. También centralizamos errores seguros, auditoría y caché pública. Como ejemplo de separación, calculamos el estado global mediante una función que no necesita conocer Express ni MySQL. Aplicamos principios SOLID en partes concretas, pero reconocemos funciones que aún mezclan negocio y persistencia. Nuestros módulos no son microservicios independientes.

**Ideas clave**

- Módulos conectados dentro del mismo proceso.
- Controles transversales reutilizables.
- Separación útil, todavía incompleta.

**Transición:** Veamos la arquitectura completa en una sola imagen.

### 8. Arquitectura actual del sistema (imagen resumen)

**Qué decir**

Al presentar la imagen resumen recorremos tres capas: presentación, aplicación y datos. A un lado están la app Android del ciudadano y el panel web del personal institucional. Los dos envían solicitudes HTTP al mismo backend. En el despliegue Azure, Express sirve también los archivos compilados del panel. Dentro de la API agrupamos dominios como incidentes, despacho, instituciones y directorio. La API valida entradas, aplica permisos y coordina transacciones antes de consultar MySQL; los clientes no se conectan directamente a la base. Las fotos quedan fuera de MySQL, aunque sus metadatos permanecen relacionados con los reportes. Cloudflare se sitúa delante del acceso público. Las notificaciones push son opcionales y no equivalen a una integración móvil demostrada. Cerramos aclarando que son capas de responsabilidad: no necesitamos tres servidores separados ni afirmamos una Clean Architecture completa.

**Ideas clave** (recórrela de arriba hacia abajo)

- **Clientes → Cloudflare:** DNS, CDN (solo JS/CSS en caché del borde), proxy inverso y SSL Full (strict). No hay API Gateway dedicado: el proxy y Express cumplen ese rol.
- **Azure:** el balanceador integrado de App Service reparte entre 1 y 3 instancias iguales (autoescalado por CPU); cada instancia tiene su caché en memoria con TTL. La sesión JWT no guarda estado, así que cualquier instancia atiende.
- **Datos:** MySQL Flexible es un servidor único (sin réplicas de lectura, con respaldos automáticos); las fotos van en /home compartido.
- **Izquierda:** despliegue continuo GitHub → Actions → OIDC → App Service → prueba de humo. **Derecha:** los 3 niveles de caché y las mejoras futuras (Redis, réplica de lectura, staging, API Management).

**Transición:** Ahora explicaremos por qué elegimos cada tecnología.

### 9. Decisiones tecnológicas

**Qué decir**

En esta diapositiva explicamos las responsabilidades de cada tecnología. Usamos Flutter para la aplicación Android, donde el ciudadano registra una ubicación y puede adjuntar fotografías. El panel institucional utiliza React con Vite y componentes compartidos. Para los mapas combinamos flutter_map y Leaflet con OpenStreetMap. Ambos clientes hablan con la misma API Node.js y Express; solo esa API consulta MySQL. Elegimos una organización de monolito modular para separar funciones sin administrar servicios independientes. MySQL conserva relaciones, transacciones y geometrías con SRID 4326. JWT y refresh tokens gestionan las sesiones, mientras bcrypt protege las contraseñas mediante hash. OpenAPI describe las rutas y OpenSpec organiza escenarios y cambios. Las versiones mostradas son declaraciones del repositorio; los rangos no representan instalaciones exactas verificadas.

**Ideas clave**

- Flutter y React: un código por cliente, con mapas y componentes reutilizables.
- Node.js con Express y MySQL espacial: reglas centralizadas y transacciones para el despacho.
- JWT sin estado en el servidor: permite escalar instancias.

**Transición:** Veamos qué servicios de la nube sostienen todo esto.

### 10. Componentes en la nube

**Qué decir**

Aquí seguimos el recorrido de acceso al sistema. Cloudflare resuelve el subdominio público, actúa como proxy y conserva archivos estáticos permitidos en su CDN. Su modo Full strict valida el certificado del origen. Azure App Service ejecuta la API y sirve el panel; MySQL Flexible guarda los datos mediante conexión TLS. Las fotos se almacenan en el directorio persistente compartido de App Service. Usamos Chile Central porque la guía la identifica como la región permitida más cercana a Ayacucho en nuestra suscripción estudiantil. El plan habitual es B1. Para probar escalado habilitamos S1 y reglas de CPU entre una y tres instancias; después volvimos a B1 y detuvimos recursos para cuidar crédito. GitHub Actions publica tras pasar controles y utiliza identidad federada OIDC con Microsoft Entra ID.

**Ideas clave**

- Cloudflare: DNS, CDN y SSL del subdominio app.gestionincidencias.cfd.
- Azure: App Service, MySQL Flexible, almacenamiento /home y Azure Monitor en Chile Central.
- GitHub Actions publica con identidad federada (OIDC), sin contraseñas.

**Transición:** Con la arquitectura clara, explicaremos cómo especificamos el comportamiento.

### 11. Desarrollo guiado por especificaciones (OpenSpec + OpenAPI)

**Qué decir**

Nosotros usamos OpenSpec para ordenar propuestas, requisitos, escenarios, decisiones y tareas de cada cambio. Así podemos relacionar lo que esperamos del sistema con su implementación y sus pruebas. OpenAPI cumple otra función: describe el contrato HTTP, es decir, las rutas, entradas y respuestas que comparten Android y el panel. Publicamos ese contrato con Swagger para poder consultarlo. La rúbrica registra setenta y siete rutas en su corte documental. Aclaramos que validar una especificación no ejecuta la aplicación. También reconocemos documentación histórica y verificaciones visuales pendientes; parte del SRS se formalizó retrospectivamente. Nosotros no afirmamos que toda la documentación se escribió antes del código.

**Ideas clave**

- OpenSpec organiza comportamiento y decisiones.
- OpenAPI describe la comunicación HTTP.
- Validación documental distinta de prueba funcional.

**Transición:** Ese comportamiento se apoya en el modelo de datos.

### 12. Modelo de datos

**Qué decir**

Nosotros organizamos los datos en identidad, instituciones, territorio, incidentes, asignaciones y trazabilidad. Un incidente puede tener varias asignaciones a sedes, y cada asignación puede relacionarse con unidades y personal. El reportante puede quedar vacío porque aceptamos invitados. Guardamos ubicación, historial y claves de reintento vinculados con el incidente. Las fotografías permanecen fuera de MySQL; dentro conservamos sus metadatos. Las migraciones permiten cambiar el esquema de forma versionada. Para mejorar la bandeja añadimos un índice por fecha de creación e identificador. En la medición local documentada, con 50 773 incidentes, la consulta pasó de 68,3 a 3,4 milisegundos; no trasladamos ese resultado automáticamente a Azure.

**Ideas clave**

- Un incidente admite varias asignaciones.
- Integridad mediante relaciones y transacciones.
- Mejora del índice medida en local.

**Transición:** Con los datos claros, pasamos a cómo verificamos la calidad: las pruebas.

### 13. Pruebas: unitarias, integración y E2E

**Qué decir**

Nosotros verificamos el sistema en distintos niveles. Las pruebas unitarias revisan piezas pequeñas, como validaciones y cálculo de estados. Las de integración comprueban que varias partes funcionen juntas, incluyendo MySQL aislado cuando está habilitado. Las E2E recorren acciones del panel con Playwright. La rúbrica registra 131 pruebas con node:test, 66 con Jest, 108 del panel y 59 de Flutter. Son cifras documentales y no una ejecución nueva. La cobertura del 63 % de líneas corresponde a los módulos seleccionados para Jest, no a todo el proyecto. El recorrido ciudadano E2E crea por HTTP y no controla Flutter; nosotros mantenemos pendiente la evidencia física completa.

**Ideas clave**

- Cada nivel comprueba un alcance diferente.
- Cobertura limitada a módulos seleccionados.
- Playwright no sustituye Android físico.

**Transición:** Además de funcionar, evaluamos cómo responde el sistema bajo carga.

### 14. Prueba de carga con k6 y autoescalado

**Qué decir**

Nosotros usamos k6 para simular recorridos de consulta pública con usuarios virtuales. En Azure, el 12 de diciembre de 2026, alcanzamos 2 000 usuarios virtuales y registramos 363 626 solicitudes. El percentil noventa y cinco fue de 415,6 milisegundos: aproximadamente ese porcentaje de solicitudes tuvo una duración igual o menor. También registramos 2,45 % de errores, por encima del umbral general menor al 1 %. El autoescalado pasó de una a tres instancias y la guía relaciona errores con saturación antes de su incorporación. Nosotros no afirmamos cumplimiento integral: el informe registra tres umbrales fallidos. Esta prueba de lecturas cacheadas no demuestra igual capacidad para escrituras o fotografías.

**Ideas clave**

- Azure: 2 000 VUs y 363 626 solicitudes.
- p95 de 415,6 ms y errores del 2,45 %.
- Autoescalado observado con umbrales fallidos.

**Transición:** Explicaremos qué permite repartir la carga y qué límites tiene la caché.

### 15. Escalabilidad y caché

**Qué decir**

Nosotros escalamos horizontalmente cuando añadimos instancias del mismo servicio para repartir solicitudes. Para hacerlo, mantenemos idempotencia y controles persistentes en MySQL, y las fotos en almacenamiento compartido. Cada instancia conserva su propia caché pública: una copia temporal para evitar consultas repetidas. Si varias solicitudes piden la misma clave, compartimos la consulta en curso. Sin embargo, borrar una copia no borra inmediatamente las de otras instancias. Además, diferenciamos la caché de la API de la caché del CDN para archivos estáticos. Los datos privados llevan no-store. Nosotros proponemos medir escrituras, base remota y coherencia entre copias antes de afirmar capacidad general o alta disponibilidad.

**Ideas clave**

- Más instancias del mismo backend.
- Caché local con vencimiento.
- Sin prueba de capacidad ilimitada ni alta disponibilidad.

**Transición:** Ahora ubicaremos estas piezas en el despliegue publicado.

### 16. Despliegue: Azure, dominio y CDN

**Qué decir**

Nosotros publicamos el panel y la API en Azure App Service y usamos Azure Database for MySQL para los datos. El acceso de demostración es app.gestionincidencias.cfd. El subdominio app tiene un registro CNAME hacia el origen Azure y pasa por el proxy de Cloudflare. DNS ayuda a encontrar el destino; el CDN reutiliza archivos estáticos desde su red. La guía documenta HIT para archivos del panel y DYNAMIC para API y HTML comprobados. HTTPS protege la comunicación y Full strict valida el certificado del origen. Nosotros distinguimos el plan habitual B1 del S1 usado para autoescalado; después de la prueba se detuvieron los servicios para cuidar el crédito.

**Ideas clave**

- Subdominio app conectado a Azure.
- DNS, proxy y CDN con funciones distintas.
- Servicios encendidos para la demostración.

**Transición:** Veamos cómo manejamos Azure en el día a día.

### 17. Azure en operación

**Qué decir**

Ahora explicamos cómo manejamos Azure en el día a día. Todo vive en un grupo de recursos llamado rg-incidencias, en la región Chile Central: el plan de App Service, la Web App que ejecuta la API y el panel, y el servidor MySQL Flexible. La salud se vigila con Always On y un health check en /api/health; además, /api/health/database confirma que la base responde. Azure Monitor registra CPU, solicitudes y errores, y una regla de autoescalado agrega instancias cuando la CPU supera 40 %. Cada versión llega por GitHub Actions con identidad federada, y las tareas de base de datos, como migraciones, se ejecutan de forma controlada desde la consola Kudu. Para cuidar el crédito de estudiante, mantenemos el plan B1 y apagamos la Web App y MySQL cuando no hay demostración.

**Ideas clave**

- Un grupo de recursos (rg-incidencias) en Chile Central: plan, Web App y MySQL Flexible.
- Salud con Always On y health check; métricas y autoescalado con Azure Monitor.
- Publicación con GitHub Actions y OIDC; se apaga fuera de las demostraciones para cuidar el crédito.

**Cómo mostrarlo en vivo (opcional, 1 minuto):** en el portal de Azure abre rg-incidencias → la Web App incidencias-ayacucho → Información general (estado En ejecución) → Supervisión → Métricas (CPU y solicitudes) → Escalado horizontal (regla de autoescalado). No muestres la pestaña Configuración: contiene los secretos.

**Transición:** Veamos cómo se comportó Azure con carga real.

### 18. Azure Monitor: la prueba en métricas reales

**Qué decir**

Estas son las métricas reales de Azure Monitor durante la prueba k6 del 12 de diciembre, minuto a minuto y en hora UTC. A la izquierda, las solicitudes por minuto: subieron por escalones hasta más de 25 000 por minuto con 2 000 usuarios virtuales. A la derecha, la CPU promedio del plan: llegó a 99 % a las 20:10, y en ese minuto se registraron 154 respuestas 5xx, mientras arrancaba la segunda instancia. Después de las 20:15, con tres instancias, la CPU bajó a 44 % aunque la carga siguió alta. Esto muestra que el autoescalado funciona, pero que reacciona con algunos minutos de retraso; por eso recomendamos empezar con más capacidad cuando se espera un pico.

**Ideas clave**

- Más de 25 000 solicitudes por minuto con 2 000 usuarios virtuales.
- CPU al 99 % y 154 errores 5xx a las 20:10, antes de que la segunda instancia estuviera lista.
- Con tres instancias la CPU bajó a 44 %: el escalado funciona, pero reacciona con retraso.

**Transición:** Ahora veamos cómo se repartió esa carga entre las instancias.

### 19. Balanceador de carga: reparto entre instancias

**Qué decir**

Aquí vemos el balanceador de carga en acción con datos reales de Azure Monitor. Cada color es una instancia distinta de nuestra API. Al inicio, la instancia 1 atendió sola hasta 19 000 solicitudes por minuto. El autoescalado creó la segunda instancia y, desde las 20:11, el balanceador integrado de App Service empezó a repartir: cada instancia atendió entre 11 000 y 12 800 solicitudes por minuto, casi la mitad cada una. A las 20:18 entró la tercera. No configuramos un balanceador aparte: App Service lo incluye. La afinidad ARR mantiene a cada navegador en la misma instancia mediante una cookie, y como nuestra sesión usa JWT sin estado, cualquier instancia puede atender a cualquier usuario.

**Ideas clave**

- El balanceador viene integrado en App Service: reparte entre las instancias que crea el autoescalado.
- Con dos instancias, el reparto fue casi 50/50; una instancia nueva tarda unos minutos en recibir tráfico.
- Afinidad ARR + JWT sin estado: el usuario no pierde la sesión aunque haya varias instancias.

**Transición:** Por último, mostraremos cómo llega cada cambio a Azure de forma automática.

### 20. Integración y despliegue continuos

**Qué decir**

Nosotros usamos GitHub Actions para ejecutar verificaciones y publicar cambios. La integración continua comprueba Android, API, panel, contrato, integración con MySQL, recorridos E2E y carga de humo. El despliegue requiere los cuatro trabajos de verificación aprobados y un push a las ramas configuradas. Después construimos el paquete para Azure y comprobamos la conexión con la base en el origen. Para autenticarnos usamos OIDC: GitHub presenta una identidad federada que Azure reconoce, sin guardar una contraseña de Azure en GitHub. Los secretos de la aplicación siguen configurados en el servidor. Nosotros aclaramos que publicar el paquete no ejecuta automáticamente migraciones ni reemplaza las pruebas remotas de carga.

**Ideas clave**

- Verificaciones como condición de despliegue.
- OIDC para identidad federada.
- Migraciones coordinadas por separado.

**Transición:** Hasta aquí la teoría; ahora lo vemos funcionando en vivo.

### 21. Demostración en vivo (divisor)

**Qué decir**

Hasta aquí explicamos la teoría: el problema, la arquitectura, las tecnologías, la nube, las pruebas y el despliegue. Ahora lo vemos funcionando. Vamos a enviar un reporte real desde el celular y seguirlo por el panel: veremos que llega solo a las instituciones competentes, cómo se verifica, se asigna y se cierra, y cómo queda registrado en el historial y la auditoría.

**Qué hacer:** aquí empieza la demo de la sección 0.1. Cambia a la pantalla con el celular (scrcpy) y el panel. Las diapositivas 22–24 sirven de apoyo o de plan B si falla internet.

**Transición:** Empezamos por la app del ciudadano.

### 22. App ciudadana (Android)

**Qué decir**

En el celular nosotros abrimos la aplicación y entramos a Reportar sin crear una cuenta. Elegimos una categoría, escribimos una descripción de demostración y revisamos la ubicación. Podemos usar el GPS y corregir el punto, porque el lugar del incidente puede ser distinto del lugar donde está el teléfono. La fotografía es opcional. Al enviar, buscamos el comprobante que confirma la recepción, sin confundirlo con una atención real. Si la conexión falla, conservamos el envío pendiente para reintentarlo con la misma clave. La app también ofrece mapa público, contactos y alertas. Nosotros distinguimos esos pendientes técnicos de un historial privado de reportes ciudadanos.

**Ideas clave**

- Reporte sin cuenta y ubicación corregible.
- Foto opcional y comprobante de recepción.
- Pendientes seguros ante desconexión.

**Transición:** Con la referencia recibida, pasaremos al panel institucional.

### 23. Panel institucional (web)

**Qué decir**

Nosotros abrimos el panel publicado y usamos una sesión de operación preparada para la demostración. Buscamos el reporte por su referencia y abrimos su detalle. Allí revisamos descripción, ubicación y los datos que nuestro ámbito permite consultar. Después registramos la verificación y revisamos la prioridad y las sugerencias de sede. La asignación debe respetar cobertura, permisos y disponibilidad de recursos. Si ocurre un conflicto, actualizamos los datos antes de continuar. El servidor aplica estas reglas aunque alguien intente enviar una solicitud fuera de la interfaz. Nosotros utilizamos datos DEMO y una cuenta operativa; la cuenta de supervisión no reemplaza el permiso necesario para despachar.

**Ideas clave**

- Bandeja y detalle según ámbito.
- Verificación y asignación separadas.
- Permisos comprobados por el servidor.

**Transición:** A continuación seguiremos las etapas hasta el cierre.

### 24. Del reporte al cierre (estados del incidente)

**Qué decir**

Nosotros diferenciamos la verificación del contenido y el avance de la atención. El incidente puede estar reportado o en verificación antes de recibir su primera asignación. Cada asignación avanza por asignada, en camino, en atención, resuelta y cerrada. Resolver significa iniciar el retorno; cerrar libera los recursos y conserva el historial. Si participan varias sedes, calculamos el estado global con la etapa menos avanzada. Por eso incorporar otra asignación antes de resolver puede devolver el resumen a asignado. Nosotros no lo interpretamos como pérdida de trabajo. Los saltos o repeticiones de etapas producen conflicto. En la demostración seguimos cada paso permitido y revisamos el historial.

**Ideas clave**

- Verificación distinta del ciclo operativo.
- Avance independiente por sede.
- Cierre con historial y liberación de recursos.

**Transición:** Con la demostración terminada, relacionamos todo con los criterios de evaluación.

### 25. Cumplimiento de la rúbrica

**Qué decir**

Nosotros relacionamos cada criterio de la rúbrica con documentos, implementación y pruebas. Tenemos evidencia de requisitos, diseño, arquitectura, interfaces, contrato, pruebas, caché y despliegue. Sin embargo, cubierto significa que existe evidencia; no equivale a una nota docente ni garantiza cumplimiento de todos los objetivos. La escalabilidad de la base se midió con volumen en local y falta repetirla en Azure. La carga remota tuvo errores y umbrales fallidos. La rúbrica histórica marcaba el informe como faltante; el informe posterior ya lo registra cubierto y mantiene la presentación en preparación. Nosotros debemos mostrar las capturas y resultados disponibles, sin reemplazar evidencia pendiente con una afirmación verbal.

**Ideas clave**

- Evidencia por criterio, sin atribuir nota.
- Resultados locales distintos de remotos.
- Pendientes explícitos y fechas conservadas.

**Transición:** Cerraremos con nuestros aprendizajes y próximos pasos.

### 26. Conclusiones, trabajo futuro y preguntas

**Qué decir**

Nosotros concluimos que el piloto integra reporte ciudadano y gestión institucional mediante una API común, permisos y trazabilidad. El monolito modular nos permite mantener un despliegue sencillo y evolucionar por módulos. Las pruebas muestran resultados útiles, pero también límites: en Azure hubo errores durante la reacción del autoescalado y la carga evaluada fue principalmente de lectura cacheada. Como siguientes pasos proponemos completar la evidencia física Android, medir escrituras y MySQL remoto, anticipar el escalado, mejorar la separación del código y comprobar restauraciones. Antes de operar con datos reales necesitamos validación institucional. Nosotros presentamos un aprendizaje técnico verificable y quedamos atentos a sus preguntas sobre decisiones, resultados y limitaciones.

**Ideas clave**

- Flujo integrado con permisos e historial.
- Resultados con límites reconocidos.
- Futuro: validación, continuidad y mediciones adicionales.

**Transición:** Damos paso a las preguntas del docente.


## B2. Decisiones tecnológicas y componentes en la nube

![Arquitectura actual del sistema](ARQUITECTURA_ACTUAL.png)

### Decisiones tecnológicas

| Capa | Tecnología (versión) | Para qué se usa en el proyecto | Por qué la elegimos | Alternativa considerada y por qué no |
| --- | --- | --- | --- | --- |
| App móvil | Flutter 3.38.3 en CI; Dart `^3.10.1` | App Android para reportar ubicación, fotos y consultar información pública. | Reúne interfaz, GPS y cámara en una base de código. | Android nativo: exigiría otra implementación para ampliar plataformas; iOS no está acreditado. |
| Mapa en la app | flutter_map `^8.3.2` y OpenStreetMap | Mostrar posiciones y permitir corregir la ubicación del reporte. | Se integra con los widgets y el mapa abierto utilizado. | Google Maps: introduciría otro proveedor y configuración; no consta evaluación formal. |
| Panel web | React `^19.3.0` y Vite `^8.3.3` | Bandeja, mapa, detalle y operaciones institucionales. | Permite reutilizar componentes y compilar el panel que sirve Express. | Next.js: el alcance documentado no exige renderizado web en servidor. |
| Componentes UI | shadcn/ui; paquete shadcn `^4.23.1`, radix-ui `^1.8.1`, Tailwind CSS `^4.3.5` | Botones, tablas, diálogos y estilos comunes. | Mantiene consistencia entre pantallas y facilita ajustes. | Componentes hechos desde cero: aumentan el trabajo de mantener interacciones uniformes. |
| Mapa del panel | Leaflet `^1.9.4`, react-leaflet `^5.0.0`, OpenStreetMap | Visualizar incidentes y sedes para la operación. | Integra capas geográficas con React y el proveedor cartográfico existente. | Google Maps: requeriría cambiar la integración y el proveedor del mapa. |
| Backend | Node.js 22 en Azure y `.nvmrc`; Express `^5.2.1` | API HTTP y publicación del panel compilado. | Un monolito modular simplifica despliegue y mantenimiento para el equipo. | Microservicios: el documento de arquitectura descarta su coordinación y complejidad para este alcance. |
| Base de datos | MySQL 8.0 en Azure; 8.4 en CI; SRID 4326 | Guardar reportes, roles, asignaciones y geometrías de cobertura. | Combina transacciones, relaciones y consultas espaciales. | PostgreSQL/PostGIS: sería viable, pero requeriría adaptar SQL y migraciones existentes. |
| Acceso a datos | mysql2 `^3.24.5`, API promise | Ejecutar SQL con pool de conexiones y transacciones. | Permite controlar consultas y operaciones espaciales directamente. | ORM: agregaría una abstracción sobre SQL que el proyecto ya utiliza directamente. |
| Autenticación | JWT con jsonwebtoken `^9.0.3`, refresh tokens y bcrypt `^6.0.0` | Validar sesiones, renovarlas y proteger contraseñas con hash. | Separa la autorización de solicitudes de la renovación de sesión. | Sesión exclusivamente en servidor: necesitaría otro mecanismo compartido para los dos clientes. |
| Contrato | OpenAPI 3.0.3 y swagger-ui-express `^5.0.1` | Describir la API y explorarla en `/api/docs/`. | Ambos clientes y las pruebas comparten un contrato revisable. | Documentación manual aislada: sería más fácil desalinearla de las rutas reales. |
| Especificación | OpenSpec 1.14, según SDD | Organizar requisitos, escenarios, propuestas, diseños y tareas. | Conecta el comportamiento esperado con cambios verificables. | Solo tareas informales: dificultarían conservar escenarios y decisiones. |
| Pruebas | node:test de Node 22; Jest `^29.7.0`; Vitest `^4.1.12`; flutter test; Playwright 1.57.0 | Verificar API, integración MySQL, panel, app y recorridos de navegador. | Cada herramienta cubre una parte distinta del sistema. | Solo pruebas manuales: no darían la misma repetición automática en cada cambio. |
| Carga | k6: 2.4.0 local documentado; 0.57.0 en la prueba Azure | Simular consultas públicas y operaciones del panel; CI usa perfiles smoke. | Mide latencia, errores y umbrales con escenarios reproducibles. | Prueba manual de velocidad: no representa concurrencia ni verifica umbrales. |
| CI/CD | GitHub Actions | Compilar, probar y desplegar en Azure tras superar los controles. | Automatiza el recorrido desde el repositorio hasta la publicación. | Despliegue manual: depende de repetir correctamente los pasos. |
| Nube | Azure App Service y Azure Database for MySQL Flexible Server | Alojar API/panel y persistencia gestionada. | Ofrece servicios gestionados y permitió probar escalado con Azure for Students. | Render/Aiven: perfil previo documentado; no se acredita una comparación formal de migración. |
| DNS/CDN | Cloudflare | DNS, proxy HTTPS y caché de archivos estáticos del panel. | Centraliza el acceso público y aprovecha la caché permitida. | Solo DNS: no aportaría el proxy ni la CDN usados en el despliegue. |
| Notificaciones | Firebase Cloud Messaging opcional; firebase-admin `^14.5.0` | Enviar push desde el backend si está configurado; avisos internos en MySQL. | El envío externo puede fallar sin deshacer la operación principal. | Solo consulta periódica: permite leer avisos, pero no equivale a push. No se acredita recepción FCM en Android. |

### Componentes en la nube que usamos

Chile Central se eligió por ser la región permitida más cercana a Ayacucho en la suscripción Azure for Students. 

| Componente | Servicio y plan | Qué hace en el sistema | Por qué este y no otro |
| --- | --- | --- | --- |
| Entrada pública | Cloudflare; plan no especificado | DNS, proxy y CDN de `app.gestionincidencias.cfd`; SSL Full (strict) valida el certificado de Azure. | Unifica acceso y caché estática. API y HTML figuran como DYNAMIC, sin caché CDN en la comprobación documentada. |
| API y panel | Azure App Service, B1 Linux habitual; S1 durante prueba de autoescalado; Chile Central | Ejecuta Node 22, sirve React y API; HTTPS, Always On y health check `/api/health`. | Mantiene un despliegue del monolito modular con operación gestionada, sin administrar una VM permanente. |
| Base de datos | Azure Database for MySQL Flexible Server, Burstable B1ms, MySQL 8.0, Chile Central | Persiste datos relacionales y espaciales; conexión TLS obligatoria. | Mantiene MySQL y delega la operación del servidor al servicio gestionado. |
| Fotos de evidencia | Almacenamiento persistente compartido `/home` de App Service; `/home/evidence` | Conserva los binarios fuera de MySQL y los comparte entre instancias. | Reutiliza el adaptador local sobre almacenamiento persistente del despliegue Azure; Cloudinary pertenece al perfil previo. |
| Observación y escalado | Azure Monitor y regla de autoescalado del plan S1; 1–3 instancias | Suma una instancia con CPU media >40 % durante 5 minutos; quita una con <25 % durante 10 minutos; enfriamiento de 5 minutos. | Ajustó capacidad según CPU durante la prueba, frente a mantener siempre una cantidad fija. |
| Identidad de despliegue | Microsoft Entra ID, identidad federada OIDC; plan no especificado | Permite que GitHub Actions se autentique con permisos sobre la Web App. | Evita guardar una contraseña de Azure para desplegar. |
| Automatización | GitHub Actions; plan no especificado | Ejecuta controles y publica solo en push cuando pasan los cuatro jobs requeridos; comprueba MySQL después. | Integra la validación y publicación con el repositorio. No ejecuta migraciones automáticamente. |
| Código fuente | GitHub, repositorio; plan no especificado | Conserva código, contrato, migraciones, especificaciones y workflow. | Mantiene los cambios y sus verificaciones en el mismo flujo de trabajo. |

Después de la prueba se volvió a B1, se desactivó el autoescalado y se detuvieron Web App y MySQL para cuidar el crédito. Always On no significa que un recurso detenido siga funcionando. S1 y 1–3 instancias describen la prueba, no una configuración permanentemente activa.

Antes existió un perfil con Render, Aiven y Cloudinary; el sistema evaluado y presentado es el de Azure.

### Cómo explicarlo en 2 minutos

Nuestro sistema conecta una aplicación Android para ciudadanos con un panel web para el personal institucional. Usamos Flutter para construir la app e integrar ubicación y fotografías. En el panel usamos React con Vite y componentes compartidos para mantener una interfaz consistente. Los mapas utilizan flutter_map en la app y Leaflet en el panel, con OpenStreetMap como base cartográfica.

Ambos clientes se comunican con una API hecha en Node.js y Express. Organizamos el backend como un monolito modular: separamos responsabilidades sin administrar varios servicios independientes. Solo la API accede a MySQL, donde guardamos reportes, asignaciones y datos geográficos con SRID 4326. Protegemos las sesiones con JWT y renovación mediante refresh tokens; las contraseñas se almacenan mediante hash con bcrypt.

Documentamos las rutas con OpenAPI y Swagger UI. Con OpenSpec registramos requisitos, escenarios y tareas. Verificamos cada parte con pruebas de API, interfaz, Flutter, navegador y carga con k6.

En Azure, App Service sirve el panel y la API, mientras MySQL Flexible conserva los datos. Guardamos las fotos en almacenamiento persistente compartido. Cloudflare proporciona DNS, proxy HTTPS y caché de archivos estáticos. Elegimos Chile Central por las regiones permitidas de nuestra suscripción estudiantil y su cercanía a Perú.

GitHub Actions prueba y despliega con identidad federada. Probamos autoescalado en S1, pero después volvimos a B1. Reconocemos que hubo errores durante los picos: escalar no garantiza ausencia de fallos.

### Preguntas probables sobre tecnologías (8) con respuesta modelo

1. **¿Por qué un monolito modular?** Porque permite mantener un despliegue de API y panel, separando dominios dentro del código. Los microservicios exigirían coordinar más servicios y transacciones para este alcance.
2. **¿Flutter significa que entregaron también iOS?** No podemos afirmarlo. La entrega y la compilación verificables corresponden a Android. Flutter permite compartir código, pero cada plataforma exige su propia validación.
3. **¿Por qué MySQL para un mapa?** Además de relaciones y transacciones, almacena puntos y polígonos con SRID 4326 y permite consultas espaciales. El mapa dibuja; la API consulta y aplica permisos y coberturas.
4. **¿OpenSpec y OpenAPI hacen lo mismo?** OpenSpec organiza comportamiento esperado, decisiones y tareas. OpenAPI describe el contrato HTTP; Swagger UI permite consultarlo y explorar las operaciones.
5. **¿JWT cifra la contraseña?** JWT acredita solicitudes; no sustituye el hash de contraseña. Usamos bcrypt para ese hash y refresh tokens para renovar la sesión. La API sigue comprobando roles y ámbito.
6. **¿Cloudflare guarda todos los datos y fotos?** No. En la comprobación documentada, almacena archivos estáticos; API y HTML son DYNAMIC. MySQL conserva datos y metadatos, y las fotos están en `/home/evidence` de App Service con acceso controlado por la API.
7. **¿El autoescalado demostró capacidad ilimitada?** No. En S1 pasó de una a tres instancias, pero la prueba Azure registró 2,45 % de errores y lecturas servidas desde caché pública. No demuestra el mismo comportamiento para escrituras ni para todo el despacho.
8. **¿Por qué Chile Central y cómo publican cambios?** Es la región permitida más cercana a Ayacucho en nuestra suscripción estudiantil. GitHub Actions publica después de pasar los controles y se autentica con OIDC; las migraciones requieren un procedimiento separado.


## B3. Criterios del docente en el orden de la presentación

Usen esta tabla para decir en voz alta qué criterio cubre cada parte ("Con esto cubrimos el criterio 3, arquitectura de alto y bajo nivel").

| Orden en el PPT | Diapositivas | Criterio del docente | Qué mostrar como evidencia |
| --- | --- | --- | --- |
| 1 | 2–4 | 1. Problema y requerimientos | Problema, objetivos, actores y requisitos del SRS |
| 2 | 4 y 24 | 2. Análisis y diseño | Casos de uso por actor y estados del incidente |
| 3 | 5–10 | 3. Arquitectura de alto y bajo nivel | Tres capas, C2, C3, imagen de arquitectura actual, decisiones tecnológicas y nube |
| 4 | 11 | 4. Desarrollo basado en SDD | Ciclo OpenSpec y contrato OpenAPI en /api/docs |
| 5 | 12 | 9. Escalabilidad de la base de datos | Modelo de datos e índices (bandeja 68,3 → 3,4 ms; mapa 145,2 → 40,8 ms) |
| 6 | 13 | 5. Pruebas unitarias e integración | 131 node:test, 66 Jest (63 %), 108 Vitest, 59 Flutter |
| 7 | 14, 18 y 19 | 13. Pruebas de carga con k6 | 2 000 usuarios, 363 626 solicitudes, p95 415,6 ms y métricas de Azure Monitor |
| 8 | 15 | 11. Caché | TTL por recurso y cabecera X-Cache |
| 9 | 15, 18 y 19 | 8. Escalabilidad frontend y backend | CDN para el frontend; autoescalado de 1 a 3 instancias y balanceador repartiendo entre ellas |
| 10 | 16 | 10. Dominio, subdominio, DNS y CDN | app.gestionincidencias.cfd en Cloudflare, SSL Full (strict) |
| 11 | 17 | (complemento) Operación en la nube | Cómo se maneja Azure: salud, monitoreo, despliegue y costo |
| 12 | 20 | 12. CI/CD | Ejecución en verde de GitHub Actions con deploy-azure |
| 13 | 11, 12 y 20 | 14. Código y base en GitHub | Repositorio con código, migraciones, semillas y workflow |
| 14 | 21–24 | 6. Pruebas End to End (en vivo) | Demo: celular → panel → instituciones → cierre; además los 5 recorridos Playwright (diap. 13) |
| 15 | 22–23 | 7. Interfaz y experiencia de usuario | App Android y panel web en vivo |
| 16 | 25 | Resumen de los 16 criterios | Diapositiva de rúbrica con el número de diapositiva de cada criterio |
| — | Documento aparte | 15. Informe final | INFORME_FINAL.docx entregado |
| — | 1–26 | 16. Presentación y dominio del tema | Toda la exposición y las respuestas a preguntas |

## C. Demostración en vivo paso a paso

### Preparación fuera del tiempo de exposición

1. Encender MySQL y Web App en Azure; esperar disponibilidad y comprobar `/api/health` y `/api/health/database`. Esta guía no ejecuta cambios en Azure.
2. Abrir https://app.gestionincidencias.cfd y preparar una sesión de operación de la Municipalidad con ámbito adecuado para el caso. No usar supervisión para despachar. La única cuenta que se nombra en esta guía es `superadmin@demo.invalid`, como referencia de supervisión y sin contraseña.
3. Tener instalado el APK que apunta a Azure. Preparar la proyección del celular con scrcpy o su grabación de pantalla. Comprobar permisos de ubicación y cámara antes de exponer.
4. Ensayar categoría y punto dentro de una cobertura DEMO válida. Usar descripción sintética y foto sin personas ni datos privados. Tener una sede elegible y recursos DEMO disponibles si se van a mostrar.
5. Guardar localmente el video y capturas del recorrido ensayado, el resumen k6, Monitor y el pipeline. Revisar que abran sin internet y ocultar credenciales, identificadores de Azure y datos personales. No mostrar archivos de entorno ni pantallas de secretos.

### Ejecución en las diapositivas 21–24

1. **Celular:** abrir Inicio → Reportar. Decir: «Reportamos sin crear una cuenta».
2. Elegir categoría y descripción sintética; obtener GPS y corregir el punto en el mapa. Explicar que el lugar del aviso puede diferir del teléfono.
3. Adjuntar foto opcional solo si ya se ensayó. Enviar y mostrar el comprobante; conservar la referencia visible para buscarla en el panel. Si falla la foto pero existe comprobante, explicar que el reporte está recibido y la foto puede quedar pendiente; no crear otro reporte.
4. **Panel:** abrir la bandeja en https://app.gestionincidencias.cfd, localizar la misma referencia y abrir el detalle autorizado. Mostrar correspondencia de descripción y ubicación.
5. Iniciar verificación y registrar su resultado; revisar prioridad y observaciones. Explicar que verificar contenido y avanzar atención son decisiones distintas.
6. Consultar sugerencias y asignar una sede permitida. Seleccionar operador y recursos según el escenario ensayado; las fuentes permiten asignación sin unidades ni personal y con operador pendiente. Si hay conflicto, actualizar y revisar, sin reenviar a ciegas.
7. Avanzar la asignación por Asignada → En camino → En atención → Resuelta → Cerrada. Mostrar historial y liberación de recursos al cerrar. Si existen varias asignaciones, explicar que el resumen sigue la menos avanzada.
8. Volver al celular para mostrar únicamente información pública disponible o el estado del envío. No prometer historial privado ni lectura de evidencias con el comprobante. Registrar el alcance realmente observado si se quiere cerrar la evidencia física pendiente; Playwright no lo acredita por sí solo.

### Plan B: internet o servicios no disponibles

- Cambiar al video local del recorrido ensayado y anunciar que es una grabación previa, no una ejecución en vivo. Continuar las mismas diapositivas sin repetir toda la explicación.
- Si el video no abre, usar capturas locales en orden: formulario, ubicación, comprobante, bandeja con la misma referencia, asignación, cierre e historial. Mostrar solo capturas realmente preparadas; no afirmar que los marcadores del informe son capturas existentes.
- Si se demuestra desconexión del celular de manera controlada, mostrar el pendiente y reintentar al recuperar conexión con la misma solicitud. Sin reconexión, explicar el mecanismo y mostrar la evidencia grabada; no afirmar entrega al servidor.
- Para k6, autoescalado, DNS y CI/CD usar evidencia guardada con fecha y entorno. No lanzar una prueba de estrés durante la exposición ni presentar un resultado local como remoto.

## D. Preguntas probables del docente y respuestas modelo

### 1. ¿Cuál es el estilo arquitectónico?

Usamos cliente-servidor en tres capas: presentación, aplicación y negocio, y datos. Android y React consumen la API; solo esta accede a MySQL. Las capas describen responsabilidades, no servidores obligatorios.

### 2. ¿Por qué monolito modular y no microservicios?

Para nuestro alcance facilita mantener un despliegue y resolver operaciones con transacciones MySQL. Los módulos ordenan el código por dominio. Microservicios exigirían coordinar despliegues, comunicación y consistencia; nuestras fuentes no muestran esa necesidad ni servicios de dominio independientes.

### 3. ¿Un monolito puede escalar horizontalmente?

Sí. Podemos ejecutar varias instancias del mismo backend y repartir solicitudes. Azure documenta el paso de una a tres. Eso replica el servicio completo, no convierte sus módulos en microservicios.

### 4. ¿Implementan Clean Architecture completa?

No. Tenemos lógica independiente como aggregateStatus y dependencias recibidas por configuración, pero algunos routers y servicios ejecutan SQL y conocen HTTP. Faltan puertos de persistencia y repositorios uniformes para afirmar una separación estricta.

### 5. ¿Cómo explican SOLID con ejemplos y límites?

S separa tareas, como validación y pool, aunque createReport reúne varias. O permite extender el envío con un proveedor recibido. L permite sustituir el repositorio de pendientes respetando su contrato. I mantiene ese contrato pequeño: all, save y remove. D recibe dependencias en createApp y SubmissionService, aunque persiste dependencia de SQL concreto. Son ejemplos acotados, no cumplimiento total.

### 6. ¿Qué patrones de diseño pueden defender?

Middleware encadena controles; las fábricas crean aplicaciones o cachés configurables; el adaptador permite elegir almacenamiento. También usamos idempotencia, transacciones, máquina de estados y consulta compartida de caché. El pool es único por proceso, no una única conexión mundial.

### 7. ¿Qué significa C2 frente a C3?

C2 muestra piezas principales y comunicaciones: clientes, API, base y almacenamiento. C3 abre el backend y muestra componentes como incidentes, despacho y autorización. Sus flechas representan dependencias, no necesariamente comunicación entre servidores distintos.

### 8. ¿Qué significa SDD aquí?

Como método, significa desarrollo guiado por especificaciones: definir comportamiento verificable y relacionarlo con tareas y pruebas. El archivo SDD también es la descripción del diseño de software. Distinguimos ambos sentidos; un documento de diseño no equivale a todo el método.

### 9. ¿Qué aporta OpenSpec y qué no garantiza?

Ordena propuestas, requisitos, escenarios, diseños, tareas y archivo de cambios. Su validación revisa artefactos, no ejecuta la aplicación. El informe conserva verificaciones visuales pendientes y documentación histórica; no afirmamos trazabilidad perfecta ni documentación íntegramente previa al código.

### 10. ¿OpenAPI es lo mismo que OpenSpec?

No. OpenSpec organiza el comportamiento y los cambios. OpenAPI describe el contrato HTTP: rutas, datos, respuestas y políticas documentadas. Swagger lo presenta para consulta. Las 77 rutas pertenecen al corte de la rúbrica; no sumamos cifras históricas.

### 11. ¿Cómo protegen las operaciones con JWT y roles?

El JWT acredita una sesión ante rutas privadas. El servidor además comprueba roles y ámbito persistido, como institución y sede. Tener un token o ver un botón no autoriza cualquier incidente. Las contraseñas se almacenan con bcrypt y usamos TLS.

### 12. ¿El superadministrador puede despachar todo?

No le atribuimos escritura operativa de atención. Su papel es configuración, supervisión y auditoría. Para la demostración de despacho usamos una sesión operativa con ámbito autorizado, sin exponer sus credenciales.

### 13. ¿Cómo protegen datos ciudadanos y fotos?

La vista pública reduce datos, aproxima ubicación y excluye casos sensibles. La lectura de fotos requiere autorización. El permiso invitado de evidencia permite subir, no leer; vence a las 24 horas de creación y un reintento no lo renueva. El comprobante no concede acceso privado.

### 14. ¿Por qué MySQL y cómo mantienen integridad?

Nuestro modelo relaciona usuarios, sedes, incidentes, asignaciones y recursos. Usamos InnoDB, claves foráneas, restricciones y transacciones. Al reservar recursos, los bloqueos y la reversión ante conflictos evitan confirmar cambios parciales incompatibles. No presentamos una comparación de rendimiento con otros motores que no medimos.

### 15. ¿Qué índice añadieron y cuánto mejoró?

La migración 017 añade idx_incidents_created_id sobre created_at e id. Apoya el orden de la bandeja y la lectura limitada. Con 50 773 incidentes en el análisis local, la media pasó de 68,3 a 3,4 ms. Son medias de 20 ejecuciones, no p95 ni mediciones Azure. La mejora del mapa también combina cambios de lectura.

### 16. ¿Cómo manejan las coordenadas y la cobertura?

Usamos SRID 4326 y mantenemos longitud en x y latitud en y según el manejo documentado con mysql2. La cobertura utiliza ST_Intersects para incluir puntos de borde. La revisión documental de referencias tiene otra finalidad y usa ST_Contains; no confundimos referencias con sedes operativas autorizadas.

### 17. ¿Qué diferencia hay entre caché API y CDN?

La API conserva datos públicos temporalmente en cada instancia y expone X-Cache. El CDN conserva archivos en la red de Cloudflare y expone cf-cache-status. Un HIT de la API no demuestra un HIT de Cloudflare. La guía comprobó assets en HIT y API y HTML en DYNAMIC.

### 18. ¿Cuánto duran las copias y cómo se invalidan?

Alertas dura 30 segundos; directorio, 60; catálogo y sedes públicas, 300; territorio cacheado, 600. Las escrituras conectadas al mecanismo vacían la copia local. No hay invalidación distribuida ni purga automática del CDN acreditadas; otras copias pueden durar hasta vencer. Tampoco se acredita invalidación inmediata de sedes públicas.

### 19. ¿Qué significan no-cache y no-store?

No-cache exige revalidar antes de reutilizar; no prohíbe guardar absolutamente. No-store indica no almacenar la respuesta y se aplica a datos privados. Los archivos con hash admiten immutable porque su nombre cambia con el contenido. Los incidentes públicos individuales mantienen no-store.

### 20. ¿Cómo evitan consultas repetidas cuando vence una clave?

Usamos cache-aside: si falta el dato, lo cargamos y conservamos. Single-flight comparte la consulta en curso para la misma clave entre lectores simultáneos. Los errores no quedan guardados como respuestas válidas. Esa coordinación ocurre dentro de una instancia.

### 21. ¿Cómo funciona el autoescalado observado?

Durante la prueba usamos S1 con una a tres instancias. Se añade una si la CPU media supera 40 % durante cinco minutos; se retira una bajo 25 % durante diez minutos, con enfriamiento de cinco minutos. Después se volvió a B1 y se desactivó. No afirmamos que siga activo.

### 22. ¿Qué representa el 2,45 % de errores?

Es la tasa HTTP registrada en Azure, no una tasa de reportes ciudadanos perdidos. La guía la relaciona con saturación antes de incorporar instancias. Supera el umbral general menor al 1 % y el informe registra tres umbrales fallidos. El p95 favorable no compensa esos fallos. Proponemos anticipar escalado o evaluar dos instancias iniciales y volver a medir.

### 23. ¿Qué significa p95 de 415,6 ms?

Es el percentil de duración de solicitudes de esa corrida Azure: aproximadamente 95 % duró ese tiempo o menos. No es el máximo, ni el tiempo de atención institucional ni la duración completa de abrir la app. Tampoco describe automáticamente altas o fotos, que no fueron el foco de esa carga.

### 24. ¿Probaron 10 000 usuarios simultáneos?

No. El escenario llamado usuarios-10000 modela una población de 10 000 con 1 000 usuarios virtuales simultáneos. El 10 % activo es una hipótesis del proyecto. La prueba progresiva llegó a 2 000 VUs; no acredita 10 000 personas activas a la vez.

### 25. ¿Por qué el resultado local es más rápido que Azure?

En local cliente y servidor compartían equipo, había pocos incidentes y caché activa. La corrida progresiva local registró 360 106 solicitudes, p95 de 4,7 ms y 0 % de errores. Azure incorporó red y otras restricciones. Son entornos distintos; no atribuimos toda diferencia a una sola causa ni combinamos sus cifras.

### 26. ¿Demostraron escalabilidad de MySQL en Azure?

No con el análisis volumétrico. Ese experimento fue local. La corrida Azure informó 100 % de respuestas desde caché pública, por lo que no acredita igual capacidad de SQL remoto ni de escrituras. Falta medir MySQL gestionado con volumen y operaciones transaccionales.

### 27. ¿Qué limita las conexiones al añadir instancias?

La configuración documenta diez conexiones por instancia: con tres, el presupuesto teórico es 30. Debemos contrastarlo con la capacidad real de MySQL y otras conexiones administrativas. Añadir instancias aumenta también la presión sobre la base; el pool no elimina ese límite.

### 28. ¿Qué hacen DNS, subdominio y CDN?

El subdominio app identifica este acceso dentro del dominio. DNS publica el CNAME hacia Azure; el proxy de Cloudflare intermedia y el CDN reutiliza assets. Full strict valida el certificado del origen. El dominio raíz y www siguen en Render según la guía; no afirmamos que todo el dominio apunte a Azure.

### 29. ¿Cómo distinguen CI de CD y qué hace OIDC?

CI ejecuta verificaciones; CD publica cuando se cumplen las condiciones. El despliegue espera cuatro jobs aprobados y un push permitido. OIDC permite que Azure reconozca la identidad federada de GitHub sin contraseña de Azure guardada en GitHub. Los secretos de ejecución del backend siguen protegidos en la configuración. Luego comprobamos la salud de MySQL en el origen.

### 30. ¿El pipeline modifica automáticamente el esquema?

No. Migraciones y semillas son procedimientos explícitos; no se ejecutan en cada arranque ni están automatizadas en el despliegue descrito. Proponemos migraciones controladas y un entorno previo de staging como mejoras. Publicar código no basta para evolucionar una base compatible.

### 31. ¿Qué diferencia hay entre pruebas unitarias, integración y E2E?

Las unitarias aíslan reglas o funciones; integración comprueba colaboración, por ejemplo con MySQL real aislado; E2E recorre un flujo desde la interfaz web. Playwright crea el reporte ciudadano por HTTP y consulta el panel: no maneja Flutter. Flutter test tampoco reemplaza verificar cámara y GPS en un teléfono físico.

### 32. ¿El 63 % es cobertura de todo el sistema y todas las pruebas pasaron?

No. Es cobertura de líneas de módulos seleccionados para Jest. La rúbrica registra 131 node:test, 66 Jest, 108 Vitest y 59 Flutter, pero no desglosa aprobadas y omitidas del total node:test. No decimos 131 de 131 aprobadas ni sumamos suites como si no hubiera solapamientos. Los umbrales Jest son 60 % en líneas, funciones y sentencias, y 55 % en ramas.

### 33. ¿Cómo funcionan idempotencia y modo sin conexión?

La app conserva contenido y clave del envío pendiente. En MySQL guardamos la clave y la huella del contenido en client_requests. Si llega la misma clave con igual contenido, devolvemos el comprobante previo; si cambia el contenido, respondemos 409. Sin conexión no prometemos recepción: queda pendiente hasta reintentar. Esto no crea un historial privado ciudadano.

### 34. ¿Qué pasa con la foto y con varias instituciones?

El reporte se confirma antes de cargar la foto; un fallo de imagen no borra la referencia. En la atención, cada asignación avanza por separado y el global refleja la menos avanzada. Resolver inicia retorno y cerrar libera recursos. La verificación de falsedad o duplicado es otra dimensión, no un estado operativo adicional.

### 35. ¿Qué falta antes de llamarlo un servicio listo para operación real?

Completar y registrar el recorrido físico Android, medir escrituras y fotos bajo carga, repetir el volumen SQL en Azure y comprobar recuperación ante fallos. También faltan restauración validada, revisión de datos y autorización institucional. Proponemos mejorar separación de SQL, coherencia de caché y accesibilidad. No acreditamos SLA, reducción real de daños, integración oficial ni entrega iOS.

## E. Glosario de 30 términos

1. **API:** puerta de comunicación por la que los clientes solicitan datos y operaciones al servidor.
2. **Cliente-servidor:** organización donde una aplicación solicita servicios a otra que los procesa.
3. **Capa:** grupo de responsabilidades del software, como interfaz, negocio o datos.
4. **Monolito modular:** backend desplegado como una unidad y organizado internamente por dominios.
5. **Microservicio:** servicio independiente que requiere coordinar comunicación y despliegue con otros.
6. **Dominio:** tema de negocio que agrupa reglas relacionadas, como incidentes o despacho.
7. **C2:** vista de las piezas principales del sistema y sus comunicaciones.
8. **C3:** vista de componentes internos y sus dependencias.
9. **Clean Architecture:** enfoque que busca mantener reglas de negocio independientes de infraestructura.
10. **SOLID:** principios para repartir responsabilidades y reducir dependencias difíciles de cambiar.
11. **Middleware:** control intermedio que continúa o detiene una solicitud HTTP.
12. **SDD:** desarrollo guiado por especificaciones; también nombra aquí el documento de diseño.
13. **OpenSpec:** organización de requisitos, escenarios, decisiones y tareas de cambios.
14. **OpenAPI:** formato que describe el contrato de rutas, entradas y respuestas HTTP.
15. **JWT:** token firmado usado para acreditar una sesión ante la API.
16. **RBAC:** control que autoriza acciones según los roles del usuario.
17. **Ámbito:** institución, sede o jurisdicción dentro de la cual se permite actuar.
18. **Transacción:** conjunto de cambios que se confirma completo o se revierte.
19. **Índice:** estructura que ayuda a localizar u ordenar datos sin recorrer toda una tabla.
20. **Pool:** conjunto reutilizable de conexiones con la base de datos.
21. **Idempotencia:** propiedad de un reintento que evita repetir el efecto de la misma operación.
22. **Caché:** copia temporal que permite reutilizar información y reducir trabajo repetido.
23. **TTL:** plazo durante el cual una entrada de caché se considera vigente.
24. **Escalabilidad horizontal:** aumento de capacidad mediante más instancias del servicio.
25. **Autoescalado:** ajuste de instancias mediante reglas de carga observada.
26. **VU:** usuario virtual que un script de carga utiliza para simular actividad.
27. **p95:** duración igual o menor a la observada en aproximadamente el 95 % de las solicitudes.
28. **DNS:** sistema de registros que ayuda a resolver un nombre de dominio hacia su destino.
29. **CDN:** red que acerca copias de archivos reutilizables a quienes los solicitan.
30. **OIDC:** mecanismo de identidad federada usado para que GitHub se autentique ante Azure.

## F. Checklist del día

### Antes

- [ ] Confirmar reparto, orden de diapositivas y ensayo de unos 15 minutos; llevar guía y notas locales.
- [ ] Encender MySQL y Web App desde Azure con la sesión técnica autorizada; esperar y revisar salud HTTP y de base. Mantener identificadores fuera de la proyección.
- [ ] Comprobar https://app.gestionincidencias.cfd, login y Swagger; no asumir disponibilidad por la evidencia de diciembre.
- [ ] Verificar APK conectado a Azure, batería, cable, proyección y permisos del celular.
- [ ] Preparar sesión operativa, cobertura y datos DEMO; introducir credenciales fuera de pantalla.
- [ ] Abrir video y capturas locales del plan B; comprobar que no requieren internet.
- [ ] Preparar resultados k6 y evidencia de Monitor y Actions con fecha; ocultar secretos, IDs de Azure y datos personales.
- [ ] No activar S1 ni autoescalado solo para mostrar una captura histórica; distinguir configuración actual de la ensayada en carga.

### Durante

- [ ] Hablar en plural y explicar cada término antes de usarlo como argumento.
- [ ] Relacionar el comprobante del celular con la misma referencia del panel.
- [ ] Avanzar etapas permitidas, mostrar historial y recordar el carácter DEMO.
- [ ] Citar entorno y fecha con las cifras; decir el 2,45 % de errores y los umbrales fallidos.
- [ ] Explicar el alcance real de cobertura y de E2E sin atribuir prueba física completa.
- [ ] Cambiar al plan B si falla la conexión e identificar la evidencia como grabada.
- [ ] Cerrar con pendientes concretos y escuchar la pregunta completa antes de responder.

### Después

- [ ] Guardar evidencia útil del recorrido y anotar lo efectivamente observado y cualquier fallo.
- [ ] Cerrar sesiones y evitar que el material guardado exponga credenciales o datos privados.
- [ ] Apagar Web App y MySQL para cuidar el crédito, siguiendo la operación documentada.
- [ ] Confirmar en Azure el estado detenido de ambos servicios; no asumir que detener uno detuvo el otro.
- [ ] Si se habilitó excepcionalmente una prueba de escalado, comprobar la vuelta a B1 y autoescalado desactivado según el procedimiento documentado.
- [ ] Revisar pendientes y costos en el portal: detener servicios no debe presentarse como garantía de costo total nulo.
