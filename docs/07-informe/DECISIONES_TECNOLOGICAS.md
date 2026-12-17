# Tecnologías para explicar el proyecto

## Decisiones tecnológicas

Las versiones con `^` son rangos declarados, no versiones instaladas comprobadas. Flutter corresponde al SDK fijado en CI; Dart es el requisito del proyecto. Las razones son una explicación arquitectónica del uso observado. Salvo la decisión de evitar microservicios, las alternativas son comparaciones didácticas: las fuentes no acreditan que el equipo las haya evaluado formalmente.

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

## Componentes en la nube que usamos

Configuración documentada, no comprobación en vivo. Chile Central se eligió por ser la región permitida más cercana a Ayacucho en la suscripción Azure for Students. Esto combina la restricción de regiones de esa suscripción con cercanía a Perú; no implica que todas las suscripciones tengan la misma política ni una latencia garantizada.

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

Existió un perfil anterior con Render, Aiven y Cloudinary; Render y Aiven permanecen como entorno aparte según la guía. Las fuentes acreditan Azure for Students, cuidado del crédito y autoescalado probado, pero no una decisión explícita de migrar por créditos o por reunir servicios en una sola nube. No atribuimos esos motivos como hechos históricos.

## Cómo explicarlo en 2 minutos

Nuestro sistema conecta una aplicación Android para ciudadanos con un panel web para el personal institucional. Usamos Flutter para construir la app e integrar ubicación y fotografías. En el panel usamos React con Vite y componentes compartidos para mantener una interfaz consistente. Los mapas utilizan flutter_map en la app y Leaflet en el panel, con OpenStreetMap como base cartográfica.

Ambos clientes se comunican con una API hecha en Node.js y Express. Organizamos el backend como un monolito modular: separamos responsabilidades sin administrar varios servicios independientes. Solo la API accede a MySQL, donde guardamos reportes, asignaciones y datos geográficos con SRID 4326. Protegemos las sesiones con JWT y renovación mediante refresh tokens; las contraseñas se almacenan mediante hash con bcrypt.

Documentamos las rutas con OpenAPI y Swagger UI. Con OpenSpec registramos requisitos, escenarios y tareas. Verificamos cada parte con pruebas de API, interfaz, Flutter, navegador y carga con k6.

En Azure, App Service sirve el panel y la API, mientras MySQL Flexible conserva los datos. Guardamos las fotos en almacenamiento persistente compartido. Cloudflare proporciona DNS, proxy HTTPS y caché de archivos estáticos. Elegimos Chile Central por las regiones permitidas de nuestra suscripción estudiantil y su cercanía a Perú.

GitHub Actions prueba y despliega con identidad federada. Probamos autoescalado en S1, pero después volvimos a B1. Reconocemos que hubo errores durante los picos: escalar no garantiza ausencia de fallos.

## Preguntas probables sobre tecnologías (8) con respuesta modelo

1. **¿Por qué un monolito modular?** Porque permite mantener un despliegue de API y panel, separando dominios dentro del código. Los microservicios exigirían coordinar más servicios y transacciones para este alcance.
2. **¿Flutter significa que entregaron también iOS?** No podemos afirmarlo. La entrega y la compilación verificables corresponden a Android. Flutter permite compartir código, pero cada plataforma exige su propia validación.
3. **¿Por qué MySQL para un mapa?** Además de relaciones y transacciones, almacena puntos y polígonos con SRID 4326 y permite consultas espaciales. El mapa dibuja; la API consulta y aplica permisos y coberturas.
4. **¿OpenSpec y OpenAPI hacen lo mismo?** OpenSpec organiza comportamiento esperado, decisiones y tareas. OpenAPI describe el contrato HTTP; Swagger UI permite consultarlo y explorar las operaciones.
5. **¿JWT cifra la contraseña?** JWT acredita solicitudes; no sustituye el hash de contraseña. Usamos bcrypt para ese hash y refresh tokens para renovar la sesión. La API sigue comprobando roles y ámbito.
6. **¿Cloudflare guarda todos los datos y fotos?** No. En la comprobación documentada, almacena archivos estáticos; API y HTML son DYNAMIC. MySQL conserva datos y metadatos, y las fotos están en `/home/evidence` de App Service con acceso controlado por la API.
7. **¿El autoescalado demostró capacidad ilimitada?** No. En S1 pasó de una a tres instancias, pero la prueba Azure registró 2,45 % de errores y lecturas servidas desde caché pública. No demuestra el mismo comportamiento para escrituras ni para todo el despacho.
8. **¿Por qué Chile Central y cómo publican cambios?** Es la región permitida más cercana a Ayacucho en nuestra suscripción estudiantil. GitHub Actions publica después de pasar los controles y se autentica con OIDC; las migraciones requieren un procedimiento separado.

### Fuentes y límites de verificación

- [Dependencias API](../../apps/api/package.json), [panel](../../apps/admin/package.json), [app](../../apps/mobile/pubspec.yaml), [Node](../../.nvmrc) y [Playwright](../../tests/e2e/package.json): rangos y versiones declaradas.
- [CI/CD](../../.github/workflows/ci.yml): Flutter fijado, MySQL efímero y controles de despliegue.
- [Operación Azure](../05-despliegue/OPERACION_AZURE.md): planes, región, TLS, almacenamiento, DNS y prueba de escalado.
- [Arquitectura y patrones](../02-diseno/ARQUITECTURA_Y_PATRONES.md), [SDD](../02-diseno/SDD.md) e [informe final](INFORME_FINAL.md): responsabilidades, SRID, UI, OpenSpec, perfil previo y límites. Para Azure y CI se priorizan la guía operativa y el workflow sobre las vistas históricas del SDD.
- [Contrato](../../packages/contracts/openapi.yaml): OpenAPI 3.0.3. [Guía de carga](../../tests/load/README.md) e informe final: versiones k6 por entorno, sin asumir una versión única ni que CI la fije.

No se verificaron versiones instaladas exactas de los paquetes con rangos, parche de Node/Dart/MySQL en Azure, versión ejecutable actual de OpenSpec, planes comerciales de Cloudflare/GitHub/Entra ID ni recepción push móvil. OpenSpec 1.14 es una versión documentada en el SDD. No se consultó infraestructura en vivo. El README de carga contiene una frase general de umbrales aprobados que no debe extenderse a Azure: el informe final registra fallos en esa prueba.
