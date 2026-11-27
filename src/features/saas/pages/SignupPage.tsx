import React, { useState } from 'react';
import { formatPlanUf, PLAN_CATALOG, PLAN_CODES, shortPlanDetail, type PlanCode } from '../../../../shared/plans';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { selfServeSignupSchema, type SelfServeSignupValues } from '../../../../shared/schemas/saas';
import { useApiMutation } from '../../../lib/useApiMutation';
import { FieldError } from '../../../ui/FieldError';
import { ParkiaBrandMark } from '../../public/ParkiaBrandMark';

// Precios desde el catalogo compartido (shared/plans.ts): los mismos que se cobran.
const SIGNUP_PLANS = PLAN_CATALOG.map(plan => ({
  code: plan.code,
  name: plan.name,
  price: `${formatPlanUf(plan.priceUfCentis)}/mes`,
  detail: shortPlanDetail(plan),
}));

function resolveInitialPlan(): PlanCode {
  const raw = new URLSearchParams(window.location.search).get('plan')?.trim().toLowerCase();
  return (PLAN_CODES as string[]).includes(raw ?? '') ? (raw as PlanCode) : 'starter';
}

const inputClass =
  'w-full px-3.5 py-2.5 bg-white border border-[#CBD5E1] rounded-lg text-sm font-medium text-[#111827] focus:outline-none focus:border-[#2B6CB0]';
const labelClass = 'block text-xs font-bold text-[#111827] mb-1.5';

export default function SignupPage() {
  const signupMutation = useApiMutation('SignupPage.tsx');
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [devVerificationToken, setDevVerificationToken] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<SelfServeSignupValues>({
    resolver: zodResolver(selfServeSignupSchema) as any,
    defaultValues: {
      company_name: '',
      company_rut: '',
      owner_name: '',
      email: '',
      password: '',
      branch_name: '',
      plan_code: resolveInitialPlan(),
      accept_terms: false as any,
    },
  });

  const selectedPlan = form.watch('plan_code') || 'starter';
  const {
    formState: { errors, isSubmitting },
  } = form;

  const onSubmit = form.handleSubmit(async (values) => {
    setError(null);
    const res = await signupMutation.request('/api/public/signup', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(values),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      setError(data.error || 'No se pudo completar el registro');
      return;
    }
    setSubmittedMessage(
      data.message || 'Si el correo es válido, enviamos un enlace de confirmación válido por 24 horas.',
    );
    if (typeof data.verification_token === 'string' && data.verification_token) {
      setDevVerificationToken(data.verification_token);
    }
  });

  return (
    <div
      className="min-h-screen bg-[#F8FAFC] text-[#111827] flex flex-col"
      style={{ fontFamily: "'Lato', ui-sans-serif, system-ui, sans-serif" }}
    >
      <header className="bg-white border-b border-[#E5E7EB]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <ParkiaBrandMark size="sm" />
          <div className="flex items-center gap-4 text-sm font-bold">
            <a href="/" className="text-[#374151] hover:text-[#111827]">
              Volver al sitio
            </a>
            <a href="/ingresar" className="text-[#2B6CB0] hover:underline">
              Iniciar sesión
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-lg rounded-xl bg-white border border-[#CBD5E1] p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-[#111827]">
              Crea tu cuenta de estacionamiento
            </h1>
            <p className="mt-1.5 text-sm text-[#374151]">
              Incluye 15 días de prueba gratuita. Confirma tu correo para ingresar al asistente de configuración.
            </p>
          </div>

          {submittedMessage ? (
            <div className="space-y-4">
              <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-900">
                {submittedMessage}
              </div>
              <p className="text-sm text-[#374151]">
                Revisa tu bandeja de entrada o carpeta de spam y abre el enlace de confirmación para iniciar sesión directo en tu panel.
              </p>
              {devVerificationToken && (
                <div className="rounded-lg border border-[#BBD6F2] bg-[#EAF3FB] p-4 space-y-2">
                  <p className="text-xs font-bold text-[#111827]">
                    Entorno local detectado (sin SMTP externo):
                  </p>
                  <a
                    href={`/verificar-correo?token=${encodeURIComponent(devVerificationToken)}`}
                    className="inline-flex min-h-10 w-full items-center justify-center rounded-lg bg-[#F5C518] px-4 py-2.5 text-sm font-bold text-[#111827] hover:bg-[#E5B60D] transition-colors"
                  >
                    Confirmar correo y configurar mi estacionamiento
                  </a>
                </div>
              )}
              <a
                href="/ingresar"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-[#2B6CB0] px-4 py-3 text-sm font-bold text-white hover:bg-[#245994] transition-colors"
              >
                Ir a iniciar sesión
              </a>
            </div>
          ) : (
            <form onSubmit={onSubmit} noValidate className="space-y-4">
              <div>
                <span className={labelClass}>Plan de prueba (15 días gratis)</span>
                <div className="grid grid-cols-3 gap-2">
                  {SIGNUP_PLANS.map((plan) => {
                    const active = selectedPlan === plan.code;
                    return (
                      <button
                        key={plan.code}
                        type="button"
                        onClick={() => form.setValue('plan_code', plan.code)}
                        className={
                          active
                            ? 'rounded-lg border-2 border-[#2B6CB0] bg-[#EAF3FB] p-2.5 text-left'
                            : 'rounded-lg border border-[#CBD5E1] bg-white p-2.5 text-left hover:bg-[#F8FAFC]'
                        }
                      >
                        <p className="text-xs font-black text-[#111827]">{plan.name}</p>
                        <p className="text-xs font-bold text-[#2B6CB0]">{plan.price}</p>
                        <p className="text-[11px] text-[#374151] leading-tight mt-0.5">{plan.detail}</p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label htmlFor="signup-company" className={labelClass}>Nombre de la empresa</label>
                <input id="signup-company" type="text" placeholder="Estacionamiento Central SpA" {...form.register('company_name')} className={inputClass} />
                <FieldError error={errors.company_name} />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="signup-rut" className={labelClass}>RUT empresa</label>
                  <input
                    id="signup-rut"
                    type="text"
                    placeholder="76.123.456-K"
                    {...form.register('company_rut')}
                    className={inputClass}
                  />
                  <FieldError error={errors.company_rut} />
                </div>
                <div>
                  <label htmlFor="signup-branch" className={labelClass}>Sucursal inicial (opcional)</label>
                  <input
                    id="signup-branch"
                    type="text"
                    placeholder="Casa Matriz"
                    {...form.register('branch_name')}
                    className={inputClass}
                  />
                  <FieldError error={errors.branch_name} />
                </div>
              </div>

              <div>
                <label htmlFor="signup-owner" className={labelClass}>Tu nombre completo</label>
                <input id="signup-owner" type="text" {...form.register('owner_name')} className={inputClass} />
                <FieldError error={errors.owner_name} />
              </div>

              <div>
                <label htmlFor="signup-email" className={labelClass}>Correo electrónico</label>
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  {...form.register('email')}
                  className={inputClass}
                />
                <FieldError error={errors.email} />
              </div>

              <div>
                <label htmlFor="signup-password" className={labelClass}>Clave (mínimo 8 caracteres)</label>
                <input
                  id="signup-password"
                  type="password"
                  autoComplete="new-password"
                  {...form.register('password')}
                  className={inputClass}
                />
                <FieldError error={errors.password} />
              </div>

              <div className="flex items-start gap-3">
                <input
                  id="signup-terms"
                  type="checkbox"
                  {...form.register('accept_terms')}
                  className="mt-1 h-4 w-4 rounded border-[#CBD5E1] text-[#2B6CB0] focus:ring-[#2B6CB0]"
                />
                <label htmlFor="signup-terms" className="text-xs leading-relaxed text-[#374151]">
                  Acepto los términos del servicio y el tratamiento de datos conforme a la Ley 21.719.
                </label>
              </div>
              <FieldError error={errors.accept_terms} />

              {error && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm font-bold text-red-700">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="min-h-11 w-full rounded-lg bg-[#F5C518] py-3.5 text-sm font-bold text-[#111827] transition-colors hover:bg-[#E5B60D] disabled:opacity-50"
              >
                {isSubmitting ? 'Creando cuenta...' : 'Comenzar prueba gratuita'}
              </button>

              <p className="text-center text-sm text-[#374151]">
                ¿Ya tienes cuenta?{' '}
                <a href="/ingresar" className="font-bold text-[#2B6CB0] hover:underline">
                  Inicia sesión
                </a>
              </p>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
