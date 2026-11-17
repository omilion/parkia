/**
 * Catálogo de planes de Parkia: la ÚNICA fuente de precios y límites.
 *
 * Lo usan la landing y el registro (lo que se publica), la carga inicial de PostgreSQL (lo que se guarda) y
 * una prueba que compara ambos contra la base en cada motor. Así, lo que se promete y lo que se cobra no
 * pueden separarse. Cambiar un precio aquí NO cambia el de una base existente: eso es una decisión comercial
 * y se hace con una migración explícita.
 */
export type PlanCode = "starter" | "pro" | "business";

export type PlanCatalogEntry = {
  code: PlanCode;
  name: string;
  /** Precio mensual en centésimas de UF (250 = 2,5 UF). Es lo que se cobra (ver server/modules/saas/billing.ts). */
  priceUfCentis: number;
  /** Precio en pesos de respaldo, solo para planes sin precio en UF. Los del catálogo se cobran en UF. */
  priceClp: number;
  /** null = ilimitado. */
  maxBranches: number | null;
  maxSpaces: number | null;
  maxUsers: number | null;
  monthlyTicketLimit: number | null;
  description: string;
};

export const PLAN_CATALOG: readonly PlanCatalogEntry[] = [
  {
    code: "starter", name: "Starter", priceUfCentis: 100, priceClp: 29900,
    maxBranches: 1, maxSpaces: 40, maxUsers: 3, monthlyTicketLimit: 5000,
    description: "Para estacionamientos independientes con una operación centralizada.",
  },
  {
    code: "pro", name: "Pro", priceUfCentis: 250, priceClp: 79900,
    maxBranches: 3, maxSpaces: 150, maxUsers: 15, monthlyTicketLimit: 20000,
    description: "Para operadores con varias ubicaciones y cobranza recurrente.",
  },
  {
    code: "business", name: "Business", priceUfCentis: 500, priceClp: 149900,
    maxBranches: null, maxSpaces: null, maxUsers: null, monthlyTicketLimit: null,
    description: "Para redes de estacionamientos y concesionarias de alto flujo.",
  },
];

export const PLAN_CODES = PLAN_CATALOG.map(plan => plan.code) as [PlanCode, ...PlanCode[]];

/** "2,5 UF" */
export function formatPlanUf(priceUfCentis: number): string {
  return `${(priceUfCentis / 100).toLocaleString("es-CL", { minimumFractionDigits: 1, maximumFractionDigits: 2 })} UF`;
}

const count = (value: number) => value.toLocaleString("es-CL");

/** Límites del plan en palabras, para la landing. */
export function describePlanLimits(plan: PlanCatalogEntry): string[] {
  return [
    plan.maxBranches === null ? "Sucursales ilimitadas" : plan.maxBranches === 1 ? "1 sucursal" : `Hasta ${count(plan.maxBranches)} sucursales`,
    plan.maxSpaces === null ? "Plazas ilimitadas" : `Hasta ${count(plan.maxSpaces)} plazas`,
    plan.maxUsers === null ? "Usuarios ilimitados" : `Hasta ${count(plan.maxUsers)} usuarios`,
    plan.monthlyTicketLimit === null ? "Tickets ilimitados" : `${count(plan.monthlyTicketLimit)} tickets al mes`,
  ];
}

/** Resumen corto, para el selector del registro. */
export function shortPlanDetail(plan: PlanCatalogEntry): string {
  if (plan.maxBranches === null && plan.maxSpaces === null) return "Ilimitado";
  const branches = plan.maxBranches === 1 ? "1 sucursal" : `${plan.maxBranches} sucursales`;
  return `${branches} · ${plan.maxSpaces} plazas`;
}
