// Flujo completo: un ciudadano reporta (como lo hace la app Android, contra la API pública),
// el reporte se guarda en MySQL y la supervisión lo encuentra y abre en el panel.
const { randomUUID } = require('node:crypto');
const { test, expect } = require('@playwright/test');
const { API_URL } = require('../playwright.config');
const { login, openModule } = require('../support/session');

test('reporte ciudadano llega a la bandeja y al detalle del panel', async ({ page, request }) => {
  const marker = `E2E ${randomUUID().slice(0, 8)}`;
  const categories = await (await request.get(`${API_URL}/api/v1/catalog/categories`)).json();
  const category = categories.find(item => item.active && !item.isSensitive);
  expect(category, 'hay una categoría activa').toBeTruthy();

  // 1. App ciudadana: reporte sin cuenta, con ubicación en el centro de Ayacucho.
  const created = await request.post(`${API_URL}/api/v1/incidents`, {
    headers: { 'Idempotency-Key': randomUUID() },
    data: {
      categoryId: category.id,
      description: `${marker}: caso ficticio de prueba automatizada, sin despacho real.`,
      location: { latitude: -13.1588, longitude: -74.2239, accuracyMeters: 10, reference: 'Plaza de Armas (prueba E2E)' },
    },
  });
  expect(created.status()).toBe(201);
  const receipt = await created.json();
  expect(receipt.reference).toMatch(/^INC-/);
  expect(receipt.status).toBe('reported');

  // 2. El mapa público lo expone solo con datos mínimos.
  const publicMap = await (await request.get(`${API_URL}/api/v1/public/incidents`)).json();
  const published = publicMap.incidents.find(item => item.reference === receipt.reference || item.id === receipt.id);
  if (published) expect(JSON.stringify(published)).not.toContain(marker);

  // 3. Panel: la supervisión encuentra el reporte por su referencia y abre el detalle.
  await login(page, 'superadmin@demo.invalid');
  await openModule(page, 'Incidentes');
  await page.getByLabel('Buscar reporte').fill(receipt.reference);
  const row = page.getByRole('row').filter({ hasText: receipt.reference });
  await expect(row).toHaveCount(1);
  await expect(row).toContainText(category.name);
  await row.getByRole('link').first().click();
  await expect(page).toHaveURL(new RegExp(`/incidentes/${receipt.id}$`));
  await expect(page.getByText(marker)).toBeVisible();
  await expect(page.getByText('Plaza de Armas (prueba E2E)')).toBeVisible();
});
