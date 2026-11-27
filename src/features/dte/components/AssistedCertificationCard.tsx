import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Headset } from 'lucide-react';
import { Badge, Button, Dialog, Field, Input } from '../../../ui';
import { apiFetchJson } from '../../../lib/api';
import { useApiMutation } from '../../../lib/useApiMutation';
import { assistedRequestFormSchema, type AssistedRequestFormValues } from '../../../../shared/schemas/dte';
import { ASSISTED_STATUS_LABEL, ASSISTED_STEPS, OPEN_ASSISTED_STATUSES, type AssistedStatus } from '../../../../shared/dteAssisted';
import type { DteOnboarding } from '../dteShared';

type AssistedView = {
  request: {
    id: number; status: AssistedStatus; contact_name: string; contact_phone: string;
    client_message: string | null; created_at: string; updated_at: string;
  } | null;
  mandate: { version: string; text: string[] };
};

const queryKey = ['dte', 'assisted'] as const;
const tone = (status: AssistedStatus) => (status === 'done' ? 'success' : status === 'cancelled' ? 'neutral' : status === 'waiting_client' ? 'warning' : 'info');

/**
 * La empresa elige que Parkia haga su certificación ante el SII. Antes de pedirlo lee y acepta el mandato
 * (exactamente el texto que queda registrado) y deja un contacto. Después ve en qué va y los mensajes de Parkia.
 */
export function AssistedCertificationCard({ onboarding }: { onboarding: DteOnboarding }) {
  const client = useQueryClient();
  const api = useApiMutation('dte/assisted');
  const query = useQuery({ queryKey, queryFn: ({ signal }) => apiFetchJson<AssistedView>('/api/dte/assisted', { signal }) });
  const [open, setOpen] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [error, setError] = useState('');
  const form = useForm<AssistedRequestFormValues>({
    resolver: zodResolver(assistedRequestFormSchema) as any,
    defaultValues: { accept_mandate: false as unknown as true, contact_name: '', contact_phone: '', notes: '' },
  });
  const { errors } = form.formState;

  const view = query.data;
  const request = view?.request ?? null;
  const isOpenRequest = request !== null && OPEN_ASSISTED_STATUSES.includes(request.status);
  // Ya en producción y sin solicitud en curso: no hay nada que ofrecer.
  if (!view || (onboarding.environment === 'produccion' && !isOpenRequest)) return null;

  const refresh = () => { void client.invalidateQueries({ queryKey }); };
  const hasCertificate = Boolean(onboarding.certificate && !onboarding.certificate.expired);

  const submit = form.handleSubmit(async values => {
    setError('');
    try {
      await api.json('/api/dte/assisted', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...values, mandate_version: view.mandate.version }) });
      setOpen(false);
      form.reset();
      refresh();
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo enviar la solicitud'); }
  });

  const cancel = async () => {
    setError('');
    try {
      await api.json('/api/dte/assisted/cancel', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
      setConfirmCancel(false);
      refresh();
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo cancelar'); }
  };

  return (
    <section aria-label="Certificación asistida por Parkia" className="rounded-2xl border border-indigo-200 bg-white p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <Headset className="mt-0.5 h-6 w-6 shrink-0 text-indigo-700" aria-hidden="true" />
        <div className="min-w-0 flex-1 space-y-3">
          {isOpenRequest && request ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-bold text-slate-900">Parkia está haciendo tu certificación</h3>
                <Badge tone={tone(request.status)}>{ASSISTED_STATUS_LABEL[request.status]}</Badge>
              </div>
              {request.client_message && (
                <p role="status" className="rounded-xl bg-indigo-50 p-3 text-sm text-indigo-950"><strong>Mensaje de Parkia:</strong> {request.client_message}</p>
              )}
              <p className="text-sm text-slate-600">Contacto: {request.contact_name} · {request.contact_phone}. No necesitas avanzar los pasos de abajo: los irá completando el equipo de Parkia.</p>
              <Button variant="ghost" size="sm" className="h-auto whitespace-normal text-left" onClick={() => { setError(''); setConfirmCancel(true); }}>Cancelar y revocar la autorización</Button>
            </>
          ) : (
            <>
              <h3 className="font-bold text-slate-900">¿Prefieres que Parkia haga la certificación por ti?</h3>
              <ol className="space-y-1.5 text-sm text-slate-700">
                {ASSISTED_STEPS.map((step, index) => (
                  <li key={step.text} className="flex gap-2">
                    <span className="w-14 shrink-0 font-semibold text-slate-900">{index + 1}. {step.who}</span>
                    <span>{step.text}</span>
                  </li>
                ))}
              </ol>
              {request?.status === 'cancelled' && <p className="text-xs text-slate-600">Tu solicitud anterior fue cancelada. Puedes pedirla de nuevo.</p>}
              {!hasCertificate && <p className="text-sm font-semibold text-amber-900">Primero carga tu certificado digital (paso 2).</p>}
              <Button className="h-auto w-full whitespace-normal text-center sm:w-auto" disabled={!hasCertificate} onClick={() => { setError(''); setOpen(true); }}>Quiero que Parkia haga mi certificación</Button>
            </>
          )}
          {error && !open && !confirmCancel && <p role="alert" className="text-sm font-semibold text-red-800">{error}</p>}
        </div>
      </div>

      <Dialog open={open} onClose={() => setOpen(false)} title="Autorizar a Parkia">
        <form noValidate aria-label="Pedir certificación asistida" onSubmit={event => { void submit(event); }} className="space-y-4">
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">{error}</p>}
          <div className="max-h-64 space-y-2 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800" tabIndex={0} aria-label="Texto de la autorización">
            {view.mandate.text.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          </div>
          <label className="flex min-h-11 items-start gap-3 text-sm font-semibold text-slate-900">
            <input type="checkbox" className="mt-1 h-5 w-5" {...form.register('accept_mandate')} />
            Leí y acepto esta autorización en nombre de mi empresa
          </label>
          {errors.accept_mandate && <p className="text-sm font-semibold text-red-800">{errors.accept_mandate.message}</p>}
          <Field label="Persona de contacto" htmlFor="assisted-contact" required error={errors.contact_name?.message}>
            <Input id="assisted-contact" autoComplete="name" invalid={Boolean(errors.contact_name)} {...form.register('contact_name')} />
          </Field>
          <Field label="Teléfono de contacto" htmlFor="assisted-phone" required error={errors.contact_phone?.message}>
            <Input id="assisted-phone" type="tel" autoComplete="tel" invalid={Boolean(errors.contact_phone)} {...form.register('contact_phone')} />
          </Field>
          <Field label="Comentarios (opcional)" htmlFor="assisted-notes" error={errors.notes?.message}>
            <Input id="assisted-notes" invalid={Boolean(errors.notes)} {...form.register('notes')} />
          </Field>
          <Button type="submit" fullWidth loading={api.isPending}>Autorizar y pedir la certificación</Button>
        </form>
      </Dialog>

      <Dialog open={confirmCancel} onClose={() => setConfirmCancel(false)} title="Cancelar la certificación asistida">
        <div className="space-y-4">
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">{error}</p>}
          <p className="text-sm text-slate-700">Parkia dejará de trabajar en tu certificación y ya no podrá usar tu certificado digital. Lo que ya esté hecho en el asistente se conserva.</p>
          <div className="flex gap-2">
            <Button variant="secondary" fullWidth onClick={() => setConfirmCancel(false)}>Volver</Button>
            <Button variant="danger" fullWidth loading={api.isPending} onClick={() => { void cancel(); }}>Cancelar solicitud</Button>
          </div>
        </div>
      </Dialog>
    </section>
  );
}
