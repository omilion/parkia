import { useApiMutation } from '../../lib/useApiMutation';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { StaffUser } from '../../types';
import { FieldError } from '../../ui';
import { loginFormSchema } from '../../../shared/schemas/auth';
import { ParkiaBrandMark } from '../../features/public/ParkiaBrandMark';
import ForgotPasswordForm from './ForgotPasswordForm';

const labelClass = 'text-xs font-bold text-[#111827] mb-1.5 block';
const inputClass = 'w-full bg-white border border-[#CBD5E1] rounded-lg px-3.5 py-2.5 text-base md:text-sm text-[#111827] focus:border-[#2B6CB0] outline-none transition-all aria-[invalid=true]:border-red-500';

const LoginPage = ({ onLogin }: { onLogin: (user: StaffUser) => void }) => {
  const apiWrite = useApiMutation("components/auth/LoginPage.tsx");
  const [error, setError] = useState('');
  const [forgot, setForgot] = useState(false);
  // Cuentas con verificación en dos pasos: el servidor pide el código después de validar la clave.
  const [needsCode, setNeedsCode] = useState(false);
  const [totpCode, setTotpCode] = useState('');
  const form = useForm({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: 'admin@parkia.local', password: '' },
  });
  const { errors, isSubmitting } = form.formState;

  const submit = form.handleSubmit(async values => {
    setError('');
    try {
      const res = await apiWrite.request('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(needsCode && totpCode.trim() ? { ...values, totp_code: totpCode.trim() } : values)
      });
      const data = await res.json();

      if (!res.ok) {
        if (data.totp_required) {
          // La primera vez no es un error: solo falta el código.
          setError(needsCode ? 'El código no es válido. Revisa tu aplicación o usa un código de recuperación.' : '');
          setNeedsCode(true);
          return;
        }
        setError(data.error || 'No se pudo iniciar sesion');
        return;
      }

      onLogin(data.user);
    } catch {
      setError('Error de red. Intenta nuevamente.');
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
            <a href="/registro" className="px-3.5 py-2 rounded-lg bg-[#F5C518] text-[#111827] hover:bg-[#E5B60D] transition-colors">
              Crear cuenta
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-xl border border-[#CBD5E1] p-6 sm:p-8">
          <div className="mb-6">
            <h1 className="text-2xl font-black text-[#111827]">Parkia</h1>
            <p className="text-sm text-[#374151] mt-1">Ingresa con tu cuenta de administrador, guardia o cajero</p>
          </div>

          {forgot ? <ForgotPasswordForm initialEmail={form.getValues('email')} onBack={() => setForgot(false)} /> : <form noValidate aria-label="Iniciar sesión" onSubmit={submit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className={labelClass}>Email</label>
              <input
                id="login-email"
                type="email"
                autoComplete="username"
                aria-invalid={errors.email ? true : undefined}
                {...form.register('email')}
                className={inputClass}
              />
              <FieldError error={errors.email} />
            </div>

            <div>
              <label htmlFor="login-password" className={labelClass}>Clave</label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                aria-invalid={errors.password ? true : undefined}
                {...form.register('password')}
                className={inputClass}
              />
              <FieldError error={errors.password} />
            </div>

            {needsCode && (
              <div>
                <label htmlFor="login-totp" className={labelClass}>Código de verificación</label>
                <input
                  id="login-totp"
                  autoComplete="one-time-code"
                  autoFocus
                  value={totpCode}
                  onChange={event => setTotpCode(event.target.value)}
                  className={inputClass}
                />
                <p className="mt-2 text-xs text-[#374151]">Escribe el código de 6 dígitos de tu aplicación de autenticación, o un código de recuperación.</p>
              </div>
            )}

            {error && (
              <div role="alert" className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-3 text-sm font-bold">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3.5 bg-[#2B6CB0] text-white rounded-lg text-sm font-bold hover:bg-[#245994] transition-colors disabled:opacity-50"
            >
              {isSubmitting ? 'Ingresando...' : 'Ingresar'}
            </button>
            <button type="button" onClick={() => setForgot(true)} className="min-h-11 w-full text-sm font-bold text-[#111827] hover:underline">¿Olvidaste tu clave?</button>
            <p className="text-center text-sm text-[#374151]">
              ¿No tienes cuenta?{' '}
              <a href="/registro" className="font-bold text-[#2B6CB0] hover:underline">
                Regístrate gratis (15 días)
              </a>
            </p>
          </form>}
        </div>
      </main>
    </div>
  );
};

export default LoginPage;
