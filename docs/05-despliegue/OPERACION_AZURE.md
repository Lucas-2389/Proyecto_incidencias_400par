# Operación del piloto en Azure

Despliegue de evaluación en la suscripción **Azure for Students**, región **Chile Central** (la región permitida más cercana a Ayacucho). Render y Aiven siguen siendo un entorno aparte; este despliegue no los modifica.

## Recursos

| Recurso | Nombre | Plan | Función |
| --- | --- | --- | --- |
| Grupo de recursos | `rg-incidencias` | — | Agrupa todo el piloto |
| Plan de App Service | `plan-incidencias` | B1 Linux, 1 instancia (S1 solo durante la prueba de escalado) | Cómputo |
| Web App | `incidencias-ayacucho` | Node 22 LTS, HTTPS obligatorio, Always On | API + panel en el mismo origen |
| MySQL Flexible Server | `mysql-incidencias-ayacucho` | Burstable B1ms, 20 GB, MySQL 8.0, TLS obligatorio | Base `incidencias` |

- Panel: https://app.gestionincidencias.cfd/login (por Cloudflare) y https://incidencias-ayacucho.azurewebsites.net/login (origen directo).
- API: `/api/v1`; salud: `/api/health`; salud MySQL: `/api/health/database`; Swagger: `/api/docs/`.
- Fotos: `EVIDENCE_DIR=/home/evidence`. En App Service Linux, `/home` es almacenamiento persistente compartido por todas las instancias, por eso sirve también al escalar.

## Variables de la Web App

Se configuran en *Configuración → Variables de entorno*, nunca en el repositorio.

| Variable | Valor |
| --- | --- |
| NODE_ENV / APP_ENV | production |
| DB_HOST | `mysql-incidencias-ayacucho.mysql.database.azure.com` |
| DB_PORT / DB_NAME / DB_USER | 3306 / incidencias / incidencias_app |
| DB_PASSWORD, JWT_SECRET | secretos generados al crear el entorno |
| DB_SSL / DB_CA_PATH | true / `certs/azure-mysql-ca.pem` (DigiCert Global Root G2, DigiCert Global Root CA y Microsoft RSA Root CA 2017) |
| UPLOAD_CONFIGURATION / EVIDENCE_DIR | local / `/home/evidence` |
| CORS_ORIGINS | `https://app.gestionincidencias.cfd,https://incidencias-ayacucho.azurewebsites.net` |
| PUBLIC_API_URL | `https://app.gestionincidencias.cfd/api/v1` |
| TRUST_PROXY | 2 (Cloudflare + balanceador de Azure) |
| DB_CONNECTION_LIMIT | 10 por instancia |
| SCM_DO_BUILD_DURING_DEPLOYMENT | false (el paquete ya trae `node_modules` para Linux) |

Comando de inicio: `node apps/api/src/server.js`. Ruta de comprobación de estado: `/api/health`.

Las credenciales del entorno (administrador de MySQL, usuario de aplicación, JWT y contraseña DEMO de Azure) están solo en `apps/api/.env.azure`, que Git ignora.

## Paquete de despliegue

El paquete reproduce la estructura del monorepo que la API necesita:

```text
apps/api/{src,migrations,scripts,data,certs,package.json,package-lock.json,node_modules}
apps/admin/dist
packages/contracts/openapi.yaml
```

1. Compilar el panel con `VITE_API_BASE_URL=/api/v1`.
2. Instalar las dependencias de la API para Linux desde Windows: `npm ci --omit=dev --os=linux --cpu=x64 --libc=glibc` (trae los binarios Linux de `sharp` y `bcrypt`).
3. Comprimir con `tar -a -c -f deploy.zip apps packages` (rutas con `/`; `Compress-Archive` de PowerShell 5 usa `\` y rompe en Linux).
4. Publicar: `az webapp deploy -g rg-incidencias -n incidencias-ayacucho --src-path deploy.zip --type zip`.

## Base de datos

El firewall de MySQL admite los servicios de Azure y la IP de quien administra. Si la red local sale por una VPN (por ejemplo Cloudflare WARP), la IP cambia y la conexión directa falla. En ese caso las tareas de base se ejecutan desde la consola Kudu de la Web App, que ya tiene Node y las variables de entorno:

```sh
cd /home/site/wwwroot/apps/api
npm run db:migrate:app            # 17/17 migraciones
npm run db:seed:reference:app     # 4 roles, 16 categorías
npm run territory:load:app        # 5 distritos metropolitanos
DEMO_PASSWORD=… npm run db:seed:demo:app   # 8 instituciones, 16 sedes, cuentas @demo.invalid
```

No se ejecutan migraciones ni semillas en el arranque normal de la app.

## Dominio, DNS y CDN

El dominio raíz y `www` siguen apuntando a Render; Azure usa el subdominio `app`.

| Registro Cloudflare | Valor | Proxy |
| --- | --- | --- |
| `TXT asuid.app` | ID de verificación de dominio de la Web App | Solo DNS |
| `CNAME app` | `incidencias-ayacucho.azurewebsites.net` | Proxied (CDN) |

1. Se crea el CNAME **sin proxy** para que Azure valide el dominio y emita el certificado gestionado gratuito (`az webapp config hostname add` y `az webapp config ssl create`).
2. El certificado se enlaza con SNI. El comando `az webapp config ssl bind` de la CLI 2.94 falla; se usa `az rest` sobre `hostNameBindings` con `sslState=SniEnabled`.
3. Se activa el proxy. Cloudflare está en modo **Full (strict)**, así que valida el certificado de Azure.

Comprobado: respuestas con `Server: cloudflare` y `CF-Ray`; la API y el HTML salen como `DYNAMIC` (sin caché) y los archivos del panel con `immutable` pasan de `MISS` a `HIT` en la segunda petición.

El certificado gestionado se renueva solo mientras Azure pueda validar el dominio. Si la renovación falla con el proxy activo, se desactiva el proxy unos minutos y se vuelve a activar.

## Estado verificado (11 de diciembre de 2026)

- `/api/health` → 200 y `/api/health/database` → `{"status":"ok","database":"connected"}`.
- `/login` y `/api/docs/` → 200.
- Inicio de sesión correcto con las cuentas SuperAdministrador, administrador PNP y operador PNP, también por `app.gestionincidencias.cfd` con CORS del mismo origen.

## Prueba de carga y autoescalado en Azure (12 de diciembre de 2026)

Para que la red de la casa no fuera el cuello de botella (un primer intento desde una PC con VPN se cortó al abrir 2 000 conexiones y no llegó carga a Azure), la carga se generó desde una VM temporal `Standard_B2s_v2` en Chile Central, la misma región de la app. La VM y su grupo `rg-incidencias-k6` se borraron al terminar.

Configuración: plan **S1**, autoescalado `autoscale-incidencias` de 1 a 3 instancias, con +1 instancia si la CPU media supera el 40 % durante 5 minutos y −1 si baja del 25 % durante 10 minutos (enfriamiento de 5 minutos). Escenario `progresivo-2000.js` contra el origen `incidencias-ayacucho.azurewebsites.net`, con escalones de 250, 500, 1 000, 1 500 y 2 000 usuarios virtuales de 3 minutos cada uno.

| Indicador (k6) | Resultado |
| --- | --- |
| Solicitudes | 363 626 (282,1/s) en 21,5 minutos |
| Usuarios virtuales máximos | 2 000 |
| Latencia | media 145,7 ms · p(90) 241,5 ms · p(95) 415,6 ms |
| Errores HTTP | 2,45 % |
| Respuestas desde la caché pública | 100 % |

Línea de tiempo según Azure Monitor (UTC):

| Hora | Carga | CPU del plan | Instancias | Evento |
| --- | --- | --- | --- | --- |
| 20:00–20:04 | 250 usuarios, ~5 600 solicitudes/min | 8–46 % | 1 | — |
| 20:05–20:08 | 500 usuarios, ~11 000/min | 45–68 % | 1 | 20:08:54 **sube a 2 instancias** |
| 20:09–20:11 | 1 000 usuarios, ~19 000/min | 72–99 % | 2 | 154 respuestas 5xx a las 20:10, cuando la nueva instancia aún arrancaba |
| 20:12–20:14 | 1 500 usuarios, ~23 000/min | 68–91 % | 2 | 20:14:56 **sube a 3 instancias** |
| 20:15–20:21 | 2 000 usuarios, ~25 000/min | 93 % → 44 % | 3 | La CPU media baja al repartirse la carga |
| 20:22 en adelante | fin de la prueba | 6–21 % | 3 → 1 | Reglas de reducción |

Lectura: con una sola instancia S1 (un núcleo) la CPU se satura a partir de unos 1 000 usuarios simultáneos. El autoescalado añadió la segunda y la tercera instancia y, con tres, la CPU media volvió a la zona del 44–57 % con 2 000 usuarios. Los errores (2,45 %) se concentraron en los minutos de saturación previos a cada nueva instancia; para producción convendría empezar con 2 instancias o bajar el umbral para escalar antes del pico. La base de datos no intervino: el 100 % de las lecturas se sirvió desde la caché pública de la API.

Evidencia: [resumen de k6](../../tests/load/results/azure-progresivo-2000-2026-12-12.txt). Después de la prueba se volvió a B1, se desactivó el autoescalado y se detuvieron la Web App y MySQL para cuidar el crédito.

## Despliegue continuo (GitHub Actions)

El job `deploy-azure` de `.github/workflows/ci.yml` publica en Azure en cada push a `main` (y a la rama del piloto), **solo si pasan** los jobs de Android, API y panel, integración MySQL, E2E y k6:

1. Compila el panel, arma el mismo paquete descrito arriba (con `node_modules` de Linux y la CA de MySQL generada desde las raíces de Node) y lo comprime.
2. Entra en Azure con **OIDC**: la aplicación `gh-deploy-incidencias-ayacucho` tiene credenciales federadas para el entorno `azure` del repositorio, en los dos formatos de *subject* que emite GitHub: `repo:Lucas-2389/Proyecto_incidencias_400par:environment:azure` y el formato con IDs numéricos `repo:Lucas-2389@239818743/Proyecto_incidencias_400par@1409349703:environment:azure` (el que GitHub envía actualmente; sin él, `azure/login` falla con AADSTS700213). Tiene solo el rol *Website Contributor* sobre la Web App. GitHub no guarda ninguna contraseña de Azure.
3. Publica con `azure/webapps-deploy` y hace una prueba de humo a `/api/health/database` en el origen de Azure (Cloudflare puede filtrar las IP de los runners de GitHub).

Secretos del repositorio necesarios (identificadores, no contraseñas): `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID`. La Web App y MySQL deben estar encendidos para que pase la prueba de humo.

## Pendiente

- Registrar la captura de la ejecución de `deploy-azure` como evidencia.
