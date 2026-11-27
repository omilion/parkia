/**
 * Certificación SII asistida: la empresa sube su certificado y autoriza a Parkia; el equipo de Parkia hace la
 * certificación en Maullín y el paso a producción en Palena. Ver docs/CERTIFICACION_ASISTIDA.md.
 *
 * El texto del mandato vive aquí y tiene versión: lo que la persona lee en la pantalla es exactamente lo que
 * queda registrado como aceptado. Cambiar el texto exige subir la versión.
 */

export const ASSISTED_STATUSES = ["requested", "in_progress", "waiting_client", "ready_for_production", "done", "cancelled"] as const;
export type AssistedStatus = (typeof ASSISTED_STATUSES)[number];

/** Estados en que la solicitud sigue viva (y el mandato vigente). */
export const OPEN_ASSISTED_STATUSES: readonly AssistedStatus[] = ["requested", "in_progress", "waiting_client", "ready_for_production"];

export const ASSISTED_STATUS_LABEL: Record<AssistedStatus, string> = {
  requested: "Solicitud recibida",
  in_progress: "Parkia está certificando en el SII",
  waiting_client: "Necesitamos algo de tu parte",
  ready_for_production: "Lista para pasar a producción",
  done: "En producción",
  cancelled: "Cancelada",
};

/** Transiciones que puede hacer el equipo de Parkia. La cancelación también la puede hacer la empresa. */
export const ASSISTED_TRANSITIONS: Record<AssistedStatus, readonly AssistedStatus[]> = {
  requested: ["in_progress", "waiting_client", "cancelled"],
  in_progress: ["waiting_client", "ready_for_production", "cancelled"],
  waiting_client: ["in_progress", "ready_for_production", "cancelled"],
  ready_for_production: ["in_progress", "waiting_client", "done", "cancelled"],
  done: [],
  cancelled: [],
};

/** Cómo funciona, en el orden en que ocurre. Se muestra a la empresa antes de pedirlo. */
export const ASSISTED_STEPS: ReadonlyArray<{ who: "Tú" | "Parkia"; text: string }> = [
  { who: "Tú", text: "Consigues tu certificado digital y lo cargas en Parkia (paso 2 del asistente)." },
  { who: "Tú", text: "Autorizas a Parkia a usarlo solo para la facturación electrónica." },
  { who: "Parkia", text: "Hacemos la certificación en el ambiente de pruebas del SII: pedimos folios de prueba y enviamos el set de pruebas." },
  { who: "Tú", text: "Revisas las boletas de prueba con nuestra guía y nos das el visto bueno." },
  { who: "Parkia", text: "Pedimos tus folios reales y pasamos tu empresa a producción." },
];

export const DTE_MANDATE_VERSION = "2026-11-v1";

/**
 * Texto del mandato. BORRADOR: debe revisarlo un abogado antes de usarse con clientes reales
 * (pendiente registrado en docs/CERTIFICACION_ASISTIDA.md).
 */
export const DTE_MANDATE_TEXT: readonly string[] = [
  "Autorizo a Parkia a usar el certificado digital que cargué en Parkia, en nombre de mi empresa y solo para la facturación electrónica ante el Servicio de Impuestos Internos (SII):",
  "1. Solicitar y descargar folios (CAF) en los ambientes de certificación y de producción del SII.",
  "2. Enviar al SII el set de pruebas de certificación y los documentos tributarios electrónicos que mi empresa emita en Parkia, y consultar su estado.",
  "3. Realizar en el sitio del SII los trámites de certificación que la empresa pueda hacer con este certificado.",
  "Esta autorización no permite ningún otro trámite ante el SII. Los trámites que el SII exija al representante legal los hará la empresa; Parkia le indicará cuándo y cómo.",
  "Cada uso del certificado por parte del equipo de Parkia queda registrado en la bitácora de mi empresa. Puedo revocar esta autorización en cualquier momento cancelando la solicitud o eliminando el certificado.",
];
