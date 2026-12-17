// Ciclo operativo completo: reporte ciudadano → verificación → asignación a una sede → atención → cierre.
// Usa una categoría enrutada a la municipalidad y un punto dentro de la cobertura DEMO del centro de Ayacucho.
const { randomUUID } = require('node:crypto');
const { test, expect } = require('@playwright/test');
const { API_URL } = require('../playwright.config');
const { login, openModule } = require('../support/session');

const MUNICIPAL_CATEGORIES = ['vandalism', 'flood', 'landslide', 'other_emergency', 'earthquake_damage'];

test('la municipalidad verifica, asigna y cierra un reporte ciudadano', async ({ page, request }) => {
  const marker = `E2E despacho ${randomUUID().slice(0, 8)}`;
  const categories = await (await request.get(`${API_URL}/api/v1/catalog/categories`)).json();
  const category = categories.find(item => item.active && MUNICIPAL_CATEGORIES.includes(item.code));
  expect(category, 'hay una categoría enrutada a la municipalidad').toBeTruthy();

  const created = await request.post(`${API_URL}/api/v1/incidents`, {
    headers: { 'Idempotency-Key': randomUUID() },
    data: {
      categoryId: category.id,
      description: `${marker}: caso ficticio de prueba automatizada, sin despacho real.`,
      location: { latitude: -13.1588, longitude: -74.2239, accuracyMeters: 10, reference: 'Plaza de Armas (prueba E2E)' },
    },
  });
  expect(created.status()).toBe(201);
  const { id, reference } = await created.json();

  // Bandeja de la institución competente.
  await login(page, 'admin-municipalidad@demo.invalid');
  await openModule(page, 'Incidentes');
  await page.getByLabel('Buscar reporte').fill(reference);
  const row = page.getByRole('row').filter({ hasText: reference });
  await expect(row).toHaveCount(1);
  await row.getByRole('link').first().click();
  await expect(page).toHaveURL(new RegExp(`/incidentes/${id}$`));
  await expect(page.getByText(marker)).toBeVisible();

  // 1. Verificación y prioridad.
  await page.getByRole('button', { name: 'Abrir control' }).click();
  const control = page.locator('#incident-control');
  await control.getByLabel('Resultado').selectOption('verified');
  await control.getByLabel('Prioridad').selectOption('high');
  await control.getByLabel('Motivo').fill('Prueba E2E: se confirmó el caso ficticio con la referencia del lugar.');
  await control.getByRole('button', { name: 'Guardar resultado de verificación', exact: true }).click();
  await expect(page.getByText('✓ Verificación guardada')).toBeVisible();

  // 2. Asignación a una sede con cobertura.
  const site = page.getByLabel('Sede responsable');
  await expect(site.locator('option')).not.toHaveCount(1);
  const firstSite = await site.locator('option:not([value=""])').first().getAttribute('value');
  await site.selectOption(firstSite);
  await page.getByRole('button', { name: 'Confirmar asignación' }).click();
  const card = page.locator('article').filter({ hasText: /Asignado/ }).first();
  await expect(card).toBeVisible();

  // 3. Avance de la atención hasta el cierre.
  for (const next of ['Unidad en camino', 'En atención', 'Resuelto', 'Cerrado']) {
    const advance = page.getByRole('button', { name: `Pasar a ${next}` });
    await expect(advance).toBeEnabled();
    await advance.click();
    await expect(page.getByRole('button', { name: `Pasar a ${next}` })).toHaveCount(0);
  }
  await expect(page.getByText('Cerrado').first()).toBeVisible();
});
