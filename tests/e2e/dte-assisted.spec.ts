import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { createTestPfx, PFX_PASSWORD } from '../dte/generators';

/**
 * Certificación SII asistida: la empresa ve la guía del certificado, lo carga, autoriza a Parkia y pide la certificación;
 * el equipo de Parkia la ve en /plataforma, deja un mensaje y descarga el certificado (con motivo).
 * Usa una empresa nueva (registro público) para no tocar la empresa demo que usan otras pruebas.
 */
const wcag = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

function validRut(base: number): string {
  const digits = String(base).split('').reverse().map(Number);
  let sum = 0; let mult = 2;
  for (const d of digits) { sum += d * mult; mult = mult === 7 ? 2 : mult + 1; }
  const rem = 11 - (sum % 11);
  return `${base}-${rem === 11 ? '0' : rem === 10 ? 'K' : String(rem)}`;
}

test('la empresa pide la certificación asistida y el equipo de Parkia la gestiona', async ({ page, browser }) => {
  const unique = Date.now() % 1_000_000;
  const company = `Estacionamiento Asistido ${unique}`;
  const signup = await page.request.post('/api/public/signup', {
    data: { company_name: company, company_rut: validRut(77_000_000 + unique), owner_name: 'Paula Dueña', email: `asistida-${unique}@empresa-e2e.cl`, password: 'ClaveSegura2026!', accept_terms: true },
  });
  expect(signup.ok()).toBeTruthy();
  const token = (await signup.json()).verification_token as string;
  expect((await page.request.post('/api/public/verify-email', { data: { token } })).ok()).toBeTruthy();

  // Sin certificado: la guía se abre sola y enlaza a la página oficial del SII; la certificación asistida espera el certificado.
  await page.goto('/settings?tab=sii');
  await page.getByRole('button', { name: /Certificado digital/ }).click();
  await expect(page.getByText('¿Cómo consigo mi certificado digital?')).toBeVisible();
  await expect(page.getByRole('link', { name: /página del SII sobre el certificado digital/ })).toHaveAttribute('href', 'https://www.sii.cl/servicios_online/1039-certificado_digital-1182.html');
  await expect(page.getByRole('button', { name: 'Quiero que Parkia haga mi certificación' })).toBeDisabled();

  // Carga el certificado y pide la certificación.
  expect((await page.request.post('/api/dte/certificate', { data: { pfxBase64: createTestPfx().toString('base64'), password: PFX_PASSWORD } })).ok()).toBeTruthy();
  await page.reload();
  await page.getByRole('button', { name: 'Quiero que Parkia haga mi certificación' }).click();
  const dialog = page.getByRole('dialog', { name: 'Autorizar a Parkia' });
  await expect(dialog.getByText(/Autorizo a Parkia a usar el certificado digital/)).toBeVisible();
  expect((await new AxeBuilder({ page }).include('[role="dialog"]').withTags(wcag).analyze()).violations).toEqual([]);

  await dialog.getByRole('button', { name: 'Autorizar y pedir la certificación' }).click();
  await expect(dialog.getByText('Debes aceptar la autorización para continuar')).toBeVisible();
  await dialog.getByLabel('Leí y acepto esta autorización en nombre de mi empresa').check();
  await dialog.getByLabel('Persona de contacto').fill('Paula Dueña');
  await dialog.getByLabel('Teléfono de contacto').fill('+56 9 8765 4321');
  await dialog.getByRole('button', { name: 'Autorizar y pedir la certificación' }).click();
  const card = page.getByRole('region', { name: 'Certificación asistida por Parkia' });
  await expect(card.getByText('Solicitud recibida')).toBeVisible();

  // El equipo de Parkia (administrador de plataforma) la ve, deja un mensaje y descarga el certificado.
  const parkia = await browser.newContext({ baseURL: page.url().split('/settings')[0] });
  const platform = await parkia.newPage();
  // Cuenta del equipo de Parkia creada por tests/e2e/server.ts (PARKIA_PLATFORM_ADMINS).
  expect((await platform.request.post('/api/auth/login', { data: { email: 'plataforma@parkia-e2e.cl', password: 'Plataforma2026!' } })).ok()).toBeTruthy();
  await platform.goto('/plataforma');
  const item = platform.getByRole('listitem').filter({ hasText: company });
  await expect(item.getByText('Solicitud recibida')).toBeVisible();

  await item.getByRole('button', { name: 'Actualizar' }).click();
  const update = platform.getByRole('dialog', { name: `Actualizar: ${company}` });
  await update.getByLabel('Estado').selectOption({ label: 'Parkia está certificando en el SII' });
  await update.getByLabel('Mensaje para la empresa (lo ve en su asistente)').fill('Ya pedimos tus folios de prueba en el SII.');
  expect((await new AxeBuilder({ page: platform }).include('[role="dialog"]').withTags(wcag).analyze()).violations).toEqual([]);
  await update.getByRole('button', { name: 'Guardar' }).click();
  await expect(item.getByText('Parkia está certificando en el SII')).toBeVisible();

  await item.getByRole('button', { name: 'Certificado' }).click();
  const exportDialog = platform.getByRole('dialog', { name: `Certificado de ${company}` });
  await exportDialog.getByRole('button', { name: 'Descargar certificado' }).click();
  await expect(exportDialog.getByText('Indica para qué lo necesitas')).toBeVisible();
  await exportDialog.getByLabel('Motivo').fill('Pedir folios de prueba en Maullín');
  const download = platform.waitForEvent('download');
  await exportDialog.getByRole('button', { name: 'Descargar certificado' }).click();
  expect((await download).suggestedFilename()).toMatch(/^certificado-.*\.pfx$/);
  await expect(exportDialog.getByTestId('exported-password')).toHaveText(PFX_PASSWORD);
  await parkia.close();

  // La empresa ve el avance y el mensaje de Parkia.
  await page.reload();
  await expect(card.getByText('Parkia está certificando en el SII')).toBeVisible();
  await expect(card.getByText('Ya pedimos tus folios de prueba en el SII.')).toBeVisible();
});
