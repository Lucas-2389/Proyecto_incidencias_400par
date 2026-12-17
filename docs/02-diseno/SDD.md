# Descripción del diseño de software (SDD)

## Plataforma de gestión de incidencias

Universidad Nacional de San Cristóbal de Huamanga · Ingeniería de Sistemas · Arquitectura de Software
Versión documental: 1.4 · Actualización: 8 de diciembre de 2026 · Organización inicial: 20 de octubre de 2026
Estado: preparado para revisión académica; diseño contrastado con el código versionado, sin nueva certificación del servicio remoto.

## Contenido

- [1. Introducción y alcance técnico](#1-introducción-y-alcance-técnico)
- [2. Arquitectura del sistema](#2-arquitectura-del-sistema)
  - [2.1 Contexto (C1)](#21-contexto-c1)
  - [2.2 Contenedores (C2)](#22-contenedores-c2)
  - [2.3 Componentes del backend (C3)](#23-componentes-del-backend-c3)
  - [2.4 Organización del código](#24-organización-del-código)
  - [2.5 Componentes de los clientes](#25-componentes-de-los-clientes)
- [3. Diseño de datos](#3-diseño-de-datos)
  - [3.1 Modelo entidad-relación principal](#31-modelo-entidad-relación-principal)
    - [3.1.1 Identidad y organización](#311-identidad-y-organización)
    - [3.1.2 Incidentes y recursos](#312-incidentes-y-recursos)
    - [3.1.3 Ubicación, evidencias e idempotencia](#313-ubicación-evidencias-e-idempotencia)
    - [3.1.4 Información pública y trazabilidad](#314-información-pública-y-trazabilidad)
  - [3.2 Inventario del esquema por migración](#32-inventario-del-esquema-por-migración)
  - [3.3 Integridad, geografía y evidencias](#33-integridad-geografía-y-evidencias)
- [4. Diseño de componentes e interfaces](#4-diseño-de-componentes-e-interfaces)
  - [4.1 Responsabilidades y ubicación](#41-responsabilidades-y-ubicación)
  - [4.2 Cobertura y centrales de derivación](#42-cobertura-y-centrales-de-derivación)
  - [4.3 Contrato HTTP y health checks](#43-contrato-http-y-health-checks)
  - [4.4 Flujo de reporte y fotografía](#44-flujo-de-reporte-y-fotografía)
  - [4.5 Conectividad, geografía y avisos](#45-conectividad-geografía-y-avisos)
  - [4.6 Verificación y despacho](#46-verificación-y-despacho)
  - [4.7 Estados de atención](#47-estados-de-atención)
- [5. Diseño de interfaz de usuario](#5-diseño-de-interfaz-de-usuario)
  - [5.1 Navegación ciudadana](#51-navegación-ciudadana)
  - [5.2 Panel institucional](#52-panel-institucional)
- [6. Seguridad y decisiones de diseño](#6-seguridad-y-decisiones-de-diseño)
- [7. Despliegue y límites de evolución](#7-despliegue-y-límites-de-evolución)
  - [7.1 Perfiles de ejecución](#71-perfiles-de-ejecución)
  - [7.2 Inicio y cierre](#72-inicio-y-cierre)
  - [7.3 Integración continua](#73-integración-continua)
  - [7.3.1 Escalabilidad horizontal y caché](#731-escalabilidad-horizontal-y-caché)
  - [7.4 Capas regionales y estabilidad del mapa](#74-capas-regionales-y-estabilidad-del-mapa)
  - [7.5 Interacción y reserva de recursos](#75-interacción-y-reserva-de-recursos)
  - [7.6 Sistema visual del panel](#76-sistema-visual-del-panel)
  - [7.7 Referencias documentales](#77-referencias-documentales)
  - [7.8 Interfaz Android](#78-interfaz-android)
- [8. Desarrollo guiado por especificaciones (OpenSpec)](#8-desarrollo-guiado-por-especificaciones-openspec)
  - [8.1 Enfoque](#81-enfoque)
  - [8.2 Estructura de artefactos](#82-estructura-de-artefactos)
  - [8.3 Ciclo de un cambio](#83-ciclo-de-un-cambio)
  - [8.4 Capacidades especificadas](#84-capacidades-especificadas)
  - [8.5 Historial de cambios archivados](#85-historial-de-cambios-archivados)
  - [8.6 Cambios activos](#86-cambios-activos)
  - [8.7 De la especificación a la prueba](#87-de-la-especificación-a-la-prueba)
- [9. Referencias y trazabilidad](#9-referencias-y-trazabilidad)

## 1. Introducción y alcance técnico

Este documento describe cómo se estructura la solución que responde al [SRS](../01-requisitos/SRS.md). Contiene vistas de arquitectura, modelo de datos, componentes, interfaces y decisiones técnicas. Los requisitos completos, las tareas y los resultados de pruebas tienen documentos separados.

El diseño vigente combina una app Android Flutter, un panel React y una API Node.js/Express organizada como monolito modular. La API es la única que accede a MySQL. El perfil productivo documentado utiliza Render, Aiven MySQL con TLS y Cloudinary para evidencias; el desarrollo conserva Docker Compose y almacenamiento local configurable. El reporte ciudadano y las consultas públicas no requieren login. Perfil y Mis reportes usan sesión ciudadana; el panel exige sesión institucional.

## 2. Arquitectura del sistema

La API concentra las reglas de acceso y el acceso a datos. Las vistas siguientes separan actores, dependencias y responsabilidades.

### 2.1 Contexto (C1)

Esta vista muestra las acciones de cada actor; sigue las flechas desde el actor hasta la tarea que puede realizar. El reporte invitado y el seguimiento privado con sesión son accesos distintos.

```mermaid
flowchart LR
  C[Ciudadano] --> R[Reportar con ubicación y foto opcional]
  C --> P[Consultar mapa público, directorio y alertas]
  C --> M[Consultar reportes propios con sesión]
  O[Operador] --> T[Registrar reporte telefónico]
  O --> V[Verificar y completar triaje]
  O --> D[Asignar sede y recursos y avanzar atención]
  O --> F[Gestionar derivaciones autorizadas]
  A[Administrador institucional] --> V
  A --> D
  A --> F
  A --> G[Gestionar sedes, cobertura, cuentas y recursos del ámbito]
  A --> E[Gestionar directorio del ámbito y alertas]
  S[SuperAdministrador] --> G2[Configurar instituciones, sedes, cuentas y centrales]
  S --> K[Gestionar catálogo, referencias y alertas]
  S --> H[Supervisar incidentes y consultar auditoría]
  S --> E
```

Las instituciones atendidas son PNP, SAMU, Bomberos y Municipalidad/Serenazgo. No hay integración automática acreditada con sus sistemas oficiales.

### 2.2 Contenedores (C2)

Esta vista muestra los clientes y servicios del perfil publicado; las flechas indican solicitudes y dependencias, y la línea discontinua señala el envío FCM opcional. Cloudflare solo puede almacenar las respuestas públicas permitidas por las cabeceras y su configuración.

```mermaid
flowchart LR
  M[App Android con Flutter] -->|HTTPS| C[Cloudflare DNS y CDN]
  W[Panel web con React] -->|HTTPS| C
  C --> A[API Node y Express en Render]
  A -->|Sirve compilación del panel| W
  A -->|Consultas con TLS| D[(MySQL en Aiven)]
  A -->|Fotos privadas| F[Cloudinary]
  A --> N[Emisor de notificaciones]
  N -.->|Si está configurado| P[Firebase Cloud Messaging]
  P -.->|Dispositivos registrados| M
  W -->|Consulta avisos por API| A
```

React y Express se publican desde el mismo servicio; el build está en `apps/admin/dist`. Las solicitudes privadas no se resuelven en el cliente: Express comprueba identidad y ámbito. Android centraliza el origen de la API en `apps/mobile/lib/core/config.dart`; React en `apps/admin/src/config.js`. Las teselas y la búsqueda geográfica dependen del proveedor configurado; el mapa conserva atribución y no debe descargar teselas masivamente.

### 2.3 Componentes del backend (C3)

Esta vista muestra los grupos montados por `apps/api/src/http/router.js`; lee desde el router hacia los módulos y sus dependencias. Las conexiones con autenticación, caché y auditoría no representan una cadena obligatoria para todas las rutas.

```mermaid
flowchart TB
  R[Router de versión uno] --> AU[Autenticación y perfil]
  R --> I[Incidentes, catálogo y evidencias]
  R --> D[Despacho, sugerencias, asignaciones y derivaciones]
  R --> G[Consultas geoespaciales]
  R --> T[Territorio]
  R --> O[Instituciones, sedes, referencias, cobertura y usuarios]
  R --> RE[Recursos de unidades y personal]
  R --> DI[Directorio]
  R --> AL[Alertas]
  R --> N[Notificaciones]
  R --> AD[Consulta de auditoría]
  R --> AM[Middleware de auditoría de mutaciones]
  I --> SEC[Autenticación, roles y ámbito]
  D --> SEC
  G --> SEC
  O --> SEC
  RE --> SEC
  DI --> SEC
  AL --> SEC
  N --> SEC
  AD --> SEC
  I --> CA[Caché pública local]
  G --> CA
  T --> CA
  DI --> CA
  AL --> CA
  I --> T
  I --> D
  D --> N
  I --> EV[Almacén de evidencias]
  O --> AW[Escritura de auditoría]
  DI --> AW
  AU --> DB[Pool MySQL compartido]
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

Los módulos comparten proceso y base, no son microservicios. Configuración, transporte HTTP y operaciones de dominio tienen archivos separados. El pool se crea centralmente en `src/db/pool.js`; las operaciones sensibles utilizan las verificaciones de autorización del servidor.

### 2.4 Organización del código

Cada contenedor de la vista C2 tiene su carpeta en el monorepo, y dentro de ella el código se agrupa por dominio:

| Carpeta | Contenedor o componente | Organización interna |
| --- | --- | --- |
| `apps/api/src` | API Express (monolito modular) | Un módulo por dominio: `incidents`, `dispatch`, `auth`, `institutions`, `resources`, `territory`, `geospatial`, `directory`, `alerts`, `notifications`, `audit`; infraestructura en `http`, `db`, `config`, `health`. |
| `apps/admin/src` | Panel React | `pages/` (una pantalla por ruta), `components/` agrupado en `layout`, `shared`, `incidents`, `territory`, `organization` y `ui` (shadcn/ui), `hooks/` (operaciones de incidentes y despacho), `lib/` (sesión, etiquetas, periodos de mapa e íconos), `api/` (cliente HTTP) y `test/`. |
| `apps/mobile/lib` | App Flutter | `screens/` (una pantalla por archivo), `widgets/` (componentes compartidos) y `core/` (API, configuración, tema, territorio y almacenamiento local). |
| `packages/contracts` | Contrato HTTP | `openapi.yaml`, verificado por las pruebas de la API. |
| `tests` | Pruebas de sistema | `e2e/` (Playwright) y `load/` (k6). |
| `openspec` | Especificaciones | `specs/` por capacidad y `changes/` con su archivo. |
| `docs` | Documentación | Por etapa: `01-requisitos`, `02-diseno`, `03-implementacion`, `04-pruebas`, `05-despliegue`, `06-anexos`. |

### 2.5 Componentes de los clientes

El panel separa páginas, controles compartidos y sesión; sigue las flechas para ver qué componentes y hooks usa cada pantalla hasta llegar al cliente HTTP.

```mermaid
flowchart TB
  IN[Incidentes] --> TR[Triaje, ubicación, prioridad y derivaciones]
  IN --> HO[Hooks de operaciones y operadores]
  IN --> UI[Controles compartidos y consultas remotas]
  DA[Dashboard e historial] --> UI
  MA[Mapa operativo] --> TE[Límites y selectores de distrito]
  MA --> SR[Referencias de sedes]
  MA --> UI
  OR[Organización] --> SE[Gestor de sedes y registro de referencias]
  OR --> TE
  OR --> UI
  RE[Recursos y directorio] --> UI
  LO[Acceso y perfil] --> SS[Contexto de sesión]
  NA[Menú de cuenta y notificaciones] --> SS
  TR --> SS
  HO --> SS
  UI --> SS
  SE --> SS
  SS --> API[Cliente API]
  API --> EX[API Express]
  IN --> ET[Etiquetas de estados]
  DA --> PE[Periodos del mapa]
  MA --> ET
  MA --> PE
```

La app comparte servicios de envío, almacenamiento y API entre pantallas; las flechas muestran estas dependencias. Perfil y Mis reportes requieren sesión, mientras Reportar y las consultas públicas admiten invitados.

```mermaid
flowchart TB
  APP[Aplicación y navegación] --> IN[Presentación e inicio]
  APP --> R[Reporte]
  APP --> M[Mapa público]
  APP --> DI[Directorio]
  APP --> AL[Alertas]
  APP --> MI[Mis reportes]
  APP --> PR[Perfil]
  R --> SU[Servicio de envíos]
  SU --> PL[Repositorio de pendientes]
  SU --> API[Cliente API y almacenamiento seguro]
  R --> GPS[Ubicación con GPS o selección en mapa]
  R --> FO[Selector de fotografía]
  R --> DE[Detalle público]
  M --> DE
  DE --> FA[Favoritos públicos]
  M --> FA
  DI --> CO[Caché de contactos y llamadas]
  DI --> API
  AL --> API
  MI --> API
  PR --> API
  M --> API
  IN --> WI[Widgets comunes]
  R --> WI
  PR --> WI
  APP --> TH[Tema y configuración]
  API --> EX[API Express]
```

## 3. Diseño de datos

MySQL conserva los datos operativos y las restricciones de integridad. Las migraciones son la referencia física del esquema.

### 3.1 Modelo entidad-relación principal

El modelo se divide en cuatro vistas para leer las relaciones sin concentrarlas en un solo gráfico. Las claves PK y FK identifican columnas físicas y las cardinalidades distinguen vínculos obligatorios y opcionales.

#### 3.1.1 Identidad y organización

Esta vista relaciona usuarios, roles, membresías y sedes; sigue las relaciones desde la identidad hasta su ámbito institucional. Se conservan los nombres físicos para contrastarlos con las migraciones.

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

#### 3.1.2 Incidentes y recursos

Esta vista relaciona el incidente con categorías, asignaciones y recursos; sigue las claves foráneas para distinguir el caso global de la atención por institución. Se omiten los atributos descriptivos.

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

#### 3.1.3 Ubicación, evidencias e idempotencia

Esta vista separa la ubicación, las fotos y las claves de reintento del incidente; lee las cardinalidades para ver qué datos son opcionales. La clave de ubicación también es foránea y permite como máximo una fila por incidente.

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

#### 3.1.4 Información pública y trazabilidad

Esta vista muestra contactos, alertas, avisos, auditoría y referencias; sigue las relaciones para identificar su usuario o ámbito. El distrito declarado de una referencia documental no implica una clave foránea hacia districts.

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

Las cuatro vistas son parciales y no incluyen las centrales y derivaciones de la migración 016; la ubicación se crea junto al reporte en el flujo normal. Los catálogos territoriales y roles usan identificadores numéricos; usuarios, instituciones e incidentes emplean identificadores de texto según las migraciones. El reportante es nullable para admitir invitados. El esquema completo también contiene directorio, alertas, avisos, auditoría, límites de frecuencia y credenciales de sesión.

### 3.2 Inventario del esquema por migración

El inventario identifica el alcance de cada SQL versionado, incluida la optimización de la bandeja en la migración 017.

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

La tabla técnica de control se define en [el ejecutor de migraciones](../../apps/api/src/db/migrations.js). El SQL versionado es la referencia física de columnas, índices, claves foráneas y restricciones; esta tabla no es una instrucción para ejecutar cambios. No se ejecutan migraciones al reorganizar la documentación.

### 3.3 Integridad, geografía y evidencias

Las restricciones de base y las validaciones de aplicación protegen consistencia, posición y archivos adjuntos.

- InnoDB, claves primarias, claves foráneas, índices únicos y restricciones CHECK expresan integridad. La referencia del incidente es única; la idempotencia se controla por ámbito y clave en `client_requests`.
- Puntos y polígonos usan SRID 4326 e índices espaciales según el SQL. El código y las funciones GIS deben conservar la convención de ejes; no intercambiar latitud/longitud al construir o leer geometrías.
- `incidents.status` distingue `reported, verifying, assigned, en_route, attending, resolved, closed`. La verificación se guarda separadamente en `verification_status`: un duplicado o falso no es otro estado de atención.
- MySQL conserva metadatos de foto: incidente, clave del proveedor (`object_key`), proveedor, URL segura, MIME, tamaño y creación. El binario no se almacena como BLOB. Migración 011 añade proveedor y URL; Cloudinary mantiene los objetos privados.
- La retención final, los respaldos y la recuperación requieren una política operativa aprobada; no se deduce que estén validados por existir el esquema.

## 4. Diseño de componentes e interfaces

Los módulos separan reporte, autorización, despacho y trazabilidad. Los flujos siguientes explican qué valida el servidor y qué conserva cada cliente.

### 4.1 Responsabilidades y ubicación

Cada dominio mantiene sus operaciones junto a sus reglas; configuración y ciclo de vida quedan en infraestructura.

| Componente | Diseño y archivos |
| --- | --- |
| Configuración | `apps/api/src/config/` carga y valida entorno; diferencia modo local/productivo. |
| Acceso | `auth/` resuelve credenciales, JWT, renovación, roles y ámbito. |
| Instituciones/territorio | `institutions/` y `territory/` separan organización, sedes y cobertura. |
| Incidentes | `incidents/` valida reporte, idempotencia, consultas y fotos. |
| Despacho/recursos | `dispatch/` y `resources/` gestionan asignaciones, personal y estados. |
| Información pública | `geospatial/`, `directory/` y `alerts/` limitan la información publicada. |
| Trazabilidad | `audit/` y `notifications/` registran eventos y avisos. |
| Infraestructura | `db/`, `health/`, `lifecycle.js` y `server.js` gestionan conexiones, diagnóstico y ciclo de vida. |

### 4.2 Cobertura y centrales de derivación

La bandeja ordena por `created_at DESC, id DESC` y consulta páginas de hasta 200 filas. `dispatch/operations.js` autoriza cada lote mediante `incidentScopes` antes de ejecutar `assessRoutingBatch`; `dispatch/routing-batch.js` comparte el cálculo espacial solo entre puntos con igual WKB y SRID dentro de la petición, sin sustituirlos por centroides ni añadir caché global.

La elegibilidad territorial usa `ST_Intersects` para incluir puntos sobre el borde de cobertura, conservando institución, categoría, membresía y asignaciones autorizadas. La supervisión identifica reportes sin receptor sin alterar su estado operativo.

La migración `016_referral_centers.sql` incorpora `referral_centers`, `incident_referrals` e `incident_referral_history`. Una central tiene ámbitos distritales explícitos, independientes de la cobertura operativa. Ante falta de receptor local elegible, una central principal configurada recibe el caso; puede remitirlo a una sede autorizada de su institución. Aceptación o rechazo quedan auditados; aceptar no despacha recursos. El superadministrador configura y supervisa, mientras administradores institucionales y operadores ejecutan la atención. Desactivar o cambiar un ámbito con derivaciones pendientes está restringido.

### 4.3 Contrato HTTP y health checks

La documentación interactiva se sirve en `/api/docs` (Swagger UI) y el contrato en JSON en `/api/docs/openapi.json`, sobre el mismo servidor de la API. Ambos se generan desde `packages/contracts/openapi.yaml` mediante `apps/api/src/http/docs.js`.

El contrato normativo de las rutas es [OpenAPI](../../packages/contracts/openapi.yaml). Las operaciones funcionales usan `/api/v1`. `GET /api/health` verifica HTTP y `GET /api/health/database` ejecuta una consulta mínima real; un fallo de base devuelve un error seguro sin convertir la comprobación HTTP en una consulta SQL.

Las rutas públicas incluyen catálogo, reporte invitado, directorio, alertas, mapa de calor y consultas individuales públicas de incidentes según contrato. Las operaciones institucionales, los puntos exactos y la lectura de evidencias requieren autorización. Express sirve HTML y assets desde una ruta calculada con `__dirname`, independiente de `process.cwd()`; el fallback SPA excluye `/api` y archivos inexistentes. HTML usa `no-cache`; JS/CSS con hash bajo assets permiten caché larga. CORS se aplica a la API y no bloquea el servido estático.

### 4.4 Flujo de reporte y fotografía

Esta secuencia muestra el reporte y la subida posterior de la foto; léela de arriba abajo, siguiendo las solicitudes entre cliente, API y servicios. Los bloques alternativos distinguen reintento idéntico, conflicto y solicitud nueva.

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

El permiso de invitado tiene propósito exclusivo de subida, alcance de un incidente y vencimiento de 24 horas desde su creación; no permite lectura. Repetir el reporte idempotente no renueva ese plazo. Flutter conserva el permiso en almacenamiento seguro, separado del comprobante. La API admite JPEG/PNG/WebP hasta 5 MB y tres fotos por reporte; valida contenido y limpia metadatos. El adaptador productivo transmite buffers a Cloudinary; no depende de disco persistente del servidor. Ante fallo, conserva el reporte y permite reintento dentro de los límites. La lectura privada pasa por la API y la autorización, no por publicar enlaces permanentes al ciudadano.

### 4.5 Conectividad, geografía y avisos

Flutter conserva pendientes de envío y reintenta al recuperar conexión o reanudar la app. Esta cola técnica no es un historial privado de incidentes resueltos. La clave idempotente evita nuevas altas por reintentos.

El mapa institucional muestra puntos filtrados por autorización. El mapa público de calor agrega celdas con al menos tres incidentes por categoría y usa 0,2 grados en categorías sensibles y 0,05 en las demás. La consulta limita intervalo y filas.

El mapa móvil usa `/public/incidents` y `/public/incidents/{id}` con proyección mínima de referencia, categoría, distrito, estado, fecha y centro de una celda fija de 0,01 grados. Los índices se limitan a celdas geográficas válidas. Ambas rutas excluyen en SQL categorías y subcategorías sensibles y responden con `Cache-Control: no-store`. El listado admite categoría, distrito y fechas opcionales, con siete días por defecto, máximo 90 días y 5000 incidentes elegibles. El detalle aplica la misma exclusión y permite actualizar favoritos antiguos. Los favoritos guardan solo identificadores en SharedPreferences y se consultan desde Mapa. La aproximación espacial tiene límites frente a correlaciones con información externa.

Los avisos internos se persisten en MySQL. FCM es opcional y condicionado a configuración; un fallo push no debe deshacer la operación principal. La app consulta alertas públicas y puede restaurar la sesión ciudadana mediante `core/api.dart`.

### 4.6 Verificación y despacho

Esta secuencia muestra cómo el operador verifica y asigna un reporte; léela de arriba abajo y distingue las comprobaciones previas de la transacción de reserva. Las rutas abreviadas son relativas a `/api/v1`.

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

Verificación, triaje y asignación son acciones separadas. La creación de asignación no exige verificación `verified` ni triaje completo; valida ámbito, cobertura o derivación aceptada y disponibilidad real en el servidor.

### 4.7 Estados de atención

El ciclo del incidente muestra los estados operativos; sigue las flechas y sus condiciones. La verificación se guarda en otro campo y añadir una asignación puede devolver el incidente a asignado antes de su resolución.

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

El ciclo de cada asignación avanza un hito por vez; sigue las flechas desde su creación hasta el cierre. Resolver pone las unidades en retorno y cerrar libera unidades y personal; el incidente cierra cuando todas sus asignaciones están cerradas.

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

## 5. Diseño de interfaz de usuario

La interfaz prioriza tareas frecuentes y mantiene visibles los estados de carga, error y resultado. Los permisos se comprueban en la API aunque la pantalla oculte acciones.

### 5.1 Navegación ciudadana

Inicio → Reportar / Mapa / Contactos; el menú añade Alertas, Conoce la app, Perfil y Mis reportes. Perfil permite iniciar sesión; Mis reportes requiere autenticación (`apps/mobile/lib/app.dart`). El reporte se abre sin introducción obligatoria, registro o login. La referencia indica recepción, no denuncia formal. Mis reportes consulta el historial privado del ciudadano autenticado. Los datos de una vista pueden mostrarse durante el uso; los pendientes técnicos conservados para reintento tienen propósito distinto de seguimiento privado.

```text
┌──────────────────────────────┐
│ Incidencias · Sin cuenta     │
│ ¿Qué ocurrió?                │
│ [ Reportar una incidencia ]  │
│ Mapa  ·  Contactos · Alertas │
├──────────────────────────────┤
│ Tipo de reporte              │
│ Descripción                  │
│ Lugar: GPS / buscar / mapa   │
│ Teléfono de contacto opcional│
│ [Añadir foto]  [Enviar]      │
└──────────────────────────────┘
```

Esquema conceptual de jerarquía, no captura de una ejecución nueva. Se usan tema Material 3, acento azul #002FA7, fondos suaves, tarjetas con iconos y etiquetas, foco visible y mensajes de progreso/error. Los colores acompañan texto; los identificadores internos no sustituyen nombres comprensibles. Contactos tiene respaldo nacional cuando falla la API; cualquier llamada exige acción del usuario.

### 5.2 Panel institucional

El sistema visual usa shadcn/ui y Radix, Tailwind y Lucide, con DM Sans y Manrope. `apps/admin/src/style.css` concentra los tokens: acento #002FA7, texto #14213D y lienzo #F3F5F9. Botones, campos, tarjetas, tablas, diálogos y avisos comparten componentes; las prioridades y estados conservan etiquetas y colores semánticos.

La navegación plegable se adapta a pantallas pequeñas; las tablas extensas desplazan su contenedor. Los formularios tienen etiquetas y foco visible. El Popover de avisos admite Escape y retorno del foco, y solo marca lectura tras confirmación del servidor. Estas decisiones no equivalen a una auditoría WCAG completa.

Las rutas se cargan bajo demanda. Las consultas simultáneas de `useRemote` comparten la promesa; la actualización periódica conserva el contenido y se suspende con la pestaña oculta. El reporte telefónico bloquea el doble envío y conserva la clave idempotente para reintentar el mismo contenido. Historial y Auditoría reutilizan componentes con distinto ámbito; Configuración muestra únicamente las funciones disponibles.

```text
┌──────────────────────────────────────────────┐
│ Presentación pública → Iniciar sesión       │
├──────────────┬───────────────────────────────┤
│ Dashboard    │ Resumen operativo             │
│ Incidentes   │ Filtros · Bandeja · Detalle    │
│ Mapa         │ Mapa con etiquetas y leyenda   │
│ Recursos (*) │ Asignaciones y personal       │
│ Gestión (*)  │ Instituciones y auditoría     │
└──────────────┴───────────────────────────────┘
```

(*) Visibilidad según rol. El menú refleja permisos; no los concede. La portada se dirige a las entidades, sin tarjetas de llamadas ciudadanas. Los botones tienen estados de foco, hover, pulsación y deshabilitado; las acciones muestran confirmaciones o errores legibles. El detalle autorizado concentra la foto y el contacto opcional; no se publican en mapas abiertos. La [guía de usuarios](../05-despliegue/USUARIOS.md) explica permisos por perfil.

La gestión administrativa sigue Listado → Detalle → Edición, con formularios bajo demanda, filtros y paginación. Componentes React comunes unifican confirmaciones, acciones y estados; Información y Ubicación guardan únicamente sus campos. Los fondos azules suaves distinguen navegación y filtros; los colores semánticos acompañan etiquetas de estado. La referencia INDECI permite consultar las 11 provincias y 124 distritos, pero solo los distritos registrados pueden persistirse o autorizar derivaciones.

## 6. Seguridad y decisiones de diseño

La API aplica identidad, rol y ámbito antes de exponer datos o aceptar operaciones. Las decisiones siguientes protegen credenciales, conexiones y evidencias, con sus límites operativos.

| Decisión | Motivo y límite |
| --- | --- |
| Monolito modular | Mantener complejidad abordable para el equipo y separar responsabilidades sin microservicios. |
| Reporte sin login; gestión con login | Reducir pasos ciudadanos sin abrir información privada institucional. |
| Bcrypt, JWT y controles de ámbito | Almacenar hash, validar identidad y filtrar por institución/sede; una sesión no concede acceso global. |
| MySQL con cuenta de aplicación | Usar `incidencias_app`, nunca root ni avnadmin desde la API. |
| TLS verificable a Aiven | Cargar CA desde `DB_CA_PATH` y mantener `rejectUnauthorized: true`. |
| Evidencias privadas externas | Evitar BLOB y dependencia del disco efímero productivo; validar acceso antes de servirlas. |
| CORS acotado | Lista explícita en API, sin bloquear HTML/JS/CSS públicos. |
| Secretos solo en backend | Archivos privados ignorados; plantillas sin valores reales; logs sanitizados. |

El login tiene límites de intentos y los invitados límites propios. Estos controles no garantizan inmunidad frente a ataques. Los estados y límites compartidos entre instancias se describen en la sección 7.3.1. La política de retención y el uso de datos reales requieren revisión adicional.

## 7. Despliegue y límites de evolución

Se separa el perfil documentado en Render del objetivo de evaluación en Azure. Las pruebas locales y el workflow no acreditan por sí solos una publicación ni capacidad productiva.

### 7.1 Perfiles de ejecución

Cada perfil decide conexión y almacenamiento por entorno. Los datos de prueba se mantienen aislados de la operación.

| Perfil | Backend y datos | Evidencias |
| --- | --- | --- |
| Desarrollo | Node.js y MySQL Docker; desde Windows host/puerto configurables (habitualmente 127.0.0.1:3307), `DB_SSL=false`. | Adaptador local configurable. |
| Piloto publicado | Servicio Render que sirve React y API; Aiven MySQL 8.4.8 por TLS, base `incidencias`. | Cloudinary. |
| Pruebas aisladas | Base separada con sufijo de prueba; nunca la base operativa para fixtures. | Dobles o recursos de prueba explícitos. |

Si la API se ejecuta en Docker, el host y puerto internos de MySQL difieren de los publicados en Windows; se resuelve por entorno, no hardcodeando dos conexiones. El entorno local original registró MySQL 9.7.2; las migraciones y la evidencia de compatibilidad Aiven están en [su informe](../05-despliegue/MIGRACIONES_AIVEN.md).

### 7.2 Inicio y cierre

El servidor valida entorno, prepara dependencias, carga el CA cuando procede y configura Express antes de escuchar usando el puerto de entorno. Los errores de arranque registran etapa e información segura y terminan con código 1. El pool usa `mysql2/promise`, diez conexiones por defecto (configurable con `DB_CONNECTION_LIMIT`) y cola limitada; el cierre ordenado deja de aceptar solicitudes y cierra el pool. Render puede proporcionar el CA como Secret File; no se versiona su contenido. Procedimientos: [operación Render](../05-despliegue/OPERACION_RENDER.md).

### 7.3 Integración continua

Esta vista muestra los jobs de CI y el perfil de despliegue actual; sigue las dependencias y distingue la publicación externa a `ci.yml`. El job de E2E y carga espera a backend y web, y no a todos los jobs.

```mermaid
flowchart TD
  E[Solicitud de cambio o envío a rama configurada] --> M[Compilación móvil]
  E --> B[Backend y web]
  E --> D[Integración con MySQL]
  M --> MT[Flutter test]
  MT --> APK[Compila APK de producción]
  B --> RB[Compila React]
  RB --> BT[Pruebas API y contrato OpenAPI]
  BT --> RT[Pruebas React y revisión de espacios]
  B -->|Dependencia del job| EL[Extremo a extremo y carga]
  D --> MD[MySQL 8.4 aislado con migraciones y semillas]
  MD --> IT[Pruebas de integración de la API]
  EL --> ED[MySQL efímero y semillas]
  ED --> PW[Pruebas Playwright con Chromium]
  PW --> K[Pruebas cortas de carga con k6]
  K --> AR[Informes guardados también ante fallos]
  DP[Publicación fuera de ci.yml] -.-> R[Render sirve API y panel compilado]
  R --> AV[MySQL Aiven]
  R --> CL[Cloudinary]
```

El job de backend también ejecuta Jest con cobertura y conserva `api-coverage` como artefacto durante 14 días, incluso si falla una comprobación. El workflow no publica en Render ni Azure.

GitHub Actions comprueba API, React, OpenAPI y compilación Android. Las pruebas MySQL de integración se ejecutan en un servicio efímero aislado con migraciones y semillas del proyecto, sin credenciales ni acceso a producción. La prueba de reconciliación de semillas requiere otra base aislada y se omite si no está configurada. La publicación de código no aplica migraciones automáticamente: la 016 fue validada localmente y su aplicación productiva requiere preparación explícita.

### 7.3.1 Escalabilidad horizontal y caché

**Objetivo de evaluación.** El docente pide que el sistema soporte 10 000 usuarios. Suponemos que en el momento de mayor uso (una emergencia) está activo alrededor del 10 %, es decir unas 1 000 personas consultando a la vez. Ese escenario se midió con k6 ([`tests/load/usuarios-10000.js`](../../tests/load/README.md)) en el entorno local: 1 000 usuarios virtuales sin errores y p95 de 8,9 ms. La prueba progresiva (`progresivo-2000.js`) llegó a 2 000 usuarios sin errores y con p95 de 4,7 ms. Falta repetirlas contra el despliegue en la nube.

**Backend sin estado.** La API puede ejecutarse en varias instancias detrás de un balanceador si comparte configuración y servicios persistentes; la caché pública local no se comparte:

| Estado | Dónde vive | Por qué escala |
| --- | --- | --- |
| Sesión | Token JWT firmado | Cualquier instancia lo valida con el mismo `JWT_SECRET`. |
| Límites de solicitudes | Tablas de MySQL | Todas las instancias cuentan sobre el mismo registro. |
| Idempotencia de reportes | MySQL (`clientRequestId`) | Un reintento que llega a otra instancia no duplica el reporte. |
| Fotografías | Cloudinary (`UPLOAD_CONFIGURATION=cloudinary`) | No dependen del disco de una instancia. |
| Caché pública | Memoria de cada instancia | Es solo una copia de lectura con vencimiento corto (ver abajo). |

Dos variables preparan el despliegue con varias instancias:

- `TRUST_PROXY`: número de proxies delante de la API (Cloudflare y el balanceador de Azure = 2). Sin ella, todas las personas aparecerían con la IP del proxy y los límites por IP las bloquearían juntas.
- `DB_CONNECTION_LIMIT`: conexiones por instancia (10 por defecto). El total es instancias × límite, y debe quedar por debajo del máximo de conexiones del servidor MySQL (por ejemplo, 3 instancias × 15 = 45).

**Frontend.** El panel se compila a archivos estáticos con nombre por contenido (hash), que se sirven con `Cache-Control: immutable` y pueden almacenarse en un CDN configurado para ello; las rutas se cargan bajo demanda (`lazy`). La app Android solo consume la API, así que su escala depende del backend.

**Caché de datos.** Las consultas públicas que toda la ciudadanía pide al abrir la app se guardan en memoria con vencimiento ([`http/public-cache.js`](../../apps/api/src/http/public-cache.js)):

| Consulta | Vencimiento | Se limpia al |
| --- | --- | --- |
| `/public/alerts` | 30 s | crear, editar o quitar una alerta |
| `/public/directory` | 60 s | crear, editar, quitar o reactivar un contacto |
| `/catalog/categories` y subcategorías | 5 min | cambiar el catálogo |
| `/public/sites` | 5 min | vencer (las referencias se revisan pocas veces) |
| `/territory/*` (distritos y límites) | 10 min | vencer (la cartografía solo cambia con los scripts de carga) |

Si muchas personas piden lo mismo justo cuando la entrada venció, la API hace **una sola** consulta a MySQL y todas reciben ese resultado. Las respuestas llevan `X-Cache: HIT` o `MISS` (evidencia para k6) y `s-maxage`, para que Cloudflare también pueda guardarlas. Los reportes, la bandeja y todo lo privado siguen con `no-store`. Con varias instancias, un cambio se ve en las demás al vencer su copia; por eso las alertas tienen el vencimiento más corto.

Esta vista muestra una lectura de caché pública; sigue las decisiones desde la clave hasta HIT o MISS. Las solicitudes de una misma clave en curso comparten la promesa y solo el primer lector ejecuta el cargador.

```mermaid
flowchart TD
  L[Lectura pública] --> C{Entrada vigente para la clave}
  C -->|Sí| H[Respuesta con X-Cache HIT]
  C -->|No| V[Retira entrada vencida si existe]
  V --> P{Consulta de la misma clave en curso}
  P -->|Sí| E[Espera la promesa compartida]
  E --> H
  P -->|No| M[Registra consulta en curso y contabiliza MISS]
  M --> DB[Ejecuta cargador y consulta MySQL]
  DB --> OK{Consulta correcta}
  OK -->|Sí| G[Guarda valor con vencimiento y limita entradas]
  G --> RM[Respuesta con X-Cache MISS]
  OK -->|No| ER[Propaga error sin guardar respuesta]
  G --> F[Retira consulta en curso al finalizar]
  ER --> F
  H --> CC[Cache-Control público con max-age y s-maxage]
  RM --> CC
  CC --> CDN[CDN puede guardar según configuración y plazo]
```

Esta vista muestra la invalidación en routers con `invalidateOnWrite`; sigue la escritura hasta la finalización HTTP. Se vacía la caché local antes de escribir y otra vez si el estado final es menor que 400.

```mermaid
flowchart TD
  R[Solicitud al router con invalidación] --> M{Método de lectura o consulta de opciones}
  M -->|Sí| L[Continúa sin vaciar caché]
  M -->|No| V[Vacía entradas locales antes de continuar]
  V --> W[Procesa escritura y respuesta]
  W --> F[Evento de finalización de respuesta]
  F --> S{Estado HTTP menor que 400}
  S -->|Sí| V2[Vacía entradas locales otra vez]
  S -->|No| E[Conserva el vaciado inicial]
  V2 --> T[Otras instancias y CDN vencen por su plazo]
  E --> T
```

El vaciado no cancela consultas en curso, no invalida otras instancias ni purga Cloudflare. Pueden quedar datos anteriores hasta vencer el plazo local o del CDN; las cabeceras permiten caché, pero no demuestran una regla remota activa.

**Base de datos.** Las consultas frecuentes usan índices definidos en las migraciones y siempre llevan `LIMIT`. Con la caché, la lectura pública casi no llega a MySQL, que queda para reportes y operación. Si la carga creciera, el siguiente paso es subir el tamaño del servidor MySQL gestionado y, después, agregar una réplica de lectura para el mapa público. Con 50 000 incidentes sintéticos se revisaron los planes de ejecución. La migración 017 bajó la bandeja sin filtro de 68 ms a 3,4 ms. Leer el punto geográfico sin `ST_X`/`ST_Y` bajó el mapa público de 145 ms a 41 ms. Detalle y método en el [análisis de la base de datos](../04-pruebas/ANALISIS_BASE_DATOS.md).

**Despliegue objetivo (Azure).** Se propone Azure App Service para API y panel, con autoescalado de 1 a 3 instancias y Azure Database for MySQL. Cloudflare cubriría DNS y CDN, y Cloudinary conservaría las fotos. No es infraestructura confirmada ni capacidad medida. La publicación desde GitHub Actions requeriría ampliar el workflow.

Esta vista muestra el despliegue objetivo; las flechas continuas representan dependencias de ejecución y las discontinuas, autoescalado y publicación planificados.

```mermaid
flowchart LR
  U[App Android y navegador del panel] --> C[Cloudflare DNS y CDN]
  C --> AS[Azure App Service con API y panel]
  ES[Autoescalado planificado de una a tres instancias] -.-> AS
  AS -->|Conexión MySQL con TLS| DB[(Azure Database for MySQL)]
  AS -->|Fotos privadas| CL[Cloudinary]
  GH[GitHub Actions con publicación futura] -.->|Publica compilación| AS
  AS --> N[Notificaciones persistidas y envío opcional]
```



### 7.4 Capas regionales y estabilidad del mapa

La cartografía de consulta se mantiene separada de la cobertura operativa. `/territory/ayacucho/reference-boundaries` ofrece GeoJSON de INDECI con procedencia y checksum para 11 provincias y 124 distritos; la simplificación visual no modifica el resolvedor metropolitano ni acredita demarcación legal. `/ops/map/sites` exige rol operativo y publica nombre, entidad, tipo, distrito, punto e indicador DEMO, sin contactos ni recursos.

El mapa conserva la instancia Leaflet al filtrar y muestra actualización o error sin desmontarla. Las capas se activan bajo demanda; los puntos coincidentes se agrupan sin mover coordenadas. Solo Centrar zona o Ver sede cambian el encuadre por acción explícita; los límites distritales no ejecutan `fitBounds`. Los ejemplos se identifican y las sedes DEMO se excluyen por defecto. Véase [Mapa y referencias](MAPA_REFERENCIAS.md).

### 7.5 Interacción y reserva de recursos

La interfaz conserva perfil, seguridad, triaje y gestión de usuarios de sede. Unidades y Personal permiten edición y confirmación de baja; el formulario de sede mantiene visible el selector cartográfico. El cierre de sesión pide confirmación. La navegación y cabecera permanecen visibles y se adaptan a pantallas pequeñas.

La asignación exige sede y operador, con recursos opcionales. `personnel.available` se calcula según actividad y reservas no liberadas; la interfaz deshabilita recursos ocupados, pero solo los bloqueos y transacciones del servidor garantizan la reserva frente a concurrencia.

### 7.6 Sistema visual del panel

La paleta, los componentes y la accesibilidad se definen en [5.2](#52-panel-institucional). Las métricas del dashboard enlazan a la bandeja conservando periodo y distrito, y esta lee los filtros de la URL. `status=in_progress` agrupa `assigned`, `en_route` y `attending` antes de paginar; no añade un estado persistido. La tarjeta de tiempo abre atenciones del periodo y no representa otro informe estadístico.

### 7.7 Referencias documentales

`site_references` (migración 015) conserva entidad, distrito declarado, dirección, fuentes JSON, notas y coordenadas opcionales emparejadas. Una referencia pendiente no genera marcador ni admite despacho. `GET /admin/site-references` exige perfil operativo autenticado; `PATCH /admin/site-references/{id}` exige SuperAdministrador, transacción y auditoría. Se validan coordenadas, URL sin credenciales y pertenencia al interior del distrito regional con `ST_Contains`; retirar el punto conserva ficha e historial.

El inventario municipal cubre 124 distritos de 11 provincias y conserva direcciones divergentes, URL, fecha y checksum de fuentes INEI 2026 y gob.pe. No usa coordenadas de capitales para ubicar sedes. El importador explícito es local, exige desarrollo, usuario de base autorizado y revisor SuperAdministrador activo, es idempotente y conserva revisiones. El preparador de evaluación añade candidatos y ocho casos ficticios sin avisos ni asignaciones y rechaza producción y hosts remotos.

`locationHold` impide revisión automática de puntos que requieren revisar el edificio (`building_review_required`). Las correcciones aportadas se conservan separadas en `userLocationCorrection`, se revisan como `user_report` y no acreditan visita ni confirmación institucional. El estado documentado registra 34 referencias municipales con punto, cinco aportadas por usuarios; las referencias PNP y Bomberos conservan también procedencia y pendientes. Valores, fuentes y limitaciones: [guía del mapa](MAPA_REFERENCIAS.md) y [evaluaciones](../04-pruebas/EVALUACIONES.md#mapa-y-referencias--19-de-noviembre-de-2026).

### 7.8 Interfaz Android

`apps/mobile/lib/core/app_theme.dart` centraliza Material 3, acento #002FA7, superficies claras, bordes #C4CEDE, controles de al menos 48 px y foco visible. Inicio prioriza reporte y contactos; el formulario guía cuatro pasos sin exigir sesión. `ScreenIntro` y `MessageCard` comparten jerarquía visual. El mapa agrupa puntos coincidentes y permite recuperar el encuadre con Centrar zona.

El mapa público conserva posiciones aproximadas y no publica las referencias institucionales autenticadas ni habilita lectura de fotos privadas. `core/config.dart` centraliza la API y su configuración por ambiente.

## 8. Desarrollo guiado por especificaciones (OpenSpec)

OpenSpec separa requisitos verificables, decisiones y tareas por cambio. Este SDD resume el diseño y enlaza los artefactos que lo sustentan.

### 8.1 Enfoque

El sistema se construye con desarrollo guiado por especificaciones (*spec-driven development*) mediante OpenSpec 1.14 (`openspec/config.yaml`, `schema: spec-driven`). Ningún cambio funcional se implementa sin una especificación previa que defina el comportamiento esperado con requisitos normativos (DEBE) y escenarios verificables *Dado / Cuando / Entonces*. Este SDD resume el diseño resultante; las especificaciones de OpenSpec son la fuente verificable de cada comportamiento.

### 8.2 Estructura de artefactos

Las specs describen el comportamiento vigente y cada cambio mantiene propuesta, diseño y tareas separados. El archivo conserva los cambios terminados para trazabilidad.

```text
openspec/
  specs/<capacidad>/spec.md       Comportamiento vigente del sistema (fuente de verdad)
  changes/<cambio>/
    proposal.md                   Problema, motivación y alcance
    design.md                     Decisiones técnicas y alternativas descartadas
    tasks.md                      Tareas de implementación y verificación [ ] / [x]
    specs/<capacidad>/spec.md     Requisitos añadidos, modificados o retirados (delta)
  changes/archive/AAAA-MM-DD-<cambio>/   Cambios terminados, conservados para trazabilidad
```

### 8.3 Ciclo de un cambio

El flujo conecta requisitos, diseño, implementación y comprobación. Cada paso deja un artefacto revisable antes del archivo.

| Paso | Artefacto o comando | Resultado |
| --- | --- | --- |
| 1. Proponer | `proposal.md` | Problema y alcance acordados antes de programar. |
| 2. Especificar | `specs/<capacidad>/spec.md` del cambio | Requisitos y escenarios que luego se convierten en pruebas. |
| 3. Diseñar | `design.md` | Decisiones de arquitectura, datos e interfaz. |
| 4. Implementar | `tasks.md` | Código, migraciones y pruebas; cada tarea se marca al completarse. |
| 5. Validar | `openspec validate --all` | Formato y consistencia de specs y cambios. |
| 6. Archivar | `openspec archive <cambio>` | El delta se fusiona en `openspec/specs/` y el cambio pasa a `archive/`. |

Al archivar un cambio se actualiza la sección correspondiente de este SDD; así el documento académico y las especificaciones permanecen alineados.

### 8.4 Capacidades especificadas

Estado al 2 de diciembre de 2026: 17 capacidades y 108 requisitos vigentes; `openspec validate --all` aprueba 18 de 18 elementos.

| Capacidad | Alcance | Requisitos | Secciones del SDD |
| --- | --- | --- | --- |
| [`admin-dashboard`](../../openspec/specs/admin-dashboard/spec.md) | Indicadores y bandeja reciente del panel | 7 | 5 |
| [`admin-incident-detail`](../../openspec/specs/admin-incident-detail/spec.md) | Detalle, verificación y atención del incidente | 7 | 4, 5 |
| [`admin-navigation`](../../openspec/specs/admin-navigation/spec.md) | Menú por rol y rutas del panel | 4 | 5 |
| [`audit-trail`](../../openspec/specs/audit-trail/spec.md) | Historial de cambios y auditoría | 5 | 3, 6 |
| [`citizen-mobile`](../../openspec/specs/citizen-mobile/spec.md) | App Android: reporte, perfil, Mis reportes | 17 | 4, 5 |
| [`database-connectivity`](../../openspec/specs/database-connectivity/spec.md) | Conexión MySQL, TLS y diagnóstico | 7 | 2, 7 |
| [`emergency-directory`](../../openspec/specs/emergency-directory/spec.md) | Contactos de emergencia públicos | 4 | 4 |
| [`incident-dispatch`](../../openspec/specs/incident-dispatch/spec.md) | Enrutamiento y asignación a sedes | 11 | 4 |
| [`incident-reporting`](../../openspec/specs/incident-reporting/spec.md) | Registro del reporte ciudadano | 3 | 3, 4 |
| [`institutional-organization`](../../openspec/specs/institutional-organization/spec.md) | Instituciones, sedes y cuentas | 7 | 3, 4 |
| [`institutional-profile`](../../openspec/specs/institutional-profile/spec.md) | Perfil y contraseña institucional | 5 | 5, 6 |
| [`local-development-environment`](../../openspec/specs/local-development-environment/spec.md) | Entorno local reproducible | 5 | 7 |
| [`medical-triage`](../../openspec/specs/medical-triage/spec.md) | Triage rápido del reporte | 8 | 3, 4 |
| [`operational-incident-map`](../../openspec/specs/operational-incident-map/spec.md) | Mapa operativo del panel | 6 | 4, 5 |
| [`production-api-runtime`](../../openspec/specs/production-api-runtime/spec.md) | API en producción (HTTPS, CORS, caché) | 3 | 6, 7 |
| [`public-incident-map`](../../openspec/specs/public-incident-map/spec.md) | Mapa público con posiciones aproximadas | 4 | 4, 6 |
| [`territorial-coverage`](../../openspec/specs/territorial-coverage/spec.md) | Distritos y zonas de cobertura | 5 | 3, 4 |

### 8.5 Historial de cambios archivados

Los cambios terminados se conservan en [el archivo OpenSpec](../../openspec/changes/archive/), con propuesta, diseño, tareas y deltas. Incluyen entorno local, identidad, instituciones, despacho, territorio, panel y preparación productiva; su crónica no sustituye las especificaciones vigentes.

### 8.6 Cambios activos

El cambio activo conserva sus pendientes explícitos. Este resumen no sustituye su lista de tareas ni acredita una ejecución nueva.

| Cambio | Estado | Pendiente |
| --- | --- | --- |
| `operational-mvp` | 104 de 105 tareas | 12.3: recorrido E2E Android → API → MySQL → panel → Android con GPS, foto, despacho, mapa y auditoría, con evidencia registrada. Sus deltas (identidad y acceso, ciclo de vida, evidencias, recursos, alertas, consola institucional) se fusionarán en `openspec/specs/` al archivarlo. |

### 8.7 De la especificación a la prueba

Cada escenario de una spec se verifica con pruebas automatizadas: `node --test` en la API (unitarias y de integración con MySQL aislado), Vitest y Testing Library en el panel, y `flutter test` en la app. GitHub Actions (`.github/workflows/ci.yml`) ejecuta estas suites, el contrato OpenAPI y la compilación Android en cada push y pull request a `main`.

## 9. Referencias y trazabilidad

Estas referencias permiten contrastar requisitos, diseño y verificación sin duplicar sus contenidos.

- [Arquitectura y patrones](ARQUITECTURA_Y_PATRONES.md): estilo arquitectónico, patrones y SOLID.
- [Especificaciones funcionales](../03-implementacion/ESPECIFICACIONES_FUNCIONALES.md): comportamiento y criterios de aceptación.
- [SRS: requisitos y reglas](../01-requisitos/SRS.md), con identificadores RF/RNF/RN conservados.
- [Plan y verificación](../04-pruebas/PLAN_Y_VERIFICACION.md): gestión del trabajo y evidencia, fuera del SDD.
- [Contrato OpenAPI](../../packages/contracts/openapi.yaml), [migraciones](../../apps/api/migrations/README.md) y [backend](../../apps/api/README.md): fuentes contrastadas con este diseño.
- [OpenSpec](../../openspec/): specs verificables, diseño por change y tareas de implementación.

Este documento no declara conformidad certificada con un estándar externo ni aprobación académica; se organiza como descripción técnica separada de requisitos y tareas.
