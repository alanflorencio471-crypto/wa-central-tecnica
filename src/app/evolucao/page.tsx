import { createAdminSupabase } from '@/lib/supabase/server';
import { getOrganizationSettings } from '@/lib/organization';
import { parseSummaryAndPhotos } from '@/lib/record-photos';
import { BookOpen, CheckCircle2, Calendar, Package, MessageSquare, ShieldCheck } from 'lucide-react';

export const dynamic = 'force-dynamic';

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  excelente: { label: 'Excelente', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  evolucao: { label: 'Em Evolução', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  atencao: { label: 'Ponto de Atenção', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
};

export default async function EvolucaoPublicPage({
  searchParams,
}: {
  searchParams: { token?: string };
}) {
  const token = (searchParams.token || '').trim();
  if (!token) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md text-center space-y-2">
          <h1 className="text-base font-bold text-slate-900">Link de relatório inválido</h1>
          <p className="text-xs text-slate-500">Solicite um novo link de acompanhamento à empresa.</p>
        </div>
      </div>
    );
  }

  const admin = createAdminSupabase();
  const { data: customer } = await admin
    .from('customers')
    .select('id, tenant_id, name, notes, metadata')
    .eq('share_token', token)
    .maybeSingle();

  if (!customer) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md text-center space-y-2">
          <h1 className="text-base font-bold text-slate-900">Relatório não encontrado</h1>
          <p className="text-xs text-slate-500">Verifique se o link foi copiado corretamente.</p>
        </div>
      </div>
    );
  }

  const [org, { data: records }] = await Promise.all([
    getOrganizationSettings(customer.tenant_id),
    admin
      .from('customer_records')
      .select('*')
      .eq('customer_id', customer.id)
      .eq('visible_to_client', true)
      .order('record_date', { ascending: false })
      .order('created_at', { ascending: false }),
  ]);

  const primaryColor = org.primary_color || '#0B2545';
  const isEdu = org.segment === 'educacao';
  const isHealth = org.segment === 'saude_estetica';
  const unitLabel = isEdu ? 'aulas' : 'sessões';
  const activePkg = (customer as any)?.metadata?.active_package || null;
  const orgWaDigits = String(org.whatsapp || org.phone || '').replace(/\D/g, '');
  const orgWa = orgWaDigits ? (orgWaDigits.startsWith('55') ? orgWaDigits : `55${orgWaDigits}`) : '';
  const waHref = orgWa
    ? `https://wa.me/${orgWa}?text=${encodeURIComponent(
        isHealth
          ? `Olá ${org.company_name}! Gostaria de falar sobre o meu acompanhamento ou solicitar recibo/NF.`
          : `Olá ${org.company_name}! Vi o relatório de acompanhamento de ${customer.name} e gostaria de falar com vocês.`
      )}`
    : null;

  return (
    <div className="min-h-screen bg-slate-100 pb-12">
      <header className="px-4 py-6 text-white shadow-sm" style={{ backgroundColor: primaryColor }}>
        <div className="max-w-2xl mx-auto flex items-center gap-3.5">
          {org.logo_url && (
            <div className="h-14 min-w-[56px] max-w-[140px] px-2 rounded-xl bg-white shadow-sm flex items-center justify-center overflow-hidden shrink-0">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={org.logo_url} alt={org.company_name} className="h-12 w-auto max-w-[124px] object-contain" />
            </div>
          )}
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wider text-white/75 font-semibold">
              {org.company_name} · {isEdu ? 'Acompanhamento Pedagógico' : 'Relatório de Acompanhamento'}
            </p>
            <h1 className="text-lg font-bold leading-snug mt-0.5 truncate">{customer.name}</h1>
          </div>
        </div>
      </header>

      <main className="max-w-2xl mx-auto px-4 pt-6 space-y-4">
        {activePkg && Number(activePkg.total_sessions) > 0 && (() => {
          const total = Math.max(1, Number(activePkg.total_sessions) || 1);
          const used = Math.min(total, Math.max(0, Number(activePkg.used_sessions) || 0));
          const remaining = Math.max(0, total - used);
          const pct = Math.min(100, Math.round((used / total) * 100));
          return (
            <section className="bg-white rounded-2xl border border-indigo-200 p-4 sm:p-5 shadow-xs space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                    <Package className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">
                      {isEdu ? 'Pacote de Aulas Ativo' : 'Pacote de Sessões Ativo'}
                    </p>
                    <p className="text-sm font-bold text-slate-900">{activePkg.name}</p>
                  </div>
                </div>
                <span className="text-xs font-extrabold text-indigo-700 bg-indigo-50 px-2.5 py-1 rounded-full">
                  {used} / {total} {unitLabel}
                </span>
              </div>
              <div className="h-2 rounded-full bg-indigo-100 overflow-hidden">
                <div
                  className={`h-full rounded-full ${remaining === 0 ? 'bg-amber-500' : 'bg-indigo-600'}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="text-xs text-slate-600">
                {remaining === 0
                  ? 'Pacote concluído — fale conosco para renovar o próximo ciclo.'
                  : `Restam ${remaining} ${remaining === 1 ? (isEdu ? 'aula' : 'sessão') : unitLabel} neste pacote.`}
              </p>
            </section>
          );
        })()}

        {(!records || records.length === 0) ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
            <BookOpen className="w-7 h-7 text-slate-300 mx-auto" />
            <p className="text-sm font-semibold text-slate-700">Nenhum relatório publicado ainda</p>
            <p className="text-xs text-slate-500">
              Assim que novas sessões ou aulas forem registradas, elas aparecerão aqui automaticamente.
            </p>
          </div>
        ) : (
          records.map((rec: any) => {
            const badge = STATUS_BADGE[rec.status_tag] || STATUS_BADGE.evolucao;
            const parsedRec = parseSummaryAndPhotos(rec.summary);
            return (
              <article key={rec.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 text-xs font-mono text-slate-500">
                      <Calendar className="w-3.5 h-3.5" /> {rec.record_date}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 text-xs font-semibold">
                      {rec.record_type}
                    </span>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full border text-xs font-semibold ${badge.cls}`}>
                    {badge.label}
                  </span>
                </div>

                <h2 className="text-sm font-bold text-slate-900">{rec.title}</h2>

                {parsedRec.text && (
                  <div className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                    {parsedRec.text}
                  </div>
                )}

                {parsedRec.photos.length > 0 && (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1">
                    {parsedRec.photos.map((url, idx) => (
                      <a
                        key={url}
                        href={url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block aspect-square rounded-xl overflow-hidden border border-slate-200 bg-slate-50"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url} alt={`Registro da aula ${idx + 1}`} className="w-full h-full object-cover" />
                      </a>
                    ))}
                  </div>
                )}

                {rec.next_steps && (
                  <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 px-3.5 py-2.5 text-xs text-emerald-900 flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span>
                      <strong>{isEdu ? 'Tarefa / Próxima aula:' : 'Próximos passos:'}</strong> {rec.next_steps}
                    </span>
                  </div>
                )}
              </article>
            );
          })
        )}

        {isHealth && (
          <div className="rounded-xl bg-slate-200/70 px-4 py-3 text-[11px] text-slate-600 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-700 shrink-0" />
            <span>
              Ambiente confidencial protegido por link exclusivo. Apenas registros liberados pelo profissional são exibidos aqui.
            </span>
          </div>
        )}

        {waHref && (
          <div className="pt-2 text-center">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-xs transition"
            >
              <MessageSquare className="w-4 h-4" />
              {isHealth
                ? 'Falar no WhatsApp / Solicitar Recibo ou NF'
                : isEdu
                ? 'Falar com a Coordenação / Renovar Pacote'
                : `Falar com ${org.company_name} no WhatsApp`}
            </a>
          </div>
        )}
      </main>
    </div>
  );
}
