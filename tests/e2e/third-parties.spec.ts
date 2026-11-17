import { test, expect } from '@playwright/test';

/**
 * Privacidad (Ley 21.719): las páginas no cargan nada desde terceros (fuentes, scripts, imágenes). Cada pedido a otro
 * dominio le entrega la IP del visitante a ese tercero, y además la app del operador debe funcionar sin conexión.
 */
for (const path of ['/', '/registro', '/ingresar']) {
  test(`sin recursos de terceros: ${path}`, async ({ page, baseURL }) => {
    const origin = new URL(baseURL!).origin;
    const external: string[] = [];
    page.on('request', request => {
      const url = request.url();
      if (!url.startsWith(origin) && !url.startsWith('data:') && !url.startsWith('blob:')) external.push(url);
    });
    await page.goto(path, { waitUntil: 'networkidle' });
    expect(external, 'pedidos a otros dominios').toEqual([]);
  });
}

test('sin recursos de terceros: la app con sesión iniciada', async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const external: string[] = [];
  page.on('request', request => {
    const url = request.url();
    if (!url.startsWith(origin) && !url.startsWith('data:') && !url.startsWith('blob:')) external.push(url);
  });
  expect((await page.request.post('/api/auth/login', { data: { email: 'admin@parkia.local', password: 'admin123' } })).ok()).toBeTruthy();
  await page.goto('/', { waitUntil: 'networkidle' });
  await expect(page.getByText('Operación de accesos hoy', { exact: true })).toBeVisible();
  expect(external, 'pedidos a otros dominios').toEqual([]);
});
