import { useState } from "react";
import { ArrowRight, Building2, Check, FileCheck2, MapPin, ShieldCheck, Smartphone } from "lucide-react";
import { ParkiaBrandMark } from "./ParkiaBrandMark";

const SCREENSHOTS = [
  {
    id: "dashboard",
    label: "Panel y alertas",
    title: "Control diario de ocupación, mora y sucursales",
    description:
      "Visualiza alertas prioritarias de cuentas vencidas, gastos por pagar y traspasos de turno desde un panel único filtrado por sucursal.",
    src: "/screenshots/dashboard.png",
    alt: "Panel de control real de Parkia con alertas prioritarias y métricas de ocupación",
  },
  {
    id: "operar",
    label: "Portería y caja",
    title: "Entradas, salidas y cobros incluso sin internet",
    description:
      "Registra patentes, emite tickets con código QR, cobra estadías por minuto o tarifa fija y cierra la caja de cada turno. Si se corta la red, la cola offline sincroniza al volver.",
    src: "/screenshots/operar.png",
    alt: "Pantalla de operación de portería y caja en Parkia",
  },
  {
    id: "plazas",
    label: "Mapa y plazas",
    title: "Estado en vivo de cada estacionamiento",
    description:
      "Administra plazas por sector o nivel, identifica cuáles están libres, ocupadas por contrato, en visita o en mantención, y asígnalas al instante.",
    src: "/screenshots/plazas.png",
    alt: "Gestión de plazas de estacionamiento en Parkia",
  },
  {
    id: "dte",
    label: "Boletas y SII",
    title: "Facturación electrónica directa sin intermediarios",
    description:
      "Cada empresa carga su certificado digital (.pfx) y sus folios CAF cifrados. Parkia arma el sobre DTE, lo firma y emite boletas y facturas directo ante el SII.",
    src: "/screenshots/dte.png",
    alt: "Asistente de facturación electrónica SII en Parkia",
  },
] as const;

const PLANS = [
  {
    code: "starter",
    name: "Starter",
    priceUf: "1,0 UF",
    description: "Para estacionamientos independientes con una operación centralizada.",
    limits: [
      "1 sucursal",
      "Hasta 40 plazas",
      "Hasta 3 usuarios",
      "5.000 tickets al mes",
    ],
    highlighted: false,
  },
  {
    code: "pro",
    name: "Pro",
    priceUf: "2,5 UF",
    description: "Para operadores con varias ubicaciones y cobranza recurrente.",
    limits: [
      "Hasta 3 sucursales",
      "Hasta 150 plazas",
      "Hasta 15 usuarios",
      "20.000 tickets al mes",
    ],
    highlighted: true,
  },
  {
    code: "business",
    name: "Business",
    priceUf: "5,0 UF",
    description: "Para redes de estacionamientos y concesionarias de alto flujo.",
    limits: [
      "Sucursales ilimitadas",
      "Plazas ilimitadas",
      "Usuarios ilimitados",
      "Tickets ilimitados",
    ],
    highlighted: false,
  },
] as const;

export default function LandingPage() {
  const [activeShotId, setActiveShotId] = useState<(typeof SCREENSHOTS)[number]["id"]>("dashboard");
  const activeShot = SCREENSHOTS.find((s) => s.id === activeShotId) ?? SCREENSHOTS[0];

  return (
    <div
      className="min-h-screen bg-white text-[#111827] antialiased"
      style={{ fontFamily: "'Lato', ui-sans-serif, system-ui, sans-serif" }}
    >
      {/* Franja superior informativa limpia en azul claro suave */}
      <div className="bg-[#EAF3FB] border-b border-[#D2E4F5] px-4 py-2 text-center text-sm font-bold text-[#111827]">
        Prueba gratuita de 15 días para nuevos estacionamientos · Planes en UF · Facturación SII incluida
      </div>

      {/* Navegación principal */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-[#E5E7EB]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <ParkiaBrandMark />

          <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-7 text-sm font-bold text-[#111827]">
            <a href="#funciones" className="hover:text-[#2B6CB0] transition-colors">
              Funciones
            </a>
            <a href="#pantallas" className="hover:text-[#2B6CB0] transition-colors">
              Pantallas reales
            </a>
            <a href="#planes" className="hover:text-[#2B6CB0] transition-colors">
              Planes en UF
            </a>
            <a href="/validar" className="hover:text-[#2B6CB0] transition-colors">
              Convenios comercio
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="/ingresar"
              className="whitespace-nowrap px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold text-[#111827] border border-[#CBD5E1] hover:bg-[#F8FAFC] transition-colors"
            >
              Iniciar sesión
            </a>
            <a
              href="/registro"
              className="whitespace-nowrap px-3 sm:px-4 py-2 rounded-lg text-xs sm:text-sm font-bold text-[#111827] bg-[#F5C518] hover:bg-[#E5B60D] transition-colors"
            >
              Crear cuenta
            </a>
          </div>
        </div>
      </header>

      <main>
        {/* Hero directo y claro */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-16 lg:pb-20">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-6">
              <h1 className="text-4xl sm:text-5xl font-black tracking-tight text-[#111827] leading-[1.1]">
                Administra tu estacionamiento sin planillas ni cobros perdidos.
              </h1>

              <p className="text-lg text-[#374151] leading-relaxed">
                Parkia ordena las entradas en portería, los contratos mensuales, la cobranza por transferencia y la emisión de boletas electrónicas ante el SII en un solo sistema.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <a
                  href="/registro"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg text-base font-bold text-[#111827] bg-[#F5C518] hover:bg-[#E5B60D] transition-colors"
                >
                  Probar 15 días gratis
                  <ArrowRight className="w-4 h-4" />
                </a>
                <a
                  href="/ingresar"
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg text-base font-bold text-white bg-[#2B6CB0] hover:bg-[#245994] transition-colors"
                >
                  Entrar al sistema
                </a>
              </div>

              <ul className="pt-2 space-y-2 text-sm font-bold text-[#111827]">
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#2B6CB0]" />
                  <span>Cada empresa opera aislada con su propio RUT, sucursales y folios</span>
                </li>
                <li className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#F5C518]" />
                  <span>Portería funciona instalada en teléfono o PC incluso sin internet</span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-xl border-2 border-[#D2E4F5] bg-[#EAF3FB] p-3">
                <img
                  src="/screenshots/dashboard.png"
                  alt="Vista del panel de control de Parkia con alertas y ocupación por sucursal"
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Lo que resuelve cada módulo */}
        <section id="funciones" className="bg-[#F8FAFC] border-y border-[#E5E7EB] py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-3xl font-black text-[#111827]">
                Todo lo que necesita un estacionamiento para operar en Chile
              </h2>
              <p className="text-base text-[#374151]">
                Diseñado para que el dueño tenga control financiero y el guardia cobre rápido en puerta.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
              <article className="bg-white rounded-xl border border-[#E5E7EB] p-6 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-[#EAF3FB] text-[#2B6CB0] flex items-center justify-center">
                  <Smartphone className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-black text-[#111827]">Portería y caja por turno</h3>
                <p className="text-sm text-[#374151] leading-relaxed">
                  Registra patente al ingresar, imprime ticket con QR, calcula cobros por minuto o tope diario y cierra la caja con arqueo de efectivo y tarjeta.
                </p>
              </article>

              <article className="bg-white rounded-xl border border-[#E5E7EB] p-6 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-[#FEF6D8] text-[#111827] flex items-center justify-center">
                  <FileCheck2 className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-black text-[#111827]">Facturación directa SII</h3>
                <p className="text-sm text-[#374151] leading-relaxed">
                  Sube tu certificado digital (.pfx) y tus archivos CAF. Emitimos boletas al cobrar y enviamos sobres firmados directo al SII sin pagar integradores aparte.
                </p>
              </article>

              <article className="bg-white rounded-xl border border-[#E5E7EB] p-6 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-[#EAF3FB] text-[#2B6CB0] flex items-center justify-center">
                  <Building2 className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-black text-[#111827]">Contratos y cobranza mensual</h3>
                <p className="text-sm text-[#374151] leading-relaxed">
                  Controla abonados por patente, genera cuotas automáticas, concilia cartolas bancarias, reajusta por IPC o UF y entrega acceso al portal de pagos del cliente.
                </p>
              </article>

              <article className="bg-white rounded-xl border border-[#E5E7EB] p-6 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-[#EAF3FB] text-[#2B6CB0] flex items-center justify-center">
                  <MapPin className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-black text-[#111827]">Mapa de plazas y reservas</h3>
                <p className="text-sm text-[#374151] leading-relaxed">
                  Administra múltiples sucursales, organiza plazas en plano visual, evita reservas superpuestas y valida convenios con comercios asociados.
                </p>
              </article>

              <article className="bg-white rounded-xl border border-[#E5E7EB] p-6 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-[#FEF6D8] text-[#111827] flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-black text-[#111827]">Cámaras LPR, barreras y seguridad</h3>
                <p className="text-sm text-[#374151] leading-relaxed">
                  Conecta cámaras Hikvision/Dahua y relés Shelly para apertura automática, bitácora de guardia, auditoría de cambios y cumplimiento de Ley 21.719.
                </p>
              </article>

              <article className="bg-[#EAF3FB] rounded-xl border border-[#BBD6F2] p-6 flex flex-col justify-between space-y-4">
                <div className="space-y-2">
                  <h3 className="text-xl font-black text-[#111827]">Listo en menos de 10 minutos</h3>
                  <p className="text-sm text-[#111827] leading-relaxed">
                    Crea tu cuenta, confirma tu correo y nuestro asistente de inicio te ayuda a cargar tus plazas, tarifas y primer ticket de prueba.
                  </p>
                </div>
                <a
                  href="/registro"
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg text-sm font-bold text-[#111827] bg-[#F5C518] hover:bg-[#E5B60D] transition-colors"
                >
                  Comenzar ahora
                  <ArrowRight className="w-4 h-4" />
                </a>
              </article>
            </div>
          </div>
        </section>

        {/* Capturas reales del producto */}
        <section id="pantallas" className="max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-2xl">
              <h2 className="text-3xl font-black text-[#111827]">
                Así se ve el sistema por dentro
              </h2>
              <p className="text-base text-[#374151]">
                Capturas reales de la aplicación que usan tus administradores, guardias y cajeros cada día.
              </p>
            </div>

            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Pantallas del sistema">
              {SCREENSHOTS.map((shot) => {
                const selected = shot.id === activeShot.id;
                return (
                  <button
                    key={shot.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setActiveShotId(shot.id)}
                    className={
                      selected
                        ? "px-4 py-2 rounded-lg text-sm font-bold bg-[#2B6CB0] text-white transition-colors"
                        : "px-4 py-2 rounded-lg text-sm font-bold bg-[#F8FAFC] text-[#111827] border border-[#CBD5E1] hover:bg-[#EAF3FB] transition-colors"
                    }
                  >
                    {shot.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-[#CBD5E1] bg-white overflow-hidden grid lg:grid-cols-12">
            <div className="lg:col-span-4 p-6 sm:p-8 bg-[#F8FAFC] border-b lg:border-b-0 lg:border-r border-[#E5E7EB] flex flex-col justify-between gap-6">
              <div className="space-y-3">
                <h3 className="text-2xl font-black text-[#111827]">{activeShot.title}</h3>
                <p className="text-sm text-[#374151] leading-relaxed">{activeShot.description}</p>
              </div>
              <a
                href="/registro"
                className="inline-flex items-center gap-2 text-sm font-bold text-[#2B6CB0] hover:underline"
              >
                Probar este módulo gratis
                <ArrowRight className="w-4 h-4" />
              </a>
            </div>
            <div className="lg:col-span-8 p-4 bg-[#EAF3FB] flex items-center justify-center">
              <img
                src={activeShot.src}
                alt={activeShot.alt}
                className="w-full rounded-lg border border-[#CBD5E1] bg-white"
              />
            </div>
          </div>
        </section>

        {/* Planes en UF */}
        <section id="planes" className="bg-[#F8FAFC] border-t border-[#E5E7EB] py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-10">
            <div className="max-w-2xl space-y-2">
              <h2 className="text-3xl font-black text-[#111827]">
                Planes claros en UF según el tamaño de tu operación
              </h2>
              <p className="text-base text-[#374151]">
                Todos los planes incluyen 15 días de prueba sin compromiso, actualizaciones y soporte multi-empresa.
              </p>
            </div>

            <div className="grid md:grid-cols-3 gap-6">
              {PLANS.map((plan) => (
                <div
                  key={plan.name}
                  className={
                    plan.highlighted
                      ? "bg-white rounded-xl border-2 border-[#2B6CB0] p-6 flex flex-col justify-between space-y-6"
                      : "bg-white rounded-xl border border-[#CBD5E1] p-6 flex flex-col justify-between space-y-6"
                  }
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xl font-black text-[#111827]">{plan.name}</h3>
                      {plan.highlighted && (
                        <span className="px-2.5 py-1 rounded bg-[#F5C518] text-xs font-black text-[#111827]">
                          Más elegido
                        </span>
                      )}
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="text-3xl font-black text-[#111827]">{plan.priceUf}</span>
                      <span className="text-sm font-bold text-[#374151]">/ mes + IVA</span>
                    </div>
                    <p className="text-sm text-[#374151]">{plan.description}</p>
                    <ul className="space-y-2.5 pt-2 border-t border-[#E5E7EB]">
                      {plan.limits.map((item) => (
                        <li key={item} className="flex items-center gap-2 text-sm font-bold text-[#111827]">
                          <Check className="w-4 h-4 text-[#2B6CB0] shrink-0" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <a
                    href={`/registro?plan=${plan.code}`}
                    className={
                      plan.highlighted
                        ? "w-full inline-flex items-center justify-center px-4 py-3 rounded-lg text-sm font-bold text-[#111827] bg-[#F5C518] hover:bg-[#E5B60D] transition-colors"
                        : "w-full inline-flex items-center justify-center px-4 py-3 rounded-lg text-sm font-bold text-white bg-[#2B6CB0] hover:bg-[#245994] transition-colors"
                    }
                  >
                    Iniciar prueba de 15 días
                  </a>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-white border-t border-[#E5E7EB] py-8">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-[#374151]">
          <div className="flex items-center gap-3">
            <span className="font-black text-[#111827]">Parkia</span>
            <span>·</span>
            <span>Operación de estacionamientos y facturación electrónica en Chile</span>
          </div>
          <div className="flex items-center gap-5 font-bold text-[#111827]">
            <a href="/registro" className="hover:text-[#2B6CB0]">Crear cuenta</a>
            <a href="/ingresar" className="hover:text-[#2B6CB0]">Iniciar sesión</a>
            <a href="/validar" className="hover:text-[#2B6CB0]">Validar ticket</a>
          </div>
        </div>
      </footer>
    </div>
  );
}

