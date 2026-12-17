# Pruebas End to End (Playwright)

Recorren el sistema completo **en el entorno local**: navegador → panel React → API Node.js → MySQL. El reporte ciudadano se envía a la misma API pública que usa la app Android.

## Requisitos

1. MySQL local con migraciones aplicadas y seed DEMO.
2. Instalar dependencias y el navegador una sola vez:

   ```powershell
   npm.cmd install --prefix tests/e2e
   npx.cmd --prefix tests/e2e playwright install chromium
   ```

3. Contraseña DEMO: se toma de `E2E_PASSWORD` o, si no existe, de `DEMO_PASSWORD` en `apps/api/.env` (archivo local ignorado por Git). Nunca se escribe en las pruebas.

La configuración reutiliza la API (`:3000`) y el panel (`:5173`) si ya están corriendo; si no, los inicia.

## Ejecutar

```powershell
npm.cmd test --prefix tests/e2e
npm.cmd run report --prefix tests/e2e
```

El segundo comando abre el informe HTML. Si una prueba falla, se guardan captura, video y traza en `tests/e2e/test-results/`.

## Escenarios

| Archivo | Escenario | Cuenta |
| --- | --- | --- |
| `01-acceso-y-roles` | Credenciales inválidas no abren el panel. | — |
| `01-acceso-y-roles` | La administración institucional recorre sus 8 módulos sin errores y no ve Auditoría ni Cuentas. | `admin-pnp` |
| `01-acceso-y-roles` | La operación solo ve Dashboard, Incidentes y Mapa. | `operator-municipalidad` |
| `02-reporte-ciudadano-a-panel` | Un reporte sin cuenta recibe referencia, el mapa público no expone su descripción y la supervisión lo encuentra y abre en el panel. | `superadmin` |
| `03-verificacion-y-despacho` | La municipalidad verifica y prioriza el reporte, lo asigna a una sede y avanza la atención hasta Cerrado. | `admin-municipalidad` |

## Consideraciones

- **Límite de login:** la API acepta 5 intentos por cuenta cada 15 minutos. Cada cuenta inicia sesión una sola vez por ejecución, así que la suite se puede repetir hasta 5 veces por ventana.
- **Sesión en memoria:** el panel pierde la sesión al recargar, por eso las pruebas navegan con el menú y no con `page.goto()` después del login.
- **Datos de prueba:** cada ejecución crea incidentes ficticios en la base local, con la descripción iniciada en `E2E` y ubicados en la Plaza de Armas de Ayacucho, dentro de la cobertura DEMO.
- **Alcance:** la interfaz Android no se automatiza aquí; su comportamiento HTTP se reproduce con la API pública. La comprobación física de cámara, GPS y notificaciones sigue pendiente (tarea 12.3 de `operational-mvp`).

## Integración continua

El job `e2e-and-load` de [`.github/workflows/ci.yml`](../../.github/workflows/ci.yml) levanta un MySQL efímero, aplica migraciones, carga el territorio y el seed DEMO, ejecuta esta suite y luego las pruebas smoke de k6. El informe HTML, las trazas de fallos y los resúmenes de k6 se guardan 14 días como artefacto `e2e-and-load-reports`.

## Resultado registrado

2 de diciembre de 2026, entorno local, Playwright 1.57 con Chromium: 5 de 5 escenarios aprobados. En la base se confirmó que el incidente del escenario 03 terminó `closed`, `verified`, con prioridad `high` y asignación `closed`.
