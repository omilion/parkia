import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Download, Eye, FileBadge, Pencil } from 'lucide-react';
import { Badge, Button, Dialog, Field, Input } from '../../../ui';
import { apiFetchJson } from '../../../lib/api';
import { useApiMutation } from '../../../lib/useApiMutation';
import { assistedCertificateExportSchema, assistedUpdateSchema, type AssistedUpdateValues } from '../../../../shared/schemas/dte';
import { ASSISTED_STATUS_LABEL, ASSISTED_TRANSITIONS, type AssistedStatus } from '../../../../shared/dteAssisted';

type AssistedItem = {
  id: number; tenant_id: number; tenant_name: string; tenant_rut: string | null; status: AssistedStatus;
  contact_name: string; contact_phone: string; notes: string | null; client_message: string | null; internal_notes: string | null;
  created_at: string; updated_at: string;
  dte: { status: string; environment: string; steps_done: number; steps_total: number; certificate: { subject: string | null; days_left: number; expired: boolean } | null } | null;
};

const queryKey = ['platform', 'dte-assisted'] as const;
const tone = (status: AssistedStatus) => (status === 'done' ? 'success' : status === 'cancelled' ? 'neutral' : status === 'waiting_client' ? 'warning' : 'info');
const day = (value: string) => String(value).slice(0, 10);

/**
 * Certificaciones SII que las empresas pidieron hacer a Parkia (docs/CERTIFICACION_ASISTIDA.md).
 * Acciones del equipo de Parkia: mover el estado y dejar un mensaje a la empresa, descargar el certificado
 * (queda en la bitácora de la empresa) y entrar a la empresa como soporte para usar su asistente del SII.
 */
export function PlatformDteAssisted({ onSupport }: { onSupport: (tenantId: number) => void }) {
  const client = useQueryClient();
  const api = useApiMutation('PlatformDteAssisted.tsx');
  const query = useQuery({ queryKey, queryFn: ({ signal }) => apiFetchJson<{ requests: AssistedItem[] }>('/api/platform/dte-assisted', { signal }) });
  const [editing, setEditing] = useState<AssistedItem | null>(null);
  const [exporting, setExporting] = useState<AssistedItem | null>(null);
  const [exported, setExported] = useState<{ password: string; file_name: string } | null>(null);
  const [error, setError] = useState('');
  const updateForm = useForm<AssistedUpdateValues>({ resolver: zodResolver(assistedUpdateSchema) as any });
  const exportForm = useForm<{ reason: string }>({ resolver: zodResolver(assistedCertificateExportSchema), defaultValues: { reason: '' } });

  const requests = query.data?.requests ?? [];
  const refresh = () => { void client.invalidateQueries({ queryKey }); };

  const openEdit = (item: AssistedItem) => {
    setError('');
    updateForm.reset({ status: item.status, client_message: item.client_message ?? '', internal_notes: item.internal_notes ?? '' });
    setEditing(item);
  };
  const saveEdit = updateForm.handleSubmit(async values => {
    if (!editing) return;
    setError('');
    try {
      await api.json(`/api/platform/dte-assisted/${editing.id}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(values) });
      setEditing(null);
      refresh();
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo actualizar'); }
  });

  const download = exportForm.handleSubmit(async ({ reason }) => {
    if (!exporting) return;
    setError('');
    try {
      const data = await api.json<{ file_name: string; pfx_base64: string; password: string }>(`/api/platform/dte-assisted/${exporting.id}/certificate`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason }),
      });
      const bytes = Uint8Array.from(atob(data.pfx_base64), char => char.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: 'application/x-pkcs12' }));
      const link = document.createElement('a');
      link.href = url; link.download = data.file_name; link.click();
      URL.revokeObjectURL(url);
      setExported({ password: data.password, file_name: data.file_name });
      exportForm.reset();
    } catch (e) { setError(e instanceof Error ? e.message : 'No se pudo descargar'); }
  });

  if (query.isPending || requests.length === 0) return null;

  const statusOptions = editing ? [editing.status, ...ASSISTED_TRANSITIONS[editing.status]] : [];

  return (
    <section aria-label="Certificaciones SII asistidas" className="space-y-3">
      <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
        <FileBadge className="h-5 w-5 text-indigo-700" aria-hidden="true" />
        Certificaciones SII asistidas
      </h2>
      <ul className="space-y-3">
        {requests.map(item => (
          <li key={item.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-slate-900">{item.tenant_name}</h3>
                  {item.tenant_rut && <span className="font-mono text-xs text-slate-600">{item.tenant_rut}</span>}
                  <Badge tone={tone(item.status)}>{ASSISTED_STATUS_LABEL[item.status]}</Badge>
                </div>
                <p className="text-sm text-slate-700">Contacto: <strong>{item.contact_name}</strong> · {item.contact_phone} · pedida el {day(item.created_at)}</p>
                {item.dte && (
                  <p className="text-sm text-slate-700">
                    Asistente SII: {item.dte.steps_done} de {item.dte.steps_total} pasos · {item.dte.environment === 'produccion' ? 'producción' : 'certificación'}
                    {item.dte.certificate ? ` · certificado de ${item.dte.certificate.subject ?? 'titular sin nombre'}, ${item.dte.certificate.expired ? 'VENCIDO' : `vence en ${item.dte.certificate.days_left} días`}` : ' · sin certificado'}
                  </p>
                )}
                {item.notes && <p className="text-sm text-slate-600">Comentario de la empresa: {item.notes}</p>}
                {item.internal_notes && <p className="text-sm text-slate-600">Nota interna: {item.internal_notes}</p>}
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <Button size="sm" variant="secondary" icon={<Eye className="h-4 w-4" aria-hidden="true" />} onClick={() => onSupport(item.tenant_id)}>Entrar como soporte</Button>
                <Button size="sm" variant="secondary" icon={<Pencil className="h-4 w-4" aria-hidden="true" />} disabled={ASSISTED_TRANSITIONS[item.status].length === 0} onClick={() => openEdit(item)}>Actualizar</Button>
                <Button size="sm" variant="secondary" icon={<Download className="h-4 w-4" aria-hidden="true" />} disabled={ASSISTED_TRANSITIONS[item.status].length === 0} onClick={() => { setError(''); setExported(null); setExporting(item); }}>Certificado</Button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      <Dialog open={editing !== null} onClose={() => setEditing(null)} title={`Actualizar: ${editing?.tenant_name ?? ''}`}>
        <form noValidate aria-label="Actualizar certificación asistida" onSubmit={event => { void saveEdit(event); }} className="space-y-4">
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">{error}</p>}
          <Field label="Estado" htmlFor="assisted-status" required>
            <select id="assisted-status" className="min-h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm" {...updateForm.register('status')}>
              {statusOptions.map(status => <option key={status} value={status}>{ASSISTED_STATUS_LABEL[status]}</option>)}
            </select>
          </Field>
          <Field label="Mensaje para la empresa (lo ve en su asistente)" htmlFor="assisted-client-message" error={updateForm.formState.errors.client_message?.message}>
            <Input id="assisted-client-message" {...updateForm.register('client_message')} />
          </Field>
          <Field label="Nota interna (solo Parkia)" htmlFor="assisted-internal" error={updateForm.formState.errors.internal_notes?.message}>
            <Input id="assisted-internal" {...updateForm.register('internal_notes')} />
          </Field>
          <Button type="submit" fullWidth loading={api.isPending}>Guardar</Button>
        </form>
      </Dialog>

      <Dialog open={exporting !== null} onClose={() => { setExporting(null); setExported(null); }} title={`Certificado de ${exporting?.tenant_name ?? ''}`}>
        {exported ? (
          <div className="space-y-4">
            <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-900">Se descargó {exported.file_name}.</p>
            <p className="text-sm text-slate-700">Clave del certificado (no se vuelve a mostrar):</p>
            <p className="select-all break-all rounded-xl bg-slate-100 p-3 font-mono text-sm" data-testid="exported-password">{exported.password}</p>
            <p className="text-sm text-slate-700">Úsalo en un perfil de navegador dedicado y bórralo del equipo al terminar.</p>
            <Button fullWidth onClick={() => { setExporting(null); setExported(null); }}>Listo</Button>
          </div>
        ) : (
          <form noValidate aria-label="Descargar certificado" onSubmit={event => { void download(event); }} className="space-y-4">
            {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-semibold text-red-800">{error}</p>}
            <p className="text-sm text-slate-700">Solo mientras la empresa mantenga su autorización. La descarga y el motivo quedan en la bitácora de la empresa.</p>
            <Field label="Motivo" htmlFor="assisted-export-reason" required error={exportForm.formState.errors.reason?.message}>
              <Input id="assisted-export-reason" placeholder="Ej: pedir folios de prueba en Maullín" {...exportForm.register('reason')} />
            </Field>
            <Button type="submit" fullWidth loading={api.isPending}>Descargar certificado</Button>
          </form>
        )}
      </Dialog>
    </section>
  );
}
