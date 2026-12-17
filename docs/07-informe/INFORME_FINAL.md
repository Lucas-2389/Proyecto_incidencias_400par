# Plataforma de gestión de incidencias Ayacucho

**Universidad Nacional de San Cristóbal de Huamanga**
Facultad de Ingeniería de Minas, Geología y Civil
Escuela Profesional de Ingeniería de Sistemas

- **Asignatura:** IS488 Arquitectura de Software
- **Docente:** ZAPATA CASAVERDE, Richard
- **Estudiante:** MARTÍNEZ LEÓN, Jhon Kenedi (código 27220503)
- **Lugar y año:** Ayacucho, Perú, 2026

## Resumen

El proyecto desarrolla un piloto académico para registrar y gestionar incidencias en Ayacucho. La ciudadanía reporta desde Android sin iniciar sesión, incorpora una ubicación corregible y puede adjuntar fotografías. El personal institucional utiliza un panel web para verificar, priorizar, asignar y seguir la atención dentro de su ámbito. La solución emplea Flutter, React, una API Node.js/Express y MySQL, con arquitectura cliente-servidor en tres capas y backend monolítico modular. OpenSpec organiza requisitos, escenarios, decisiones y tareas; OpenAPI define el contrato HTTP. La verificación documentada combina pruebas unitarias, integración, navegador y carga. La prueba local progresiva alcanzó 2 000 usuarios virtuales y 360 106 solicitudes sin errores. En Azure se registraron 363 626 solicitudes, p95 de 415,6 ms y 2,45 % de errores; el autoescalado pasó de una a tres instancias. Estos resultados corresponden principalmente a consultas públicas y no acreditan atención institucional real ni cumplimiento de todos los umbrales. El sistema está publicado en https://app.gestionincidencias.cfd con Cloudflare como DNS y CDN, y cada cambio aprobado por la integración continua se despliega en Azure mediante GitHub Actions con identidad federada (OIDC).

## 1. Introducción

La Plataforma de gestión de incidencias Ayacucho integra recepción ciudadana y gestión institucional en un piloto académico. Su propósito es demostrar un flujo trazable desde el registro de un reporte hasta el cierre de sus asignaciones. La solución contempla Municipalidad/Serenazgo, Policía Nacional del Perú, Bomberos y SAMU como ámbitos institucionales. No acredita convenios, integración automática ni autorización de estas entidades. El monorepo contiene la API en `apps/api`, el panel en `apps/admin` y la aplicación Android en `apps/mobile`. El contrato está en `packages/contracts/openapi.yaml`. Las especificaciones se organizan en `openspec/` y las pruebas de sistema en `tests/e2e` y `tests/load`.

Este informe consolida las fuentes internas hasta la evidencia del 12 de diciembre de 2026. No constituye una nueva ejecución de pruebas ni una comprobación actual de disponibilidad remota. Las cifras mantienen su fecha, entorno y alcance. Las diferencias entre documentos se resuelven dando prioridad al registro específico y fechado de cada comprobación. El SRS y parte del SDD conservan advertencias anteriores a las pruebas en Azure. La guía de operación de Azure y el resumen k6 del 12 de diciembre documentan una etapa posterior. Su incorporación no convierte los objetivos restantes del SRS en resultados medidos.

Fuentes: [SRS](../01-requisitos/SRS.md), [SDD](../02-diseno/SDD.md), [evaluaciones](../04-pruebas/EVALUACIONES.md) y [operación Azure](../05-despliegue/OPERACION_AZURE.md).

## 2. Identificación del problema y justificación

La recepción de una emergencia necesita información sobre qué ocurrió, dónde ocurrió y qué institución puede intervenir. Una descripción incompleta o una ubicación ambigua dificulta clasificar y canalizar el aviso. La participación de varias instituciones exige conservar responsables, recursos y cambios de estado. El proyecto aborda esas necesidades mediante un registro común y una gestión por ámbito. El contexto de Ayacucho se representa con categorías de desastres, emergencias médicas, incendios, tránsito, seguridad y violencia. Estas categorías proceden del SRS; no son una estadística de ocurrencia regional. Las fuentes no ofrecen una línea base de tiempos reales de atención ni una cuantificación de pérdidas por falta de coordinación. Por ello, no se atribuye al proyecto una reducción porcentual de daños o tiempos operativos.

La ubicación se obtiene por GPS o selección manual y puede corregirse en el mapa. Esta decisión reconoce que la posición del teléfono puede ser distinta del lugar del incidente. El reporte sin cuenta reduce los pasos de entrada. Su recepción conserva carácter preliminar y no equivale a denuncia formal ni confirma despacho. La conectividad puede interrumpir un envío. La cola local y la idempotencia permiten conservarlo y reintentarlo sin generar una segunda alta. Los contactos nacionales de respaldo mantienen una alternativa de consulta cuando la API no responde. Estas capacidades no convierten la aplicación en un canal oficial de emergencias.

La justificación académica comprende arquitectura modular, seguridad por ámbito, persistencia geográfica y trazabilidad verificable. La justificación técnica comprende comparar resultados locales con una infraestructura publicada y observar sus límites de escalado. La cartografía regional y las referencias documentales facilitan consulta, pero no amplían jurisdicciones ni certifican disponibilidad institucional. Fuente: [SRS, alcance y reglas](../01-requisitos/SRS.md).

## 3. Objetivos

### 3.1 Objetivo general

Desarrollar y evaluar un piloto de plataforma para registrar incidencias ciudadanas y gestionar su atención institucional en Ayacucho, con ubicación, autorización por ámbito y trazabilidad.

### 3.2 Objetivos específicos

- Permitir el reporte Android sin cuenta, con categoría, descripción, ubicación corregible y foto opcional.
- Conservar solicitudes pendientes y evitar duplicación durante los reintentos.
- Proporcionar un panel autenticado para verificación, prioridad, asignación y seguimiento por sede.
- Separar información pública aproximada de ubicación, contacto y evidencias privadas.
- Organizar el backend por dominios y mantener un contrato HTTP compartido por ambos clientes.
- Relacionar requisitos y escenarios OpenSpec con código, migraciones y pruebas.
- Evaluar consultas, índices y caché mediante evidencia local y pruebas de carga identificadas.
- Documentar el despliegue Azure, el CDN y las dependencias del pipeline de CI/CD.

Los objetivos describen el alcance del trabajo; su cumplimiento se examina con límites en las secciones 11 a 16.

## 4. Requerimientos

### 4.1 Actores y límites de acceso

Tabla 1. Actores del piloto.

| Actor | Interfaz o función | Ámbito |
| --- | --- | --- |
| Ciudadano invitado | Android: reportar, mapa, contactos y alertas | Sin sesión; sin lectura privada institucional |
| Operador | Panel: llamadas, verificación, asignación y estados | Institución, sede y jurisdicción autorizadas |
| Administrador institucional | Panel: operación, sedes, cuentas y recursos | Institución y membresías autorizadas |
| Superadministrador | Configuración global, supervisión y auditoría | No se le atribuye escritura operativa de atención |
| Responsable técnico | Configuración, publicación, registros y respaldos | Responsabilidad técnica descrita en el SRS |

La matriz base de CONVENCIONES conserva permisos históricos más amplios para supervisión. Las especificaciones funcionales y la revisión de arquitectura restringen las mutaciones operativas del superadministrador. El informe adopta esa distinción y no confunde consulta global con autorización para despachar.

### 4.2 Requisitos funcionales resumidos

Los identificadores proceden del SRS y se conservan para trazabilidad. La agrupación siguiente no afirma entrega completa de los 45 requisitos.

Tabla 2. Requisitos funcionales y lectura de alcance.

| IDs del SRS | Necesidad | Evidencia o límite |
| --- | --- | --- |
| RF-02, RF-05–RF-10 | Reporte invitado, clasificación, GPS, mapa, foto, descripción y offline | Reporte, pendientes y pruebas API/Flutter |
| RF-03, RF-04, RF-24 | Acceso y cuentas institucionales | JWT, recuperación y gestión; panel autenticado |
| RF-11, RF-12 | Registro telefónico y enlace temporal | Registro telefónico; enlace temporal no acreditado como entrega |
| RF-13–RF-17 | Territorio, reglas, derivación, atención múltiple y bandeja | Coberturas, sugerencias, asignaciones y controles de ámbito |
| RF-18–RF-20, RF-30, RF-31 | Verificación, prioridad, estados, historial y duplicados | Ciclo operativo; sin historial privado móvil vigente |
| RF-21–RF-23, RF-25–RF-29 | Instituciones, sedes, cobertura, unidades y personal | Gestión administrativa y reserva transaccional |
| RF-32–RF-35 | Mapas, filtros y privacidad | Mapa operativo y proyección pública aproximada |
| RF-36–RF-39 | Directorio, llamadas, alertas y avisos | Consultas públicas; FCM condicionado a configuración |
| RF-40–RF-43 | Auditoría, catálogos, evidencias y estadísticas | Módulos y pruebas en especificaciones funcionales |
| RF-01, RF-44, RF-45 | Registro previo, exportación y expansión territorial | RF-01 fuera de navegación; exportación y operación nacional no acreditadas |

### 4.3 Requisitos no funcionales

Los umbrales del SRS son objetivos de aceptación. Las pruebas k6 tienen umbrales propios y sus resultados requieren una lectura por escenario.

Tabla 3. Requisitos no funcionales resumidos.

| IDs | Criterio | Comprobación o límite |
| --- | --- | --- |
| RNF-01, RNF-02, RNF-04 | Múltiples instancias, concurrencia y continuidad | Azure documenta 1–3 instancias y 2 000 VUs; no prueba 5 000 VUs ni alta disponibilidad completa |
| RNF-03 | Objetivo p95 < 2 s en transacciones críticas | La lectura pública no acredita escritura transaccional a escala |
| RNF-05–RNF-08 | TLS, RBAC, hash seguro y minimización | HTTPS, bcrypt, JWT y separación pública/privada |
| RNF-09, RNF-14 | Auditoría y observabilidad | Historial, correlationId y registros seguros |
| RNF-10, RNF-11 | Desconexión e idempotencia | Pendientes Flutter y client_requests en MySQL |
| RNF-12, RNF-20 | Integridad geográfica y fotos externas | SRID 4326 y metadatos separados del binario |
| RNF-13, RNF-19 | Mantenibilidad y portabilidad | Monolito modular y Docker de desarrollo/pruebas |
| RNF-15 | Respaldo y restauración probada | Sin evidencia de restauración productiva validada |
| RNF-16–RNF-18 | Caché segura, usabilidad y Android | Privados no-store; interfaz adaptable; iOS futuro |

### 4.4 Reglas de negocio

La verificación del contenido y el avance de atención son dimensiones distintas. Una decisión sobre falsedad o duplicación no añade un estado nuevo al ciclo operativo.

Tabla 4. Reglas de negocio resumidas.

| IDs | Regla | Consecuencia de diseño |
| --- | --- | --- |
| RN-01, RN-02 | Reporte preliminar e invitado no verificado | La referencia confirma recepción, sin denuncia ni atención real |
| RN-03 | Punto corregible | El lugar puede ser distinto del GPS del teléfono |
| RN-04–RN-06 | Múltiples instituciones, cobertura y excepción | Asignaciones por sede y circuito separado de derivación |
| RN-07–RN-09 | Autorización y disponibilidad | Permisos, bloqueos y rollback ante conflicto |
| RN-10–RN-12 | Privacidad de sensibles, personas y fotos | Aproximación pública y exclusión de sensibles |
| RN-13, RN-17 | Auditoría y significado de tiempos | Cierre sin borrar historial; métricas por hitos |
| RN-14–RN-16, RN-18 | Directorio, reglas, reintentos y alertas | Respaldo nacional, clave persistente y vigencia territorial |

Fuentes: [SRS](../01-requisitos/SRS.md), [convenciones](../03-implementacion/CONVENCIONES.md) y [especificaciones funcionales](../03-implementacion/ESPECIFICACIONES_FUNCIONALES.md).

## 5. Análisis y diseño

### 5.1 Casos de uso por actor

La ciudadanía registra reportes y consulta información pública. Los operadores atienden dentro de su ámbito; la administración gestiona organización y recursos. La supervisión configura y audita sin sustituir al personal operativo. La figura siguiente reproduce la vista del SDD y contiene el caso histórico de reportes propios con sesión. Ese nodo se conserva por fidelidad documental; no representa la navegación vigente definida por el SRS.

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

Figura 1. C1: contexto funcional y casos por actor del SDD.

Las flechas relacionan actores y tareas; el seguimiento ciudadano autenticado es un antecedente histórico. Fuente: [SDD](../02-diseno/SDD.md).

### 5.2 Secuencia de reporte y fotografía

La API confirma primero el incidente y después procesa la fotografía opcional. Un fallo de foto no elimina la referencia confirmada. Una clave repetida con contenido idéntico recupera el comprobante; con otro contenido produce 409. La secuencia del SDD muestra Cloudinary como proveedor del perfil anterior. En Azure, la guía operativa configura el adaptador local sobre `/home/evidence` compartido.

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

Figura 2. Registro idempotente y carga posterior de evidencia.

La transacción agrupa incidente, ubicación, historial y clave; el permiso invitado solo habilita subida. Fuente: [SDD](../02-diseno/SDD.md). El permiso de evidencia invitado vence a las 24 horas desde la creación y no permite leer fotos. El reintento idempotente no renueva ese plazo. La API admite JPEG, PNG y WebP, hasta 5 MB por archivo y tres fotos por reporte según el SDD. La validación comprueba contenido y elimina metadatos originales.

### 5.3 Secuencia de verificación y despacho

El servidor comprueba identidad y ámbito antes de devolver detalle o aceptar cambios. Las sugerencias combinan categoría, subtipo, cobertura y elegibilidad institucional. La reserva de recursos debe confirmarse dentro de una transacción. Un conflicto revierte la operación y se informa al panel.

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

Figura 3. Verificación, sugerencias y asignación institucional.

El flujo distingue lectura autorizada, cobertura y reserva transaccional. Fuente: [SDD](../02-diseno/SDD.md). Verificación, triaje y asignación son acciones separadas. Las especificaciones funcionales permiten asignar sin unidades ni personal y con operador pendiente. Esto precisa la redacción del SDD que presenta sede y operador como selección del flujo habitual. No se exige verificación verified ni triaje completo como condición universal de asignación.

### 5.4 Estados del incidente y de la asignación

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

Figura 4. Máquina de estados del incidente.

El global resume la etapa menos avanzada; incorporar otra sede puede devolverlo a Asignado antes de resolverse. Fuente: [SDD](../02-diseno/SDD.md).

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

Figura 5. Máquina de estados de una asignación.

Cada sede avanza un hito; resolver inicia retorno y cerrar libera recursos. Fuente: [SDD](../02-diseno/SDD.md). La API rechaza saltos o repeticiones con 409. Las asignaciones de sedes distintas conservan avances independientes. Un incidente resuelto o cerrado no admite nuevas asignaciones. La lectura parcial de un usuario no debe confundirse con todas las participaciones del incidente.

Fuente: [SDD, secciones 4.4–4.7](../02-diseno/SDD.md) y [especificaciones funcionales](../03-implementacion/ESPECIFICACIONES_FUNCIONALES.md).

## 6. Arquitectura

### 6.1 Estilo arquitectónico

Se utiliza cliente-servidor en tres capas: presentación, aplicación/negocio y datos. React y Flutter consumen HTTP; la API Express es la única que se conecta a MySQL. Las capas no equivalen a tres servidores físicos. El mismo servicio Node sirve la API y el panel compilado.

El backend es un monolito modular por dominios. Comparte proceso, pool y base, con carpetas de autenticación, incidentes, despacho y otros ámbitos. Android se distribuye por separado y comparte el contrato de la API. Se descartaron microservicios para mantener un despliegue abordable en el alcance académico. Separarlos exigiría coordinar servicios, comunicación remota y consistencia de operaciones hoy transaccionales. No hay evidencia de dominios desplegados como servicios independientes. La modularidad permite evolución sin asumir desde ahora ese costo operativo.

### 6.2 Patrón arquitectónico

La API aplica capas por dominio inspiradas parcialmente en Clean Architecture. Los routers realizan control HTTP y parte de la autorización. `validateReport`, `createReport`, `verifyIncident` y `advanceIncident` concentran operaciones de aplicación. `aggregateStatus` y `routingAssessment` ejemplifican lógica separada de Express y MySQL.

La separación es incompleta. Algunos routers consultan SQL directamente y createReport mezcla negocio, persistencia y territorio. `db/transaction.js` conoce HttpError y no hay repositorios uniformes por dominio. La inyección del pool facilita pruebas, pero mantiene dependencia de SQL concreto. No se declara Clean Architecture estricta ni MVC uniforme. El panel se aproxima a contenedor/presentación con hooks. Las páginas coordinan acciones y los componentes representan bloques reutilizables. Algunos componentes, como el formulario de triaje, también guardan por API. Flutter separa pantallas, servicios y widgets, con una abstracción específica de pendientes. No implementa entidades, casos de uso y repositorios completos en toda la app.

### 6.3 Arquitectura de alto nivel

La figura de casos por actor aporta la vista C1 del SDD. La figura siguiente muestra la vista C2: los contenedores del sistema publicado y sus comunicaciones.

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

Figura 6. C2: contenedores del sistema publicado.

Los dos clientes consumen el mismo contrato HTTP; solo la API accede a MySQL y FCM es opcional. Fuente: [SDD](../02-diseno/SDD.md).

### 6.4 Arquitectura de bajo nivel

El router versionado compone módulos y servicios transversales. Autorización, auditoría y caché se aplican según la ruta, sin una cadena idéntica para toda solicitud.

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

Figura 7. C3: componentes del backend modular.

Los módulos comparten pool y proceso; las conexiones indican dependencias, no servicios independientes. Fuente: [SDD](../02-diseno/SDD.md).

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

Figura 8. Componentes del panel institucional.

Páginas, hooks, sesión y cliente HTTP distribuyen las responsabilidades de interfaz. Fuente: [SDD](../02-diseno/SDD.md). La vista móvil del SDD conserva nodos de Perfil y Mis reportes de una versión anterior. El alcance vigente ofrece reporte sin cuenta, pendientes técnicos y favoritos públicos. Los archivos de pantallas históricas no demuestran que sigan expuestos en navegación.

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

Figura 9. Componentes Android según el SDD.

El servicio de envíos separa reintento y consulta; los nodos de Perfil y Mis reportes son históricos. Fuente: [SDD](../02-diseno/SDD.md).

### 6.5 Principios SOLID y patrones de diseño aplicados

Los ejemplos proceden de la revisión de arquitectura del 8 de diciembre. Son evidencias localizadas y no una certificación global de cumplimiento.

Tabla 5. Principios SOLID y límites.

| Principio | Archivo o función | Aplicación y límite |
| --- | --- | --- |
| S: responsabilidad única | `apps/api/src/http/validation.js`; `apps/api/src/db/pool.js` | Validación y pool separados; createReport aún concentra responsabilidades |
| O: abierto a extensión | `apps/api/src/notifications/sender.js`: NotificationSender.send | Proveedor recibido; otros almacenes todavía requieren ampliar una fábrica |
| L: sustitución | `apps/mobile/lib/core/pending.dart`: SharedPendingRepository | Implementa PendingRepository; ejemplo acotado a pendientes |
| I: segregación | `apps/mobile/lib/core/pending.dart`: PendingRepository | Solo all/save/remove; la API recibe un pool más amplio |
| D: inversión | `apps/api/src/app.js`: createApp | Recibe pool, evidenceStore y notificationSender; el negocio aún conoce SQL |

Tabla 6. Patrones con evidencia concreta.

| Patrón | Archivo bajo apps/api/src | Aplicación |
| --- | --- | --- |
| Middleware/cadena de responsabilidad | `auth/authorization.js` | requireAuthentication, requireRoles y requireIncidentScope |
| Fábricas | `app.js`; `http/public-cache.js` | createApp y createTtlCache construyen objetos configurables |
| Strategy/Adapter | `incidents/evidence-storage.js` | Selección de almacenamiento local o Cloudinary |
| Pool único por proceso | `db/pool.js` | getPool conserva un pool; no una conexión única ni singleton distribuido |
| Cache-aside y single-flight | `http/public-cache.js` | Carga ante ausencia y comparte promesas |
| Idempotency Key | `incidents/report.js` | requestKey, priorRequest y client_requests |
| Unidad de trabajo transaccional | `db/transaction.js` | Inicio, commit, rollback y liberación; sin seguimiento ORM |
| Observer | `http/public-cache.js` | invalidateOnWrite escucha finish; no es un bus distribuido |
| Máquina de estados | `dispatch/stages.js` | assignmentNext, assignmentStages y aggregateStatus |

Fuente: [arquitectura y patrones](../02-diseno/ARQUITECTURA_Y_PATRONES.md).

### 6.6 Arquitectura de despliegue en Azure

La figura nueva representa S1 durante la prueba de escalado. Node 22 sirve API y panel; MySQL Flexible B1ms requiere TLS. Las fotos se conservan en `/home/evidence` compartido. La publicación la realiza el job deploy-azure de GitHub Actions.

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

Figura 10. Despliegue Azure evaluado y publicación configurada.

El acceso público pasa por Cloudflare; la carga del 12 de diciembre utilizó el origen Azure directo. Fuente: operación Azure y ci.yml. El plan habitual documentado es B1 con una instancia. S1 y autoescalado 1–3 se habilitaron para la prueba. Después se volvió a B1, se desactivó el autoescalado y se detuvieron Web App y MySQL para conservar crédito. La figura no afirma que S1 ni los servicios permanezcan activos.

La configuración usa TRUST_PROXY=2 y diez conexiones MySQL por instancia. Migraciones y semillas son pasos explícitos; no se ejecutan en cada arranque. Fuente: [operación Azure](../05-despliegue/OPERACION_AZURE.md).

## 7. Desarrollo guiado por especificaciones: SDD / OpenSpec

### 7.1 Enfoque y artefactos

SDD, como desarrollo guiado por especificaciones, organiza el comportamiento antes de implementarlo. El archivo SDD del proyecto es además la descripción del diseño de software. Se distinguen ambos sentidos para no confundir el método con un único documento.

El proyecto utiliza OpenSpec con `schema: spec-driven`. Las capacidades describen requisitos normativos y escenarios verificables. Las propuestas delimitan problema y alcance; los diseños registran decisiones y alternativas. Las tareas permiten seguir implementación y verificación. El SRS se formalizó retrospectivamente para ordenar la entrega, según su sección de trazabilidad. No se afirma que toda la documentación académica precediera al código. Las especificaciones funcionales identifican mecanismos recientes sin una spec dedicada, como la caché pública. Ese límite impide declarar cobertura documental perfecta.

La estructura comprende:

- `openspec/specs/<capacidad>/spec.md`: comportamiento principal vigente.
- `openspec/changes/<cambio>/proposal.md`: motivación y alcance.
- `openspec/changes/<cambio>/design.md`: decisiones técnicas.
- `openspec/changes/<cambio>/specs/`: deltas de requisitos.
- `openspec/changes/<cambio>/tasks.md`: tareas y comprobaciones.
- `openspec/changes/archive/`: antecedentes archivados.

### 7.2 Ciclo de un cambio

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

Figura 11. Ciclo de un cambio OpenSpec.

Cada paso deja un artefacto revisable; una tarea marcada no sustituye el registro de prueba. Elaborado a partir del SDD, sección 8.3. La validación de OpenSpec comprueba consistencia de artefactos. No ejecuta por sí misma las pruebas de aplicación ni acredita funcionamiento remoto. Antes del archivo deben revisarse tareas, resultados y diferencias con las specs principales.

### 7.3 Capacidades

El SDD registra 17 capacidades y 108 requisitos al 2 de diciembre. También informa validación de 18 de 18 elementos con `openspec validate --all`. Son resultados documentales fechados, no una validación nueva de este informe.

Tabla 7. Capacidades principales OpenSpec.

| Capacidad | Requisitos | Alcance |
| --- | --- | --- |
| admin-dashboard | 7 | Indicadores y reportes recientes |
| admin-incident-detail | 7 | Detalle, triaje y verificación |
| admin-navigation | 4 | Menú por rol y rutas |
| audit-trail | 5 | Eventos y filtros |
| citizen-mobile | 17 | Conserva requisitos históricos de sesión |
| database-connectivity | 7 | Pool, TLS y diagnóstico |
| emergency-directory | 4 | Contactos y respaldo |
| incident-dispatch | 11 | Asignaciones y seguimiento por sede |
| incident-reporting | 3 | Clasificación y reporte |
| institutional-organization | 7 | Instituciones, sedes y cuentas |
| institutional-profile | 5 | Perfil y contraseña institucional |
| local-development-environment | 5 | Preparación local reproducible |
| medical-triage | 8 | Observaciones clínicas opcionales |
| operational-incident-map | 6 | Mapa institucional autorizado |
| production-api-runtime | 3 | Producción, CORS y cabeceras |
| public-incident-map | 4 | Proyección mínima y sensibles |
| territorial-coverage | 5 | Catálogo y resolución territorial |

### 7.4 Cambios y trazabilidad

El archivo conserva nueve cambios sobre infraestructura, catálogos, identidad, perfil, panel, despacho, territorio, mapa móvil y preparación productiva. Su presencia no garantiza que cada comprobación visual esté cerrada. `admin-dispatch-operations-and-cleanup` conserva verificaciones sin marcar. `metropolitan-territory-and-admin-clarity` también conserva una tarea visual abierta. El cambio activo `operational-mvp` registra 104 de 105 tareas. La tarea 12.3 exige el recorrido físico Android → API → MySQL → panel → Android con evidencia. El recorrido HTTP y Playwright complementan esa prueba, pero no la reemplazan. No se archiva el cambio como parte de este informe.

Tabla 8. Trazabilidad de especificación a prueba.

| Necesidad y SRS | Spec o artefacto | Evidencia automatizada |
| --- | --- | --- |
| Reporte y reintento: RF-02, RF-10; RNF-11 | incident-reporting y operational-mvp | incident-report-api.test.js; submission_test.dart |
| Triaje: RF-09, RF-18, RF-19 | medical-triage | incident-lifecycle.test.js; triage_test.dart |
| Asignación y recursos: RF-16, RF-28, RF-29 | incident-dispatch | dispatch-assignment.test.js; 03-verificacion-y-despacho.spec.js |
| Mapa y privacidad: RF-33–RF-35 | public-incident-map | public-map-api.test.js; public-map-mysql.test.js; public_map_test.dart |
| Directorio: RF-36, RF-37; RN-14 | emergency-directory | directory-reactivate.test.js; national_contacts_test.dart |
| Organización: RF-21–RF-24 | institutional-organization | institutions-api.test.js; site-form.test.jsx |
| Auditoría: RF-40; RN-13 | audit-trail | admin-clarity.test.js y admin-clarity.test.jsx |
| Caché: RNF-16 | Código y especificación funcional; sin spec dedicada | public-cache.test.js; map-references.test.js |

Los archivos API están en `apps/api/test`, los del panel en `apps/admin/src/test` y los Flutter en `apps/mobile/test`. Los escenarios Playwright están en `tests/e2e/specs`. La integración MySQL requiere habilitación y base aislada. La existencia de una prueba no acredita su ejecución durante esta redacción.

Fuentes: [OpenSpec](../../openspec/), [SDD, sección 8](../02-diseno/SDD.md) y [especificaciones funcionales](../03-implementacion/ESPECIFICACIONES_FUNCIONALES.md).

## 8. Diseño de datos

### 8.1 Modelo entidad-relación

El modelo del SDD se divide en identidad, operación, ubicación e información pública. Los nombres físicos permiten contrastar relaciones con migraciones. Las vistas son parciales y no incorporan centrales y derivaciones de la migración 016.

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

Figura 12. Modelo ER: identidad y organización.

Usuarios, roles y membresías delimitan acceso; las sedes se vinculan con territorio y cobertura. Fuente: [SDD](../02-diseno/SDD.md).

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

Figura 13. Modelo ER: incidentes, asignaciones y recursos.

Un incidente puede tener varias asignaciones y cada una relaciona unidades y personal. Fuente: [SDD](../02-diseno/SDD.md).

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

Figura 14. Modelo ER: ubicación, evidencias e idempotencia.

El reportante es opcional y la clave de ubicación impide más de una ubicación por incidente. Fuente: [SDD](../02-diseno/SDD.md).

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

Figura 15. Modelo ER: información pública y trazabilidad.

Directorio, alertas y auditoría conservan ámbito; las referencias documentales se separan de sedes operativas. Fuente: [SDD](../02-diseno/SDD.md).

### 8.2 Migraciones e integridad

Las migraciones versionadas constituyen la referencia física del esquema. InnoDB, claves foráneas, índices únicos y CHECK complementan la validación de aplicación. El reportante puede ser nulo para admitir invitados. MySQL conserva clave y metadatos de fotografías; el binario permanece fuera de la base. Puntos y polígonos usan SRID 4326. La geometría debe conservar longitud en x y latitud en y según mysql2. La cobertura usa ST_Intersects para incluir puntos de borde. La revisión documental usa ST_Contains sobre el distrito regional, con una finalidad distinta.

Tabla 9. Inventario de migraciones del SDD.

| Migración versionada | Tablas creadas o alcance |
| --- | --- |
| [001_identity.sql](../../apps/api/migrations/001_identity.sql) | `roles`, `users`, `user_roles`, `refresh_tokens`, `password_reset_tokens` |
| [002_territory_institutions.sql](../../apps/api/migrations/002_territory_institutions.sql) | `departments`, `provinces`, `districts`, `district_boundaries`, `sectors`, `sector_boundaries`, `institutions`, `sites`, `site_coverage_zones`, `institution_memberships` |
| [003_resources_catalogs.sql](../../apps/api/migrations/003_resources_catalogs.sql) | `personnel`, `units`, `incident_categories`, `incident_subcategories`, `routing_rules` |
| [004_incidents.sql](../../apps/api/migrations/004_incidents.sql) | `incidents`, `incident_locations`, `client_requests`, `incident_duplicates` |
| [005_operations_public.sql](../../apps/api/migrations/005_operations_public.sql) | `institution_assignments`, `unit_assignments`, `personnel_assignments`, `incident_history`, `evidence`, `directory_entries`, `alerts`, `notifications`, `audit_logs` |
| [006_rate_limits.sql](../../apps/api/migrations/006_rate_limits.sql) | `rate_limit_counters` |
| [007_unit_status_history.sql](../../apps/api/migrations/007_unit_status_history.sql) | `unit_status_history` |
| [008_category_priority.sql](../../apps/api/migrations/008_category_priority.sql) | Modifica estructura o datos existentes; consultar el SQL. |
| [009_demo_category_priority.sql](../../apps/api/migrations/009_demo_category_priority.sql) | Modifica estructura o datos existentes; consultar el SQL. |
| [010_push_devices.sql](../../apps/api/migrations/010_push_devices.sql) | `push_device_tokens` |
| [011_cloudinary_evidence.sql](../../apps/api/migrations/011_cloudinary_evidence.sql) | Modifica estructura o datos existentes; consultar el SQL. |
| [012_medical_triage.sql](../../apps/api/migrations/012_medical_triage.sql) | Observaciones opcionales `is_conscious`, `is_breathing` y `has_bleeding` en `incidents`, con restricciones de valores. |
| [013_user_phone.sql](../../apps/api/migrations/013_user_phone.sql) | Teléfono opcional `users.phone`. |
| [014_metropolitan_territory.sql](../../apps/api/migrations/014_metropolitan_territory.sql) | `territory_versions`, `territory_state`, `territory_scope_districts` y `district_aliases`; estado y versión territorial en sedes y ubicaciones. |
| [015_site_references.sql](../../apps/api/migrations/015_site_references.sql) | `site_references`: referencias documentales y revisión de ubicación, separadas de las sedes operativas. |
| [016_referral_centers.sql](../../apps/api/migrations/016_referral_centers.sql) | `referral_centers`, `incident_referrals` e `incident_referral_history`: centrales y derivaciones auditadas. |
| [017_incidents_created_index.sql](../../apps/api/migrations/017_incidents_created_index.sql) | Índice `idx_incidents_created_id` sobre `incidents (created_at, id)` para ordenar la bandeja sin filtro. |

La guía Azure registra 17/17 migraciones aplicadas durante la preparación. Documenta semillas con cuatro roles y 16 categorías, cinco distritos metropolitanos y datos DEMO de ocho instituciones y 16 sedes. Estos valores describen preparación demostrativa, no instituciones integradas ni cobertura oficial.

### 8.3 Índices y migración 017

La bandeja ordena por `created_at DESC, id DESC` y limita cada página a 200 filas. La migración `017_incidents_created_index.sql` añade `idx_incidents_created_id (created_at, id)`. Permite recorrer el índice en orden inverso y detenerse al completar la página. El mapa público también aprovecha el rango temporal.

El análisis local usó MySQL 9.7.0 y una base aislada con 50 773 incidentes y 50 755 ubicaciones. Incluyó 99 545 notificaciones, 2 673 registros de auditoría y 861 usuarios. Los tiempos son medias de 20 ejecuciones, no percentiles de carga.

Tabla 10. Consultas locales antes y después de la optimización.

| Consulta | Antes | Después | Lectura |
| --- | --- | --- | --- |
| Bandeja sin filtros | 68,3 ms | 3,4 ms | Índice 017; lee 200 filas |
| Bandeja por estado | 2,7 ms | 2,0 ms | Índice existente |
| Mapa público de siete días | 145,2 ms | 40,8 ms | Rango temporal y punto crudo |
| Historial | 0,4 ms | 0,6 ms | Diferencia submilisegundo no significativa |
| Asignaciones | 0,3 ms | 0,8 ms | Índice único incidente/sede |
| Directorio público | 0,3 ms | 0,8 ms | Índice por ámbito/actividad |
| Alertas vigentes | 0,3 ms | 0,8 ms | Índice distrital/vigencia |
| Login por correo | 0,1 ms | 0,5 ms | Índice único de correo |

Leer 1 001 coordenadas con ST_X/ST_Y registró 93,3 ms y con ST_Latitude/ST_Longitude 94,8 ms. El punto crudo decodificado por mysql2 registró 15,5 ms. El documento informa diez pruebas del mapa aprobadas, incluida integración MySQL. La mejora del mapa combina índice y lectura; no se atribuye toda a 017.

El análisis menciona unas 1 000 filas como límite observado en su medición. La especificación funcional vigente rechaza consultas por encima de 5 000 incidentes elegibles y define un máximo de 90 días. Se conservan ambos contextos sin presentar el límite histórico como contrato actual. No se documentó repetición de este análisis volumétrico en Azure MySQL. Fuentes: [SDD](../02-diseno/SDD.md), [análisis de base de datos](../04-pruebas/ANALISIS_BASE_DATOS.md) y [operación Azure](../05-despliegue/OPERACION_AZURE.md).

## 9. Implementación

### 9.1 Tecnologías por capa

Tabla 11. Tecnologías y responsabilidades.

| Capa | Tecnologías | Ubicación |
| --- | --- | --- |
| API | Node.js, Express 5, mysql2/promise y bcrypt | apps/api |
| Panel | React, Vite, shadcn/ui, Radix, Tailwind, Lucide y Leaflet | apps/admin |
| Android | Flutter, Dart, Material 3 y flutter_map | apps/mobile |
| Datos | MySQL, InnoDB, SQL y SRID 4326 | apps/api/migrations |
| Contrato | OpenAPI y Swagger UI | packages/contracts/openapi.yaml |
| Pruebas | node:test, Jest, Vitest, Flutter, Playwright y k6 | Suites por cliente y tests/ |
| Operación Azure | App Service Node 22, MySQL Flexible 8.0 y Cloudflare | Guía y workflow |

Las versiones MySQL varían por entorno. Octubre registra 9.7.2 local; el análisis volumétrico usa 9.7.0 y CI utiliza 8.4. Azure Flexible está documentado con MySQL 8.0. No se presenta una versión común a todas las evaluaciones.

### 9.2 Contrato OpenAPI

Las operaciones funcionales utilizan `/api/v1`. Swagger UI se sirve en `/api/docs` y el JSON en `/api/docs/openapi.json`. La rúbrica registra 77 rutas válidas; las evaluaciones históricas registraban 58 y después 68. Las cifras corresponden a cortes distintos y no se suman.

El contrato documenta roles con x-access-roles y políticas con x-access-policy. Los errores mantienen code, message y correlationId. El reporte requiere Idempotency-Key. Los estados HTTP distinguen recepción nueva, repetición, validación y conflicto. `/api/health` verifica el proceso HTTP. `/api/health/database` realiza una consulta mínima a MySQL. Un fallo de base debe producir error seguro sin revelar credenciales.

### 9.3 Seguridad

Las rutas privadas usan JWT Bearer y comprobaciones de rol y ámbito persistido. El cliente no define su institución ni obtiene permisos por mostrar un menú. La consulta pública proyecta campos mínimos y excluye sensibles en SQL. Las fotografías solo se leen mediante autorización.

Las contraseñas se almacenan mediante bcrypt. La spec de perfil exige nueva contraseña de 8 a 128 caracteres y confirmación coincidente. El cambio confirmado invalida sesiones anteriores y solicita nuevo ingreso. El mínimo de ocho caracteres no se sustituye por una longitud inventada. CORS se limita a orígenes configurados. Azure documenta el subdominio del panel y el origen directo de App Service. Los límites de tasa distinguen login e invitados y usan contadores MySQL. La guía k6 menciona cinco intentos de login por ventana, sin precisar allí su duración. No se inventa el intervalo.

TRUST_PROXY=2 interpreta los proxies Cloudflare y Azure. Los secretos se configuran en backend y se excluyen del control de versiones. Los registros evitan cuerpos, consultas, tokens y encabezados sensibles. La auditoría excluye contraseñas, hashes y tokens de los valores registrados. TLS protege acceso público y conexión MySQL. La CA y la verificación de certificado forman parte de la configuración. Estas medidas no sustituyen retención, respaldo y autorización para datos reales.

Fuentes: [convenciones](../03-implementacion/CONVENCIONES.md), [arquitectura](../02-diseno/ARQUITECTURA_Y_PATRONES.md), [perfil OpenSpec](../../openspec/specs/institutional-profile/spec.md) y [CI](../../.github/workflows/ci.yml).

## 10. Interfaz y experiencia de usuario

### 10.1 Panel institucional

El panel prioriza bandeja, detalle y acciones del ámbito autenticado. Combina shadcn/ui con superficies neutras y etiquetas semánticas. La paleta usa acento #002FA7, texto #14213D y lienzo #F3F5F9 según el SDD. Los colores acompañan texto y no reemplazan la identificación del estado.

[Captura: inicio de sesión institucional en app.gestionincidencias.cfd]

La navegación plegable se adapta a pantallas pequeñas. La administración sigue listado, detalle y edición bajo demanda. Las tablas extensas desplazan su contenedor. Los controles exponen carga, error, confirmación y deshabilitación.

[Captura: Dashboard y bandeja con filtros de distrito y periodo]

El detalle agrupa ubicación, triaje, verificación, cobertura y participaciones por sede. Los conflictos solicitan actualización sin borrar edición ni reenviar automáticamente. El mapa conserva zoom y centro al filtrar, salvo navegación explícita. Las referencias DEMO se distinguen de las documentales revisadas.

[Captura: detalle de incidente con tarjetas de asignación por sede]

[Captura: mapa institucional con capas, leyenda y referencias]

### 10.2 Aplicación Android

La app permite reportar sin registro ni login. El formulario organiza descripción, ubicación y fotografía opcional. La evaluación por actor documenta avance de cuatro tramos y estados en español. El GPS no impide corregir el punto manualmente.

[Captura: Inicio Android y acceso directo a Reportar]

[Captura: formulario con ubicación corregible y foto opcional]

En el mapa del formulario, un dedo desplaza la pantalla y dos controlan el mapa. Los mensajes distinguen envío, confirmación y fotografía pendiente. Los favoritos guardan identificadores públicos, sin crear historial privado.

[Captura: comprobante de recepción y pendiente de fotografía]

Contactos abre el marcador por acción del usuario y conserva respaldo nacional. El mapa público muestra posiciones aproximadas y filtros de categoría, distrito y fechas. Material 3, foco visible y controles de al menos 48 px se describen en el SDD. No se acredita auditoría WCAG completa ni evaluación estadística de satisfacción.

[Captura: mapa público con filtros y favoritos]

[Captura: contactos y aviso de disponibilidad sin conexión]

Fuentes: [SDD](../02-diseno/SDD.md) y [evaluación por actor](../04-pruebas/EVALUACIONES.md).

## 11. Pruebas

### 11.1 Unitarias e integración

La verificación combina pruebas puras, HTTP con dobles y MySQL aislado. Una prueba omitida por configuración no se considera aprobada. Las cifras conservan sus cortes y no constituyen una nueva ejecución.

Tabla 12. Resultados de suites por fecha documental.

| Corte y fuente | API | Panel | Android | Alcance |
| --- | --- | --- | --- | --- |
| 6 y 7 de octubre: EVALUACIONES | 57/57 con MySQL | 4/4 y build | 6/6; análisis correcto | Bases aisladas; recorrido físico incompleto |
| 19 de noviembre: primera revisión | 94: 64 aprobadas y 30 omitidas | 68 aprobadas | Sin nueva cifra en esa sección | 0 fallidas; omisiones de integración |
| 19 de noviembre: ampliación | 98: 68 aprobadas y 30 omitidas | 68 aprobadas | Sin nueva cifra en esa sección | Contrato de 68 rutas; local |
| 2 de diciembre: evaluación por actor | 88 pruebas | 100 pruebas | 50 pruebas | Además cinco escenarios E2E |
| Consolidado de rúbrica fechado el 8 de diciembre | 131 node:test y 66 Jest | 108 Vitest | 59 flutter test | 63 % de líneas Jest; no ejecución nueva |

El plan de verificación menciona 63 pruebas Jest y la rúbrica registra 66. Se conserva la cifra de cada fuente sin presentarlas como resultados simultáneos. La rúbrica no desglosa aprobadas y omitidas dentro del total de 131 node:test. No se convierte ese total en una afirmación nueva de 131/131 aprobadas.

Jest mide módulos seleccionados completos con collectCoverageFrom. Incluye estados, ciclo operativo, validación, caché, configuración, reporte, autorización y contraseñas. El 63 % de líneas corresponde a ese alcance, no a todo el monorepo.

Tabla 13. Umbral Jest exigido por configuración.

| Métrica | Mínimo global | Evidencia |
| --- | --- | --- |
| Líneas | 60 % | apps/api/jest.config.js: coverageThreshold |
| Ramas | 55 % | apps/api/jest.config.js: coverageThreshold |
| Funciones | 60 % | apps/api/jest.config.js: coverageThreshold |
| Sentencias | 60 % | apps/api/jest.config.js: coverageThreshold |

CI ejecuta npm test y npm run test:coverage de la API. El artefacto api-coverage se conserva 14 días, incluso ante fallos si existe salida. La integración MySQL usa un servicio efímero 8.4 con migraciones y semillas. No utiliza la base productiva.

Vitest y Testing Library verifican interacción y permisos del panel. Flutter test comprueba lógica y widgets; no sustituye cámara, GPS ni retorno visual físico. El job móvil también compila un APK de producción. La revisión de arquitectura documenta ocho pruebas de caché y referencias aprobadas, sin fallos ni omisiones. Usaron dependencias simuladas y no acreditan purga distribuida ni MySQL real.

### 11.2 End to End con Playwright

La suite web cubre acceso por rol, reporte invitado hasta la bandeja y verificación, asignación y cierre. La evaluación por actor del 2 de diciembre registra cinco escenarios E2E. El job e2e-and-load prepara MySQL efímero, datos y Chromium. Depende del job backend-and-web. El escenario ciudadano crea por HTTP un reporte y usa navegador para consultar el panel. No ejecuta Flutter como cliente Android. El recorrido HTTP de octubre verificó idempotencia, foto, asignación y estados hasta closed. Tampoco controló una sesión visual del teléfono de principio a fin.

La prueba física de octubre registró GPS, categoría, descripción e imagen sintética desde Android. La foto falló inicialmente con 503 por falta de configuración del directorio de evidencias. La app conservó la referencia y mostró un pendiente recuperable. No se documentó el cierre posterior completo en el dispositivo. La tarea 12.3 continúa abierta.

### 11.3 Carga con k6

Los scripts separan consultas públicas de consultas autenticadas del panel. Panel-api inicia sesión una vez en setup y comparte token entre VUs. Así se evita medir el límite de login como capacidad de bandeja. También se limita la representatividad respecto de sesiones individuales reales. Los perfiles base son smoke, load y stress. Usuarios-10000 modela 1 000 usuarios simultáneos sobre una población de 10 000. El 10 % activo es una hipótesis del proyecto, no un dato ciudadano observado. No se ejecutaron 10 000 VUs simultáneos.

Progresivo-2000 usa escalones de 250, 500, 1 000, 1 500 y 2 000 VUs. Los recorridos ciudadanos solo leen; no crean emergencias ficticias. No acreditan igual capacidad para fotos, altas masivas o despacho concurrente.

Tabla 14. Carga local base del 2 de diciembre de 2026.

| Script | Perfil | VUs máx. | Solicitudes | Rendimiento | Errores | p95 | Máximo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| public-api | smoke | 4 | 300 | 9,9/s | 0 % | 3,3 ms | 12,5 ms |
| public-api | load | 50 | 15 720 | 129,9/s | 0 % | 3,5 ms | 36,6 ms |
| public-api | stress | 200 | 91 710 | 507,4/s | 0 % | 4,4 ms | 33,0 ms |
| panel-api | smoke | 2 | 146 | 4,8/s | 0 % | 27,7 ms | 244,8 ms |
| panel-api | load | 25 | 7 611 | 63,2/s | 0 % | 28,5 ms | 224,9 ms |
| panel-api | stress | 100 | 43 511 | 240,0/s | 0 % | 37,7 ms | 254,7 ms |

La base tenía 57 incidentes. La bandeja fue el endpoint más costoso: p95 de 75,8 ms con 100 VUs según README. Los resúmenes locales registran cumplimiento de sus umbrales.

Tabla 15. Carga ciudadana local del 8 de diciembre de 2026.

| Script | VUs máx. | Solicitudes | Rendimiento | Errores | p95 | Máximo | Caché | Abrir app p95 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| usuarios-10000 | 1 000 | 157 723 | 280/s | 0 % | 8,9 ms | 1 025 ms | 100 % | 21 ms |
| progresivo-2000 | 2 000 | 360 106 | 365,9/s | 0 % | 4,7 ms | 663 ms | 100 % | 10 ms |

Esta campaña usó 84 incidentes y caché pública activa. Cliente y servidor compartían equipo, sin latencia de red externa. El volumen sintético SQL es otro experimento y no se incorpora como parte de esta corrida.

La carga Azure se generó desde una VM Standard_B2s_v2 en Chile Central, con k6 v0.57.0. El destino fue el origen App Service, sin atravesar el subdominio Cloudflare. Se ejecutó el 12 de diciembre de 19:59:38 a 20:21:09 UTC. El registro indica ESCALON=3 y la guía resume una duración de 21,5 minutos.

Tabla 16. Carga progresiva Azure del 12 de diciembre de 2026.

| Indicador | Resultado |
| --- | --- |
| Plan y escala | S1; autoescalado 1–3 instancias |
| VUs máximos | 2 000 |
| Solicitudes y rendimiento | 363 626; 282,1/s |
| Errores HTTP | 2,45 % |
| Checks correctos | 97,55 % |
| Media / p90 / p95 | 145,7 ms / 241,5 ms / 415,6 ms |
| Máximo | 19 957,7 ms en resumen; 19 958 ms redondeado en README |
| public_incidents p95 | 742,3 ms |
| Abrir app: tres consultas p95 | 2 388,0 ms |
| Respuestas desde caché pública reportadas | 100,0 % |

Tabla 17. Umbrales del resumen Azure.

| Comprobación | Condición | Resultado |
| --- | --- | --- |
| Mapa público p95 | < 1 000 ms | Cumple |
| Errores HTTP | < 1 % | Falla: 2,45 % |
| Checks correctos | > 99 % | Falla: 97,55 % |
| Latencia global p99 | < 1 500 ms | Falla; el resumen no publica el valor exacto |
| Latencia global p95 | < 800 ms | Cumple: 415,6 ms |

El p95 aceptable no compensa los umbrales fallidos de error, checks y p99. El README afirma cumplimiento de ambas corridas locales y conserva la frase tras añadir Azure. El resumen específico Azure identifica tres fallos y es la referencia para esa corrida. No se declara aprobación global del ensayo remoto.

El 100 % de caché debe leerse según las respuestas cacheables y la instrumentación del escenario. Public/incidents conserva no-store en las fuentes de implementación. No significa que toda solicitud haya evitado MySQL ni que Cloudflare haya resuelto todo el tráfico. La guía atribuye alivio de lectura a la caché API; falta un perfil SQL remoto para cuantificarlo independientemente. Se añade una instancia si CPU media supera 40 % durante cinco minutos. La reducción se activa bajo 25 % durante diez minutos, con enfriamiento de cinco minutos. La cronología procede de Azure Monitor tal como la reproduce la guía.

Tabla 18. Línea de tiempo del autoescalado Azure en UTC.

| Hora | Carga | CPU | Instancias | Evento |
| --- | --- | --- | --- | --- |
| 20:00–20:04 | 250 VUs; ~5 600 solicitudes/min | 8–46 % | 1 | Inicio |
| 20:05–20:08 | 500 VUs; ~11 000/min | 45–68 % | 1 | 20:08:54: sube a 2 |
| 20:09–20:11 | 1 000 VUs; ~19 000/min | 72–99 % | 2 | 154 respuestas 5xx a las 20:10 mientras arrancaba la instancia |
| 20:12–20:14 | 1 500 VUs; ~23 000/min | 68–91 % | 2 | 20:14:56: sube a 3 |
| 20:15–20:21 | 2 000 VUs; ~25 000/min | 93 % → 44 % | 3 | Reparto de carga |
| 20:22 en adelante | Prueba finalizada | 6–21 % | 3 → 1 | Reducción |

La guía relaciona errores con saturación previa a la incorporación de instancias. La cronología muestra que el escalado reactivo necesita tiempo de arranque. Justifica evaluar mayor capacidad inicial o anticipar crecimiento. No demuestra tolerancia a pérdida de instancia ni un SLA.

[Captura: Azure Monitor con CPU, solicitudes y eventos del 12 de diciembre]

Fuentes: [k6](../../tests/load/README.md), [resumen Azure](../../tests/load/results/azure-progresivo-2000-2026-12-12.txt) y [operación Azure](../05-despliegue/OPERACION_AZURE.md).

## 12. Escalabilidad del frontend, backend y base de datos; caché

### 12.1 Frontend

El panel se compila como archivos estáticos con hash y carga rutas bajo demanda. Los assets permiten almacenamiento prolongado y HTML requiere revalidación. El CDN reduce transferencias repetidas, sin sustituir capacidad transaccional del backend. Las consultas simultáneas pueden compartir promesa en el cliente. La actualización periódica se suspende con la pestaña oculta. Android ejecuta la interfaz en cada dispositivo y depende de la API para datos. La cola controla reintentos, pero no crea capacidad adicional de servidor. Los mapas dependen además de proveedores de teselas configurados. No se documenta una prueba masiva de distribución de APK.

### 12.2 Backend

Los JWT se validan con configuración compartida. Idempotencia y contadores de tasa se mantienen en MySQL. Las fotos Azure se ubican en almacenamiento persistente compartido `/home`. La caché es una copia por instancia, no estado operativo exclusivo.

Diez conexiones por instancia producen un presupuesto teórico de 30 con tres instancias. Debe contrastarse con límites reales del servidor y conexiones administrativas. El pool tiene cola limitada: cinco veces su límite, con mínimo de 50 según el análisis. El autoescalado agrega capacidad, pero Azure muestra errores durante su reacción.

### 12.3 Base de datos

La estrategia combina índices, LIMIT, pool y reducción de lecturas repetidas. La migración 017 optimiza un acceso real de bandeja. No se añaden índices para ordenamientos pequeños sin costo significativo medido. Las notificaciones son una tabla de crecimiento relevante en el volumen sintético. El siguiente paso es medir MySQL gestionado con volumen y escritura. Ampliación vertical y réplica de lectura serían evolución futura, no infraestructura demostrada. La caché no reemplaza restricciones, transacciones ni bloqueos de recursos.

### 12.4 Caché HTTP y caché pública de API

Tabla 19. Políticas de caché y vigencia.

| Recurso | Política o TTL | Invalidación y límite |
| --- | --- | --- |
| JS/CSS con hash | immutable; caché prolongada | Cambio de nombre por contenido |
| HTML | no-cache | Revalidación; no prohíbe absolutamente almacenar |
| Privados | no-store | Sin caché compartida de contenido autorizado |
| Alertas públicas | 30 s | Escritura local y vencimiento de otras copias |
| Directorio público | 60 s | Alta, edición, baja o reactivación local |
| Catálogo | 300 s | Cambio de catálogo local |
| Sedes públicas | 300 s | Vencimiento; sin invalidación inmediata acreditada |
| Territorio cacheado | 600 s | Vencimiento |
| Incidentes públicos individuales | no-store | Reflejar reclasificación sensible y estado vigente |

CreateTtlCache implementa cache-aside con máximo de entradas. Si falta una clave o venció, se ejecuta un cargador. Single-flight comparte la promesa entre lectores simultáneos de esa clave. Los errores no se guardan como respuestas válidas.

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

Figura 16. Lectura pública con caché local y consulta compartida.

HIT identifica reutilización; las cabeceras permiten CDN sin acreditar por sí mismas su configuración remota. Fuente: [SDD](../02-diseno/SDD.md).

InvalidateOnWrite vacía caché antes de escribir y al finalizar con estado menor a 400. No cancela consultas iniciadas, no sincroniza instancias ni purga Cloudflare. Las copias remotas pueden conservar datos hasta su vencimiento.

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

Figura 17. Invalidación local ante escrituras.

La instancia procesadora limpia su copia; las otras instancias y el CDN dependen del vencimiento. Fuente: [SDD](../02-diseno/SDD.md).

`X-Cache: HIT/MISS` evidencia la caché API. `cf-cache-status: HIT` corresponde al CDN y es una medición diferente. Azure documenta HIT en assets y DYNAMIC en API y HTML comprobados. No se presenta como acreditada una regla CDN para todas las rutas públicas.

Fuentes: [análisis](../04-pruebas/ANALISIS_BASE_DATOS.md), [arquitectura](../02-diseno/ARQUITECTURA_Y_PATRONES.md) y [operación Azure](../05-despliegue/OPERACION_AZURE.md).

## 13. Despliegue: dominio, subdominio, DNS, CDN y CI/CD

### 13.1 Dominio, subdominio, DNS y CDN

Azure usa `app.gestionincidencias.cfd`. El dominio raíz y www siguen apuntando a Render según la guía. El CNAME de app apunta al origen Azure y utiliza proxy Cloudflare. El TXT de verificación no se reproduce con su valor.

La emisión inicial del certificado gestionado exige validar el dominio en Azure. Después se activa el proxy con SSL Full strict, que valida el certificado de origen. Los archivos estáticos pasan de MISS a HIT en la segunda petición documentada. API y HTML se observaron como DYNAMIC.

[Captura: DNS de app y proxy Cloudflare, ocultando valores de verificación]

[Captura: cabeceras del asset con cf-cache-status HIT y Cache-Control immutable]

### 13.2 Publicación Azure

El paquete conserva API, migraciones, scripts, datos, certificados públicos, dependencias Linux, panel compilado y contrato. La aplicación inicia con `node apps/api/src/server.js`. El panel se compila con la base relativa `/api/v1`. El paquete preconstruido evita compilar dependencias en el arranque.

La guía registra el 11 de diciembre respuestas correctas de salud HTTP, MySQL, login y Swagger. Registra acceso DEMO de supervisión, administración PNP y operación PNP. Para ahorrar crédito, Web App y MySQL se detienen cuando no hay demostración y se encienden antes de usarlos.

Migraciones y semillas se aplican por procedimiento explícito. El arranque no cambia esquema ni crea cuentas. El pipeline tampoco contiene migración automática. La evolución del esquema requiere coordinación operativa propia.

### 13.3 Integración y despliegue continuos

El workflow escucha pull requests a main y pushes a main y la rama del piloto. Ejecuta tres jobs iniciales independientes y E2E/carga dependiente de backend/web. El deploy requiere los cuatro jobs aprobados y solo se habilita en push. La figura refleja ci.yml, posterior al diagrama histórico de CI del SDD.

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

Figura 18. Pipeline CI/CD y condiciones de publicación.

E2E/carga espera solo a backend/web; deploy-azure depende de todos los jobs y del evento push. Fuente: ci.yml.

OIDC utiliza identidad federada del entorno GitHub azure y permisos sobre la Web App. El job solicita id-token: write para autenticación y contents: read para el repositorio. Publica el ZIP y repite una comprobación MySQL en el origen de Azure. Una publicación no equivale a migración ni a carga remota.

Los identificadores de la identidad federada se guardan como secretos del repositorio; no hay contraseñas de Azure en GitHub. Cada push a la rama del piloto que supera las verificaciones publica la nueva versión y la comprueba en el origen de Azure.

[Captura: CI con los cuatro jobs de verificación]

[Captura: ejecución de deploy-azure en GitHub Actions]

Fuentes: [workflow](../../.github/workflows/ci.yml) y [operación Azure](../05-despliegue/OPERACION_AZURE.md).

## 14. Cumplimiento de la rúbrica

La tabla se basa en la autoevaluación del repositorio. No constituye nota docente ni certifica aceptación institucional. Conserva el estado original y precisa los límites de evidencia.

Tabla 20. Evaluación de los 16 criterios.

| N.º | Criterio | Estado de la fuente | Evidencia y precisión |
| --- | --- | --- | --- |
| 1 | Problema y requerimientos | Cubierto | SRS; secciones 2–4 |
| 2 | Análisis y diseño | Cubierto | SDD; actores, secuencias y estados |
| 3 | Arquitectura alta y baja | Cubierto | C1/C2/C3, clientes y datos |
| 4 | Desarrollo basado en SDD | Cubierto | OpenSpec y OpenAPI de 77 rutas; operational-mvp pendiente de archivo |
| 5 | Unitarias e integración | Cubierto | 131 node:test, 66 Jest, 108 Vitest y 59 Flutter según rúbrica; 63 % de líneas en módulos seleccionados |
| 6 | End to End | Cubierto | Playwright y e2e-and-load; sin sustituir Android físico |
| 7 | Interfaz y UX | Cubierto | shadcn/ui y Material 3; capturas como marcadores |
| 8 | Escalabilidad frontend/backend | Cubierto | Azure 1–3 instancias; hubo 2,45 % de errores |
| 9 | Escalabilidad de base | Cubierto en local | 50 773 incidentes y 017; repetición Azure pendiente |
| 10 | Dominio, subdominio, DNS y CDN | Cubierto | app, CNAME proxied, Full strict y assets HIT |
| 11 | Caché | Cubierto | HTTP y API; X-Cache, TTL e invalidación local |
| 12 | CI/CD | Cubierto | Cuatro jobs de verificación y deploy-azure con OIDC y smoke test en el origen |
| 13 | Carga k6 | Cubierto | Local 360 106 solicitudes sin errores; Azure 363 626 y tres umbrales fallidos |
| 14 | Código y base en GitHub | Cubierto | Repositorio, migraciones y semillas; no datos privados |
| 15 | Informe final | Cubierto | Este documento |
| 16 | Presentación y dominio del tema | En preparación | Demostración en vivo sobre el dominio publicado |

Fuente: [evaluación de rúbrica](../04-pruebas/EVALUACION_RUBRICA.md).

## 15. Conclusiones

1. El piloto integra reporte sin cuenta y gestión autenticada con contrato HTTP común.
   La referencia de recepción no concede lectura privada ni confirma atención real.
2. La arquitectura en tres capas y el monolito modular son coherentes con el alcance académico.
   Persisten dependencias directas de negocio con HTTP y SQL.
3. OpenSpec conserva escenarios y decisiones, con límites documentados.
   Subsisten specs históricas, caché sin spec dedicada y verificaciones visuales abiertas.
4. Idempotencia, transacciones y bloqueos protegen reporte y reserva.
   Las pruebas disponibles no reemplazan el recorrido físico completo pendiente.
5. La optimización local pasó la bandeja de 68,3 ms a 3,4 ms y el mapa de 145,2 ms a 40,8 ms.
   Son mediciones con volumen sintético, sin repetición documentada en Azure MySQL.
6. La carga local alcanzó 2 000 VUs y 360 106 solicitudes sin errores.
   No equivale a capacidad remota de escritura o atención institucional.
7. Azure incorporó instancias y registró 363 626 solicitudes, con p95 de 415,6 ms.
   El 2,45 % de errores y tres umbrales fallidos impiden afirmar cumplimiento integral.
8. Despliegue, DNS, TLS y CDN tienen comprobaciones fechadas.
   El despliegue continuo publica en Azure cada cambio que supera las verificaciones.
9. La entrega es académica y no sustituye servicios oficiales.
   No acredita reducción de daños, mejora real de respuesta o disponibilidad garantizada.

## 16. Recomendaciones y trabajo futuro

### 16.1 Cierre de evidencia

Completar 12.3 en Android con GPS, foto, panel, asignación, estados y retorno visual. Registrar revisión, fecha, referencias DEMO, errores y capturas sin datos personales. Adaptar el recorrido al alcance vigente sin login ciudadano obligatorio. Archivar operational-mvp después de resolver sus pendientes.

Agregar al pipeline la aplicación controlada de migraciones y un entorno de staging previo a producción.

### 16.2 Rendimiento y continuidad

Repetir análisis volumétrico en MySQL Flexible. Medir lecturas no cacheadas, altas, fotos y despacho concurrente con datos sintéticos. Conservar errores, p95, p99 y tiempos por operación. No extrapolar la lectura ciudadana al resto del sistema.

Evaluar dos instancias iniciales o reglas que anticipen el pico, como recomienda la guía. Medir costo y tiempo de arranque antes de fijar capacidad estable. Probar pérdida de instancia y recuperación antes de afirmar alta disponibilidad.

Revisar crecimiento y archivo de notificaciones leídas. El análisis propone revisar las de más de 90 días; no es retención implementada. Considerar agregación espacial si crece el mapa. Una caché de incidentes exigiría revisar primero la retirada de casos sensibles.

### 16.3 Mantenibilidad y coherencia documental

Separar SQL y aplicación donde la complejidad lo justifique. Definir puertos de persistencia antes de atribuir Clean Architecture completa. Actualizar specs históricas de citizen-mobile y production-api-runtime. Incorporar una spec de caché con escenarios de coherencia distribuida.

Actualizar cifras desde resúmenes fechados y conservar omisiones por separado. Evitar que una versión histórica se interprete como navegación actual.

### 16.4 Validación operativa

Validar instituciones, sedes, coberturas, contactos y procedencia antes de usar datos reales. No convertir referencias revisadas o DEMO en recursos despachables sin autorización. Definir retención, respaldo y restauración; ejecutar una restauración comprobada. El esquema y un servicio gestionado no acreditan por sí solos recuperación.

Evaluar accesibilidad con procedimientos y usuarios representativos. Planificar iOS, tiendas e integración oficial como cambios de alcance propio. Las fuentes no acreditan esas entregas.

## 17. Referencias

Las referencias son documentos y artefactos del repositorio. Permiten revisar requisitos, diseño y resultados sin publicar credenciales. No se agregan estadísticas externas ni afirmaciones de impacto sin fuente.

1. [SRS](../01-requisitos/SRS.md): alcance, actores, RF, RNF, RN y aceptación.
2. [SDD](../02-diseno/SDD.md): vistas, datos, flujos, interfaz y OpenSpec.
3. [Arquitectura y patrones](../02-diseno/ARQUITECTURA_Y_PATRONES.md): revisión del 8 de diciembre; ejemplos y límites.
4. [Especificaciones funcionales](../03-implementacion/ESPECIFICACIONES_FUNCIONALES.md): criterios y pruebas.
5. [Convenciones](../03-implementacion/CONVENCIONES.md): HTTP, datos y matriz base.
6. [Plan y verificación](../04-pruebas/PLAN_Y_VERIFICACION.md): suites y evidencia.
7. [Análisis de base de datos](../04-pruebas/ANALISIS_BASE_DATOS.md): volumen, índices y caché.
8. [Evaluaciones](../04-pruebas/EVALUACIONES.md): resultados históricos fechados.
9. [Rúbrica](../04-pruebas/EVALUACION_RUBRICA.md): dieciséis criterios.
10. [Operación Azure](../05-despliegue/OPERACION_AZURE.md): publicación, DNS, escalado y CD.
11. [Guía k6](../../tests/load/README.md): perfiles y resultados.
12. [Resumen Azure del 12 de diciembre](../../tests/load/results/azure-progresivo-2000-2026-12-12.txt): métricas y umbrales.
13. [CI/CD](../../.github/workflows/ci.yml): jobs, dependencias y deploy-azure.
14. [OpenSpec](../../openspec/): capacidades, deltas y cambios.
15. [OpenAPI](../../packages/contracts/openapi.yaml): contrato y acceso.
16. [Jest](../../apps/api/jest.config.js): alcance de cobertura y umbrales.

## Anexos

### Anexo A. Enlaces

- Panel: https://app.gestionincidencias.cfd
- Login: https://app.gestionincidencias.cfd/login
- Swagger: https://app.gestionincidencias.cfd/api/docs/
- Ruta Swagger: `/api/docs`.
- Repositorio: https://github.com/Lucas-2389/Proyecto_incidencias_400par
- Contrato: [openapi.yaml](../../packages/contracts/openapi.yaml).

Los servicios de Azure se encienden para las demostraciones.

### Anexo B. Cuentas DEMO

Cuenta de referencia: `superadmin@demo.invalid`, etc. Las demás cuentas se preparan con semillas y configuración privada. No se incluyen contraseñas ni se infieren direcciones adicionales. Las cuentas y sedes DEMO no representan accesos o asignaciones institucionales reales.

### Anexo C. Limitaciones conocidas

- La prueba de carga en Azure registró 2,45 % de errores en el pico de 2 000 usuarios, antes de que el autoescalado añadiera instancias.
- El recorrido completo en un teléfono físico (reporte, atención en el panel y seguimiento) se demuestra en la presentación.
- Los datos institucionales son DEMO y no representan coberturas ni acuerdos reales.
