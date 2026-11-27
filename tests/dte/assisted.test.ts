import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { startTestServer } from "../support/apiHarness";
import { createTestPfx, PFX_PASSWORD } from "./fixtures";
import { DTE_MANDATE_TEXT, DTE_MANDATE_VERSION } from "../../shared/dteAssisted";

/**
 * Certificación SII asistida: la empresa autoriza (mandato) y pide; Parkia (plataforma) lleva el proceso.
 * En estas pruebas admin@parkia.local es administrador de plataforma; para actuar "solo como empresa" se le quita.
 */
const harness = await startTestServer();
const { db, call } = harness;
const { memoryOutbox, resetMemoryOutbox } = await import("../../server/platform/mail");
let admin = "";
let uploadedPfx: Buffer = Buffer.alloc(0); // el certificado que subio la empresa (cada createTestPfx() genera uno distinto)

const asCompanyOnly = async <T>(fn: () => Promise<T>): Promise<T> => {
  const previous = process.env.PARKIA_PLATFORM_ADMINS;
  process.env.PARKIA_PLATFORM_ADMINS = "equipo@parkia.cl";
  try { return await fn(); } finally { process.env.PARKIA_PLATFORM_ADMINS = previous; }
};
const request = (body: Record<string, unknown> = {}) =>
  call(admin, "/api/dte/assisted", { method: "POST", body: { accept_mandate: true, mandate_version: DTE_MANDATE_VERSION, contact_name: "Camila Rojas", contact_phone: "+56 9 1234 5678", ...body } });
const audit = async (action: string) => await db.prepare("SELECT metadata FROM audit_events WHERE tenant_id = 1 AND action = ? ORDER BY id").all(action) as Array<{ metadata: string }>;

before(async () => { admin = await harness.login(); });
after(async () => { await harness.close(); });

test("sin certificado cargado no se puede pedir la certificación asistida", async () => {
  const res = await request();
  assert.equal(res.status, 409);
  assert.equal((await res.json()).code, "NO_CERTIFICATE");
});

test("la empresa ve el mandato vigente y debe aceptar exactamente esa versión", async () => {
  uploadedPfx = createTestPfx();
  const uploaded = await call(admin, "/api/dte/certificate", { method: "POST", body: { pfxBase64: uploadedPfx.toString("base64"), password: PFX_PASSWORD } });
  assert.equal(uploaded.status, 200);

  const view = await (await call(admin, "/api/dte/assisted")).json();
  assert.equal(view.request, null);
  assert.deepEqual(view.mandate, { version: DTE_MANDATE_VERSION, text: [...DTE_MANDATE_TEXT] });

  assert.equal((await request({ accept_mandate: false })).status, 400, "sin aceptar no hay solicitud");
  const outdated = await request({ mandate_version: "2020-01-v0" });
  assert.equal(outdated.status, 409);
  assert.equal((await outdated.json()).code, "MANDATE_OUTDATED");
});

test("al pedirla queda registrada con el mandato aceptado, se avisa a Parkia y no se puede duplicar", async () => {
  resetMemoryOutbox();
  const res = await request({ notes: "Preferimos que nos llamen en la mañana" });
  assert.equal(res.status, 201);
  const created = (await res.json()).request;
  assert.equal(created.status, "requested");
  assert.equal(created.mandate_version, DTE_MANDATE_VERSION);
  assert.equal(created.internal_notes, undefined, "la empresa no ve las notas internas de Parkia");

  const logged = await audit("dte.assisted_requested");
  assert.equal(logged.length, 1);
  assert.deepEqual(JSON.parse(String(logged[0].metadata)).mandate_text, [...DTE_MANDATE_TEXT], "queda el texto exacto que se aceptó");
  assert.ok(memoryOutbox.some(mail => mail.to === "admin@parkia.local" && /certificación SII/.test(mail.subject)), "el equipo de Parkia recibe el aviso");

  const again = await request();
  assert.equal(again.status, 409);
  assert.equal((await again.json()).code, "ALREADY_REQUESTED");
});

test("solo el equipo de Parkia ve todas las solicitudes, las mueve y descarga el certificado", async () => {
  const [row] = (await (await call(admin, "/api/platform/dte-assisted")).json()).requests;
  await asCompanyOnly(async () => {
    assert.equal((await call(admin, "/api/platform/dte-assisted")).status, 403);
    assert.equal((await call(admin, `/api/platform/dte-assisted/${row.id}`, { method: "PATCH", body: { status: "in_progress" } })).status, 403);
    assert.equal((await call(admin, `/api/platform/dte-assisted/${row.id}/certificate`, { method: "POST", body: { reason: "entrar a Maullin" } })).status, 403);
  });
});

test("el equipo de Parkia lleva el proceso con transiciones válidas y mensajes para la empresa", async () => {
  const list = (await (await call(admin, "/api/platform/dte-assisted")).json()).requests;
  assert.equal(list.length, 1);
  const row = list[0];
  assert.equal(row.tenant_id, 1);
  assert.equal(row.dte.certificate.expired, false);
  assert.equal(row.dte.steps_total, 6);

  const patch = (body: Record<string, unknown>) => call(admin, `/api/platform/dte-assisted/${row.id}`, { method: "PATCH", body });
  const invalid = await patch({ status: "done" });
  assert.equal(invalid.status, 409, "de 'recibida' no se salta a 'en producción'");

  assert.equal((await patch({ status: "in_progress", client_message: "Estamos pidiendo los folios de prueba", internal_notes: "Folios 39 pedidos en Maullin" })).status, 200);
  const companyView = (await (await call(admin, "/api/dte/assisted")).json()).request;
  assert.equal(companyView.status, "in_progress");
  assert.equal(companyView.client_message, "Estamos pidiendo los folios de prueba");
  assert.equal(companyView.internal_notes, undefined);

  assert.equal((await patch({ status: "ready_for_production" })).status, 200);
  const notLive = await patch({ status: "done" });
  assert.equal(notLive.status, 409);
  assert.equal((await notLive.json()).code, "NOT_IN_PRODUCTION", "'en producción' exige que el asistente esté en producción");

  const updates = await audit("platform.dte_assisted_updated");
  assert.deepEqual(updates.map(item => JSON.parse(String(item.metadata)).to), ["in_progress", "ready_for_production"]);
});

test("descargar el certificado exige motivo, queda en la bitácora de la empresa y devuelve el archivo y su clave", async () => {
  const [row] = (await (await call(admin, "/api/platform/dte-assisted")).json()).requests;
  const url = `/api/platform/dte-assisted/${row.id}/certificate`;
  assert.equal((await call(admin, url, { method: "POST", body: {} })).status, 400, "sin motivo no");

  const res = await call(admin, url, { method: "POST", body: { reason: "Pedir folios de prueba en Maullin" } });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("cache-control"), "no-store");
  const exported = await res.json();
  assert.equal(exported.password, PFX_PASSWORD);
  assert.ok(Buffer.from(exported.pfx_base64, "base64").equals(uploadedPfx), "es el mismo certificado que subió la empresa");
  assert.match(exported.file_name, /^certificado-.*\.pfx$/);

  const logged = await audit("platform.dte_certificate_exported");
  assert.equal(logged.length, 1);
  assert.equal(JSON.parse(String(logged[0].metadata)).reason, "Pedir folios de prueba en Maullin");
});

test("si la empresa cancela, el mandato queda revocado: Parkia ya no puede descargar el certificado", async () => {
  const [row] = (await (await call(admin, "/api/platform/dte-assisted")).json()).requests;
  const cancelled = await call(admin, "/api/dte/assisted/cancel", { method: "POST", body: {} });
  assert.equal(cancelled.status, 200);
  assert.equal((await cancelled.json()).request.status, "cancelled");

  const res = await call(admin, `/api/platform/dte-assisted/${row.id}/certificate`, { method: "POST", body: { reason: "Entrar otra vez a Maullin" } });
  assert.equal(res.status, 409);
  assert.equal((await res.json()).code, "MANDATE_NOT_ACTIVE");
  assert.equal((await call(admin, `/api/platform/dte-assisted/${row.id}`, { method: "PATCH", body: { status: "in_progress" } })).status, 409, "una solicitud cerrada no se reabre");
  assert.equal((await call(admin, "/api/dte/assisted/cancel", { method: "POST", body: {} })).status, 404);

  // Puede volver a pedirla: es una solicitud nueva, con un mandato nuevo.
  assert.equal((await request()).status, 201);
  assert.equal((await audit("dte.assisted_requested")).length, 2);
});

test("un guardia o finanzas no ve ni pide la certificación asistida", async () => {
  const guard = await harness.createStaffAndLogin(admin, "guard", "guardia.sii@parkia.local", "73.111.111-1");
  const finance = await harness.createStaffAndLogin(admin, "finance", "finanzas.sii@parkia.local", "73.222.222-2");
  for (const cookie of [guard, finance]) {
    assert.equal((await call(cookie, "/api/dte/assisted")).status, 403);
    assert.equal((await call(cookie, "/api/dte/assisted", { method: "POST", body: { accept_mandate: true } })).status, 403);
  }
});
