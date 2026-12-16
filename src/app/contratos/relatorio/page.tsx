import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { getAuthenticatedUserContext } from '@/lib/supabase/server';
import { getOrganizationSettings } from '@/lib/organization';
import { getTenantPublicBaseUrl } from '@/lib/tenant-domain';
import { currentMonthKey, getServiceContractByIdOrToken } from '@/lib/service-contracts';
import { ASSET_CATEGORY_LABELS } from '@/lib/service-contracts-types';
import { PrintButton } from '../PrintButton';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  searchParams,
}: {
  searchParams: { id?: string; token?: string; mes?: string };
}): Promise<Metadata> {
  try {
    const contract = await getServiceContractByIdOrToken({
      id: searchParams.id,
      token: searchParams.token,
    });
    if (!contract) return { title: 'Relatório Executivo Mensal' };
    const org = await getOrganizationSettings(contract.tenant_id || 'wa-climatizacao');
    const baseUrl = await getTenantPublicBaseUrl(contract.tenant_id || 'wa-climatizacao');
    const company = org.company_name || 'W.A. Climatização';
    const title = `${company} — Relatório ${contract.contract_number}`;
    const description = `Relatório Executivo Mensal — ${contract.partner_name}`;
    return {
      metadataBase: new URL(baseUrl),
      title,
      description,
      robots: { index: true, follow: true },
      openGraph: {
        type: 'website',
        url: `${baseUrl}/contratos/relatorio?token=${encodeURIComponent(contract.share_token || searchParams.token || '')}`,
        title,
        description,
        siteName: company,
        ...(org.logo_url ? { images: [{ url: org.logo_url, width: 512, height: 512, alt: company }] } : {}),
      },
    };
  } catch {
    return { title: 'Relatório Executivo Mensal' };
  }
}

export default async function ContratoRelatorioPage({
  searchParams,
}: {
  searchParams: { id?: string; token?: string; mes?: string };
}) {
  const { id, token } = searchParams;
  const month = searchParams.mes || currentMonthKey();

  if (!token) {
    const ctx = await getAuthenticatedUserContext();
    if (!ctx) redirect('/login');
  }

  const contract = await getServiceContractByIdOrToken({ id, token });
  if (!contract) notFound();

  const org = await getOrganizationSettings(contract.tenant_id || 'wa-climatizacao');
  const cycle = contract.monthly_cycles?.[month] || { month, checks: {}, visits: [] };

  const total = contract.scope_items.length;
  const cleaned = contract.scope_items.filter((i) => cycle.checks?.[i.tag]?.status === 'limpo_ok').length;
  const anomalies = contract.scope_items.filter((i) => cycle.checks?.[i.tag]?.status === 'anomalia_bloqueado');
  const pending = Math.max(0, total - cleaned - anomalies.length);
  const totalHours = (cycle.visits || []).reduce((acc, v) => acc + (Number(v.hours) || 0), 0);

  return (
    <div className="min-h-screen bg-slate-100 py-8 px-4 print:bg-white print:p-0">
      <div className="max-w-5xl mx-auto mb-4 flex items-center justify-between print:hidden">
        {!token ? (
          <a href="/contratos" className="text-xs font-semibold text-slate-600 hover:text-slate-900">
            ← Voltar para Contratos Corporativos
          </a>
        ) : (
          <span className="text-xs text-slate-500">Relatório Executivo Mensal · Acesso Compartilhado</span>
        )}
        <PrintButton label="Imprimir / Salvar Relatório PDF" />
      </div>

      <article className="max-w-5xl mx-auto bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 shadow-xs print:border-0 print:shadow-none print:rounded-none print:p-2 text-slate-800 space-y-6">
        <header className="border-b-2 border-slate-900 pb-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
              Relatório Mensal de Execução · Contrato Corporativo de Manutenção (Não é PMOC)
            </p>
            <h1 className="text-lg font-bold text-slate-900 mt-1">
              {contract.end_client_name} — Competência {month}
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Contrato <strong className="font-mono">{contract.contract_number}</strong> · Contratante:{' '}
              <strong>{contract.partner_name}</strong>
            </p>
          </div>
          <div className="text-left sm:text-right text-xs text-slate-600">
            <p className="font-bold text-slate-900">{org.company_name}</p>
            <p>CNPJ: {org.cnpj}</p>
            <p>{org.phone}</p>
          </div>
        </header>

        {/* KPIs do Ciclo */}
        <section className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
          <div className="border border-emerald-200 bg-emerald-50/70 rounded-xl p-3">
            <p className="text-[10px] font-bold uppercase text-emerald-700">Limpos & Testados</p>
            <p className="text-xl font-bold text-emerald-900 mt-0.5">
              {cleaned} / {total}
            </p>
          </div>
          <div className="border border-amber-200 bg-amber-50/70 rounded-xl p-3">
            <p className="text-[10px] font-bold uppercase text-amber-700">Anomalias / Bloqueados</p>
            <p className="text-xl font-bold text-amber-900 mt-0.5">{anomalies.length}</p>
          </div>
          <div className="border border-slate-200 bg-slate-50 rounded-xl p-3">
            <p className="text-[10px] font-bold uppercase text-slate-500">Pendentes</p>
            <p className="text-xl font-bold text-slate-900 mt-0.5">{pending}</p>
          </div>
          <div className="border border-sky-200 bg-sky-50/70 rounded-xl p-3">
            <p className="text-[10px] font-bold uppercase text-sky-700">Turnos / Horas</p>
            <p className="text-xl font-bold text-sky-900 mt-0.5">
              {(cycle.visits || []).length} ({totalHours}h)
            </p>
          </div>
        </section>

        {/* Destaque de Anomalias (Cláusula 3 — Proteção de Faturamento) */}
        {anomalies.length > 0 && (
          <section className="border border-amber-300 bg-amber-50/60 rounded-xl p-4 space-y-2 text-xs">
            <h2 className="font-bold text-amber-900">
              Pontos Não Abertos por Risco / Anomalia ({anomalies.length}) — Cláusula 3
            </h2>
            <p className="text-[11px] text-amber-800">
              Conforme cláusula de proteção contratual, os pontos abaixo apresentaram falha de vedação no registro, travamento ou risco de ruptura e foram preservados sem abertura para providência corretiva da contratante.
            </p>
            <ul className="space-y-1.5 pt-1">
              {anomalies.map((pt) => (
                <li key={pt.tag} className="bg-white border border-amber-200 rounded-lg px-3 py-2">
                  <strong className="font-mono">{pt.tag}</strong> ({pt.location}):{' '}
                  {cycle.checks?.[pt.tag]?.notes || 'Registro passando água / travado.'}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Turnos Realizados */}
        {(cycle.visits || []).length > 0 && (
          <section className="space-y-2 text-xs">
            <h2 className="font-bold text-slate-900 uppercase tracking-wide text-[11px]">
              Registro de Visitas / Turnos Executados
            </h2>
            <div className="border border-slate-200 rounded-xl overflow-hidden">
              <table className="w-full text-left border-collapse">
                <thead className="bg-slate-50 text-[10px] uppercase text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Data</th>
                    <th className="px-3 py-2">Horário</th>
                    <th className="px-3 py-2">Horas</th>
                    <th className="px-3 py-2">Equipe</th>
                    <th className="px-3 py-2">Observações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {cycle.visits.map((v) => (
                    <tr key={v.id}>
                      <td className="px-3 py-2 font-medium">{v.date.split('-').reverse().join('/')}</td>
                      <td className="px-3 py-2">{v.start_time} – {v.end_time}</td>
                      <td className="px-3 py-2 font-semibold">{v.hours}h</td>
                      <td className="px-3 py-2">{v.technicians}</td>
                      <td className="px-3 py-2 text-slate-600">{v.notes || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Tabela Completa dos Pontos */}
        <section className="space-y-2 text-xs">
          <h2 className="font-bold text-slate-900 uppercase tracking-wide text-[11px]">
            Detalhamento Ponto a Ponto ({total} Pontos / Equipamentos)
          </h2>
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse">
              <thead className="bg-slate-50 text-[10px] uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2">Tag</th>
                  <th className="px-3 py-2">Equipamento</th>
                  <th className="px-3 py-2">Local / Bloco</th>
                  <th className="px-3 py-2">Status</th>
                  <th className="px-3 py-2">Observação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-[11px]">
                {contract.scope_items.map((pt) => {
                  const rec = cycle.checks?.[pt.tag];
                  const st = rec?.status || 'pendente';
                  return (
                    <tr key={pt.tag}>
                      <td className="px-3 py-1.5 font-mono font-bold text-slate-900">{pt.tag}</td>
                      <td className="px-3 py-1.5 text-slate-600">{ASSET_CATEGORY_LABELS[pt.category] || pt.category}</td>
                      <td className="px-3 py-1.5 text-slate-700">{pt.location}</td>
                      <td className="px-3 py-1.5">
                        {st === 'limpo_ok' ? (
                          <span className="font-semibold text-emerald-700">✓ Limpo e Testado</span>
                        ) : st === 'anomalia_bloqueado' ? (
                          <span className="font-semibold text-amber-700">⚠ Anomalia (Não aberto)</span>
                        ) : (
                          <span className="text-slate-400">Pendente</span>
                        )}
                      </td>
                      <td className="px-3 py-1.5 text-slate-600">{rec?.notes || '—'}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Assinaturas */}
        <section className="pt-8 grid grid-cols-1 sm:grid-cols-2 gap-10 text-center text-xs">
          <div className="border-t border-slate-400 pt-2">
            <p className="font-bold text-slate-900">{org.company_name}</p>
            <p className="text-slate-500">Responsável Técnico / Executante</p>
          </div>
          <div className="border-t border-slate-400 pt-2">
            <p className="font-bold text-slate-900">{contract.partner_name}</p>
            <p className="text-slate-500">Ciência / Aprovação do Ciclo {month}</p>
          </div>
        </section>
      </article>
    </div>
  );
}
