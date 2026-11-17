import { expect, test } from '@playwright/test';

function formatValidRut(base: number): string {
  const digits = String(base).split('').reverse().map(Number);
  let sum = 0;
  let mult = 2;
  for (const d of digits) {
    sum += d * mult;
    mult = mult === 7 ? 2 : mult + 1;
  }
  const rem = 11 - (sum % 11);
  const dv = rem === 11 ? '0' : rem === 10 ? 'K' : String(rem);
  return `${base}-${dv}`;
}

test('flujo completo desde landing hasta primer ingreso en asistente /inicio', async ({ page }) => {
  const unique = Date.now() % 1_000_000;
  const email = `nuevo-${unique}@estacionamiento-e2e.cl`;
  const rut = formatValidRut(76_000_000 + unique);

  // 1. Landing publica en /
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /Administra tu estacionamiento/ })).toBeVisible();
  await expect(page.getByRole('banner').getByRole('link', { name: 'Crear cuenta' })).toBeVisible();

  // Seleccionar plan Pro desde la seccion de planes
  await page.locator('#planes a[href="/registro?plan=pro"]').click();
  await expect(page).toHaveURL(/\/registro\?plan=pro/);

  // 2. Completar registro de nuevo cliente
  await page.getByLabel('Nombre de la empresa').fill(`Estacionamiento E2E ${unique}`);
  await page.getByLabel('RUT empresa').fill(rut);
  await page.getByLabel('Sucursal inicial (opcional)').fill('Sucursal Prueba');
  await page.getByLabel('Tu nombre completo').fill('Camila Operadora');
  await page.getByLabel('Correo electrónico').fill(email);
  await page.getByLabel(/Clave/).fill('ClavePrueba2026!');
  await page.getByLabel(/Acepto los términos/).check();
  await page.getByRole('button', { name: 'Comenzar prueba gratuita' }).click();

  // Confirmar correo usando el enlace de entorno local
  const confirmLink = page.getByRole('link', { name: 'Confirmar correo y configurar mi estacionamiento' });
  await expect(confirmLink).toBeVisible();
  await confirmLink.click();

  // 3. Verificacion de correo -> sesion activa -> primer ingreso a /inicio
  await expect(page.getByText(/Tu correo quedó confirmado/)).toBeVisible();
  await page.getByRole('link', { name: 'Configurar mi estacionamiento' }).click();
  await expect(page).toHaveURL(/\/inicio/);
  await expect(page.getByRole('heading', { name: 'Configura tu estacionamiento' })).toBeVisible();

  // 4. Si cierra sesion y vuelve por /ingresar sin haber terminado onboarding, cae de nuevo en /inicio
  await page.getByRole('button', { name: 'Cerrar sesión', exact: true }).click();
  await page.goto('/ingresar');
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.getByLabel('Clave', { exact: true }).fill('ClavePrueba2026!');
  await page.getByRole('button', { name: 'Ingresar', exact: true }).click();
  await expect(page).toHaveURL(/\/inicio/);
  await expect(page.getByRole('heading', { name: 'Configura tu estacionamiento' })).toBeVisible();
});

