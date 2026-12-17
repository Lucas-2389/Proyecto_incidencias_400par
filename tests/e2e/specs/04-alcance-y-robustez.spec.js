// Reglas que el sistema debe cumplir de punta a punta: derivación por institución,
// idempotencia, validación, seguridad sin sesión, privacidad del mapa público y contrato publicado.
const { randomUUID } = require('node:crypto');
const { test, expect } = require('@playwright/test');
const { API_URL } = require('../playwright.config');
const { login, openModule, logout } = require('../support/session');

const PLAZA = { latitude: -13.1588, longitude: -74.2239, accuracyMeters: 10, reference: 'Plaza de Armas (prueba E2E)' };

async function categoryByCode(request, code) {
  const categories = await (await request.get(`${API_URL}/api/v1/catalog/categories`)).json();
  return categories.find(item => item.active && item.code === code);
}

async function report(request, category, marker, key = randomUUID()) {
  return request.post(`${API_URL}/api/v1/incidents`, {
    headers: { 'Idempotency-Key': key },
    data: { categoryId: category.id, description: `${marker}: caso ficticio de prueba automatizada, sin despacho real.`, location: PLAZA },
  });
}

async function visibleInInbox(page, reference) {
  await openModule(page, 'Incidentes');
  await page.getByLabel('Buscar reporte').fill(reference);
  await page.waitForTimeout(1500);
  return page.getByRole('row').filter({ hasText: reference }).count();
}

test('un accidente de tránsito llega a PNP y SAMU, pero no a Bomberos', async ({ page, request }) => {
  const category = await categoryByCode(request, 'traffic_accident');
  expect(category, 'existe la categoría Accidente de tránsito').toBeTruthy();
  const created = await report(request, category, `E2E derivación ${randomUUID().slice(0, 8)}`);
  expect(created.status()).toBe(201);
  const { reference } = await created.json();

  for (const [email, expected] of [
    ['operator-pnp@demo.invalid', 1],
    ['operator-samu@demo.invalid', 1],
    ['operator-bomberos@demo.invalid', 0],
  ]) {
    await login(page, email);
    expect(await visibleInInbox(page, reference), `${email} ve ${expected} reporte(s)`).toBe(expected);
    await logout(page);
  }
});

test('un reporte reenviado con la misma clave no se duplica', async ({ request }) => {
  const category = await categoryByCode(request, 'vandalism');
  const key = randomUUID();
  const marker = `E2E idempotencia ${randomUUID().slice(0, 8)}`;
  const first = await report(request, category, marker, key);
  const second = await report(request, category, marker, key);
  expect(first.status()).toBe(201);
  expect(second.status()).toBe(200);
  expect((await second.json()).reference).toBe((await first.json()).reference);
});

test('un reporte sin ubicación es rechazado', async ({ request }) => {
  const category = await categoryByCode(request, 'vandalism');
  const response = await request.post(`${API_URL}/api/v1/incidents`, {
    headers: { 'Idempotency-Key': randomUUID() },
    data: { categoryId: category.id, description: 'E2E: reporte sin ubicación, debe rechazarse.' },
  });
  expect(response.status()).toBeGreaterThanOrEqual(400);
  expect(response.status()).toBeLessThan(500);
});

test('sin sesión no se puede leer la bandeja institucional', async ({ request }) => {
  const response = await request.get(`${API_URL}/api/v1/ops/incidents`);
  expect(response.status()).toBe(401);
});

test('un caso sensible no aparece en el mapa público', async ({ request }) => {
  const category = await categoryByCode(request, 'violence');
  expect(category, 'existe la categoría sensible Violencia').toBeTruthy();
  const created = await report(request, category, `E2E sensible ${randomUUID().slice(0, 8)}`);
  expect(created.status()).toBe(201);
  const { id, reference } = await created.json();
  const publicMap = await (await request.get(`${API_URL}/api/v1/public/incidents`)).json();
  expect(publicMap.incidents.some(item => item.id === id || item.reference === reference)).toBe(false);
  expect((await request.get(`${API_URL}/api/v1/public/incidents/${id}`)).status()).toBe(404);
});

test('el superadministrador abre la auditoría y el contrato está publicado', async ({ page, request }) => {
  const docs = await request.get(`${API_URL}/api/docs/`);
  expect(docs.status()).toBe(200);
  expect(await docs.text()).toMatch(/swagger/i);

  await login(page, 'superadmin@demo.invalid');
  await openModule(page, 'Auditoría');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});
