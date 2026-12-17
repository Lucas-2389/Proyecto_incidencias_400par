# Pruebas de carga con k6

Miden el rendimiento de la API. Por defecto apuntan al entorno local (`http://127.0.0.1:3000`); con `-e BASE_URL=...` se ejecutan contra un despliegue propio. Nunca contra servicios de terceros.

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

## Escenario de 10 000 usuarios (`usuarios-10000.js`)

Es el requisito del docente: que el sistema soporte 10 000 usuarios. Eso no significa 10 000 personas pulsando a la vez: en una emergencia está activo alrededor del **10 %** de los usuarios. Por eso el escenario usa **1 000 usuarios virtuales simultáneos**, y cada uno se comporta como una persona:

1. Abre la app: contactos, alertas y distritos.
2. Espera de 2 a 5 segundos y mira el mapa: sedes de emergencia y reportes públicos.
3. Espera de 3 a 13 segundos. Una de cada cuatro personas abre el formulario de reporte (categorías).

Solo hace lecturas, así que no crea reportes falsos. La carga sube a 250 usuarios en 1 minuto y a 1 000 en 2 minutos, se mantiene 5 minutos y baja en 1 minuto. Además mide qué parte de las respuestas salió de la caché pública (`X-Cache: HIT`).

```powershell
k6 run tests/load/usuarios-10000.js
k6 run -e BASE_URL=https://gestionincidencias.cfd tests/load/usuarios-10000.js
k6 run -e PICO=200 -e MINUTOS=1 tests/load/usuarios-10000.js
```

La segunda línea es para el despliegue propio en la nube y la tercera es un ensayo corto. Generar 10 000 usuarios virtuales a la vez desde un solo equipo no es posible (k6 necesitaría decenas de GB de memoria); por eso se mide la concurrencia real esperada.

## Prueba progresiva hasta 2 000 usuarios (`progresivo-2000.js`)

Sube la carga por escalones para ver en qué punto empieza a degradarse el sistema: 250 → 500 → 1 000 → 1 500 → 2 000 usuarios virtuales. Cada escalón tarda 1 minuto en alcanzarse y se mantiene 2 minutos. Cada usuario sigue el mismo recorrido del escenario de 10 000 usuarios.

```powershell
k6 run tests/load/progresivo-2000.js
k6 run -e MAXIMO=1000 -e ESCALON=1 tests/load/progresivo-2000.js
```

La segunda línea es un ensayo corto. Para la nube se agrega `-e BASE_URL=...` como en el escenario anterior.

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

### Escenarios de usuarios ciudadanos (8 de diciembre de 2026, entorno local)

Con la caché pública activa. La base local tenía 84 incidentes; el comportamiento con 50 000 está en el [análisis de la base de datos](../../docs/04-pruebas/ANALISIS_BASE_DATOS.md).

| Script | Usuarios máx. | Solicitudes | Rendimiento | Errores | p(95) | Máximo | Desde caché | Abrir la app p(95) |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| usuarios-10000 | 1 000 | 157 723 | 280/s | 0 % | 8,9 ms | 1 025 ms | 100 % | 21 ms |
| progresivo-2000 | 2 000 | 360 106 | 365,9/s | 0 % | 4,7 ms | 663 ms | 100 % | 10 ms |
| progresivo-2000 en **Azure** (S1, autoescalado 1→3) | 2 000 | 363 626 | 282,1/s | 2,45 % | 415,6 ms | 19 958 ms | 100 % | 2 388 ms |

Todos los umbrales se cumplieron en ambas corridas. Hubo respuestas aisladas cercanas a 1 s, pero no movieron el p(95), que se mantuvo por debajo de 10 ms.

**Límites de la medición:** cliente y servidor comparten el mismo equipo (sin latencia de red), la base tiene pocos datos y el token se comparte entre usuarios virtuales. Los resultados no representan un servidor publicado; por eso se repitió el escenario progresivo contra Azure desde una VM en la misma región (fila **Azure**). Allí sí hay red real y una sola CPU por instancia: los errores aparecen en los minutos de saturación previos a cada nueva instancia. Detalle y línea de tiempo del autoescalado en [Operación Azure](../../docs/05-despliegue/OPERACION_AZURE.md).
