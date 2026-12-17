const fs = require('node:fs');
const path = require('node:path');
const { expect } = require('@playwright/test');

// La contraseña DEMO nunca se guarda en el repositorio: se toma de E2E_PASSWORD
// o, en local, de DEMO_PASSWORD en apps/api/.env (archivo ignorado por Git).
function demoPassword() {
  if (process.env.E2E_PASSWORD) return process.env.E2E_PASSWORD;
  const envFile = path.resolve(__dirname, '../../../apps/api/.env');
  const line = fs.existsSync(envFile) && fs.readFileSync(envFile, 'utf8').split(/\r?\n/).find(item => item.startsWith('DEMO_PASSWORD='));
  if (!line) throw new Error('Define E2E_PASSWORD o DEMO_PASSWORD en apps/api/.env');
  return line.slice('DEMO_PASSWORD='.length);
}

// La sesión del panel vive en memoria: recargar la página la pierde.
// Por eso las pruebas navegan con el menú y no con page.goto() después del login.
async function login(page, email) {
  await page.goto('/login');
  await page.getByLabel('Correo institucional').fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(demoPassword());
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
}

async function openModule(page, label) {
  await page.locator('#admin-navigation').getByRole('link', { name: label, exact: true }).click();
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText(/error interno|No se pudo conectar/i)).toHaveCount(0);
}

async function logout(page) {
  await page.getByRole('button', { name: /^Cuenta de / }).click();
  await page.getByRole('menuitem', { name: 'Cerrar sesión' }).or(page.getByRole('button', { name: 'Cerrar sesión' })).first().click();
  const confirm = page.getByRole('alertdialog', { name: 'Confirmar cierre de sesión' });
  await confirm.getByRole('button', { name: /cerrar sesión/i }).click();
  await expect(page).toHaveURL(/\/(login)?$/);
}

module.exports = { demoPassword, login, openModule, logout };
