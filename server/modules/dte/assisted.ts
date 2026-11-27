/**
 * Certificación SII asistida (docs/CERTIFICACION_ASISTIDA.md).
 *
 * - La EMPRESA (su administrador) carga su certificado, acepta el mandato y pide la certificación. Puede cancelarla:
 *   eso revoca el mandato.
 * - El equipo de PARKIA (administrador de plataforma) ve las solicitudes, las mueve de estado, deja mensajes para la
 *   empresa y, mientras el mandato está vigente, puede descargar el certificado para entrar al portal del SII.
 *   Todo queda en la bitácora de la empresa.
 */
import type { Express, NextFunction, Request, Response } from "express";
import { DTE_MANDATE_TEXT, DTE_MANDATE_VERSION, OPEN_ASSISTED_STATUSES, ASSISTED_TRANSITIONS, type AssistedStatus } from "../../../shared/dteAssisted";
import { assistedCertificateExportSchema, assistedRequestSchema, assistedUpdateSchema } from "../../../shared/schemas/dte";
import { getCurrentUser, requireAnyRole } from "../../auth/sessions";
import { db } from "../../db";
import { runWithTenant, runWithoutTenant } from "../../db/engine/context";
import { publicBaseUrl } from "../../platform/http/baseUrl";
import { sendMail } from "../../platform/mail";
import { decryptSecret, decryptSecretString } from "../../platform/secrets";
import { getPlatformAdminEmails, getTenantIdFromRequest, requirePlatformAdmin } from "../../platform/tenant/service";
import { parseBody } from "../../validation";
import { dteService } from "./instance";

export type AssistedRequestRow = {
  id: number;
  tenant_id: number;
  status: AssistedStatus;
  mandate_version: string;
  mandate_accepted_at: string;
  mandate_accepted_by_staff_id: number | null;
  contact_name: string;
  contact_phone: string;
  notes: string | null;
  client_message: string | null;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
  closed_at: string | null;
};

const OPEN_SQL = `status IN (${OPEN_ASSISTED_STATUSES.map(status => `'${status}'`).join(", ")})`;

export class AssistedError extends Error {
  constructor(message: string, readonly status = 400, readonly code = "ASSISTED_ERROR") {
    super(message);
    this.name = "AssistedError";
  }
}

/** Lo que ve la empresa: sin las notas internas de Parkia. */
function forClient(row: AssistedRequestRow | undefined) {
  if (!row) return null;
  const { internal_notes: _internal, ...visible } = row;
  return visible;
}

async function latestRequest(tenantId: number): Promise<AssistedRequestRow | undefined> {
  return await runWithTenant(tenantId, async () =>
    db.prepare("SELECT * FROM dte_assisted_requests WHERE tenant_id = ? ORDER BY id DESC LIMIT 1").get<AssistedRequestRow>(tenantId),
  );
}

async function openRequest(tenantId: number): Promise<AssistedRequestRow | undefined> {
  return await runWithTenant(tenantId, async () =>
    db.prepare(`SELECT * FROM dte_assisted_requests WHERE tenant_id = ? AND ${OPEN_SQL} ORDER BY id DESC LIMIT 1`).get<AssistedRequestRow>(tenantId),
  );
}

/** Bitácora de la empresa afectada (no la de quien actúa): la empresa ve qué hizo Parkia con su certificado. */
async function auditInTenant(req: Request, tenantId: number, action: string, entityId: number, metadata: Record<string, unknown>) {
  const user = await getCurrentUser(req);
  await runWithTenant(tenantId, async () => {
    await db
      .prepare("INSERT INTO audit_events (tenant_id, staff_id, action, entity_type, entity_id, metadata, ip_address) VALUES (?, ?, ?, ?, ?, ?, ?)")
      .run(tenantId, user?.id ?? null, action, "dte_assisted_request", String(entityId), JSON.stringify(metadata), req.ip || req.socket?.remoteAddress || null);
  });
}

// ------------------------------------------------------------------ empresa

export async function requestAssistedCertification(
  req: Request,
  tenantId: number,
  input: { mandate_version: string; contact_name: string; contact_phone: string; notes?: string },
) {
  if (input.mandate_version !== DTE_MANDATE_VERSION) {
    throw new AssistedError("La autorización cambió: vuelve a leerla antes de aceptarla", 409, "MANDATE_OUTDATED");
  }
  const onboarding = await dteService.getOnboarding(tenantId);
  if (!onboarding.certificate) throw new AssistedError("Primero carga tu certificado digital (paso 2)", 409, "NO_CERTIFICATE");
  if (onboarding.certificate.expired) throw new AssistedError("Tu certificado digital está vencido: carga uno vigente", 409, "CERTIFICATE_EXPIRED");
  if (onboarding.status === "production") throw new AssistedError("Tu empresa ya emite en producción", 409, "ALREADY_IN_PRODUCTION");
  if (await openRequest(tenantId)) throw new AssistedError("Ya tienes una solicitud en curso", 409, "ALREADY_REQUESTED");

  const user = await getCurrentUser(req);
  const id = await runWithTenant(tenantId, async () => {
    const inserted = await db
      .prepare(`
        INSERT INTO dte_assisted_requests (tenant_id, status, mandate_version, mandate_accepted_by_staff_id, mandate_ip, contact_name, contact_phone, notes)
        VALUES (?, 'requested', ?, ?, ?, ?, ?, ?)
      `)
      .run(tenantId, DTE_MANDATE_VERSION, user?.id ?? null, req.ip || null, input.contact_name, input.contact_phone, input.notes || null);
    return Number(inserted.lastInsertRowid);
  });
  await auditInTenant(req, tenantId, "dte.assisted_requested", id, {
    mandate_version: DTE_MANDATE_VERSION,
    mandate_text: DTE_MANDATE_TEXT,
    certificate_subject: onboarding.certificate.subjectName ?? null,
  });

  // Aviso al equipo de Parkia. Si el correo falla, la solicitud igual queda registrada y visible en /plataforma.
  const company = onboarding.settings.razon_social || `Empresa ${tenantId}`;
  for (const to of getPlatformAdminEmails()) {
    await sendMail({
      to,
      template: "notice",
      dedupeKey: `dte_assisted_requested:${id}:${to}`,
      data: {
        title: `Nueva solicitud de certificación SII: ${company}`,
        paragraphs: [
          `${company} pidió que Parkia haga su certificación ante el SII.`,
          `Contacto: ${input.contact_name} (${input.contact_phone}).`,
        ],
        cta: { label: "Ver en plataforma", url: `${publicBaseUrl(req)}/plataforma` },
      },
    }).catch(() => undefined);
  }
  return forClient(await latestRequest(tenantId));
}

export async function cancelAssistedCertification(req: Request, tenantId: number) {
  const open = await openRequest(tenantId);
  if (!open) throw new AssistedError("No hay una solicitud en curso", 404, "NOT_FOUND");
  await runWithTenant(tenantId, async () => {
    await db
      .prepare("UPDATE dte_assisted_requests SET status = 'cancelled', closed_at = CURRENT_TIMESTAMP, updated_at = CURRENT_TIMESTAMP WHERE tenant_id = ? AND id = ?")
      .run(tenantId, open.id);
  });
  await auditInTenant(req, tenantId, "dte.assisted_cancelled", open.id, { by: "company", mandate_revoked: true });
  return forClient(await latestRequest(tenantId));
}

// ------------------------------------------------------------------ plataforma

export async function listAssistedRequests() {
  const rows = await runWithoutTenant(async () =>
    db
      .prepare(`
        SELECT r.*, t.name AS tenant_name, t.rut AS tenant_rut
        FROM dte_assisted_requests r
        JOIN tenants t ON t.id = r.tenant_id
        WHERE r.${OPEN_SQL} OR r.updated_at >= datetime('now', '-30 days')
        ORDER BY CASE WHEN r.${OPEN_SQL} THEN 0 ELSE 1 END, r.created_at ASC
      `)
      .all<AssistedRequestRow & { tenant_name: string; tenant_rut: string | null }>(),
  );
  return await Promise.all(rows.map(async row => {
    const onboarding = await dteService.getOnboarding(row.tenant_id).catch(() => null);
    return {
      ...row,
      dte: onboarding
        ? {
            status: onboarding.status,
            environment: onboarding.environment,
            steps_done: onboarding.steps.filter(step => step.done).length,
            steps_total: onboarding.steps.length,
            certificate: onboarding.certificate
              ? { subject: onboarding.certificate.subjectName ?? null, days_left: onboarding.certificate.daysLeft, expired: onboarding.certificate.expired }
              : null,
          }
        : null,
    };
  }));
}

async function findRequestById(id: number) {
  return await runWithoutTenant(async () => db.prepare("SELECT * FROM dte_assisted_requests WHERE id = ?").get<AssistedRequestRow>(id));
}

export async function updateAssistedRequest(
  req: Request,
  id: number,
  input: { status: AssistedStatus; client_message?: string; internal_notes?: string },
) {
  const row = await findRequestById(id);
  if (!row) throw new AssistedError("Solicitud no encontrada", 404, "NOT_FOUND");
  if (input.status !== row.status && !ASSISTED_TRANSITIONS[row.status].includes(input.status)) {
    throw new AssistedError(`No se puede pasar de "${row.status}" a "${input.status}"`, 409, "INVALID_TRANSITION");
  }
  // "En producción" solo es verdad si el asistente efectivamente quedó en producción.
  if (input.status === "done") {
    const onboarding = await dteService.getOnboarding(row.tenant_id);
    if (onboarding.status !== "production") throw new AssistedError("La empresa aún no está en producción en el asistente del SII (paso 6)", 409, "NOT_IN_PRODUCTION");
  }
  const user = await getCurrentUser(req);
  const closing = input.status === "done" || input.status === "cancelled";
  await runWithTenant(row.tenant_id, async () => {
    await db
      .prepare(`
        UPDATE dte_assisted_requests
        SET status = ?, client_message = ?, internal_notes = ?, updated_by_staff_id = ?, updated_at = CURRENT_TIMESTAMP,
            closed_at = CASE WHEN ? = 1 THEN CURRENT_TIMESTAMP ELSE closed_at END
        WHERE tenant_id = ? AND id = ?
      `)
      .run(
        input.status,
        input.client_message === undefined ? row.client_message : input.client_message || null,
        input.internal_notes === undefined ? row.internal_notes : input.internal_notes || null,
        user?.id ?? null,
        closing ? 1 : 0,
        row.tenant_id,
        id,
      );
  });
  await auditInTenant(req, row.tenant_id, "platform.dte_assisted_updated", id, {
    from: row.status,
    to: input.status,
    client_message: input.client_message ?? null,
  });
  return await findRequestById(id);
}

/**
 * Entrega el certificado (y su clave) al equipo de Parkia para entrar al portal del SII en nombre de la empresa.
 * Solo con una solicitud abierta (mandato vigente) y siempre con un motivo que queda en la bitácora de la empresa.
 */
export async function exportAssistedCertificate(req: Request, id: number, reason: string) {
  const row = await findRequestById(id);
  if (!row) throw new AssistedError("Solicitud no encontrada", 404, "NOT_FOUND");
  if (!OPEN_ASSISTED_STATUSES.includes(row.status)) {
    throw new AssistedError("La solicitud está cerrada: el mandato ya no está vigente", 409, "MANDATE_NOT_ACTIVE");
  }
  const certificate = await runWithTenant(row.tenant_id, async () =>
    db
      .prepare("SELECT pfx_encrypted, password_encrypted, subject_rut, subject_name, valid_to FROM dte_certificates WHERE tenant_id = ? AND active = 1 ORDER BY id DESC LIMIT 1")
      .get<{ pfx_encrypted: string; password_encrypted: string; subject_rut: string | null; subject_name: string | null; valid_to: string }>(row.tenant_id),
  );
  if (!certificate) throw new AssistedError("La empresa no tiene un certificado cargado", 409, "NO_CERTIFICATE");

  const pfx = decryptSecret(certificate.pfx_encrypted, { tenantId: row.tenant_id, purpose: "dte.certificate.pfx" });
  const password = decryptSecretString(certificate.password_encrypted, { tenantId: row.tenant_id, purpose: "dte.certificate.password" });
  await auditInTenant(req, row.tenant_id, "platform.dte_certificate_exported", id, {
    reason,
    certificate_subject: certificate.subject_name,
  });
  const rut = (certificate.subject_rut || `empresa-${row.tenant_id}`).replace(/[^0-9kK-]/g, "");
  return {
    file_name: `certificado-${rut}.pfx`,
    pfx_base64: pfx.toString("base64"),
    password,
    subject_name: certificate.subject_name,
    valid_to: certificate.valid_to,
  };
}

// ------------------------------------------------------------------ rutas

function send(res: Response, next: NextFunction, error: unknown) {
  if (error instanceof AssistedError) return void res.status(error.status).json({ error: error.message, code: error.code });
  next(error);
}

const idParam = (req: Request, res: Response): number | null => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "Solicitud inválida" });
    return null;
  }
  return id;
};

export function registerAssistedRoutes(app: Express) {
  const admin = requireAnyRole(["admin"]);

  app.get("/api/dte/assisted", admin, async (req, res, next) => {
    try {
      const tenantId = await getTenantIdFromRequest(req);
      res.json({ request: forClient(await latestRequest(tenantId)), mandate: { version: DTE_MANDATE_VERSION, text: DTE_MANDATE_TEXT } });
    } catch (error) { send(res, next, error); }
  });

  app.post("/api/dte/assisted", admin, async (req, res, next) => {
    const body = parseBody(assistedRequestSchema, req.body, res);
    if (!body) return;
    try {
      const tenantId = await getTenantIdFromRequest(req);
      res.status(201).json({ request: await requestAssistedCertification(req, tenantId, { ...body, notes: body.notes || undefined }) });
    } catch (error) { send(res, next, error); }
  });

  app.post("/api/dte/assisted/cancel", admin, async (req, res, next) => {
    try {
      const tenantId = await getTenantIdFromRequest(req);
      res.json({ request: await cancelAssistedCertification(req, tenantId) });
    } catch (error) { send(res, next, error); }
  });

}

/** Rutas del equipo de Parkia. Van junto a las demas de plataforma: no dependen de la suscripcion de una empresa. */
export function registerAssistedPlatformRoutes(app: Express) {
  app.get("/api/platform/dte-assisted", requirePlatformAdmin, async (_req, res, next) => {
    try { res.json({ requests: await listAssistedRequests() }); } catch (error) { send(res, next, error); }
  });

  app.patch("/api/platform/dte-assisted/:id", requirePlatformAdmin, async (req, res, next) => {
    const id = idParam(req, res);
    if (!id) return;
    const body = parseBody(assistedUpdateSchema, req.body, res);
    if (!body) return;
    try { res.json({ request: await updateAssistedRequest(req, id, body) }); } catch (error) { send(res, next, error); }
  });

  app.post("/api/platform/dte-assisted/:id/certificate", requirePlatformAdmin, async (req, res, next) => {
    const id = idParam(req, res);
    if (!id) return;
    const body = parseBody(assistedCertificateExportSchema, req.body, res);
    if (!body) return;
    try {
      const exported = await exportAssistedCertificate(req, id, body.reason);
      res.setHeader("Cache-Control", "no-store");
      res.json(exported);
    } catch (error) { send(res, next, error); }
  });
}
