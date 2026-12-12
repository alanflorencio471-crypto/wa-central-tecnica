import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { canManagePatientPayments } from '@/lib/clinical-access';

export const dynamic = 'force-dynamic';

function formatBrlFromCents(cents: number) {
  return (Math.round(cents) / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export default async function ReciboSegundaViaPage({
  searchParams,
}: {
  searchParams: { paymentId?: string };
}) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');
  if (!canManagePatientPayments(ctx.role)) redirect('/dashboard');

  const paymentId = String(searchParams?.paymentId || '').trim();
  if (!paymentId) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md text-center">
          <h1 className="text-base font-bold text-slate-900">Recibo não especificado</h1>
        </div>
      </div>
    );
  }

  const admin = createAdminSupabase();
  const { data: payment } = await admin
    .from('financial_payments')
    .select('*')
    .eq('id', paymentId)
    .eq('tenant_id', ctx.tenantId)
    .single();

  if (!payment) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md text-center">
          <h1 className="text-base font-bold text-slate-900">Recibo não encontrado</h1>
        </div>
      </div>
    );
  }

  const snap: any = payment.receipt_snapshot || {};
  const allocations: Array<{ beneficiaryName: string; beneficiaryCpf?: string | null; amountCents: number }> =
    Array.isArray(snap.allocations) ? snap.allocations : [];

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4">
      <div className="max-w-xl mx-auto bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-5">
        <div className="flex items-start justify-between border-b border-slate-200 pb-4">
          <div>
            <p className="text-[11px] uppercase tracking-wider font-bold text-slate-500">
              Recibo Simples · 2ª Via (Imutável)
            </p>
            <h1 className="text-lg font-extrabold text-slate-900 mt-0.5">
              {snap.provider?.companyName || 'Prestador'}
            </h1>
            {snap.provider?.cnpj && (
              <p className="text-xs text-slate-500">CNPJ/CPF: {snap.provider.cnpj}</p>
            )}
          </div>
          <div className="text-right">
            <span className="inline-block px-2.5 py-1 rounded-lg bg-slate-100 text-xs font-mono font-bold text-slate-800">
              {snap.receiptNumber || payment.receipt_number}
            </span>
            <p className="text-[11px] text-slate-500 mt-1">
              Data: {snap.paidAt || payment.paid_at}
            </p>
          </div>
        </div>

        <div className="space-y-2 text-xs text-slate-700">
          <p>
            <strong>Recebemos de:</strong> {snap.payer?.name || payment.payer_name || 'Pagador'}
            {snap.payer?.cpfCnpj ? ` (${snap.payer.cpfCnpj})` : ''}
          </p>
          <p>
            <strong>Valor efetivamente pago nesta parcela:</strong>{' '}
            <span className="text-sm font-extrabold text-emerald-700">
              {formatBrlFromCents(snap.amountCents ?? payment.amount_cents)}
            </span>
          </p>
          <p>
            <strong>Forma de pagamento:</strong> {snap.paymentMethod || payment.payment_method}
          </p>
          <p>
            <strong>Referente a:</strong> {snap.description || 'Serviço prestado'}
          </p>
        </div>

        {allocations.length > 0 && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Beneficiários / Rateio desta Parcela
            </p>
            <div className="divide-y divide-slate-200">
              {allocations.map((a, idx) => (
                <div key={idx} className="py-1.5 flex items-center justify-between text-xs">
                  <span>
                    {a.beneficiaryName}
                    {a.beneficiaryCpf ? ` (${a.beneficiaryCpf})` : ''}
                  </span>
                  <span className="font-bold text-slate-900">
                    {formatBrlFromCents(a.amountCents)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <p className="text-[11px] text-slate-400 border-t border-slate-100 pt-3">
          Documento gerado a partir do snapshot registrado na data do pagamento ({snap.issuedAt || payment.created_at}). Alterações posteriores de cadastro não modificam este recibo.
        </p>
      </div>
    </div>
  );
}
