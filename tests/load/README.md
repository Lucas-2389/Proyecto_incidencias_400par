# Pruebas de carga con k6

Miden el rendimiento de la API **en el entorno local** (`http://127.0.0.1:3000`). No ejecutarlas contra un servicio publicado sin autorización.

## Requisitos

1. k6 instalado (`winget install k6 --source winget`, o desde https://grafana.com/docs/k6/latest/set-up/install-k6/). Comprobar con `k6 version`.
2. MySQL, migraciones aplicadas y API corriendo: `npm.cmd start --prefix apps/api`.
3. Para `panel-api.js`, una cuenta DEMO local. La contraseña se pasa por variable de entorno y nunca se guarda en el repositorio.

## Escenarios

| Script | Qué simula | Endpoints |
| --- | --- | --- |
| `public-api.js` | Ciudadanos usando la app Android, sin sesión | `/api/health`, `/public/directory`, `/public/alerts`, `/territory/districts`, `/public/incidents` |
| `panel-api.js` | Operadores y administradores usando el panel | `/ops/incidents`, `/ops/stats`, `/notifications/mine`, `/ops/map`, `/ops/map/sites` |

El login tiene un límite de 5 intentos por ventana, así que `panel-api.js` inicia sesión una sola vez en `setup()` y comparte el token entre los usuarios virtuales.

## Perfiles (`-e PROFILE=...`)

| Perfil | Usuarios virtuales máximos (público / panel) | Duración | Uso |
| --- | --- | --- | --- |
| `smoke` | 4 / 2 | 30 s | Verificar que el script funciona. |
| `load` | 50 / 25 | 2 min | Carga esperada del piloto. |
| `stress` | 200 / 100 | 3 min | Buscar el punto de degradación. |

## Umbrales de aceptación

- Errores HTTP menores al 1 % y checks correctos por encima del 99 %.
- Latencia p(95) < 800 ms y p(99) < 1500 ms en general.
- Bandeja (`/ops/incidents`) p(95) < 1200 ms y mapa público p(95) < 1000 ms.

Si un umbral falla, k6 termina con código distinto de 0.

## Ejecución (PowerShell, desde la raíz del repositorio)

```powershell
k6 run -e PROFILE=smoke tests/load/public-api.js
k6 run -e PROFILE=load tests/load/public-api.js
$env:K6_EMAIL = 'superadmin@demo.invalid'; $env:K6_PASSWORD = '<contraseña DEMO local>'
k6 run -e PROFILE=load -e K6_EMAIL=$env:K6_EMAIL -e K6_PASSWORD=$env:K6_PASSWORD tests/load/panel-api.js
```

## Resultados

Cada ejecución guarda un resumen en `tests/load/results/` (`.txt` legible y `.json` completo) con el nombre del script, el perfil y la fecha. Los `.txt` se versionan como evidencia para el informe; los `.json` se ignoran por su tamaño.

## Resultados registrados (2 de diciembre de 2026, entorno local)

Equipo de desarrollo con Windows 11, API Node.js y MySQL locales, k6 v2.4.0 y 57 incidentes en la base. Todos los umbrales se cumplieron (código de salida 0).

| Script | Perfil | Usuarios máx. | Solicitudes | Rendimiento | Errores | p(95) | Máximo |
| --- | --- | --- | --- | --- | --- | --- | --- |
| public-api | smoke | 4 | 300 | 9,9/s | 0 % | 3,3 ms | 12,5 ms |
| public-api | load | 50 | 15 720 | 129,9/s | 0 % | 3,5 ms | 36,6 ms |
| public-api | stress | 200 | 91 710 | 507,4/s | 0 % | 4,4 ms | 33,0 ms |
| panel-api | smoke | 2 | 146 | 4,8/s | 0 % | 27,7 ms | 244,8 ms |
| panel-api | load | 25 | 7 611 | 63,2/s | 0 % | 28,5 ms | 224,9 ms |
| panel-api | stress | 100 | 43 511 | 240,0/s | 0 % | 37,7 ms | 254,7 ms |

El endpoint más costoso es la bandeja (`/ops/incidents`): p(95) de 75,8 ms con 100 usuarios, porque calcula permisos y enrutamiento por lote. Los resúmenes completos están en `results/`.

**Límites de la medición:** cliente y servidor comparten el mismo equipo (sin latencia de red), la base tiene pocos datos y el token se comparte entre usuarios virtuales. Los resultados no representan un servidor publicado; al desplegar, conviene repetir el perfil `load` contra ese entorno y con más incidentes.
