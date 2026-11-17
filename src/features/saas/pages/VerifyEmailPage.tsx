import React, { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { resendVerificationSchema } from '../../../../shared/schemas/saas';
import { useApiMutation } from '../../../lib/useApiMutation';
import { FieldError } from '../../../ui/FieldError';
import { ParkiaBrandMark } from '../../public/ParkiaBrandMark';

export default function VerifyEmailPage() {
  const verifyMutation = useApiMutation('VerifyEmailPage.tsx');
  const resendMutation = useApiMutation('VerifyEmailPage.tsx');
  const [status, setStatus] = useState<'loading' | 'success' | 'error' | 'missing'>('loading');
  const [message, setMessage] = useState<string>('');
  const [resendInfo, setResendInfo] = useState<string | null>(null);
  const attemptedRef = useRef(false);

  const form = useForm<{ email: string }>({
    resolver: zodResolver(resendVerificationSchema),
    defaultValues: { email: '' },
  });

  useEffect(() => {
    if (attemptedRef.current) return;
    attemptedRef.current = true;
    const token = new URLSearchParams(window.location.search).get('token')?.trim() || '';
    if (!token) {
      setStatus('missing');
      setMessage('Falta el token de confirmación en el enlace.');
      return;
    }

    void verifyMutation
      .request('/api/public/verify-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ token }),
      })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setStatus('error');
          setMessage(data.error || 'No se pudo confirmar tu correo.');
          return;
        }
        setStatus('success');
        setMessage('Tu correo quedó confirmado y tu sesión ya está activa.');
      })
      .catch(() => {
        setStatus('error');
        setMessage('No se pudo conectar con el servidor para confirmar tu correo.');
      });
  }, []);

  const handleResend = form.handleSubmit(async (values) => {
    setResendInfo(null);
    const res = await resendMutation.request('/api/public/resend-verification', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: values.email }),
    });
    const data = await res.json().catch(() => ({}));
    setResendInfo(data.message || data.error || 'Si el correo es válido, enviamos un nuevo enlace.');
  });

  return (
    <div
      className="min-h-screen bg-[#F8FAFC] text-[#111827] flex flex-col"
      style={{ fontFamily: "'Lato', ui-sans-serif, system-ui, sans-serif" }}
    >
      <header className="bg-white border-b border-[#E5E7EB]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <ParkiaBrandMark size="sm" />
          <a href="/ingresar" className="text-sm font-bold text-[#2B6CB0] hover:underline">
            Iniciar sesión
          </a>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-md rounded-xl bg-white border border-[#CBD5E1] p-6 sm:p-8 space-y-5">
          <div>
            <h1 className="text-2xl font-black text-[#111827]">Confirmación de correo</h1>
            <p className="mt-1 text-sm text-[#374151]">
              Validamos tu dirección para habilitar el acceso a tu estacionamiento.
            </p>
          </div>

          {status === 'loading' && (
            <p role="status" className="text-sm font-medium text-[#374151]">
              Validando enlace de confirmación...
            </p>
          )}

          {status === 'success' && (
            <div className="space-y-4">
              <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm font-bold text-emerald-900">
                {message}
              </div>
              <p className="text-sm text-[#374151]">
                En el siguiente paso podrás configurar tu sucursal, cargar plazas, definir tu tarifa y emitir un ticket de prueba.
              </p>
              <a
                href="/inicio"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-lg bg-[#F5C518] px-4 py-3 text-sm font-bold text-[#111827] hover:bg-[#E5B60D] transition-colors"
              >
                Configurar mi estacionamiento
              </a>
              <a
                href="/"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-bold text-[#111827] hover:bg-[#F8FAFC] transition-colors"
              >
                Ir directo al panel de control
              </a>
            </div>
          )}

          {(status === 'error' || status === 'missing') && (
            <div className="space-y-4">
              <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">
                {message}
              </div>
              <form onSubmit={handleResend} noValidate className="space-y-3">
                <label htmlFor="resend-email" className="block text-xs font-bold text-[#111827]">
                  Solicitar nuevo enlace
                </label>
                <input
                  id="resend-email"
                  type="email"
                  {...form.register('email')}
                  placeholder="tu@correo.cl"
                  className="w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#111827] focus:outline-none focus:border-[#2B6CB0]"
                />
                <FieldError error={form.formState.errors.email} />
                <button
                  type="submit"
                  disabled={form.formState.isSubmitting}
                  className="min-h-11 w-full rounded-lg bg-[#2B6CB0] py-3 text-sm font-bold text-white hover:bg-[#245994] disabled:opacity-50 transition-colors"
                >
                  Reenviar confirmación
                </button>
                {resendInfo && (
                  <p role="status" className="text-xs font-medium text-[#374151]">{resendInfo}</p>
                )}
              </form>
              <a href="/ingresar" className="block text-center text-sm font-bold text-[#2B6CB0] hover:underline">
                Volver al ingreso
              </a>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
