// Pruebas End to End del sistema en el entorno local: navegador → panel React → API → MySQL.
const { defineConfig, devices } = require('@playwright/test');

const API_URL = process.env.E2E_API_URL || 'http://127.0.0.1:3000';
const PANEL_URL = process.env.E2E_PANEL_URL || 'http://127.0.0.1:5173';

module.exports = defineConfig({
  testDir: './specs',
  // Una sola ejecución a la vez: comparten la base local y el límite de 5 logins por cuenta cada 15 minutos.
  workers: 1,
  fullyParallel: false,
  retries: 0,
  timeout: 60_000,
  expect: { timeout: 10_000 },
  reporter: [['list'], ['html', { outputFolder: 'report', open: 'never' }]],
  use: {
    baseURL: PANEL_URL,
    locale: 'es-PE',
    timezoneId: 'America/Lima',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 860 } } }],
  // Reutiliza la API y el panel si ya están corriendo; si no, los inicia.
  webServer: [
    { command: 'npm start --prefix ../../apps/api', url: `${API_URL}/api/health`, reuseExistingServer: true, timeout: 60_000 },
    { command: 'npm run dev --prefix ../../apps/admin', url: PANEL_URL, reuseExistingServer: true, timeout: 60_000 },
  ],
});

module.exports.API_URL = API_URL;
