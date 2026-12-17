# Resumen

El proyecto tuvo como objetivo desarrollar y evaluar una plataforma para registrar incidencias ciudadanas y organizar su gestión institucional en Ayacucho. Se abordaron la dispersión de avisos por llamada o mensaje, la ubicación imprecisa, la incertidumbre sobre la institución competente, la falta de seguimiento y la conectividad inestable. Se aplicó desarrollo guiado por especificaciones mediante OpenSpec y un contrato OpenAPI compartido. La solución integró una aplicación Android con Flutter, un panel React, una API Node.js/Express organizada como monolito modular y MySQL con datos espaciales. Se implementaron reporte sin cuenta, reintentos idempotentes, verificación, asignaciones, control de acceso por ámbito y auditoría. El 16 de diciembre de 2026 se registraron 66 pruebas Jest aprobadas, 98 de 132 pruebas node:test aprobadas y 34 omitidas localmente, 108 pruebas Vitest, 59 Flutter y 11 Playwright aprobadas. La cobertura de sentencias de Jest fue de 63,04 %. En Azure, la carga del 12 de diciembre alcanzó 2 000 usuarios virtuales y 363 626 solicitudes, con p95 de 415,6 ms y 2,45 % de errores durante la saturación previa al escalado. El smoke posterior registró 0 % de errores. Se concluye que el piloto integra un flujo verificable, aunque requiere ampliar la evaluación transaccional y la validación institucional.

*Palabras clave:* arquitectura de software, gestión de incidencias, especificaciones, autoescalado, pruebas de software

# Introducción

La gestión de una incidencia requiere conocer qué ocurrió, dónde ocurrió y quién puede intervenir. Cuando la información se distribuye entre llamadas y mensajes, resulta difícil
conservar una referencia compartida de decisiones, responsables y avances. La plataforma propone un registro común y una gestión diferenciada por institución, sede y rol. El ámbito
de demostración corresponde a Ayacucho y contempla Municipalidad/Serenazgo, Policía Nacional del Perú (PNP), Bomberos y Servicio de Atención Móvil de Urgencia (SAMU).

El trabajo se desarrolló en IS488 Arquitectura de Software, a cargo del docente Richard Zapata Casaverde, por el estudiante Jhon Kenedi Martínez León, código 27220503, de la
Escuela Profesional de Ingeniería de Sistemas de la Facultad de Ingeniería de Minas, Geología y Civil de la Universidad Nacional de San Cristóbal de Huamanga, en Ayacucho, durante
2026. El informe examina decisiones arquitectónicas y resultados de verificación como parte de la entrega académica.

La solución comprende una aplicación Android para reportar sin cuenta y un panel web autenticado para gestionar casos autorizados. Ambos clientes consumen una API común. El diseño
utiliza un monolito modular, persistencia relacional y espacial, contrato HTTP y escenarios de comportamiento. La publicación integra Azure App Service, MySQL Flexible Server,
Cloudflare y GitHub Actions.

Las cifras funcionales corresponden al 16 de diciembre de 2026 y la carga progresiva en Azure al 12 de diciembre. La configuración actualizada emplea S1 Standard con autoescalado
entre una y tres instancias. Los antecedentes locales permiten comparar decisiones, pero sus tiempos no se extrapolan directamente al servicio remoto. Los resultados se interpretan
con fecha y entorno.

El documento presenta problema, objetivos, teoría y metodología; desarrolla los catorce criterios de evaluación e interpreta resultados, limitaciones y recomendaciones. El alcance
es un piloto con datos DEMO. Su funcionamiento no acredita convenios institucionales ni un servicio oficial de despacho de emergencias.

# Planteamiento del problema

## Situación problemática

En el área metropolitana de Huamanga, ante una emergencia intervienen varias instituciones: el Serenazgo municipal, la Policía Nacional del Perú, los Bomberos y el SAMU. Cada una recibe avisos por su propio canal, principalmente por teléfono, sin un registro común (Municipalidad Provincial de Huamanga, s. f.; Policía Nacional del Perú, s. f.). Esto genera tres problemas principales para la población:

**1. El aviso no siempre llega a quien debe atenderlo.** El ciudadano no sabe si su caso corresponde a la Policía, al Serenazgo, a los Bomberos o al SAMU, y se pierde tiempo en reenviar la información.

**2. Es difícil ubicar el lugar del incidente.** El sitio se describe de palabra, con referencias imprecisas, lo que retrasa la llegada de la ayuda.

**3. El ciudadano no sabe qué pasó con su aviso.** No recibe una constancia ni puede consultar si su caso fue atendido, y las instituciones no conservan un historial claro de quién intervino.

## Formulación del problema

**Pregunta general:** ¿de qué manera una plataforma digital puede facilitar que la ciudadanía de Ayacucho reporte incidencias y que las instituciones de respuesta coordinen su atención y den seguimiento a cada caso?

**Preguntas específicas:**

1. ¿Cómo puede el ciudadano reportar una incidencia de forma rápida, sin crear una cuenta y señalando con precisión el lugar, incluso con conectividad limitada?
2. ¿Cómo lograr que cada reporte llegue a las instituciones que deben atenderlo y que estas coordinen su atención?
3. ¿Cómo dar al ciudadano y a las instituciones un seguimiento claro y transparente de cada caso?
4. ¿Cómo asegurar que la plataforma funcione de forma confiable y siga disponible cuando muchas personas la usan a la vez?

## Justificación

La justificación funcional reside en disponer de un registro identificable que reúna información del reporte y cambios de atención. La ubicación corregible puede representar un
lugar distinto de la posición del teléfono. La derivación por categoría y cobertura organiza la visibilidad institucional, mientras el historial conserva las decisiones tomadas
sobre cada caso.

La justificación técnica consiste en evaluar una arquitectura ejecutable en varias instancias sin depender de una sesión exclusivamente local. Idempotencia y transacciones protegen
integridad; caché e índices reducen trabajo repetido; las pruebas de carga permiten observar saturación y demora de incorporación de capacidad. La interpretación considera logros y
errores registrados.

La justificación académica relaciona requisitos, vistas arquitectónicas, principios de diseño y verificación. Las especificaciones permiten contrastar expectativas con
comportamientos observables. La evaluación de rendimiento muestra que una latencia agregada favorable puede coexistir con errores y con operaciones que todavía no se evaluaron bajo
concurrencia equivalente.

La dimensión social se expresa como propuesta de organización de información para ciudadanos y personal institucional. Privacidad, minimización de datos y acceso restringido a
evidencias son condiciones del diseño. La adopción operativa requeriría acuerdos, validación de coberturas y responsabilidades institucionales adicionales.

# Objetivos

## Objetivo general

Desarrollar una plataforma digital que permita a la ciudadanía de Ayacucho reportar incidencias y emergencias de forma rápida y bien ubicada, y que ayude a las instituciones de respuesta a coordinar su atención y a dar seguimiento a cada caso.

## Objetivos específicos

1. Facilitar que el ciudadano reporte una incidencia desde su celular, sin crear una cuenta, indicando con precisión el lugar del hecho, incluso con conectividad limitada.
2. Hacer que cada reporte llegue a las instituciones que deben atenderlo (Serenazgo, Policía, Bomberos y SAMU) y que estas coordinen su atención según su competencia.
3. Brindar seguimiento y transparencia, de modo que el ciudadano conozca el estado de su reporte y quede un registro de quién atendió cada caso y qué se hizo.
4. Asegurar que la plataforma funcione de forma confiable y siga disponible ante muchos usuarios simultáneos, comprobándolo mediante pruebas.

# Marco teórico

## Antecedentes y contexto

Los sistemas que coordinan funciones requieren distinguir necesidades del usuario, reglas y restricciones de calidad. La ingeniería de requisitos permite expresar alcance y
aceptación, mientras la arquitectura organiza decisiones de mantenibilidad, seguridad y rendimiento. Ambas perspectivas se complementan durante el desarrollo (ISO/IEC/IEEE, 2018;
Sommerville, 2016).

Los antecedentes técnicos del proyecto incluyen un perfil previo de publicación y la evolución hacia Azure. Esta trayectoria explica la coexistencia de proveedores en los diagramas
históricos. El perfil final utiliza Azure para infraestructura, almacenamiento compartido y autoescalado. Las vistas anteriores se conservan y se interpretan según el alcance
ciudadano vigente.

El contexto institucional se apoya en contactos publicados por la PNP y la Municipalidad Provincial de Huamanga. Las referencias permiten distinguir números nacionales y locales,
pero no autorizan a representar coberturas o recursos institucionales reales (Municipalidad Provincial de Huamanga, s. f.; Policía Nacional del Perú, s. f.).

## Bases teóricas

### Arquitectura de software y estilos

La arquitectura comprende estructuras, elementos, relaciones y decisiones que condicionan los atributos de calidad. Un estilo orienta responsabilidades y comunicación. Su elección
debe responder al problema y a restricciones concretas, en lugar de limitarse a nombrar tecnologías (Bass et al., 2021).

Cliente-servidor separa consumidores y proveedor de funciones. La organización en capas distingue presentación, aplicación y datos; las capas son responsabilidades lógicas que
pueden compartir despliegue físico. Servir React desde Express no elimina esta distinción.

### Monolito modular y microservicios

Un monolito modular distribuye funciones entre módulos internos y mantiene una unidad principal de despliegue. Permite transacciones locales y recursos compartidos controlados. Los
patrones de aplicaciones empresariales orientan la separación de presentación, lógica y acceso a datos (Bass et al., 2021).

Los microservicios introducen despliegues independientes y comunicación remota, junto con exigencias de observación y consistencia distribuida. Su adopción requiere justificar esos
costos (Newman, 2021). En el piloto, las transacciones MySQL y el alcance académico favorecen modularidad dentro de un proceso de backend.

### Clean Architecture y principios SOLID

Clean Architecture busca proteger reglas de negocio frente a dependencias de infraestructura. SOLID orienta responsabilidades, extensión, sustitución, interfaces y dependencias. Su
aplicación debe examinar ejemplos concretos y dirección de dependencias (Martin, 2017).

Los patrones de diseño ofrecen soluciones recurrentes para construir y relacionar objetos. Se describen según el mecanismo implementado y sus límites (Martin, 2017).
Fábricas, adaptadores y controles encadenados son ejemplos localizados; el SQL en servicios evidencia que la separación del proyecto todavía es parcial.

### Modelo C4

C4 comunica un sistema mediante niveles de acercamiento: contexto, contenedores, componentes y código. Cada vista responde a necesidades de lectura diferentes (Brown, s. f.). El
proyecto utiliza actores, aplicaciones y componentes para explicar su organización sin confundir nivel lógico y servidor físico.

Un contenedor C4 representa una unidad de ejecución o almacenamiento y no exige Docker. Un componente del backend tampoco implica un servicio desplegado independientemente. Esta
precisión permite reconocer que los módulos documentados comparten proceso y persistencia.

### API REST y contrato OpenAPI

REST plantea restricciones para sistemas distribuidos basados en recursos e interfaces uniformes. La interpretación independiente de solicitudes no impide conservar datos
persistentes del dominio (Fielding, 2000). El proyecto emplea HTTP versionado y respuestas JSON para sus dos clientes.

OpenAPI describe operaciones, parámetros, esquemas y seguridad. El contrato establece expectativas compartidas y Swagger UI facilita explorarlas (OpenAPI Initiative, 2020). La
descripción contractual complementa las pruebas; por sí sola no demuestra implementación correcta de cada regla.

### Desarrollo guiado por especificaciones (SDD)

El desarrollo guiado por especificaciones relaciona comportamiento esperado, diseño, implementación y aceptación. Requiere requisitos comprensibles, verificables y mantenidos
durante los cambios (ISO/IEC/IEEE, 2018; Sommerville, 2016). OpenSpec organiza capacidades, escenarios y tareas del piloto.

SDD designa aquí el enfoque de desarrollo. El archivo SDD.md es, además, el documento de diseño de software. Cumplen funciones diferentes. El SRS académico se formalizó también
retrospectivamente; no se atribuye a toda la documentación una elaboración anterior al código.

### Autenticación con JWT y control de acceso por roles

JWT representa declaraciones verificables criptográficamente. Un token acredita información dentro de sus condiciones de validez, pero no sustituye permisos sobre el recurso (Jones
et al., 2015). La autenticación y la autorización son comprobaciones relacionadas y diferentes.

El rol se complementa con institución, sede y territorio. Una cuenta válida puede carecer de permiso para un incidente. Esta distinción atiende riesgos de acceso y autenticación en
aplicaciones web (OWASP Foundation, 2021). El hash protege contraseñas y TLS protege su transporte y el de los tokens.

### Caché HTTP y redes de distribución de contenido

La caché reutiliza representaciones según reglas de almacenamiento y frescura. La directiva no-cache exige validación antes de reutilizar; no-store restringe almacenamiento. Sus
significados son diferentes (Fielding et al., 2022).

Una CDN distribuye contenido reutilizable y su comportamiento depende de cabeceras y configuración (Cloudflare, s. f.). Un HIT interno de API y un HIT de Cloudflare pertenecen a
capas distintas, aunque participen en el mismo recorrido. La comprobación debe identificar cuál respondió.

### Escalabilidad horizontal, balanceo y autoescalado

La escalabilidad horizontal incrementa capacidad mediante instancias adicionales. El balanceador distribuye solicitudes y el autoescalado modifica capacidad según reglas. App
Service proporciona alojamiento gestionado e integración con escalado del plan (Microsoft, s. f.-a, s. f.-c).

Una regla reactiva necesita observar una señal y preparar la instancia. El evento de aumento y la recepción de tráfico no son simultáneos necesariamente. Configuración compartida,
almacenamiento y conexiones condicionan el resultado; externalizar configuración favorece la operación entre entornos (Wiggins, s. f.).

### Pruebas de software (pirámide de pruebas, E2E, carga)

La pirámide combina muchas verificaciones pequeñas con menos pruebas de sistema, para conservar retroalimentación sin depender exclusivamente de recorridos completos (Cohn, 2009).
La integración verifica relaciones y las E2E comprueban secuencias observables entre varias capas.

Playwright automatiza interacciones de navegador (Microsoft, s. f.-d); k6 modela carga y evalúa métricas y umbrales (Grafana Labs, s. f.). Un usuario virtual ejecuta un escenario y
no equivale automáticamente a una persona real o una solicitud exactamente simultánea.

La cobertura de sentencias indica ejecución dentro del alcance instrumentado. No demuestra calidad de todas las aserciones ni ausencia de defectos. Una lectura pública cacheada
tampoco permite concluir capacidad equivalente para escritura y despacho (Sommerville, 2016).

### Integración y despliegue continuos

La integración continua reúne cambios con compilación y verificaciones. La entrega y el despliegue continuos buscan publicaciones repetibles sujetas a controles explícitos y
retroalimentación (Humble y Farley, 2010).

OIDC permite obtener credenciales temporales mediante confianza entre GitHub Actions y el proveedor de nube. La federación evita mantener una contraseña permanente de Azure para
cada despliegue y delimita el contexto autorizado (GitHub, s. f.; Microsoft, s. f.-e).

## Definición de términos

La Tabla 1 precisa los conceptos utilizados para interpretar funcionamiento y resultados.

**Tabla 1**

*Términos operativos y técnicos*

| Término | Definición aplicada |
| --- | --- |
| Incidencia | Registro preliminar de un hecho informado; no equivale a denuncia formal. |
| Asignación | Participación de una sede en la atención de un incidente. |
| Ámbito | Alcance autorizado según rol, institución, sede, cobertura o derivación. |
| Idempotencia | Recuperación del comprobante al reintentar con igual clave y contenido. |
| SDD | Desarrollo guiado por especificaciones, diferenciado del documento de diseño. |
| TTL | Plazo de vigencia de una entrada de caché. |
| HIT / MISS | Reutilización de una entrada o necesidad de cargar el dato. |
| VU | Usuario virtual que ejecuta un comportamiento de carga. |
| p95 | Percentil 95 de los tiempos de respuesta. |
| DEMO | Datos y cuentas destinados a demostración académica. |

*Nota.* Las definiciones delimitan el uso de los términos en el informe. Elaboración propia.

# Metodología

Se realizó un desarrollo tecnológico aplicado con evaluación funcional y de rendimiento. Se partió de un problema cualitativo y se produjeron prototipo, especificaciones, código,
migraciones y evidencias. Se utilizaron métricas cuantitativas de pruebas y carga e interpretación de límites arquitectónicos. No se estimó impacto estadístico sobre la atención
institucional real.

El procedimiento SDD con OpenSpec incluyó revisión de requisitos, escenarios por capacidad, decisiones y tareas de cambio. OpenAPI articuló las expectativas de clientes y servidor.
La metodología buscó requisitos comprobables y trazables (ISO/IEC/IEEE, 2018), reconociendo que parte de la documentación académica se formalizó después de implementar
funcionalidades.

La Tabla 2 presenta herramientas y responsabilidades. Las versiones de entorno documentadas se distinguen de los rangos declarados de paquetes, que no certifican instalaciones
exactas.

**Tabla 2**

*Herramientas y responsabilidades por capa*

| Capa o actividad | Herramientas | Función |
| --- | --- | --- |
| Android | Flutter, Dart, flutter_map, OpenStreetMap | Reporte, ubicación, fotografías y consultas. |
| Panel | React, Vite, shadcn/ui, Tailwind CSS, Leaflet | Bandeja, mapas y operación autorizada. |
| API | Node.js 22, Express, mysql2 | Reglas, permisos, transacciones y acceso SQL. |
| Datos | MySQL, SRID 4326, migraciones SQL | Integridad relacional y consultas espaciales. |
| Especificación | OpenSpec, OpenAPI 3.0.3, Swagger UI | Escenarios, decisiones, tareas y contrato. |
| Verificación | Jest, node:test, Vitest, Flutter test, Playwright, k6 | Pruebas por capa, integración y carga. |
| Publicación | GitHub Actions, Azure, Cloudflare, Entra ID | Despliegue federado y acceso público. |

*Nota.* CI fija Flutter 3.38.3 y MySQL 8.4; Azure emplea MySQL 8.0. Elaboración propia.

El entorno local permitió suites y revisión de consultas con datos sintéticos. La integración utilizó una base aislada y CI preparó MySQL efímero con migraciones y semillas. Se
registraron omisiones locales separadamente de aprobaciones. Ninguna semilla se interpretó como información operativa de una institución.

El entorno remoto se situó en Azure Chile Central. App Service alojó API y panel; MySQL Flexible B1ms mantuvo persistencia con TLS y el almacenamiento compartido conservó
fotografías. Cloudflare proporcionó DNS, proxy y CDN. S1 Standard habilitó autoescalado de una a tres instancias. Los servicios gestionados aportan capacidades que requieren
configuración y validación específica (Microsoft, s. f.-a, s. f.-b).

La verificación comenzó con funciones y componentes, continuó con integración y recorridos de navegador y terminó con cabeceras, DNS, publicación y carga. Se combinaron niveles de
alcance distinto según la pirámide de pruebas (Cohn, 2009). Se revisaron los escenarios y aserciones de tests/e2e/specs/*.js para delimitar lo que comprueba Playwright.

La campaña del 16 de diciembre reunió las suites funcionales y un smoke remoto. La carga progresiva del 12 de diciembre se analizó separadamente mediante VUs, solicitudes,
percentiles, errores, CPU, eventos de escalado y tráfico por instancia. Los umbrales permiten distinguir rapidez y aceptación del escenario (Grafana Labs, s. f.).

La comprobación de caché diferenció Cache-Control, cf-cache-status y X-Cache. La revisión CI/CD relacionó dependencias, identidad federada, estado y duración de la ejecución. Este
enfoque favorece reproducibilidad del proceso automatizado (Humble y Farley, 2010). Las capturas complementan los registros fechados y no sustituyen su contexto.

# Desarrollo del sistema según los criterios de evaluación

## 1. Identificación del problema y requerimientos

La problemática se tradujo en requisitos funcionales, no funcionales y reglas identificadas. Reporte invitado, ubicación y reintentos atienden acceso y conectividad. Bandejas,
asignaciones y permisos atienden distribución institucional. Privacidad y auditoría condicionan consultas y mutaciones. La Tabla 3 sintetiza la relación entre necesidades y
mecanismos.

**Tabla 3**

*Necesidades, requisitos y mecanismos de solución*

| Necesidad | Requisitos del SRS | Mecanismo o delimitación |
| --- | --- | --- |
| Reportar sin registro | RF-02, RF-05, RF-09 | API pública y formulario Android sin cuenta. |
| Precisar el lugar | RF-06, RF-07, RF-13 | GPS, marcador corregible y resolución territorial. |
| Conservar envíos | RF-10; RNF-10, RNF-11 | Pendientes e idempotencia persistida. |
| Identificar competencia | RF-14 a RF-17 | Categoría, cobertura y bandeja por ámbito. |
| Seguir atención | RF-18 a RF-20, RF-30 | Verificación, asignaciones, estados e historial. |
| Proteger información | RF-35, RF-42; RNF-06, RNF-08 | Permisos y proyección pública mínima. |
| Conservar trazabilidad | RF-40; RNF-09 | Historial y auditoría. |
| Evaluar concurrencia | RNF-01 a RNF-03 | Escenario medido hasta 2 000 VUs. |

*Nota.* Los identificadores conservan trazabilidad; el catálogo no equivale a entrega completa. Elaboración propia.

El SRS conserva 45 requisitos funcionales y 20 no funcionales. Algunos son antecedentes o evolución futura. Registro ciudadano autenticado queda fuera de la navegación vigente;
enlace temporal de ubicación, exportación y expansión operativa necesitan comprobación propia antes de declararse entregados. La existencia de un requisito no demuestra su
implementación.

Las reglas reconocen el carácter preliminar del reporte, varias asignaciones, cobertura y protección de recursos. Cerrar no elimina historial. La documentación versionada se
identifica en la Figura 1, como evidencia del alcance y de los códigos utilizados para relacionar diseño y pruebas.

**Figura 1**

*Especificación de requisitos en GitHub*

![](evidencias/github-srs.png)

*Nota.* Captura del SRS publicado en el repositorio del proyecto.

## 2. Análisis y diseño del sistema

Se distinguieron ciudadano sin cuenta, operador, administrador institucional y superadministrador. El responsable técnico opera infraestructura y no constituye un quinto rol de
aplicación. Los casos de la Figura 2 relacionan actores con reporte, consulta, atención y supervisión.

**Figura 2**

*Casos de uso y responsabilidades de los actores*

```mermaid
flowchart LR
  C["Ciudadano"] --> R["Reportar con ubicación y foto opcional"]
  C --> P["Consultar mapa público, directorio y alertas"]
  C --> M["Consultar reportes propios con sesión"]
  O["Operador"] --> T["Registrar reporte telefónico"]
  O --> V["Verificar y completar triaje"]
  O --> D["Asignar sede y recursos y avanzar atención"]
  O --> F["Gestionar derivaciones autorizadas"]
  A["Administrador institucional"] --> V
  A --> D
  A --> F
  A --> G["Gestionar sedes, cobertura, cuentas y recursos del ámbito"]
  A --> E["Gestionar directorio del ámbito y alertas"]
  S["SuperAdministrador"] --> G2["Configurar instituciones, sedes, cuentas y centrales"]
  S --> K["Gestionar catálogo, referencias y alertas"]
  S --> H["Supervisar incidentes y consultar auditoría"]
  S --> E
```

*Nota.* El nodo de reportes propios con sesión es histórico; la navegación ciudadana vigente no exige cuenta. Elaboración propia.

### Manejo de usuarios y accesos

El superadministrador crea cuentas institucionales por sede y rol. La contraseña inicial admite 8–128 caracteres y se almacena con bcrypt. La sesión utiliza JWT de 15 minutos y
token de renovación. Se permiten cinco intentos de inicio de sesión por cuenta cada quince minutos. Se verifican permisos en la API y se auditan acciones relevantes.

La autorización combina rol, institución, sede, cobertura y derivaciones. Ocultar un menú no concede ni reemplaza permisos. La supervisión global no implica despacho operativo para
el superadministrador. La Tabla 4 resume responsabilidades y restricciones.

**Tabla 4**

*Roles y límites de acceso*

| Perfil | Responsabilidad | Restricción |
| --- | --- | --- |
| Ciudadano sin cuenta | Reporte y consultas públicas. | Sin lectura institucional privada ni fotografías protegidas. |
| Operador | Verificar, asignar y avanzar casos autorizados. | Sujeto a rol, sede y reglas de ámbito. |
| Administrador institucional | Operación y recursos institucionales. | Sin acceso automático a otras instituciones. |
| Superadministrador | Cuentas por sede, configuración, supervisión y auditoría. | Sin mutaciones de despacho operativo. |

*Nota.* La API aplica los permisos. Las cuentas DEMO se presentan sin contraseñas en el Anexo B. Elaboración propia.

Primero se confirma el reporte; después se carga la fotografía opcional. Igual clave y contenido recuperan el comprobante; reutilizar la clave con contenido distinto produce 409.
La secuencia se presenta en la Figura 3, distinguiendo transacción y almacenamiento de evidencia.

**Figura 3**

*Registro idempotente y carga posterior de evidencia*

```mermaid
sequenceDiagram
  actor C as Ciudadano
  participant M as Pantalla de reporte
  participant P as Servicio de envíos y pendientes
  participant A as API de incidentes
  participant T as Resolución territorial
  participant D as MySQL
  participant F as Cloudinary
  C->>M: Completa categoría, descripción, triaje y ubicación
  opt Foto opcional
    C->>M: Selecciona o captura fotografía
  end
  M->>P: Conserva solicitud y clave de reintento
  P->>A: POST /api/v1/incidents con Idempotency-Key
  A->>D: Consulta ámbito, clave y huella del contenido
  alt Clave existente con el mismo contenido
    D-->>A: Comprobante ya registrado
    A-->>P: 200 con comprobante
  else Clave existente con contenido diferente
    A-->>P: 409 por conflicto de idempotencia
  else Solicitud nueva
    A->>T: Resuelve punto y versión territorial
    T->>D: Consulta distrito y sector
    A->>D: Transacción de incidente, ubicación, historial y clave
    A->>D: Registra derivaciones y avisos aplicables
    D-->>A: Confirma transacción
    A-->>P: 201 con referencia y permiso de foto para invitado
  end
  opt Reporte aceptado y foto pendiente
    P->>A: POST /api/v1/incidents/id/evidence
    Note over P,A: Sesión o X-Evidence-Token del invitado
    A->>A: Valida permiso, formato, tamaño y límite de fotos
    A->>F: Sube imagen privada sin metadatos originales
    F-->>A: Clave y URL segura
    A->>D: Guarda metadatos de evidencia
    A-->>P: Confirma foto o informa error recuperable
  end
  P-->>M: Muestra comprobante y situación del envío
```

*Nota.* Cloudinary corresponde al perfil anterior; Azure utiliza almacenamiento persistente compartido en /home/evidence. Elaboración propia.

El permiso invitado de evidencia solo habilita subida y vence a las 24 horas desde la creación, sin renovarse por reintentos. El diseño admite JPEG, PNG y WebP, hasta 5 MB por
archivo y tres fotografías por reporte. Un error de fotografía no elimina el incidente confirmado.

Verificación, prioridad, triaje y asignación son acciones distintas. La API comprueba identidad, ámbito y elegibilidad y reserva recursos mediante transacciones. Como muestra la
Figura 4, el panel solicita operaciones y el servidor mantiene autoridad sobre las condiciones de aceptación.

**Figura 4**

*Verificación y asignación institucional*

```mermaid
sequenceDiagram
  actor O as Operador
  participant P as Panel React
  participant A as API y controles de acceso
  participant S as Sugerencias y cobertura
  participant D as MySQL
  participant N as Emisor de notificaciones
  O->>P: Abre reporte de su ámbito
  P->>A: Consulta detalle y asignaciones
  A->>D: Comprueba usuario, roles y ámbito del incidente
  D-->>A: Datos autorizados
  A-->>P: Detalle del incidente
  opt Iniciar verificación operativa
    P->>A: PATCH /ops/incidents/id/status con estado verifying
    A->>D: Cambia reported a verifying y registra historial
  end
  O->>P: Define resultado de verificación y motivo
  P->>A: PATCH /ops/incidents/id/verification
  A->>D: Guarda verificación, prioridad e historial y auditoría
  O->>P: Completa observaciones de triaje y motivo
  P->>A: PATCH /ops/incidents/id/triage
  A->>D: Guarda triaje, historial y auditoría
  P->>A: GET /ops/incidents/id/suggestions
  A->>S: Busca reglas y sedes para el incidente
  S->>D: Filtra por categoría, subcategoría y cobertura
  Note over S,D: Intersección espacial que incluye el borde
  S-->>A: Sugerencias del ámbito
  A-->>P: Lista de sedes sugeridas
  P->>A: Consulta operadores y recursos disponibles
  A->>D: Consulta membresías, unidades y personal
  A-->>P: Opciones autorizadas
  O->>P: Selecciona sede, operador y recursos opcionales
  P->>A: POST /ops/incidents/id/assignments
  A->>D: Valida cobertura o derivación aceptada y operador
  A->>D: Inicia transacción y bloquea incidente y recursos
  alt Recursos disponibles y solicitud válida
    A->>D: Guarda asignación, reservas, historial y auditoría
    A->>D: Actualiza estado global y guarda aviso al operador
    D-->>A: Confirma transacción
    A->>N: Intenta envío si hay operador destinatario
    A-->>P: 201 con asignación
  else Conflicto de recursos o incidente finalizado
    A->>D: Revierte transacción
    A-->>P: 409 con conflicto
  end
```

*Nota.* La asignación permite operador pendiente y recursos opcionales según las reglas implementadas. Elaboración propia.

El estado global toma la etapa menos avanzada de las asignaciones existentes. Incorporar otra sede antes de resolver puede devolver el resumen a Asignado sin borrar avances
anteriores. El ciclo del incidente se representa en la Figura 5.

**Figura 5**

*Estados del incidente y avance agregado*

```mermaid
stateDiagram-v2
  state "Reportado" as Reportado
  state "En verificación" as Verificando
  state "Asignado" as Asignado
  state "En camino" as Camino
  state "En atención" as Atencion
  state "Resuelto" as Resuelto
  state "Cerrado" as Cerrado
  [*] --> Reportado
  Reportado --> Verificando: Inicio de verificación
  Reportado --> Asignado: Primera asignación
  Verificando --> Asignado: Primera asignación
  Asignado --> Camino: Todas las asignaciones alcanzan este hito
  Camino --> Atencion: Todas las asignaciones alcanzan este hito
  Atencion --> Resuelto: Todas las asignaciones alcanzan este hito
  Resuelto --> Cerrado: Todas las asignaciones se cierran
  Camino --> Asignado: Se añade otra asignación
  Atencion --> Asignado: Se añade otra asignación
  Cerrado --> [*]
```

*Nota.* El estado global considera todas las asignaciones, aunque una cuenta solo vea las permitidas por su ámbito. Elaboración propia.

Cada asignación conserva progreso independiente. Resolver inicia retorno y cerrar libera recursos. La API rechaza saltos o repeticiones con conflicto. la Figura 6 presenta la
secuencia individual que sostiene el cálculo del estado global.

**Figura 6**

*Estados de una asignación institucional*

```mermaid
stateDiagram-v2
  state "Asignada" as Asignada
  state "En camino" as Camino
  state "En atención" as Atencion
  state "Resuelta" as Resuelta
  state "Cerrada" as Cerrada
  [*] --> Asignada: Creación y reserva opcional de recursos
  Asignada --> Camino: Unidades en camino
  Camino --> Atencion: Unidades en atención
  Atencion --> Resuelta: Unidades en retorno
  Resuelta --> Cerrada: Libera unidades y personal
  Cerrada --> [*]
```

*Nota.* Las sedes avanzan independientemente y el cierre conserva historial. Elaboración propia.

## 3. Arquitectura de bajo y alto nivel

La solución utiliza cliente-servidor en presentación, aplicación y datos. Flutter y React consumen HTTP; Express valida y aplica reglas; solo la API consulta MySQL. El monolito
modular comparte proceso, pool y esquema, permitiendo operaciones transaccionales dentro del alcance académico.

La vista de contenedores de la Figura 7 identifica aplicaciones y almacenes. Cloudflare recibe HTTPS y dirige al origen; Node.js sirve API y React compilado. MySQL conserva
relaciones y geometrías; las fotografías quedan fuera de la base. Firebase Cloud Messaging es opcional.

**Figura 7**

*Vista C4 de contenedores del sistema publicado*

```mermaid
flowchart LR
  M["App Android con Flutter"] -->|HTTPS| C["Cloudflare: DNS, CDN y proxy"]
  W["Panel web con React"] -->|HTTPS| C
  C --> A["API Node.js y Express en Azure App Service"]
  A -->|Sirve el panel compilado| W
  A -->|Consultas con TLS| D[("Azure Database for MySQL")]
  A -->|Fotos de evidencia| F["Almacenamiento /home de App Service"]
  A --> N["Emisor de notificaciones"]
  N -.->|Si está configurado| P["Firebase Cloud Messaging"]
  P -.->|Dispositivos registrados| M
```

*Nota.* Los clientes comparten contrato y la API concentra persistencia; el envío push depende de configuración. Elaboración propia.

La vista de la Figura 8 distribuye autenticación, incidentes, despacho, geografía, territorio, organización y recursos. Autorización, errores, auditoría y caché son mecanismos
transversales aplicados según cada ruta; no todas las solicitudes recorren la misma cadena de controles.

**Figura 8**

*Componentes del backend modular*

```mermaid
flowchart TB
  R["Router de versión uno"] --> AU["Autenticación y perfil"]
  R --> I["Incidentes, catálogo y evidencias"]
  R --> D["Despacho, sugerencias, asignaciones y derivaciones"]
  R --> G["Consultas geoespaciales"]
  R --> T["Territorio"]
  R --> O["Instituciones, sedes, referencias, cobertura y usuarios"]
  R --> RE["Recursos de unidades y personal"]
  R --> DI["Directorio"]
  R --> AL["Alertas"]
  R --> N["Notificaciones"]
  R --> AD["Consulta de auditoría"]
  R --> AM["Middleware de auditoría de mutaciones"]
  I --> SEC["Autenticación, roles y ámbito"]
  D --> SEC
  G --> SEC
  O --> SEC
  RE --> SEC
  DI --> SEC
  AL --> SEC
  N --> SEC
  AD --> SEC
  I --> CA["Caché pública local"]
  G --> CA
  T --> CA
  DI --> CA
  AL --> CA
  I --> T
  I --> D
  D --> N
  I --> EV["Almacén de evidencias"]
  O --> AW["Escritura de auditoría"]
  DI --> AW
  AU --> DB["Pool MySQL compartido"]
  I --> DB
  D --> DB
  G --> DB
  T --> DB
  O --> DB
  RE --> DB
  DI --> DB
  AL --> DB
  N --> DB
  AD --> DB
  AM --> DB
  AW --> DB
  SEC --> DB
```

*Nota.* Los módulos comparten proceso y pool MySQL; no son microservicios independientes. Elaboración propia.

El panel separa páginas, componentes, hooks, sesión y cliente HTTP. Las páginas coordinan carga y acciones; los hooks encapsulan operaciones y actualización; los componentes
reutilizan bloques. La Figura 9 muestra las relaciones y el acceso común a la API.

**Figura 9**

*Componentes del panel institucional*

```mermaid
flowchart TB
  IN["Incidentes"] --> TR["Triaje, ubicación, prioridad y derivaciones"]
  IN --> HO["Hooks de operaciones y operadores"]
  IN --> UI["Controles compartidos y consultas remotas"]
  DA["Dashboard e historial"] --> UI
  MA["Mapa operativo"] --> TE["Límites y selectores de distrito"]
  MA --> SR["Referencias de sedes"]
  MA --> UI
  OR["Organización"] --> SE["Gestor de sedes y registro de referencias"]
  OR --> TE
  OR --> UI
  RE["Recursos y directorio"] --> UI
  LO["Acceso y perfil"] --> SS["Contexto de sesión"]
  NA["Menú de cuenta y notificaciones"] --> SS
  TR --> SS
  HO --> SS
  UI --> SS
  SE --> SS
  SS --> API["Cliente API"]
  API --> EX["API Express"]
  IN --> ET["Etiquetas de estados"]
  DA --> PE["Periodos del mapa"]
  MA --> ET
  MA --> PE
```

*Nota.* La separación entre coordinación y presentación es parcial; algunos componentes guardan cambios por API. Elaboración propia.

Android separa pantallas, servicios, widgets y pendientes. El servicio de envío conserva contenido y clave; mapas, alertas y contactos consumen información pública. la Figura 10
conserva también los nodos históricos de Perfil y Mis reportes, sin exigir cuenta en la navegación actual.

**Figura 10**

*Componentes Android documentados en el SDD*

```mermaid
flowchart TB
  APP["Aplicación y navegación"] --> IN["Presentación e inicio"]
  APP --> R["Reporte"]
  APP --> M["Mapa público"]
  APP --> DI["Directorio"]
  APP --> AL["Alertas"]
  APP --> MI["Mis reportes"]
  APP --> PR["Perfil"]
  R --> SU["Servicio de envíos"]
  SU --> PL["Repositorio de pendientes"]
  SU --> API["Cliente API y almacenamiento seguro"]
  R --> GPS["Ubicación con GPS o selección en mapa"]
  R --> FO["Selector de fotografía"]
  R --> DE["Detalle público"]
  M --> DE
  DE --> FA["Favoritos públicos"]
  M --> FA
  DI --> CO["Caché de contactos y llamadas"]
  DI --> API
  AL --> API
  MI --> API
  PR --> API
  M --> API
  IN --> WI["Widgets comunes"]
  R --> WI
  PR --> WI
  APP --> TH["Tema y configuración"]
  API --> EX["API Express"]
```

*Nota.* Perfil y Mis reportes son antecedentes; los pendientes técnicos no equivalen a historial privado ciudadano. Elaboración propia.

SOLID se aplica de forma localizada. La función aggregateStatus no depende de Express o MySQL y createApp recibe dependencias. Sin embargo, createReport combina negocio, territorio
y SQL, y varios routers consultan directamente la base. La Tabla 5 distingue ejemplos y límites.

**Tabla 5**

*Principios SOLID y límites observados*

| Principio | Ejemplo | Límite |
| --- | --- | --- |
| Responsabilidad única | Validación y pool separados. | Creación de reportes concentra responsabilidades. |
| Abierto a extensión | Emisor con proveedor recibido. | Nuevos almacenes pueden exigir ampliar la fábrica. |
| Sustitución | Implementación de PendingRepository. | Ejemplo limitado al contrato de pendientes. |
| Segregación | Interfaz all, save y remove. | API recibe un pool con operaciones amplias. |
| Inversión | createApp recibe pool y adaptadores. | Persiste dependencia de SQL concreto. |

*Nota.* Los ejemplos no certifican cumplimiento integral de SOLID o Clean Architecture. Elaboración propia.

Los mecanismos se describen por comportamiento y no por jerarquías de clases inexistentes. La Tabla 6 relaciona fábricas, adaptadores, controles, transacciones y máquinas de
estados.

**Tabla 6**

*Patrones y mecanismos utilizados*

| Patrón o mecanismo | Aplicación |
| --- | --- |
| Fábricas | Aplicación, routers y cachés configurables. |
| Adapter / Strategy | Selección y adaptación del proveedor de evidencia. |
| Middleware | Autenticación, roles, ámbito y errores. |
| Pool por proceso | Reutilización de conexiones en cada instancia. |
| Transacción | Confirmación o reversión de operaciones relacionadas. |
| Idempotency Key | Comprobante según clave y huella del contenido. |
| Máquina de estados | Etapas permitidas y cálculo del estado agregado. |
| Cache-aside y single-flight | Carga ante ausencia y promesa compartida por clave. |

*Nota.* El pool por proceso no es una única conexión ni un singleton distribuido. Elaboración propia.

El despliegue de la Figura 11 sitúa Cloudflare delante de App Service y MySQL Flexible B1ms con TLS. La configuración actualizada emplea S1 Standard, autoescalado de una a tres
instancias y afinidad ARR activa. GitHub Actions publica con OIDC. Esta configuración prevalece sobre el antecedente de retorno a B1 descrito en documentos anteriores.

**Figura 11**

*Despliegue Azure y publicación federada*

```mermaid
flowchart LR
  U["Usuario"] --> M["App Android"]
  U --> W["Navegador"]
  M --> CF["Cloudflare: DNS, CDN, proxy y SSL Full strict"]
  W --> CF
  CF --> AS["Azure App Service: S1, Node 22, API + panel; autoescalado 1-3 instancias"]
  AS -->|"MySQL con TLS"| DB[("Azure Database for MySQL Flexible: B1ms")]
  AS --> PH["Almacenamiento persistente compartido: /home/evidence para fotos"]
  GH["GitHub Actions: CI"] --> DP["deploy-azure con OIDC"]
  DP -->|"Paquete API + panel"| AS
```

*Nota.* S1 tiene autoescalado habilitado; MySQL B1ms y el almacenamiento persistente son compartidos. Elaboración propia.

La síntesis de la Figura 12 reúne clientes, entrada pública, balanceo, almacenamiento y automatización. Se interpreta junto con las vistas C4 para distinguir capas lógicas,
unidades de ejecución y servicios gestionados.

**Figura 12**

*Síntesis de la arquitectura actual*

![](ARQUITECTURA_ACTUAL.png)

*Nota.* Representación de clientes, API, persistencia y servicios de publicación del proyecto. Elaboración propia.

## 4. Desarrollo basado en SDD

OpenSpec organiza propuestas, diseños, especificaciones y tareas. La propuesta delimita el problema, los escenarios describen aceptación y el diseño registra decisiones. La
implementación se contrasta con pruebas antes de sincronizar o archivar. la Figura 13 representa este ciclo.

**Figura 13**

*Ciclo guiado por especificaciones con OpenSpec*

```mermaid
flowchart LR
  P["Proponer: proposal.md"] --> S["Especificar: specs por capacidad"]
  S --> D["Diseñar: design.md"]
  D --> I["Implementar y registrar: tasks.md"]
  I --> V["Validar artefactos y ejecutar pruebas"]
  V --> C{"¿Quedan verificaciones pendientes?"}
  C -->|"Sí"| I
  C -->|"No"| A["Archivar y sincronizar specs principales"]
```

*Nota.* Validación documental y pruebas son complementarias; marcar una tarea no sustituye el registro de ejecución. Elaboración propia.

Las capacidades abarcan reporte, despacho, mapas, triaje, organización, directorio y auditoría. El SDD registra 17 capacidades y 108 requisitos al 2 de diciembre, y validación
documental de 18 de 18 elementos. Son inventarios fechados y no una nueva ejecución de este informe.

La Tabla 7 reúne ejemplos de trazabilidad y señala el caso de caché que necesita una spec dedicada.

**Tabla 7**

*Trazabilidad entre requisitos, capacidades y verificaciones*

| Necesidad | Capacidad o artefacto | Evidencia automatizada |
| --- | --- | --- |
| Reporte y reintento | incident-reporting; operational-mvp | incident-report-api.test.js; submission_test.dart. |
| Triaje y verificación | medical-triage | incident-lifecycle.test.js; triage_test.dart. |
| Asignación y atención | incident-dispatch | dispatch-assignment.test.js; 03-verificacion-y-despacho.spec.js. |
| Privacidad pública | public-incident-map | public-map-api.test.js; public-map-mysql.test.js; public_map_test.dart. |
| Contactos | emergency-directory | directory-reactivate.test.js; national_contacts_test.dart. |
| Organización | institutional-organization | institutions-api.test.js; site-form.test.jsx. |
| Auditoría | audit-trail | admin-clarity.test.js; admin-clarity.test.jsx. |
| Caché | Implementación y especificación funcional | public-cache.test.js; map-references.test.js; spec dedicada pendiente. |

*Nota.* Los archivos de prueba se complementan con resultados fechados. Elaboración propia.

La estructura de la Figura 14 conserva capacidades en openspec/specs/ y cambios en openspec/changes/. Distinguir especificación vigente y antecedentes permite revisar la historia
sin confundir una tarea antigua con una capacidad de la interfaz actual.

**Figura 14**

*Especificaciones versionadas en GitHub*

![](evidencias/github-spec.png)

*Nota.* Captura de la estructura de especificaciones del repositorio.

OpenAPI describe operaciones y se valida en CI. La publicación Swagger UI de la Figura 15 facilita explorar el contrato; no sustituye pruebas de permisos, reglas y persistencia.

**Figura 15**

*Contrato publicado con Swagger UI*

![](evidencias/swagger.png)

*Nota.* Captura de la documentación interactiva de la API.

Las especificaciones históricas de sesión ciudadana y entorno productivo necesitan actualización. El registro de operational-mvp conservaba pendiente el recorrido físico completo.
La campaña Playwright no se utiliza para declarar cerrado ese recorrido ni para archivar cambios.

## 5. Pruebas unitarias e integración

Jest revisa funciones seleccionadas y cobertura; node:test combina lógica, HTTP e integración MySQL cuando se habilita. Vitest comprueba componentes del panel y Flutter test revisa
lógica y widgets. La Tabla 8 presenta la campaña del 16 de diciembre de 2026.

**Tabla 8**

*Resultados funcionales por herramienta*

| Herramienta | Total | Aprobadas | Fallidas | Omitidas | Observación |
| --- | --- | --- | --- | --- | --- |
| Jest | 66 | 66 | 0 | — | 63,04 % de cobertura de sentencias. |
| node:test local | 132 | 98 | 0 | 34 | Integración MySQL omitida localmente. |
| Vitest | 108 | 108 | 0 | — | 18 archivos. |
| Flutter test | 59 | 59 | 0 | — | Lógica y componentes móviles. |
| Playwright | 11 | 11 | 0 | — | Navegador y verificaciones HTTP. |

*Nota.* mysql-integration ejecuta integración MySQL en GitHub Actions. El guion indica omisiones no desglosadas para las demás suites. Elaboración propia.

Las 34 omisiones no son aprobaciones. El job mysql-integration prepara MySQL 8.4, aplica migraciones y semillas y activa pruebas aisladas. Contrasta SQL, restricciones y
transacciones con un motor real, mientras las suites sin integración siguen detectando defectos de lógica y contrato.

La ejecución Jest aparece en la Figura 16 y la cobertura en la Figura 17. El 63,04 % corresponde a sentencias del alcance instrumentado; no equivale a cobertura global de
requisitos o calidad.

**Figura 16**

*Ejecución de pruebas Jest*

![](evidencias/t-jest.png)

*Nota.* Captura de la ejecución del 16 de diciembre de 2026.

**Figura 17**

*Cobertura de sentencias con Jest*

![](evidencias/coverage.png)

*Nota.* Captura del informe de cobertura; el resultado actualizado es 63,04 % de sentencias al 16 de diciembre de 2026.

La salida node:test de la Figura 18 diferencia 98 aprobaciones y 34 omisiones de 132 pruebas, sin fallos. Las evidencias de la Figura 19 y la Figura 20 complementan la revisión del
panel y de la aplicación móvil.

**Figura 18**

*Resultados locales de node:test*

![](evidencias/t-nodetest.png)

*Nota.* Captura de la ejecución local del 16 de diciembre de 2026.

**Figura 19**

*Pruebas del panel con Vitest*

![](evidencias/t-vitest.png)

*Nota.* Captura del 16 de diciembre de 2026: 108 pruebas aprobadas en 18 archivos.

**Figura 20**

*Pruebas móviles con Flutter*

![](evidencias/t-flutter.png)

*Nota.* Captura del 16 de diciembre de 2026: 59 pruebas aprobadas.

Las suites con servicios simulados aíslan interacciones; MySQL verifica persistencia real; Flutter revisa lógica y widgets. Ninguna capa representa por sí sola la experiencia
completa de usar GPS, cámara y conectividad variable en un teléfono físico.

## 6. Pruebas End to End

Playwright registró once pruebas aprobadas el 16 de diciembre. Los escenarios combinan navegador, HTTP, API y MySQL aislado. El reporte ciudadano inicial se crea mediante la API
que consume Android y luego se busca en el panel. Esto verifica datos entre capas sin ejecutar la interfaz Flutter.

La Tabla 9 relaciona los once casos con sus comprobaciones. Auditoría y Swagger pertenecen a un caso combinado y las dos navegaciones por rol son casos independientes.

**Tabla 9**

*Cobertura de los once escenarios Playwright*

| Grupo | Comprobaciones | Resultado |
| --- | --- | --- |
| Sesión | Credenciales inválidas rechazadas. | Un caso aprobado. |
| Roles | Navegación administrativa y operativa. | Dos casos aprobados. |
| Recepción | Reporte público llega a bandeja y detalle. | Un caso aprobado. |
| Atención | Verificación, asignación y cierre. | Un caso aprobado. |
| Derivación | Accidente llega a PNP y SAMU, no a Bomberos. | Un caso aprobado. |
| Reintento | Igual clave recupera la referencia. | Un caso aprobado. |
| Ubicación | Ausencia de ubicación rechazada. | Un caso aprobado. |
| Autorización | Bandeja devuelve 401 sin sesión. | Un caso aprobado. |
| Privacidad | Caso sensible excluido de mapa y detalle públicos. | Un caso aprobado. |
| Auditoría y contrato | Auditoría accesible para supervisión y Swagger publicado. | Un caso combinado aprobado. |

*Nota.* La agrupación corresponde a once pruebas y no a once aserciones. Elaboración propia.

La salida se incorpora en la Figura 21 y el reporte navegable se conserva en el Anexo C. Las pruebas no certifican recepción push, funcionamiento de cámara física o conectividad
intermitente en un dispositivo real.

**Figura 21**

*Ejecución de pruebas End to End*

![](evidencias/t-e2e.png)

*Nota.* Captura de la campaña del 16 de diciembre de 2026 con once pruebas aprobadas.

## 7. Interfaz y experiencia de usuario

La interfaz ciudadana prioriza categoría, descripción y confirmación del lugar. El marcador puede corregirse; la foto es opcional y la referencia confirma recepción. Los pendientes
permiten reintentar un envío existente cuando se recupera conectividad, evitando crear otro innecesariamente.

La Figura 22 muestra la aplicación Android en funcionamiento: la pantalla de inicio, con el acceso directo para crear un reporte sin cuenta, y el mapa público con los reportes agrupados y los filtros por categoría, distrito y fechas.

**Figura 22**

*Interfaz de la aplicación Android: inicio y mapa público*

![](interfaces/app-inicio-mapa.png)

*Nota.* Capturas del teléfono con la aplicación conectada al servicio publicado en Azure (diciembre de 2026). Elaboración propia.

El panel organiza bandeja, mapa, detalle y controles por perfil. Operadores acceden a Dashboard, Incidentes y Mapa; administradores disponen de organización y recursos autorizados.
La API vuelve a verificar permisos en cada operación independientemente del menú mostrado.

Las Figuras 23 a 27 presentan las pantallas principales del panel institucional. El dashboard resume la ruta de atención y los reportes por día (Figura 23); la bandeja permite buscar y filtrar por distrito, estado y prioridad (Figura 24); el detalle reúne la información del reporte, su ubicación y la línea de estados (Figura 25); el mapa operativo muestra los reportes y las sedes sobre el territorio (Figura 26), y la auditoría registra quién realizó cada acción y cuándo (Figura 27).

**Figura 23**

*Dashboard de supervisión del panel institucional*

![](interfaces/panel-dashboard.png)

*Nota.* Vista del superadministrador con la ruta de atención y los incidentes recientes. Captura del sistema (diciembre de 2026). Elaboración propia.

**Figura 24**

*Bandeja de incidentes con búsqueda y filtros*

![](interfaces/panel-bandeja.png)

*Nota.* Cada fila muestra el estado, la verificación y la prioridad del reporte. Captura del sistema (diciembre de 2026). Elaboración propia.

**Figura 25**

*Detalle de un incidente con su línea de estados y ubicación*

![](interfaces/panel-detalle.png)

*Nota.* La barra superior muestra el avance de Reportado a Cerrado. Captura del sistema (diciembre de 2026). Elaboración propia.

**Figura 26**

*Mapa operativo de incidencias del panel*

![](interfaces/panel-mapa.png)

*Nota.* Filtros por tipo, distrito y fechas sobre la cartografía de OpenStreetMap. Captura del sistema (diciembre de 2026). Elaboración propia.

**Figura 27**

*Módulo de auditoría del panel*

![](interfaces/panel-auditoria.png)

*Nota.* Registro de acciones con usuario, fecha y cambio realizado. Captura del sistema (diciembre de 2026). Elaboración propia.

Ubicación, triaje, verificación y asignaciones son bloques diferenciados. Se distingue una respuesta negativa de un dato no informado. Prioridades altas combinan etiqueta, color y
señal adicional. Un rechazo conserva valores para corregirlos; un conflicto requiere revisar datos actualizados.

El mapa ofrece filtros por tipo, distrito y fechas. Si falla la cartografía, conserva coordenadas y referencia. La actualización periódica se suspende con la pestaña oculta para
evitar consultas sin utilidad inmediata y preservar los filtros seleccionados.

La consulta pública minimiza datos y aproxima posiciones a una cuadrícula de 0,01 grados. Categorías o subcategorías sensibles quedan excluidas del mapa individual y detalle
públicos. Su ausencia pública no implica pérdida del registro institucional autorizado.

Las suites comprueban interacciones concretas. No se realizó un estudio formal de satisfacción ni una evaluación de accesibilidad con usuarios representativos. La claridad de la
interfaz se presenta como decisión implementada, sin atribuir una mejora cuantificada de usabilidad.

## 8. Escalabilidad del frontend y backend

React se distribuye como archivos estáticos. Los nombres con hash permiten caché prolongada y nuevos nombres cuando cambia contenido. El HTML se revalida para referenciar la
versión vigente. La CDN reduce solicitudes repetidas al origen para esos recursos cacheables.

Android ejecuta presentación en cada dispositivo, pero depende de API, cartografía y red. Guardar pendientes mejora continuidad del envío sin crear capacidad adicional de servidor.
No se documenta una prueba masiva de distribución de APK.

El backend comparte configuración, persiste claves de idempotencia en MySQL y utiliza almacenamiento común para evidencia. La caché es una copia por instancia, no el único registro
operativo. JWT evita depender exclusivamente de una sesión almacenada en memoria del proceso.

S1 Standard mantiene mínimo una y máximo tres instancias. Agrega una si CPU supera 40 % durante cinco minutos y retira una si baja de 25 % durante diez minutos. ARR permanece
activo y debe considerarse al interpretar distribución. La afinidad no implica repartir solicitudes en una alternancia estricta y uniforme.

Cada instancia utiliza diez conexiones por defecto. Tres instancias suponen treinta conexiones teóricas de aplicación, además de procesos administrativos. Escalar API aumenta
cómputo y presión sobre persistencia; corresponde revisar ambos lados de esa relación.

## 9. Escalabilidad de base de datos

La persistencia separa identidad, organización, operación, territorio y datos públicos. La Figura 28 relaciona usuarios, roles, membresías, sedes y coberturas. Estas relaciones
expresan ámbito sin necesitar una base independiente por institución.

**Figura 28**

*Modelo de identidad y organización*

```mermaid
erDiagram
  users["Usuarios"] {
    char id PK
  }
  roles["Roles"] {
    bigint id PK
  }
  user_roles["Roles de usuario"] {
    char user_id PK, FK
    bigint role_id PK, FK
  }
  institutions["Instituciones"] {
    char id PK
  }
  sites["Sedes"] {
    char id PK
    char institution_id FK
    bigint district_id FK
    char territory_version_id FK
  }
  districts["Distritos"] {
    bigint id PK
    bigint province_id FK
  }
  provinces["Provincias"] {
    bigint id PK
    bigint department_id FK
  }
  institution_memberships["Membresías institucionales"] {
    bigint id PK
    char user_id FK
    char institution_id FK
    char site_id FK
    bigint role_id FK
  }
  territory_versions["Versiones territoriales"] {
    char id PK
  }
  site_coverage_zones["Zonas de cobertura"] {
    bigint id PK
    char site_id FK
  }
  users ||--o{ user_roles : "vincula"
  roles ||--o{ user_roles : "vincula"
  institutions ||--o{ sites : "vincula"
  districts o|--o{ sites : "vincula"
  territory_versions o|--o{ sites : "vincula"
  provinces ||--o{ districts : "vincula"
  users ||--o{ institution_memberships : "vincula"
  institutions ||--o{ institution_memberships : "vincula"
  sites o|--o{ institution_memberships : "vincula"
  roles ||--o{ institution_memberships : "vincula"
  sites ||--o{ site_coverage_zones : "vincula"
```

*Nota.* Vista parcial de usuarios, roles, membresías, instituciones y sedes. Elaboración propia.

Incidentes, categorías, asignaciones, recursos e historial se relacionan en la Figura 29. Cada incidente admite varias participaciones; restricciones y transacciones protegen la
reserva y liberación de unidades y personal.

**Figura 29**

*Modelo de incidentes, asignaciones y recursos*

```mermaid
erDiagram
  users["Usuarios"] {
    char id PK
  }
  institutions["Instituciones"] {
    char id PK
  }
  sites["Sedes"] {
    char id PK
    char institution_id FK
    bigint district_id FK
    char territory_version_id FK
  }
  incidents["Incidentes"] {
    char id PK
    char reporter_user_id FK
    char created_by_user_id FK
    bigint category_id FK
    bigint subcategory_id FK
  }
  incident_categories["Categorías"] {
    bigint id PK
  }
  incident_subcategories["Subcategorías"] {
    bigint id PK
    bigint category_id FK
  }
  routing_rules["Reglas de enrutamiento"] {
    bigint id PK
    bigint category_id FK
    bigint subcategory_id FK
  }
  institution_assignments["Asignaciones institucionales"] {
    char id PK
    char incident_id FK
    char institution_id FK
    char site_id FK
    char operator_user_id FK
  }
  units["Unidades"] {
    char id PK
    char institution_id FK
    char site_id FK
  }
  personnel["Personal"] {
    char id PK
    char institution_id FK
    char site_id FK
  }
  unit_assignments["Asignaciones de unidades"] {
    char id PK
    char institution_assignment_id FK
    char unit_id FK
  }
  personnel_assignments["Asignaciones de personal"] {
    char id PK
    char institution_assignment_id FK
    char personnel_id FK
  }
  incident_history["Historial de incidentes"] {
    bigint id PK
    char incident_id FK
    char institution_assignment_id FK
    char actor_user_id FK
  }
  institutions ||--o{ sites : "vincula"
  users o|--o{ incidents : "reporta"
  users o|--o{ incidents : "registra"
  incident_categories ||--o{ incidents : "vincula"
  incident_subcategories o|--o{ incidents : "vincula"
  incident_categories ||--o{ incident_subcategories : "vincula"
  incident_categories ||--o{ routing_rules : "vincula"
  incident_subcategories o|--o{ routing_rules : "vincula"
  incidents ||--o{ institution_assignments : "vincula"
  institutions ||--o{ institution_assignments : "vincula"
  sites ||--o{ institution_assignments : "vincula"
  users o|--o{ institution_assignments : "vincula"
  institutions ||--o{ units : "vincula"
  sites ||--o{ units : "vincula"
  institutions ||--o{ personnel : "vincula"
  sites ||--o{ personnel : "vincula"
  institution_assignments ||--o{ unit_assignments : "vincula"
  units ||--o{ unit_assignments : "vincula"
  institution_assignments ||--o{ personnel_assignments : "vincula"
  personnel ||--o{ personnel_assignments : "vincula"
  incidents ||--o{ incident_history : "vincula"
  institution_assignments o|--o{ incident_history : "vincula"
  users o|--o{ incident_history : "vincula"
```

*Nota.* Cada participación de sede conserva avance e historial independientes. Elaboración propia.

MySQL almacena puntos y metadatos; las fotografías se guardan fuera de la base, como muestra la Figura 30. Las geometrías usan SRID 4326, según las capacidades espaciales del motor
(Oracle, s. f.). Conocer una referencia pública no concede acceso a fotografías protegidas.

**Figura 30**

*Modelo de ubicación y evidencia*

```mermaid
erDiagram
  users["Usuarios"] {
    char id PK
  }
  incidents["Incidentes"] {
    char id PK
    char reporter_user_id FK
    char created_by_user_id FK
    bigint category_id FK
    bigint subcategory_id FK
  }
  incident_locations["Ubicaciones de incidentes"] {
    char incident_id PK, FK
    bigint district_id FK
    bigint sector_id FK
    char territory_version_id FK
  }
  districts["Distritos"] {
    bigint id PK
    bigint province_id FK
  }
  sectors["Sectores"] {
    bigint id PK
    bigint district_id FK
  }
  territory_versions["Versiones territoriales"] {
    char id PK
  }
  client_requests["Solicitudes idempotentes"] {
    bigint id PK
    char incident_id FK
  }
  evidence["Evidencias"] {
    char id PK
    char incident_id FK
    char uploader_user_id FK
  }
  users o|--o{ incidents : "reporta"
  users o|--o{ incidents : "registra"
  incidents ||--o| incident_locations : "vincula"
  districts o|--o{ incident_locations : "vincula"
  sectors o|--o{ incident_locations : "vincula"
  territory_versions o|--o{ incident_locations : "vincula"
  districts ||--o{ sectors : "vincula"
  incidents ||--o{ client_requests : "vincula"
  incidents ||--o{ evidence : "vincula"
  users o|--o{ evidence : "vincula"
```

*Nota.* Los binarios de fotografías se separan de la persistencia relacional. Elaboración propia.

Directorio, alertas, notificaciones y auditoría completan la Figura 31. Las vistas son parciales y no incorporan por completo las centrales y derivaciones de la migración 016. Las
migraciones versionadas conservan el detalle físico para reconstruir el esquema.

**Figura 31**

*Modelo de información pública y auditoría*

```mermaid
erDiagram
  users["Usuarios"] {
    char id PK
  }
  institutions["Instituciones"] {
    char id PK
  }
  sites["Sedes"] {
    char id PK
    char institution_id FK
    bigint district_id FK
    char territory_version_id FK
  }
  districts["Distritos"] {
    bigint id PK
    bigint province_id FK
  }
  provinces["Provincias"] {
    bigint id PK
    bigint department_id FK
  }
  alerts["Alertas"] {
    char id PK
    char author_user_id FK
    bigint district_id FK
  }
  notifications["Notificaciones"] {
    char id PK
    char user_id FK
    char incident_id FK
    char alert_id FK
  }
  incidents["Incidentes"] {
    char id PK
    char reporter_user_id FK
    char created_by_user_id FK
    bigint category_id FK
    bigint subcategory_id FK
  }
  directory_entries["Contactos del directorio"] {
    char id PK
    char institution_id FK
    char site_id FK
    bigint district_id FK
  }
  audit_logs["Auditoría"] {
    bigint id PK
    char actor_user_id FK
    char institution_id FK
    char site_id FK
    bigint district_id FK
  }
  site_references["Referencias documentales"] {
    varchar id PK
    char reviewed_by FK
  }
  institutions ||--o{ sites : "vincula"
  districts o|--o{ sites : "vincula"
  provinces ||--o{ districts : "vincula"
  users ||--o{ alerts : "vincula"
  districts o|--o{ alerts : "vincula"
  users ||--o{ notifications : "vincula"
  incidents o|--o{ notifications : "vincula"
  alerts o|--o{ notifications : "vincula"
  institutions o|--o{ directory_entries : "vincula"
  sites o|--o{ directory_entries : "vincula"
  districts o|--o{ directory_entries : "vincula"
  users o|--o{ audit_logs : "vincula"
  institutions o|--o{ audit_logs : "vincula"
  sites o|--o{ audit_logs : "vincula"
  districts o|--o{ audit_logs : "vincula"
  users o|--o{ site_references : "vincula"
```

*Nota.* Las agrupaciones ER reproducidas no sustituyen el conjunto completo de migraciones. Elaboración propia.

La optimización del 8 de diciembre utilizó MySQL 9.7.0 local y una base aislada con 50 773 incidentes, 50 755 ubicaciones, 99 545 notificaciones, 2 673 eventos de auditoría y 861
usuarios sintéticos. Se revisaron planes y medias de veinte ejecuciones. El motor y entorno difieren de Azure y CI.

La migración 017 agregó el índice de created_at e id y la consulta geográfica redujo extracción espacial por fila utilizando el punto decodificado por mysql2. La Tabla 10 presenta
las mejoras.

**Tabla 10**

*Optimización local de consultas con volumen sintético*

| Consulta | Antes | Después | Cambio |
| --- | --- | --- | --- |
| Bandeja sin filtros | 68,3 ms | 3,4 ms | Índice de fecha e identificador y lectura limitada. |
| Mapa público de siete días | 145,2 ms | 40,8 ms | Rango de fechas y lectura del punto. |

*Nota.* Medias de veinte ejecuciones del 8 de diciembre de 2026; no son mediciones Azure. Elaboración propia.

La estrategia combina índices, límites, pool y caché. Azure conserva MySQL Flexible B1ms sin réplicas de lectura. Ampliación vertical o réplicas requieren evaluación futura.
Agregar instancias de API no equivale a escalar horizontalmente la base de datos.

## 10. Configuración de dominio y subdominio, DNS y CDN

El acceso utiliza app.gestionincidencias.cfd. Cloudflare administra resolución y proxy hacia Azure Chile Central. La consulta DNS devuelve una IP de Cloudflare, coherente con el
proxy activo, sin devolver directamente la dirección del origen para ese subdominio.

HTTPS es obligatorio en App Service. Full strict valida el certificado del origen. El CNAME mantiene el vínculo con el destino y la verificación del dominio se administra sin
reproducir sus valores. El dominio raíz histórico no se usa como dirección principal de esta entrega.

La evidencia DNS se muestra en la Figura 32. El recorrido por el proxy no significa que todas las respuestas se almacenen: HTML presenta DYNAMIC y los archivos con hash pueden
obtener HIT.

**Figura 32**

*Resolución del subdominio mediante Cloudflare*

![](evidencias/t-dns.png)

*Nota.* Captura de la comprobación DNS de app.gestionincidencias.cfd.

## 11. Implementación de caché

Las políticas separan estáticos, HTML, datos públicos reutilizables y privados. El JavaScript con hash conserva un año e immutable; HTML requiere no-cache. Las respuestas
institucionales y los incidentes individuales tienen restricciones por permisos y actualidad. La Tabla 11 resume políticas y límites de actualización.

**Tabla 11**

*Políticas de caché y actualización*

| Recurso | Política o TTL | Actualización y límite |
| --- | --- | --- |
| JS/CSS con hash | Un año; immutable | Nombre nuevo cuando cambia el contenido. |
| HTML | no-cache | Revalidación antes de reutilizar. |
| Datos institucionales privados | no-store | Sin caché compartida de información autorizada. |
| Alertas públicas | 30 s | Invalidación local y expiración externa. |
| Directorio público | 60 s | Invalidación local por cambios. |
| Catálogo y sedes públicas | 300 s | Catálogo se invalida localmente; sedes expiran. |
| Territorio cacheado | 600 s | Vencimiento. |
| Incidentes públicos individuales | no-store | Reflejar cambios y exclusiones sensibles. |

*Nota.* Permitir almacenamiento con cabeceras no demuestra caché CDN de todas las rutas. Elaboración propia.

Cache-aside ejecuta el cargador ante ausencia o vencimiento. Single-flight comparte una promesa entre consultas simultáneas de la misma clave. Se limitan entradas y no se guardan
errores como datos válidos. El flujo se representa en la Figura 33.

**Figura 33**

*Lectura con caché local y consulta compartida*

```mermaid
flowchart TD
  L["Lectura pública"] --> C{"Entrada vigente para la clave"}
  C -->|Sí| H["Respuesta con X-Cache HIT"]
  C -->|No| V["Retira entrada vencida si existe"]
  V --> P{"Consulta de la misma clave en curso"}
  P -->|Sí| E["Espera la promesa compartida"]
  E --> H
  P -->|No| M["Registra consulta en curso y contabiliza MISS"]
  M --> DB["Ejecuta cargador y consulta MySQL"]
  DB --> OK{"Consulta correcta"}
  OK -->|Sí| G["Guarda valor con vencimiento y limita entradas"]
  G --> RM["Respuesta con X-Cache MISS"]
  OK -->|No| ER["Propaga error sin guardar respuesta"]
  G --> F["Retira consulta en curso al finalizar"]
  ER --> F
  H --> CC["Cache-Control público con max-age y s-maxage"]
  RM --> CC
  CC --> CDN["CDN puede guardar según configuración y plazo"]
```

*Nota.* X-Cache identifica reutilización dentro de la API; el CDN depende de configuración propia. Elaboración propia.

La invalidación de la Figura 34 vacía caché local antes de escribir y nuevamente al terminar con estado menor a 400. No cancela consultas ya iniciadas ni sincroniza otras
instancias. Las copias externas pueden responder hasta vencer su TTL.

**Figura 34**

*Invalidación local ante escrituras*

```mermaid
flowchart TD
  R["Solicitud al router con invalidación"] --> M{"Método de lectura o consulta de opciones"}
  M -->|Sí| L["Continúa sin vaciar caché"]
  M -->|No| V["Vacía entradas locales antes de continuar"]
  V --> W["Procesa escritura y respuesta"]
  W --> F["Evento de finalización de respuesta"]
  F --> S{"Estado HTTP menor que 400"}
  S -->|Sí| V2["Vacía entradas locales otra vez"]
  S -->|No| E["Conserva el vaciado inicial"]
  V2 --> T["Otras instancias y CDN vencen por su plazo"]
  E --> T
```

*Nota.* El vaciado corresponde a la instancia procesadora; otras copias dependen del vencimiento. Elaboración propia.

La ruta /api/v1/public/alerts mostró primero X-Cache: MISS y luego HIT con TTL de 30 s. Un JavaScript con hash mostró cf-cache-status: HIT, mientras HTML mostró DYNAMIC. la Figura
29 permite distinguir las cabeceras y evitar atribuir la caché interna a Cloudflare.

**Figura 35**

*Cabeceras de caché de recursos públicos*

![](evidencias/t-headers.png)

*Nota.* Captura de Cache-Control, cf-cache-status y X-Cache.

La reutilización interna reduce consultas a MySQL y la CDN reduce transferencias estáticas desde el origen. Ampliar caché de incidentes exige probar retiro y reclasificación de
casos sensibles antes de aceptar demoras de actualización.

## 12. CI/CD

El archivo ci.yml responde a pull requests hacia main y pushes en ramas configuradas. Los jobs iniciales comprueban móvil, backend/web e integración MySQL. E2E/carga depende de
backend/web. El despliegue requiere cuatro jobs aprobados y se habilita en push, como muestra la Figura 36.

**Figura 36**

*Pipeline de integración y despliegue*

```mermaid
flowchart TD
  E["Pull request a main o push a ramas configuradas"] --> M["mobile-build: Flutter test y APK release"]
  E --> B["backend-and-web: build React, node:test, Jest, OpenAPI, Vitest y diff check"]
  E --> D["mysql-integration: MySQL 8.4, migraciones, seeds e integración"]
  B --> L["e2e-and-load: MySQL efímero, Playwright y k6 smoke"]
  M --> G{"Push y cuatro jobs aprobados"}
  B --> G
  D --> G
  L --> G
  G --> P["deploy-azure: build y paquete Linux"]
  P --> O["azure/login con OIDC; entorno azure"]
  O --> A["azure/webapps-deploy: App Service"]
  A --> S["Smoke en el origen: /api/health/database"]
  B -.-> C["Artefacto api-coverage: 14 días"]
  L -.-> R["Informes E2E y carga: 14 días"]
```

*Nota.* deploy-azure requiere mobile-build, backend-and-web, mysql-integration y e2e-and-load aprobados y un evento push. Elaboración propia.

El job mobile-build ejecuta Flutter test y compila APK. backend-and-web compila React y ejecuta node:test, Jest, contrato, Vitest y revisión de espacios. mysql-integration prepara
motor y esquema aislados. e2e-and-load ejecuta Playwright y smoke k6 con otra base efímera.

El paquete contiene API, panel, contrato, migraciones y recursos necesarios. OIDC y Entra ID permiten autenticación temporal. El job solicita lectura del repositorio y emisión de
identidad. Después de publicar comprueba salud y conexión MySQL en el origen Azure.

La ejecución #39 registró Success en 7 min 49 s, como muestra la Figura 37. Ese resultado corresponde a una ejecución concreta y no garantiza disponibilidad permanente. No se
reproducen credenciales o identificadores de nube.

**Figura 37**

*Ejecución satisfactoria de CI/CD*

![](evidencias/github-actions.png)

*Nota.* Captura de GitHub Actions; ejecución #39 con Success en 7 min 49 s.

Cobertura y reportes E2E/carga se conservan como artefactos catorce días. Migraciones y semillas requieren procedimiento explícito; ni el arranque ni el despliegue las aplican
automáticamente. La compatibilidad de aplicación y esquema necesita coordinación operativa.

## 13. Pruebas de carga con k6

La evaluación distingue smoke, carga esperada, estrés y escenario progresivo. Las consultas públicas abarcan salud, contactos, alertas, distritos y mapas; el panel consulta
bandeja, estadísticas y notificaciones autenticadas. El progresivo usa escalones de 250, 500, 1 000, 1 500 y 2 000 VUs para el recorrido de lectura ciudadana.

Los tramos de la Figura 38 permiten observar respuesta y reacción de capacidad. Usuarios virtuales no equivalen a población real ni a solicitudes exactamente simultáneas. El nombre
de un script tampoco constituye una medición de personas atendidas.

**Figura 38**

*Progresión de usuarios virtuales*

![](graficas/k6-escalones.png)

*Nota.* Gráfica del escenario progresivo utilizado para evaluar carga y autoescalado. Elaboración propia.

Azure generó 363 626 solicitudes el 12 de diciembre, con máximo 2 000 VUs, p95 de 415,6 ms y 2,45 % de errores. El escenario local registró 360 106 solicitudes sin errores. La
Tabla 12 separa esas corridas del smoke remoto posterior.

**Tabla 12**

*Comparación de escenarios de carga*

| Entorno y fecha | Escenario | VUs máximos | Solicitudes | p95 | Errores |
| --- | --- | --- | --- | --- | --- |
| Local, 8/12/2026 | Progresivo | 2 000 | 360 106 | 4,7 ms | 0 % |
| Azure, 12/12/2026 | Progresivo | 2 000 | 363 626 | 415,6 ms | 2,45 % |
| Azure, 16/12/2026 | Smoke | No desglosado | No desglosadas | No desglosado | 0 % |

*Nota.* Todos los umbrales del smoke fueron satisfactorios; no repite la carga progresiva. Elaboración propia.

La CPU llegó a 99 % a las 20:10 UTC, con 154 respuestas 5xx en ese minuto. Los aumentos se registraron a las 20:08:54 y 20:14:56 UTC. La relación de solicitudes y CPU se observa en
la Figura 39, que permite situar la saturación respecto de los eventos.

**Figura 39**

*Solicitudes y CPU durante la carga Azure*

![](graficas/solicitudes-cpu.png)

*Nota.* Gráfica de Azure Monitor del 12 de diciembre de 2026, con horarios UTC. Elaboración propia.

La segunda instancia recibió tráfico desde 20:11 y la tercera desde 20:18 UTC. Con dos instancias se observaron aproximadamente 11 000–12 800 solicitudes/min para cada una. la
Figura 40 distingue el evento de escalado de la distribución efectiva; la Tabla 13 resume los hitos.

**Figura 40**

*Distribución de solicitudes por instancia*

![](graficas/balanceo-instancias.png)

*Nota.* Gráfica del tráfico observado en Azure Monitor el 12 de diciembre de 2026. Elaboración propia.

**Tabla 13**

*Cronología de autoescalado y tráfico*

| Hora UTC | Hito | Interpretación |
| --- | --- | --- |
| 20:08:54 | Aumento de 1 a 2 instancias. | Inicio de ampliación. |
| 20:10 | CPU 99 % y 154 respuestas 5xx. | Saturación antes de capacidad efectiva adicional. |
| 20:11 | Instancia 2 recibe tráfico. | Aproximadamente 11 000–12 800 solicitudes/min en cada una. |
| 20:14:56 | Aumento de 2 a 3 instancias. | Solicitud de otra unidad de capacidad. |
| 20:18 | Instancia 3 recibe tráfico. | Balanceo incorpora nueva capacidad. |

*Nota.* Hitos del 12 de diciembre; 154 respuestas 5xx corresponden a un minuto y no al total de errores. Elaboración propia.

El 2,45 % excede el umbral de errores inferior a 1 % del escenario. No hubo aceptación integral, aunque el p95 agregado fue favorable. El smoke del 16 de diciembre mostró 0 % de
errores y todos los umbrales OK, como se documenta en la Figura 41.

**Figura 41**

*Comprobación smoke contra Azure*

![](evidencias/t-k6.png)

*Nota.* Captura del 16 de diciembre de 2026: 0 % de errores y todos los umbrales satisfactorios.

El progresivo remoto utilizó el origen Azure desde una VM de la misma región. Incluye red, pero no representa conexión móvil desde Ayacucho a través de Cloudflare. Tampoco mide
altas masivas, fotografías o despacho concurrente con el mismo número de VUs.

## 14. Código fuente y base de datos en GitHub

El monorepo reúne apps/api, apps/admin, apps/mobile, contrato, especificaciones y pruebas. Permite revisar cambios desde necesidad hasta verificación y mantener clientes y servidor
en una historia común.

Migraciones, semillas y scripts representan la base de datos versionada. Permiten reconstruir esquema sin publicar registros privados. Su presencia no certifica aplicación remota
de cada migración. la Figura 42 y la Figura 43 documentan estos artefactos.

**Figura 42**

*Código y documentación en GitHub*

![](evidencias/github-repo.png)

*Nota.* Captura del repositorio Proyecto_incidencias_400par.

**Figura 43**

*Migraciones SQL versionadas*

![](evidencias/github-migrations.png)

*Nota.* Captura de los artefactos de evolución del esquema en GitHub.

La repetición requiere versión, configuración, migraciones y semillas aplicadas. Las cuentas DEMO pertenecen a cada entorno y se crean con procedimientos controlados. El informe
conserva estructura y resultados sin publicar accesos privados.

# Resultados

Se obtuvo evidencia funcional, de rendimiento y publicación, organizada por fecha y entorno. Las suites no se suman como casos funcionales únicos: sus unidades y alcances pueden
solaparse. La Tabla 14 sintetiza la campaña final y mantiene explícitas las omisiones de integración.

**Tabla 14**

*Síntesis cuantitativa de pruebas finales*

| Indicador | Resultado del 16/12/2026 | Alcance |
| --- | --- | --- |
| Jest | 66 aprobadas | Funciones seleccionadas de API. |
| Cobertura Jest | 63,04 % de sentencias | Alcance instrumentado. |
| node:test | 132 totales; 98 aprobadas; 0 fallidas; 34 omitidas | Integración omitida localmente y ejecutada en CI. |
| Vitest | 108 aprobadas en 18 archivos | Panel y componentes. |
| Flutter | 59 aprobadas | Lógica y widgets. |
| Playwright | 11 aprobadas | Escenarios de navegador y HTTP. |
| k6 smoke Azure | 0 % de errores; umbrales OK | Comprobación remota corta. |

*Nota.* La cobertura de sentencias no expresa cobertura global de requisitos. Elaboración propia.

La Tabla 15 reúne carga e incorporación de capacidad. Escalado habilitado no implica ausencia de saturación: eventos, tráfico y errores deben interpretarse conjuntamente.

**Tabla 15**

*Síntesis de carga progresiva y escalado*

| Indicador | Local | Azure, 12/12/2026 |
| --- | --- | --- |
| VUs máximos | 2 000 | 2 000 |
| Solicitudes | 360 106 | 363 626 |
| Errores | 0 % | 2,45 % |
| p95 | 4,7 ms | 415,6 ms |
| Instancias de API | Entorno local | De 1 a 3. |
| Aumentos | No aplica | 20:08:54 y 20:14:56 UTC. |
| CPU destacada | No desglosada | 99 % a las 20:10 UTC. |
| Respuestas 5xx destacadas | No aplica | 154 a las 20:10 UTC. |
| Tráfico adicional | No aplica | Instancia 2: 20:11; instancia 3: 20:18 UTC. |

*Nota.* El escenario es principalmente de lectura pública, sin equivalencia demostrada de carga transaccional. Elaboración propia.

La Tabla 16 distingue reutilización interna de API y almacenamiento CDN. Un HIT de alertas no se atribuye a Cloudflare cuando la evidencia corresponde a memoria del backend.

**Tabla 16**

*Síntesis de caché y acceso público*

| Recurso | Evidencia | Resultado |
| --- | --- | --- |
| JavaScript con hash | Cache-Control: un año e immutable | Política prolongada de contenido versionado. |
| JavaScript con hash | cf-cache-status: HIT | Reutilización observada en CDN. |
| HTML | no-cache y DYNAMIC | Revalidación y ausencia de HIT del CDN. |
| /api/v1/public/alerts | X-Cache: MISS y luego HIT | Caché interna con TTL de 30 s. |
| Subdominio app | IP de Cloudflare | Proxy delante del origen Azure. |

*Nota.* Los hallazgos se limitan a recursos comprobados. Elaboración propia.

La Tabla 17 sintetiza configuración actualizada y publicación. La evidencia Azure de la Figura 44 complementa las gráficas de comportamiento. Configurar servicios no prueba
recuperación frente a pérdida de instancias o de la base.

**Tabla 17**

*Síntesis de despliegue y automatización*

| Componente | Configuración o resultado |
| --- | --- |
| Origen | Azure Chile Central. |
| Plan | S1 Standard, autoescalado habilitado, mínimo 1 y máximo 3. |
| Aumento | +1 si CPU > 40 % durante 5 min. |
| Reducción | −1 si CPU < 25 % durante 10 min. |
| Afinidad | ARR activa. |
| Transporte | HTTPS obligatorio y validación estricta de origen. |
| Persistencia | MySQL Flexible B1ms con TLS, sin réplicas de lectura. |
| Identidad | OIDC de GitHub Actions y Entra ID. |
| Ejecución | #39, Success, 7 min 49 s. |
| Migraciones | Aplicación explícita fuera del arranque y deploy automático. |

*Nota.* S1 actualizado prevalece sobre antecedentes de retorno a B1. Elaboración propia.

**Figura 44**

*Evidencia de configuración Azure*

![](evidencias/t-azure.png)

*Nota.* Captura de comprobaciones de infraestructura; la configuración actualizada se sintetiza en la Tabla 17.

El análisis local mostró reducción de tiempos de bandeja y mapa tras optimización. Identifica trabajo evitable en consultas y coordenadas sin establecer igual aceleración en Azure.
La síntesis permite valorar funcionalidad, capacidad y límites sin reducir el producto a una única métrica.

# Discusión

La separación entre cliente ciudadano, panel y API organiza responsabilidades y trazabilidad. El monolito modular integró reporte y asignación mediante transacciones locales. Esta
decisión es coherente con evaluar restricciones y atributos de calidad (Bass et al., 2021), sin asumir microservicios como condición previa de escalabilidad (Newman, 2021).

La separación sigue siendo parcial. Lógica pura e inyección aportan puntos de prueba, pero SQL en servicios mantiene acoplamiento. Conviene extraer fronteras de persistencia donde
el costo de cambio lo justifique, manteniendo evolución proporcional a complejidad (Martin, 2017).

El p95 de 415,6 ms coexistió con 2,45 % de errores. Un percentil agregado no basta para declarar aceptación. CPU y 5xx situaron saturación antes de recibir capacidad adicional. El
autoescalado reaccionó, pero las ventanas de observación y arranque dejaron un intervalo vulnerable (Microsoft, s. f.-c).

El smoke posterior confirma funcionamiento bajo su perfil; no corrige retrospectivamente el resultado progresivo. Cada escenario conserva conclusiones propias (Grafana Labs, s.
f.). Repetir carga mayor tras ajustar capacidad inicial permitiría evaluar reducción de errores.

La comparación local-remota debe considerar red, motor, volumen y caché. La ejecución desde la misma región no representa una conexión móvil desde Ayacucho. Tampoco anticipa altas,
fotos y reservas concurrentes. La evaluación debe atender cargas y dependencias concretas (Kleppmann, 2017).

La base permanece sin réplicas. Índices y caché reducen trabajo, pero no eliminan persistencia central. Agregar API incrementa conexiones y puede trasladar el cuello de botella. Un
servicio gestionado no equivale a recuperación o continuidad probadas (Microsoft, s. f.-b; Kleppmann, 2017).

Las políticas equilibran reutilización y actualidad. Hash permite caché larga; HTML exige revalidación y los privados requieren restricciones, según la semántica HTTP (Fielding et
al., 2022). Un HIT observado no se generaliza a toda la API (Cloudflare, s. f.).

La invalidación local no coordina otras instancias, que pueden responder hasta vencer TTL. Ampliar caché exige probar reclasificación y retiro de sensibles, además de ausencia de
filtraciones entre ámbitos (OWASP Foundation, 2021).

Las 34 omisiones locales no son fallos ni aprobaciones. CI ejecuta integración MySQL. La cobertura de 63,04 % expresa sentencias ejercitadas, no verificación exhaustiva de reglas.
Combinar pruebas pequeñas, integración y navegador aporta evidencia complementaria (Cohn, 2009; Sommerville, 2016).

Playwright crea el reporte inicial por HTTP. No sustituye el recorrido físico completo con GPS, cámara, red intermitente y retorno visual, ni demuestra recepción FCM. Debe
diferenciarse la capacidad de la herramienta del alcance de escenarios implementados (Microsoft, s. f.-d).

OIDC limita credenciales permanentes y vincula autorización con el workflow. El éxito #39 evidencia automatización, mientras las migraciones siguen fuera del deploy (GitHub, s. f.;
Microsoft, s. f.-e). Un entorno intermedio y migraciones controladas fortalecerían la transición entre versiones (Humble y Farley, 2010).

Los datos DEMO limitan validez externa. No se acreditan acuerdos, disponibilidad real de unidades o reducción de tiempos. Validar contactos es distinto de autorizar recursos
despachables. Sin línea base operativa y estudio institucional, las conclusiones permanecen en el ámbito técnico y los escenarios evaluados.

# Conclusiones

La plataforma desarrollada responde a la necesidad social de contar con un canal común entre la ciudadanía y las instituciones de respuesta de Ayacucho. Las conclusiones se presentan según cada objetivo específico.

1. **Reporte ciudadano.** El ciudadano puede reportar desde su celular sin crear una cuenta, marcando el lugar con el GPS y corrigiéndolo en el mapa, y recibe una referencia de su reporte. Si no hay señal, el reporte se guarda y se reenvía sin duplicarse. Con ello se reduce la principal barrera para avisar: la dificultad de explicar dónde ocurre el hecho.

2. **Derivación y coordinación institucional.** Cada reporte llega automáticamente a las instituciones que deben atenderlo según su tipo y la zona; por ejemplo, un accidente de tránsito llega a la Policía y al SAMU, pero no a los Bomberos, lo que se comprobó con pruebas de extremo a extremo. Cada institución trabaja solo con los casos de su competencia y avanza su propia atención.

3. **Seguimiento y transparencia.** Cada caso muestra su estado, desde Reportado hasta Cerrado, y el sistema registra quién realizó cada acción y cuándo. El ciudadano puede consultar el estado público de los reportes sin que se expongan datos personales ni casos sensibles.

4. **Confiabilidad y disponibilidad.** Las pruebas automáticas (66 Jest, 98 node:test sin fallos, 108 Vitest, 59 Flutter y 11 End to End) se ejecutan en cada cambio antes de publicar. En la prueba de carga con 2 000 usuarios simultáneos, el sistema publicado en Azure atendió 363 626 solicitudes con un tiempo de respuesta p95 de 415,6 ms y aumentó solo de una a tres instancias. Se registró un 2,45 % de errores mientras se incorporaban las nuevas instancias, por lo que conviene contar con mayor capacidad inicial ante picos de demanda.

En conjunto, el piloto demuestra que es viable un registro común de incidencias para Ayacucho. Su uso real requiere acuerdos con las instituciones y la validación de sus datos, que en este trabajo son de demostración.

# Recomendaciones

Se recomienda repetir la carga progresiva tras evaluar capacidad inicial mayor o reglas que anticipen crecimiento. Deben conservarse errores, percentiles por operación, CPU y
recepción de tráfico. También corresponde probar pérdida de instancia antes de afirmar continuidad.

Conviene medir altas, fotos, verificación, reservas y avance concurrente con datos sintéticos y entorno aislado. Se debe repetir el análisis volumétrico en MySQL Flexible y revisar
la suma de pools al escalar API, incluyendo red y conexiones administrativas.

La evolución de persistencia debe responder a mediciones: crecimiento de notificaciones y auditoría, capacidad vertical, réplicas o agregación espacial. Una caché nueva de
incidentes exige comprobar retiro y reclasificación de sensibles antes de aceptar retrasos.

Es necesario actualizar specs históricas e incorporar escenarios de consistencia de caché entre instancias. Puertos y repositorios deben priorizar funciones que mezclan negocio,
HTTP y SQL, para mejorar mantenibilidad con complejidad proporcional.

Se propone un entorno previo a publicación y migraciones compatibles con la versión desplegada. Debe ejecutarse y documentarse restauración de respaldos: CI satisfactorio y
servicios gestionados no sustituyen recuperación probada.

Antes de usar información real, corresponde validar sedes, cobertura, contactos y responsabilidades con cada entidad, completar el recorrido físico Android–API–MySQL–panel–Android
y evaluar accesibilidad con usuarios. Tiendas, iOS e integración oficial requieren alcance propio.

# Referencias

Bass, L., Clements, P., y Kazman, R. (2021). *Software architecture in practice* (4.ª ed.). Addison-Wesley.

Brown, S. (s. f.). *The C4 model for visualising software architecture*. https://c4model.com

Cloudflare. (s. f.). *Cache (CDN) documentation*. https://developers.cloudflare.com/cache/

Cohn, M. (2009). *Succeeding with agile: Software development using Scrum*. Addison-Wesley.

Fielding, R. T. (2000). *Architectural styles and the design of network-based software architectures* [Tesis doctoral, University of California, Irvine]. https://ics.uci.edu/~fielding/pubs/dissertation/top.htm

Fielding, R., Nottingham, M., y Reschke, J. (Eds.). (2022). *HTTP caching* (RFC 9111). Internet Engineering Task Force. https://doi.org/10.17487/RFC9111

GitHub. (s. f.). *About security hardening with OpenID Connect*. https://docs.github.com/en/actions/security-for-github-actions/security-hardening-your-deployments/about-security-hardening-with-openid-connect

Grafana Labs. (s. f.). *Grafana k6 documentation*. https://grafana.com/docs/k6/latest/

Humble, J., y Farley, D. (2010). *Continuous delivery: Reliable software releases through build, test, and deployment automation*. Addison-Wesley.

ISO/IEC/IEEE. (2018). *Systems and software engineering — Life cycle processes — Requirements engineering* (ISO/IEC/IEEE 29148:2018). https://www.iso.org/standard/72089.html

Jones, M., Bradley, J., y Sakimura, N. (2015). *JSON Web Token (JWT)* (RFC 7519). Internet Engineering Task Force. https://doi.org/10.17487/RFC7519

Kleppmann, M. (2017). *Designing data-intensive applications*. O'Reilly Media.

Martin, R. C. (2017). *Clean architecture: A craftsman's guide to software structure and design*. Prentice Hall.

Microsoft. (s. f.-a). *Azure App Service overview*. Microsoft Learn. https://learn.microsoft.com/azure/app-service/overview

Microsoft. (s. f.-b). *Azure Database for MySQL – Flexible Server*. Microsoft Learn. https://learn.microsoft.com/azure/mysql/flexible-server/overview

Microsoft. (s. f.-c). *Get started with autoscale in Azure*. Microsoft Learn. https://learn.microsoft.com/azure/azure-monitor/autoscale/autoscale-get-started

Microsoft. (s. f.-d). *Playwright documentation*. https://playwright.dev/docs/intro

Microsoft. (s. f.-e). *Workload identity federation*. Microsoft Learn. https://learn.microsoft.com/entra/workload-id/workload-identity-federation

Municipalidad Provincial de Huamanga. (s. f.). *Contacto y números de emergencia*. Plataforma digital única del Estado peruano. https://www.gob.pe/institucion/munihuamanga/contacto-y-numeros-de-emergencias

Newman, S. (2021). *Building microservices: Designing fine-grained systems* (2.ª ed.). O'Reilly Media.

OpenAPI Initiative. (2020). *OpenAPI Specification v3.0.3*. https://spec.openapis.org/oas/v3.0.3

Oracle. (s. f.). *MySQL 8.0 reference manual: Spatial data types*. https://dev.mysql.com/doc/refman/8.0/en/spatial-types.html

OWASP Foundation. (2021). *OWASP Top 10:2021*. https://owasp.org/Top10/

Policía Nacional del Perú. (s. f.). *Contacto y números de emergencias*. Plataforma digital única del Estado peruano. https://www.gob.pe/institucion/pnp/contacto-y-numeros-de-emergencias

Sommerville, I. (2016). *Software engineering* (10.ª ed.). Pearson.

Wiggins, A. (s. f.). *The twelve-factor app*. https://12factor.net

# Anexos

## Anexo A. Enlaces del sistema

La Tabla 18 permite localizar interfaces y artefactos de entrega. Los enlaces identifican el sistema documentado; su disponibilidad depende de la operación del servicio remoto.

**Tabla 18**

*Enlaces y ubicaciones del proyecto*

| Recurso | Dirección o ubicación |
| --- | --- |
| Panel | https://app.gestionincidencias.cfd |
| Acceso | https://app.gestionincidencias.cfd/login |
| Swagger | https://app.gestionincidencias.cfd/api/docs/ |
| Salud de base | https://app.gestionincidencias.cfd/api/health/database |
| Repositorio | https://github.com/Lucas-2389/Proyecto_incidencias_400par |
| Contrato | packages/contracts/openapi.yaml |
| Especificaciones | openspec/specs/ y openspec/changes/ |
| Pipeline | .github/workflows/ci.yml |
| Carga | tests/load/README.md |

*Nota.* Las rutas sin dominio son ubicaciones del repositorio. Elaboración propia.

## Anexo B. Cuentas de demostración (sin contraseñas)

La Tabla 19 reúne ejemplos documentados. Su habilitación depende de las semillas y del entorno. Las cuentas @demo.invalid no representan identidades o autorizaciones
institucionales reales.

**Tabla 19**

*Cuentas DEMO y finalidad*

| Cuenta | Perfil y uso |
| --- | --- |
| superadmin@demo.invalid | Configuración, supervisión y auditoría. |
| admin-municipalidad@demo.invalid | Administración municipal. |
| admin-pnp@demo.invalid | Administración PNP. |
| admin-samu@demo.invalid | Administración SAMU. |
| admin-bomberos@demo.invalid | Administración Bomberos. |
| operator-municipalidad@demo.invalid | Operación municipal autorizada. |
| operator-pnp@demo.invalid | Operación PNP autorizada. |
| operator-samu@demo.invalid | Operación SAMU autorizada. |
| operator-bomberos@demo.invalid | Operación Bomberos autorizada. |

*Nota.* El ciudadano no requiere cuenta. No se incluyen contraseñas. Elaboración propia.

## Anexo C. Evidencias de ejecución

Las capturas del desarrollo y Resultados se complementan con la Figura 45. Permite revisar escenarios y salidas sin equiparar reporte de navegador y validación física de Android.

**Figura 45**

*Reporte de escenarios Playwright*

![](evidencias/playwright-report.png)

*Nota.* Captura del reporte E2E de la campaña del 16 de diciembre de 2026.

La definición de la Figura 46 complementa la ejecución CI/CD y permite revisar controles y dependencias. Las condiciones descritas se contrastaron con el archivo versionado ci.yml.

**Figura 46**

*Definición del workflow CI/CD*

![](evidencias/github-ci-yml.png)

*Nota.* Captura de .github/workflows/ci.yml en GitHub.

Cada evidencia debe interpretarse con fecha y entorno. Una captura no garantiza igual resultado en otra versión. La repetición requiere registrar revisión, configuración, comando,
resultado, omisiones y diferencias frente a lo esperado, sin publicar credenciales o datos personales.

## Anexo D. Contactos oficiales de emergencia utilizados

El directorio emplea referencias oficiales consultadas el 2 de diciembre de 2026. La Tabla 20 presenta contactos nacionales y locales relacionados con el ámbito del piloto,
conservando su procedencia sin atribuir disponibilidad institucional a la plataforma.

**Tabla 20**

*Contactos oficiales utilizados como referencia*

| Servicio | Número | Procedencia documental y ámbito |
| --- | --- | --- |
| Policía Nacional del Perú | 105 | Nacional; página oficial de PNP. |
| Bomberos | 116 | Nacional; páginas oficiales PNP y Municipalidad de Huamanga. |
| SAMU | 106 | Nacional; Municipalidad de Huamanga. |
| SAMU Ayacucho | 066490530 | Local; Municipalidad de Huamanga. |
| Bomberos Ayacucho | 066 315827 | Local; Municipalidad de Huamanga. |
| Policía de Carreteras | 110 | Nacional; PNP. |
| Defensa Civil | 115 | Nacional; PNP. |

*Nota.* Transcripción del registro interno de consulta del 2 de diciembre de 2026, basado en las páginas oficiales PNP y Municipalidad Provincial de Huamanga. Elaboración propia.

La carga local documentada reúne 27 contactos nacionales y metropolitanos de Ayacucho, Carmen Alto, San Juan Bautista, Jesús Nazareno y Andrés Avelino Cáceres Dorregaray. Los
contactos locales de Serenazgo y otras dependencias se conservan en el directorio y requieren revisión antes de uso operativo. Android dispone de respaldo nacional cuando falla la
API y no hay lista guardada.

Validar teléfonos y denominaciones no certifica coordenadas, coberturas o asignaciones. Persisten referencias pendientes de ubicación y datos por confirmar. Antes de convertirlas
en recursos operativos deben verificarse con cada entidad. Las fuentes institucionales de consulta son la Municipalidad Provincial de Huamanga (s. f.) y la Policía Nacional del
Perú (s. f.).
