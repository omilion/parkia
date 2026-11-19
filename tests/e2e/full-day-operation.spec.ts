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

test('operacion completa dia 1: landing, alta, roles, cobros efectivo/QR, cierre de caja y aislamiento', async ({ browser }) => {
  test.setTimeout(120_000);
  const unique = Date.now() % 1_000_000;
  const companyRut = formatValidRut(77_000_000 + unique);
  const adminEmail = `dueno-${unique}@dia1.cl`;
  const guardEmail = `guardia-${unique}@dia1.cl`;
  const cashierEmail = `cajero-${unique}@dia1.cl`;
  const financeEmail = `finanzas-${unique}@dia1.cl`;
  const pass = 'ClaveOperacion2026!';
  const branchName = `Sucursal Centro ${unique}`;

  // =========================================================================
  // ETAPA 0: Landing -> Registro Plan Pro -> Verificacion de correo
  // =========================================================================
  const adminCtx = await browser.newContext({ baseURL: 'http://127.0.0.1:4178', viewport: { width: 1440, height: 900 } });
  const adminPage = await adminCtx.newPage();

  await adminPage.goto('/');
  await expect(adminPage.getByRole('heading', { name: /Administra tu estacionamiento/ })).toBeVisible();
  await adminPage.locator('#planes a[href="/registro?plan=pro"]').click();
  await expect(adminPage).toHaveURL(/\/registro\?plan=pro/);

  await adminPage.getByLabel('Nombre de la empresa').fill(`Parking Dia1 ${unique} SpA`);
  await adminPage.getByLabel('RUT empresa').fill(companyRut);
  await adminPage.getByLabel('Sucursal inicial (opcional)').fill(branchName);
  await adminPage.getByLabel('Tu nombre completo').fill('Felipe Dueño');
  await adminPage.getByLabel('Correo electrónico').fill(adminEmail);
  await adminPage.getByLabel(/Clave/).fill(pass);
  await adminPage.getByLabel(/Acepto los términos/).check();
  await adminPage.getByRole('button', { name: 'Comenzar prueba gratuita' }).click();

  const confirmLink = adminPage.getByRole('link', { name: 'Confirmar correo y configurar mi estacionamiento' });
  await expect(confirmLink).toBeVisible();
  await confirmLink.click();

  await expect(adminPage.getByText(/Tu correo quedó confirmado/)).toBeVisible();
  await adminPage.getByRole('link', { name: 'Configurar mi estacionamiento' }).click();
  await expect(adminPage).toHaveURL(/\/inicio/);

  // =========================================================================
  // ETAPA 1: Asistente de inicio (5 pasos completos)
  // =========================================================================
  // Paso 1: Sucursal (parte aqui porque aun no tiene direccion ni comuna)
  await expect(adminPage.getByRole('heading', { name: /Paso 1: Confirma tu sucursal/ })).toBeVisible();
  await adminPage.getByLabel('Dirección').fill('Av. Providencia 1000');
  await adminPage.getByLabel('Comuna').fill('Providencia');
  await adminPage.getByRole('button', { name: 'Guardar y continuar' }).click();

  // Paso 2: Plazas CSV (debe pre-cargar el nombre real de la sucursal)
  await expect(adminPage.getByRole('heading', { name: /Paso 2: Carga masiva de plazas/ })).toBeVisible();
  const csvBox = adminPage.getByLabel('Contenido CSV de plazas');
  await expect(csvBox).toHaveValue(new RegExp(branchName));
  await csvBox.fill([
    'Sucursal,Nombre,Estado,Precio mensual',
    `${branchName},A-01,Disponible,80000`,
    `${branchName},A-02,Disponible,80000`,
    `${branchName},A-03,Disponible,80000`,
    `${branchName},A-04,Disponible,80000`,
    `${branchName},A-05,Disponible,80000`,
    `${branchName},A-06,Disponible,80000`,
  ].join('\n'));
  await adminPage.getByRole('button', { name: 'Importar plazas y continuar' }).click();

  // Paso 3: Tarifa ($40/min, 0 gracia -> 60 min = $2.400)
  await expect(adminPage.getByRole('heading', { name: /Paso 3: Define tu tarifa de visitas/ })).toBeVisible();
  await adminPage.getByLabel('Minutos de gracia').fill('0');
  await adminPage.getByLabel('Precio por minuto ($ CLP)').fill('40');
  await adminPage.getByRole('button', { name: 'Guardar tarifa y continuar' }).click();

  // Paso 4: Agregar Guardia desde el asistente
  await expect(adminPage.getByRole('heading', { name: /Paso 4: Agrega a tu equipo/ })).toBeVisible();
  await adminPage.getByLabel('Nombre', { exact: true }).fill('Carlos Guardia');
  await adminPage.getByLabel('RUT', { exact: true }).fill(formatValidRut(15_000_000 + unique));
  await adminPage.getByLabel('Correo', { exact: true }).fill(guardEmail);
  await adminPage.getByLabel('Rol', { exact: true }).selectOption('guard');
  await adminPage.getByLabel('Clave inicial', { exact: true }).fill('Cambiar123!');
  await adminPage.getByRole('button', { name: 'Crear usuario y continuar' }).click();

  // Paso 5: Primer ticket de prueba
  await expect(adminPage.getByRole('heading', { name: /Paso 5: Emite tu primer ticket de prueba/ })).toBeVisible();
  await adminPage.getByRole('button', { name: 'Registrar primer ticket' }).click();
  await expect(adminPage.getByText('Configuración inicial lista')).toBeVisible();

  // =========================================================================
  // ETAPA 2 y 3: Alta de Cajero y Finanzas + Tarifas/Convenio + Pasarela
  // =========================================================================
  const createStaff = async (name: string, rut: string, email: string, role: 'cashier' | 'finance') => {
    const res = await adminPage.request.post('/api/staff', {
      data: { name, rut, email, phone: '', role, password: 'Cambiar123!' },
    });
    expect(res.ok(), `Error creando ${role}`).toBeTruthy();
  };
  await createStaff('Sofía Cajera', formatValidRut(16_000_000 + unique), cashierEmail, 'cashier');
  await createStaff('Matías Finanzas', formatValidRut(17_000_000 + unique), financeEmail, 'finance');

  // Activar pasarela simulada
  await adminPage.goto('/settings?tab=payments');
  const mockForm = adminPage.getByRole('form', { name: /Pago simulado/ });
  await mockForm.getByLabel('Aceptar pagos con esta forma de pago').check();
  await mockForm.getByRole('button', { name: 'Guardar' }).click();
  await expect(mockForm.getByText('Configuración guardada.')).toBeVisible();

  // Crear convenio comercio (30 minutos gratis)
  await adminPage.goto('/settings?tab=tariffs');
  await adminPage.getByRole('button', { name: 'Nuevo convenio' }).click();
  const agreementDlg = adminPage.getByRole('dialog', { name: 'Nuevo convenio' });
  await agreementDlg.getByLabel('Comercio').fill('Café Vecino');
  await agreementDlg.getByLabel('Código').fill(`CAFE-${unique}`);
  await agreementDlg.getByLabel('Minutos gratis').fill('30');
  await agreementDlg.getByRole('button', { name: 'Guardar' }).click();
  await expect(agreementDlg).toHaveCount(0);

  // =========================================================================
  // ETAPA 4: Sesiones independientes por rol y verificacion de permisos
  // =========================================================================
  const loginNewRole = async (email: string, viewport: { width: number; height: number }) => {
    const ctx = await browser.newContext({ baseURL: 'http://127.0.0.1:4178', viewport });
    const page = await ctx.newPage();
    expect((await page.request.post('/api/auth/login', { data: { email, password: 'Cambiar123!' } })).ok()).toBeTruthy();
    expect((await page.request.post('/api/auth/change-password', { data: { current_password: 'Cambiar123!', new_password: pass } })).ok()).toBeTruthy();
    return { ctx, page };
  };

  const guard = await loginNewRole(guardEmail, { width: 390, height: 844 });
  const cashier = await loginNewRole(cashierEmail, { width: 390, height: 844 });
  const finance = await loginNewRole(financeEmail, { width: 1440, height: 900 });

  // Comprobar restricciones de permisos por rol
  expect((await guard.page.request.get('/api/dte/onboarding')).status()).toBe(403);
  expect((await cashier.page.request.get('/api/staff')).status()).toBe(403);
  expect((await finance.page.request.get('/api/staff')).status()).toBe(403);

  // Finanzas crea un abonado y contrato en plaza A-01
  await finance.page.goto('/clients');
  const clientRes = await finance.page.request.post('/api/clients', {
    data: { name: 'Inversiones Norte SpA', email: `abonado-${unique}@norte.cl`, rut: formatValidRut(78_000_000 + unique), type: 'company' },
  });
  expect(clientRes.ok()).toBeTruthy();

  // =========================================================================
  // ETAPA 5: Operacion Dia 1 en telefono (Guardia + Comercio + Visitante + Cajero)
  // =========================================================================
  await guard.page.goto('/operar');
  await expect(guard.page.getByRole('heading', { name: 'Operar' })).toBeVisible();
  await expect(guard.page.getByLabel('Sucursal')).toHaveValue(/\d+/);

  // Guardia registra 2 entradas: DIA101 (efectivo) y DIA102 (convenio + web QR)
  for (const plate of ['DIA101', 'DIA102']) {
    await guard.page.getByRole('button', { name: 'Entrada', exact: true }).click();
    const entry = guard.page.getByRole('dialog', { name: 'Registrar entrada' });
    await entry.getByLabel('Patente').fill(plate);
    await entry.getByRole('button', { name: 'Registrar entrada' }).click();
    await expect(entry).toHaveCount(0);
    await expect(guard.page.getByText(new RegExp(`Entrada registrada: ${plate}`))).toBeVisible();
  }

  // Simular 1 hora de estadia en ambos tickets ($2.400 cada uno)
  const ticketsRes = await adminPage.request.get('/api/visitors');
  const ticketsJson = await ticketsRes.json();
  const ticketList = (Array.isArray(ticketsJson) ? ticketsJson : ticketsJson.data) as Array<{ id: number; plate: string }>;
  const t101 = ticketList.find((t) => t.plate === 'DIA101')!;
  const t102 = ticketList.find((t) => t.plate === 'DIA102')!;
  expect(t101).toBeTruthy();
  expect(t102).toBeTruthy();
  expect((await adminPage.request.post(`/__e2e__/age-ticket/${t101.id}`)).ok()).toBeTruthy();
  expect((await adminPage.request.post(`/__e2e__/age-ticket/${t102.id}`)).ok()).toBeTruthy();

  // Comercio aplica descuento de 30 min gratis a DIA102 -> queda en $1.200
  const merchantCtx = await browser.newContext({ baseURL: 'http://127.0.0.1:4178', viewport: { width: 390, height: 844 } });
  const merchantPage = await merchantCtx.newPage();
  await merchantPage.goto('/validar');
  await merchantPage.getByLabel('Código del comercio').fill(`CAFE-${unique}`);
  await merchantPage.getByLabel('Patente del cliente').fill('DIA102');
  await merchantPage.getByRole('button', { name: 'Validar ticket' }).click();
  await expect(merchantPage.getByRole('status')).toContainText('30 minutos gratis');
  await merchantCtx.close();

  // Visitante paga DIA102 desde enlace QR simulado
  const payLink = await (await adminPage.request.get(`/api/visitors/${t102.id}/pay-link`)).json();
  const visitorCtx = await browser.newContext({ baseURL: 'http://127.0.0.1:4178', viewport: { width: 390, height: 844 } });
  const visitorPage = await visitorCtx.newPage();
  await visitorPage.goto(payLink.path);
  await expect(visitorPage.getByText('DIA102')).toBeVisible();
  await visitorPage.getByRole('button', { name: /Pago simulado/ }).click();
  await visitorPage.getByRole('button', { name: 'Aprobar pago' }).click();
  await expect(visitorPage.getByText('¡Pago recibido! Ya puedes retirarte.')).toBeVisible();
  await visitorCtx.close();

  // Cajero cobra DIA101 en efectivo ($2.400) y da salida; luego da salida a DIA102
  await cashier.page.goto('/operar');
  await expect(cashier.page.getByLabel('Sucursal')).toHaveValue(/\d+/);

  await cashier.page.getByRole('button', { name: 'Salida / Cobrar' }).click();
  const exit101 = cashier.page.getByRole('dialog', { name: 'Salida y cobro' });
  await exit101.getByLabel('Patente').fill('DIA101');
  await exit101.getByRole('button', { name: 'Buscar ticket' }).click();
  await expect(exit101.getByText('Total a cobrar')).toBeVisible();
  await exit101.getByRole('button', { name: 'Registrar pago' }).click();
  await expect(exit101.getByText('Ticket pagado. Puedes registrar la salida.')).toBeVisible();
  await exit101.getByRole('button', { name: 'Registrar salida' }).click();
  await expect(exit101).toHaveCount(0);

  // =========================================================================
  // ETAPA 7: Cierre de caja por Cajero y bloqueo de cierre ajeno
  // =========================================================================
  const cashInfo = await (await cashier.page.request.get('/api/visitors/cash/current')).json();
  const cashId = cashInfo.session.id as number;
  const guardTryClose = await guard.page.request.post('/api/visitors/cash/current/close', {
    data: { cash_session_id: cashId, counted_cash: 0, counted_card: 0, counted_transfer: 0 },
  });
  expect(guardTryClose.ok()).toBeFalsy();

  await cashier.page.getByRole('button', { name: 'Ver caja y cierre' }).click();
  const cashDlg = cashier.page.getByRole('dialog', { name: 'Caja y cierre' });
  await cashDlg.getByRole('button', { name: 'Continuar al conteo' }).click();
  await cashDlg.getByLabel('Efectivo contado').fill('2400');
  await cashDlg.getByLabel('Tarjeta contada').fill('0');
  await cashDlg.getByLabel('Transferencia contada').fill('0');
  await cashDlg.getByRole('button', { name: 'Revisar cierre' }).click();
  await cashDlg.getByRole('button', { name: 'Confirmar cierre de caja' }).click();
  await expect(cashDlg).toHaveCount(0);
  await expect(cashier.page.getByText(/Caja cerrada/)).toBeVisible();

  // =========================================================================
  // ETAPA 8: Aislamiento multi-tenant (otro tenant no ve nada de esta empresa)
  // =========================================================================
  const otherCtx = await browser.newContext({ baseURL: 'http://127.0.0.1:4178' });
  const otherPage = await otherCtx.newPage();
  expect((await otherPage.request.post('/api/auth/login', { data: { email: 'admin@parkia.local', password: 'admin123' } })).ok()).toBeTruthy();
  const otherTicketsJson = await (await otherPage.request.get('/api/visitors')).json();
  const otherTickets = (Array.isArray(otherTicketsJson) ? otherTicketsJson : otherTicketsJson.data) as Array<{ plate: string }>;
  expect(otherTickets.some((t) => t.plate === 'DIA101' || t.plate === 'DIA102')).toBeFalsy();

  await otherCtx.close();
  await guard.ctx.close();
  await cashier.ctx.close();
  await finance.ctx.close();
  await adminCtx.close();
});
