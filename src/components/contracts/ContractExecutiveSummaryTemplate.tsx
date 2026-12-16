import React from 'react';
import type { OrganizationSettings } from '@/lib/organization';
import type { ServiceContract } from '@/lib/service-contracts-types';
import { ASSET_CATEGORY_LABELS, FREQUENCY_LABELS } from '@/lib/service-contracts-types';
import type { DocumentRenderMode } from './ContractDocumentTemplate';
import './contract-document.css';

interface Props {
  contract: ServiceContract;
  org: OrganizationSettings;
  mode: DocumentRenderMode;
  isPublicView?: boolean;
}

function formatDateBr(iso?: string | null): string {
  if (!iso) return 'A definir';
  const parts = iso.split('T')[0].split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function summarizeClauseBody(body: string, maxLen = 230): string {
  const clean = body.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  const cut = clean.slice(0, maxLen);
  const lastPeriod = cut.lastIndexOf('.');
  if (lastPeriod > maxLen * 0.55) return cut.slice(0, lastPeriod + 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > 0 ? lastSpace : maxLen)}…`;
}

export function ContractExecutiveSummaryTemplate({
  contract,
  org,
  mode,
  isPublicView = false,
}: Props) {
  const brandColor = org.primary_color || '#0B2545';
  const isSubcontract =
    (contract.relationship_mode || 'subcontratacao_b2b2b') === 'subcontratacao_b2b2b';
  const isB2c = contract.relationship_mode === 'b2c';
  const freqLabel = FREQUENCY_LABELS[contract.frequency || 'mensal'] || 'Mensal';
  const isReview = mode === 'revisao';

  // Agrupamento inteligente do escopo por categoria (sem listar 50+ linhas)
  const scopeMap = new Map<
    string,
    { label: string; count: number; locations: Set<string>; diameters: Set<string> }
  >();
  for (const item of contract.scope_items || []) {
    const label = ASSET_CATEGORY_LABELS[item.category] || item.category;
    const entry = scopeMap.get(label) || {
      label,
      count: 0,
      locations: new Set<string>(),
      diameters: new Set<string>(),
    };
    entry.count += 1;
    if (item.location) entry.locations.add(item.location);
    if (item.diameter) entry.diameters.add(item.diameter);
    scopeMap.set(label, entry);
  }
  const scopeRows = Array.from(scopeMap.values());
  const totalEquipments = (contract.scope_items || []).length;

  // Seleciona até 6 cláusulas-chave para o resumo executivo (Objeto, Materiais/Exclusões, Preço, Inadimplência, Vigência/Rescisão, Responsabilidade)
  const activeClauses = (contract.clauses || []).filter((c) => c.enabled !== false);
  const keyClausePatterns = [
    /objeto/i,
    /fornecimento|materiais|insumos|exclus/i,
    /valor|preço|pagamento|faturamento/i,
    /inadimpl|suspens/i,
    /vigência|prazo|rescis/i,
    /responsabilidade|obrigaç/i,
  ];
  const highlightedClauses: typeof activeClauses = [];
  for (const rx of keyClausePatterns) {
    const match = activeClauses.find(
      (c) =>
        !highlightedClauses.some((h) => h.id === c.id) &&
        (rx.test(c.title) || rx.test(c.body))
    );
    if (match) highlightedClauses.push(match);
  }
  // Preenche até 6 cláusulas se houver menos
  for (const c of activeClauses) {
    if (highlightedClauses.length >= 6) break;
    if (!highlightedClauses.some((h) => h.id === c.id)) highlightedClauses.push(c);
  }

  const modalityLabel = isSubcontract
    ? 'Proposta de Subcontratação Técnica (B2B)'
    : isB2c
    ? 'Proposta de Prestação de Serviços Técnicos'
    : 'Proposta de Contrato Corporativo (B2B)';

  const safeCompany = (org.company_name || 'Empresa').replace(/"/g, '\\"');
  const safeCnpj = (org.cnpj || '').replace(/"/g, '\\"');
  const safeNum = (contract.contract_number || '').replace(/"/g, '\\"');
  const pageHeaderRight = `Proposta Contratual ${safeNum}`;
  const pageFooterLeft = `${safeCompany}${safeCnpj ? ` | CNPJ ${safeCnpj}` : ''} | ${safeNum} (Resumo Executivo)`;

  const dynamicPageStyle = `
    @page {
      @top-left { content: "${safeCompany}"; }
      @top-right { content: "${pageHeaderRight}"; }
      @bottom-left { content: "${pageFooterLeft}"; }
      @bottom-right { content: "Página " counter(page) " de " counter(pages); }
    }
    @page :first {
      @top-left { content: none; }
      @top-right { content: none; }
    }
  `;

  return (
    <div className="contract-doc-sheet">
      <style dangerouslySetInnerHTML={{ __html: dynamicPageStyle }} />

      {/* =====================================================================
          PÁGINA 1 — RESUMO COMERCIAL & ESCOPO
         ===================================================================== */}
      <header className="pb-3.5 mb-4 border-b-2" style={{ borderColor: brandColor }}>
        <div className="flex items-center justify-between gap-6">
          <div className="flex items-center gap-3.5">
            {org.logo_url ? (
              <img
                src={org.logo_url}
                alt={org.company_name}
                className="h-11 w-auto object-contain"
              />
            ) : (
              <div
                className="w-11 h-11 flex items-center justify-center text-white font-bold text-sm tracking-tight shrink-0"
                style={{ backgroundColor: brandColor }}
              >
                {org.company_name.trim().match(/^[A-Z]\.[A-Z]\.?/)
                  ? org.company_name.trim().split(/\s+/)[0]
                  : org.company_name
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join('')
                      .toUpperCase()}
              </div>
            )}
            <div>
              <p className="text-sm font-bold tracking-tight" style={{ color: brandColor }}>
                {org.company_name}
              </p>
              <p className="text-[8.5pt] text-slate-500 leading-tight">
                {org.trade_name || 'Engenharia Térmica & Climatização Corporativa'}
              </p>
            </div>
          </div>

          <div className="text-right text-[8.5pt] text-slate-500 leading-snug">
            <p className="font-semibold text-slate-700">CNPJ {org.cnpj}</p>
            <p>
              {org.city}/{org.state} · {org.phone}
            </p>
            {org.email && <p>{org.email}</p>}
          </div>
        </div>
      </header>

      {isReview && (
        <div className="mb-4 py-1.5 px-3 border-l-2 border-slate-500 bg-slate-50 text-[8.5pt] text-slate-700 flex items-center justify-between">
          <span>
            {isPublicView ? (
              <>
                <strong>PROPOSTA CONTRATUAL PARA CONFERÊNCIA</strong> — Resumo executivo sujeito à validação antes da assinatura.
              </>
            ) : (
              <>
                <strong>VERSÃO RESUMIDA (PROPOSTA)</strong> — Visão amigável de 2 páginas para envio ao cliente.
              </>
            )}
          </span>
          <span className="font-mono font-semibold">v{contract.version || 1}</span>
        </div>
      )}

      {/* Título */}
      <section className="mb-4">
        <p className="text-[8pt] font-bold uppercase tracking-[0.16em] text-slate-500 mb-0.5">
          {modalityLabel} · Resumo Executivo
        </p>
        <h1
          className="text-[14pt] font-bold leading-snug tracking-tight"
          style={{ color: brandColor }}
        >
          {contract.title}
        </h1>
        <div className="mt-2.5 py-2 border-y border-slate-200 grid grid-cols-4 gap-3 text-[8.5pt]">
          <div>
            <span className="block uppercase text-[7.5pt] tracking-wider text-slate-400">
              Referência
            </span>
            <strong className="font-mono text-slate-900">{contract.contract_number}</strong>
          </div>
          <div>
            <span className="block uppercase text-[7.5pt] tracking-wider text-slate-400">
              Início Previsto
            </span>
            <strong className="text-slate-900">{formatDateBr(contract.start_date)}</strong>
          </div>
          <div>
            <span className="block uppercase text-[7.5pt] tracking-wider text-slate-400">
              Vigência
            </span>
            <strong className="text-slate-900">{contract.duration_months} meses</strong>
          </div>
          <div>
            <span className="block uppercase text-[7.5pt] tracking-wider text-slate-400">
              Periodicidade
            </span>
            <strong className="text-slate-900">{freqLabel}</strong>
          </div>
        </div>
      </section>

      {/* Destaque Comercial */}
      <section className="mb-4 rounded-lg border border-slate-200 bg-slate-50/80 p-3.5">
        <div className="grid grid-cols-3 gap-4 items-center">
          <div className="col-span-1 border-r border-slate-200 pr-3">
            <span className="block text-[7.5pt] uppercase tracking-wider text-slate-500 font-semibold">
              Investimento Mensal
            </span>
            <p className="text-[16pt] font-bold tracking-tight mt-0.5" style={{ color: brandColor }}>
              {(Number(contract.monthly_amount) || 0).toLocaleString('pt-BR', {
                style: 'currency',
                currency: 'BRL',
              })}
              <span className="text-[9pt] font-semibold text-slate-500">/mês</span>
            </p>
            <span className="text-[8pt] text-slate-500">
              Visitas: {freqLabel} · Mão de obra técnica
            </span>
          </div>
          <div className="col-span-2 grid grid-cols-2 gap-x-4 gap-y-2 text-[8.5pt]">
            <div>
              <span className="block text-[7.5pt] uppercase tracking-wider text-slate-400">
                Faturamento / Pagamento
              </span>
              <strong className="text-slate-800">
                {contract.payment_due_day
                  ? `Vencimento todo dia ${contract.payment_due_day}`
                  : contract.payment_terms || 'Conforme faturamento mensal'}
              </strong>
            </div>
            <div>
              <span className="block text-[7.5pt] uppercase tracking-wider text-slate-400">
                Materiais e Peças
              </span>
              <strong className="text-slate-800">
                {contract.parts_responsibility || 'Por conta da Contratante'}
              </strong>
            </div>
            <div>
              <span className="block text-[7.5pt] uppercase tracking-wider text-slate-400">
                Parque Atendido
              </span>
              <strong className="text-slate-800">
                {totalEquipments > 0
                  ? `${totalEquipments} pontos / equipamentos`
                  : 'Conforme escopo técnico'}
              </strong>
            </div>
            <div>
              <span className="block text-[7.5pt] uppercase tracking-wider text-slate-400">
                Valor Global ({contract.duration_months}m)
              </span>
              <strong className="text-slate-800">
                {((Number(contract.monthly_amount) || 0) * (Number(contract.duration_months) || 12)).toLocaleString(
                  'pt-BR',
                  { style: 'currency', currency: 'BRL' }
                )}
              </strong>
            </div>
          </div>
        </div>
      </section>

      {/* Identificação Resumida das Partes */}
      <section className="mb-4">
        <h2 className="contract-section-heading" style={{ color: brandColor }}>
          1. Identificação das Partes e Local de Execução
        </h2>
        <div className="grid grid-cols-2 gap-3 text-[8.8pt] leading-relaxed">
          <div className="border border-slate-200 rounded-md p-2.5">
            <p className="text-[7.5pt] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
              Contratante
            </p>
            <p className="font-bold text-slate-900">{contract.partner_name}</p>
            {contract.partner_cnpj && (
              <p className="text-slate-600">CNPJ: {contract.partner_cnpj}</p>
            )}
            {contract.partner_contact && (
              <p className="text-slate-600">Contato: {contract.partner_contact}</p>
            )}
            {contract.partner_phone && (
              <p className="text-slate-600">Tel: {contract.partner_phone}</p>
            )}
          </div>
          <div className="border border-slate-200 rounded-md p-2.5">
            <p className="text-[7.5pt] font-bold uppercase tracking-wider text-slate-400 mb-0.5">
              {isSubcontract ? 'Local de Execução / Cliente Final' : 'Local de Execução'}
            </p>
            <p className="font-bold text-slate-900">
              {contract.end_client_name || contract.partner_name}
              {contract.end_client_unit ? ` — ${contract.end_client_unit}` : ''}
            </p>
            <p className="text-slate-600">
              {contract.end_client_address || 'Endereço conforme ordem de serviço'}
            </p>
            {contract.end_client_city && (
              <p className="text-slate-600">{contract.end_client_city}</p>
            )}
          </div>
        </div>
      </section>

      {/* Escopo Técnico Agrupado */}
      <section className="mb-3">
        <h2 className="contract-section-heading" style={{ color: brandColor }}>
          2. Resumo do Escopo Técnico
        </h2>
        {contract.execution_window && (
          <p className="text-[8.8pt] text-slate-700 leading-relaxed mb-2.5">
            <strong>Janela de execução:</strong> {contract.execution_window}
            {contract.monthly_hours_cap ? ` · Limite operacional previsto: ${contract.monthly_hours_cap}h/ciclo.` : '.'}
          </p>
        )}

        {scopeRows.length > 0 && (
          <table className="w-full text-[8.5pt] border-collapse">
            <thead>
              <tr className="border-b-2 border-slate-300 text-left text-[7.8pt] uppercase tracking-wider text-slate-500">
                <th className="py-1.5 pr-2">Categoria de Equipamento / Ponto</th>
                <th className="py-1.5 px-2 text-center">Qtd.</th>
                <th className="py-1.5 pl-2">Setores / Referência</th>
              </tr>
            </thead>
            <tbody>
              {scopeRows.map((row) => (
                <tr key={row.label} className="border-b border-slate-200">
                  <td className="py-1.5 pr-2 font-semibold text-slate-900">{row.label}</td>
                  <td className="py-1.5 px-2 text-center font-mono font-semibold text-slate-800">
                    {row.count}
                  </td>
                  <td className="py-1.5 pl-2 text-slate-600">
                    {row.locations.size > 0
                      ? `${Array.from(row.locations).slice(0, 3).join(', ')}${row.locations.size > 3 ? '…' : ''}`
                      : row.diameters.size > 0
                      ? `Bitolas: ${Array.from(row.diameters).slice(0, 3).join(', ')}`
                      : 'Conforme inventário do Anexo I'}
                  </td>
                </tr>
              ))}
              <tr className="bg-slate-50 font-bold text-slate-900">
                <td className="py-1.5 pr-2">Total do Parque Atendido</td>
                <td className="py-1.5 px-2 text-center font-mono">{totalEquipments}</td>
                <td className="py-1.5 pl-2 text-[8pt] font-normal text-slate-600">
                  Inventário detalhado ponto a ponto disponível no Contrato Completo (Anexo I)
                </td>
              </tr>
            </tbody>
          </table>
        )}
      </section>

      {/* =====================================================================
          PÁGINA 2 — PRINCIPAIS CONDIÇÕES & ACEITE
         ===================================================================== */}
      <section className="contract-page-break mb-5">
        <h2 className="contract-section-heading" style={{ color: brandColor }}>
          3. Principais Condições Comerciais e Jurídicas
        </h2>
        <div className="space-y-2.5 text-[8.8pt] leading-relaxed">
          {highlightedClauses.map((clause, idx) => (
            <div key={clause.id} className="border-l-2 border-slate-300 pl-3 py-0.5">
              <p className="font-bold text-slate-900 text-[9pt]">
                3.{idx + 1}. {clause.title}
              </p>
              <p className="text-slate-700 text-justify mt-0.5">
                {summarizeClauseBody(clause.body)}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Nota sobre versão completa */}
      <section className="mb-6 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-[8.2pt] text-slate-600 leading-relaxed">
        <strong className="text-slate-800">Nota sobre o Instrumento Completo:</strong> Este resumo
        executivo apresenta as condições essenciais para aprovação rápida. O instrumento contratual
        completo — contendo todas as {activeClauses.length} cláusulas jurídicas integrais e o Anexo I
        com o inventário detalhado dos equipamentos — faz parte integrante desta proposta e pode ser
        consultado diretamente pelo botão <em>&ldquo;Contrato Completo&rdquo;</em> no topo da página.
      </section>

      {/* Bloco de Aceite / Aprovação */}
      <section className="contract-avoid-break mt-6">
        <h2 className="contract-section-heading" style={{ color: brandColor }}>
          4. Aceite da Proposta Contratual
        </h2>
        <p className="text-[8.8pt] text-slate-700 leading-relaxed mb-6">
          Estando de acordo com o escopo técnico, valor e condições acima descritas, as partes
          manifestam ciência e aprovação para formalização e início dos serviços.
        </p>

        <p className="text-[8.8pt] text-slate-700 mb-8">
          {org.city || 'Campinas'}/{org.state || 'SP'}, ______ de ______________________ de{' '}
          {new Date().getFullYear()}.
        </p>

        <div className="grid grid-cols-2 gap-10 text-center text-[8.5pt]">
          <div>
            <div className="border-t border-slate-800 pt-2">
              <p className="font-bold text-slate-900">{org.company_name}</p>
              <p className="text-slate-600">CNPJ {org.cnpj}</p>
              <p className="text-[8pt] text-slate-500 mt-0.5">CONTRATADA</p>
            </div>
          </div>
          <div>
            <div className="border-t border-slate-800 pt-2">
              <p className="font-bold text-slate-900">{contract.partner_name}</p>
              <p className="text-slate-600">
                {contract.partner_cnpj ? `CNPJ ${contract.partner_cnpj}` : 'CNPJ a confirmar'}
              </p>
              <p className="text-[8pt] text-slate-500 mt-0.5">CONTRATANTE</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
