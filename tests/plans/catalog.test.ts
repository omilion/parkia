import assert from "node:assert/strict";
import { after, test } from "node:test";
import { startTestServer } from "../support/apiHarness";
import { describePlanLimits, formatPlanUf, PLAN_CATALOG } from "../../shared/plans";

/** Lo que se publica (landing, registro) es lo que se cobra: la base debe coincidir con el catálogo en cada motor. */
const harness = await startTestServer();
const { db } = harness;
after(async () => { await harness.close(); });

type PlanRow = { code: string; price_uf_centis: number; max_branches: number | null; max_spaces: number | null; max_users: number | null; monthly_ticket_limit: number | null };
const plans = async () => await db.prepare("SELECT code, price_uf_centis, max_branches, max_spaces, max_users, monthly_ticket_limit FROM plans").all() as PlanRow[];
const num = (value: number | null) => (value === null || value === undefined ? null : Number(value));

test("cada plan del catálogo existe en la base con su precio en UF y sus límites", async () => {
  const rows = await plans();
  for (const plan of PLAN_CATALOG) {
    const row = rows.find(item => item.code === plan.code);
    assert.ok(row, `falta el plan ${plan.code}`);
    assert.equal(Number(row.price_uf_centis), plan.priceUfCentis, `${plan.code}: precio en UF (si es 0 se cobraría en pesos)`);
    assert.deepEqual(
      [num(row.max_branches), num(row.max_spaces), num(row.max_users), num(row.monthly_ticket_limit)],
      [plan.maxBranches, plan.maxSpaces, plan.maxUsers, plan.monthlyTicketLimit],
      `${plan.code}: límites`,
    );
  }
});

test("una base PostgreSQL antigua con precios en 0 se corrige al arrancar, sin tocar precios ya fijados", async (t) => {
  if (process.env.PARKIA_DB_ENGINE !== "postgres") {
    t.diagnostic("solo PostgreSQL real; en SQLite lo corrige la migracion 084_plan_uf_prices");
    return;
  }
  await db.prepare("UPDATE plans SET price_uf_centis = 0 WHERE code IN ('starter', 'business')").run();
  await db.prepare("UPDATE plans SET price_uf_centis = 333 WHERE code = 'pro'").run();
  const { bootstrapPostgres } = await import("../../server/db/engine/bootstrap");
  const { createPoolProvider } = await import("../../server/db/engine/postgres");
  const { getPgPool } = await import("../../server/db/pgPools");
  await bootstrapPostgres(createPoolProvider({ app: getPgPool("app"), admin: getPgPool("admin") }), { createAppRole: false });
  const rows = await plans();
  assert.equal(Number(rows.find(row => row.code === "starter")!.price_uf_centis), 100);
  assert.equal(Number(rows.find(row => row.code === "business")!.price_uf_centis), 500);
  assert.equal(Number(rows.find(row => row.code === "pro")!.price_uf_centis), 333, "un precio ya fijado no se pisa");
  await db.prepare("UPDATE plans SET price_uf_centis = 250 WHERE code = 'pro'").run();
});

test("textos de precios y límites", () => {
  assert.deepEqual(PLAN_CATALOG.map(plan => formatPlanUf(plan.priceUfCentis)), ["1,0 UF", "2,5 UF", "5,0 UF"]);
  assert.deepEqual(describePlanLimits(PLAN_CATALOG[0]), ["1 sucursal", "Hasta 40 plazas", "Hasta 3 usuarios", "5.000 tickets al mes"]);
  assert.deepEqual(describePlanLimits(PLAN_CATALOG[2]), ["Sucursales ilimitadas", "Plazas ilimitadas", "Usuarios ilimitados", "Tickets ilimitados"]);
});
