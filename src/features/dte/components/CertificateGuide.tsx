import type { ReactNode } from 'react';
import { ExternalLink } from 'lucide-react';

/** Página del SII sobre el certificado digital, con los proveedores que reconoce (verificada el 23-11-2026). */
const SII_CERTIFICADO_URL = 'https://www.sii.cl/servicios_online/1039-certificado_digital-1182.html';

const steps: Array<{ title: string; body: ReactNode }> = [
  {
    title: 'Decide quién será el titular',
    body: <>El certificado es de una <strong>persona</strong>, no de la empresa. Lo habitual es que sea el representante legal, o una persona que la empresa autorice en el SII para la factura electrónica.</>,
  },
  {
    title: 'Compra el certificado digital',
    body: (
      <>
        Se compra a un proveedor reconocido por el SII (pago anual). Revisa la lista en la{' '}
        <a href={SII_CERTIFICADO_URL} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-indigo-700 underline">
          página del SII sobre el certificado digital <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
        </a>. El proveedor valida la identidad del titular y entrega el certificado.
      </>
    ),
  },
  {
    title: 'Guárdalo como archivo .pfx o .p12 con una clave',
    body: <>Algunos proveedores lo entregan como archivo; otros lo instalan en el navegador. Si quedó instalado en Windows, ábrelo en el administrador de certificados, elige <strong>Exportar</strong>, marca <strong>exportar la clave privada</strong> y define una clave. El resultado es un archivo <code>.pfx</code>.</>,
  },
  {
    title: 'Cárgalo aquí abajo',
    body: <>Sube el archivo y escribe su clave. Parkia lo guarda cifrado, solo para tu empresa, y nunca vuelve a mostrarlo.</>,
  },
];

/**
 * Guía para conseguir el certificado digital y cargarlo. Primer paso del enrolamiento al SII: lo hace la empresa.
 * Con el certificado cargado puede pedir que Parkia haga la certificación (docs/CERTIFICACION_ASISTIDA.md).
 */
export function CertificateGuide({ open = false }: { open?: boolean }) {
  return (
    <details open={open} className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4">
      <summary className="cursor-pointer text-sm font-bold text-indigo-900">¿Cómo consigo mi certificado digital?</summary>
      <ol className="mt-3 space-y-3">
        {steps.map((step, index) => (
          <li key={step.title} className="flex gap-3 text-sm text-slate-700">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white" aria-hidden="true">{index + 1}</span>
            <span><span className="block font-semibold text-slate-900">{step.title}</span>{step.body}</span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-slate-600">
        Además, la empresa debe estar inscrita en el SII como emisora de documentos electrónicos y el titular debe tener permiso para firmarlos.
        Si eliges que Parkia haga tu certificación, te indicaremos qué trámites debe hacer el representante legal.
      </p>
    </details>
  );
}
