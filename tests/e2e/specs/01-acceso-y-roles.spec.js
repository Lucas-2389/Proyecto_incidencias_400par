// Acceso al panel y permisos por rol (RF de identidad y navegación por rol).
const { test, expect } = require('@playwright/test');
const { login, openModule, logout } = require('../support/session');

test('credenciales inválidas no abren el panel', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Correo institucional').fill('no-existe-e2e@demo.invalid');
  await page.getByLabel('Contraseña', { exact: true }).fill('contraseña-incorrecta-e2e');
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page.getByRole('alert')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});

test('administración institucional recorre sus módulos y no ve los de sistema', async ({ page }) => {
  await login(page, 'admin-pnp@demo.invalid');
  const nav = page.locator('#admin-navigation');
  for (const module of ['Incidentes', 'Mapa', 'Sedes y accesos', 'Unidades', 'Personal', 'Contactos de emergencia', 'Historial', 'Dashboard']) {
    await openModule(page, module);
  }
  await expect(nav.getByRole('link', { name: 'Auditoría' })).toHaveCount(0);
  await expect(nav.getByRole('link', { name: 'Cuentas y accesos' })).toHaveCount(0);
  await logout(page);
});

test('operación institucional solo accede a módulos operativos', async ({ page }) => {
  await login(page, 'operator-municipalidad@demo.invalid');
  const nav = page.getByRole('navigation', { name: 'Navegación principal' });
  await expect(nav.getByRole('link')).toHaveText(['Dashboard', 'Incidentes', 'Mapa']);
  for (const module of ['Incidentes', 'Mapa', 'Dashboard']) await openModule(page, module);
  await logout(page);
});
