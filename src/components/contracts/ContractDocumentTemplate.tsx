import React from 'react';
import type { OrganizationSettings } from '@/lib/organization';
import type { ServiceContract } from '@/lib/service-contracts-types';
import { ASSET_CATEGORY_LABELS, FREQUENCY_LABELS } from '@/lib/service-contracts-types';
import './contract-document.css';

export type DocumentRenderMode = 'revisao' | 'oficial';

interface Props {
  contract: ServiceContract;
  org: OrganizationSettings;
  mode: DocumentRenderMode;
  isPublicView?: boolean;
}

const ACCESS_LABEL: Record<string, string> = {
  piso: 'Piso / Casa de Máquinas',
  escada: 'Escada',
  altura_nr35: 'Altura > 2m (NR-35)',
};

function isPendingValue(val?: string | null): boolean {
  if (!val || !val.trim()) return true;
  const s = val.toLowerCase();
  return s.includes('[preencher') || s.includes('[definir') || s.includes('a mapear') || s.includes('a confirmar');
}

function formatDateBr(iso?: string | null): string {
  if (!iso) return 'A definir';
  const parts = iso.split('T')[0].split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

export function ContractDocumentTemplate({ contract, org, mode, isPublicView = false }: Props) {
  const brandColor = org.primary_color || '#0B2545';
  const isSubcontract = (contract.relationship_mode || 'subcontratacao_b2b2b') === 'subcontratacao_b2b2b';
  const isB2c = contract.relationship_mode === 'b2c';
  const freqLabel = FREQUENCY_LABELS[contract.frequency || 'mensal'] || 'Mensal';
  const activeClauses = (contract.clauses || []).filter((c) => c.enabled !== false);
  const isReview = mode === 'revisao';

  // Agrupamento dinâmico do escopo para o Quadro-Resumo
  const scopeGroups = new Map<string, number>();
  for (const item of contract.scope_items || []) {
    const label = ASSET_CATEGORY_LABELS[item.category] || item.category;
    scopeGroups.set(label, (scopeGroups.get(label) || 0) + 1);
  }
  const scopeSummaryText =
    scopeGroups.size > 0
      ? Array.from(scopeGroups.entries())
          .map(([lbl, qty]) => `${qty} ${lbl}`)
          .join(' · ')
      : 'Conforme descrição das cláusulas';

  const modalityLabel = isSubcontract
    ? 'Subcontratação Técnica Corporativa (B2B)'
    : isB2c
    ? 'Prestação de Serviços Técnicos'
    : 'Contrato Corporativo de Prestação de Serviços (B2B)';

  const pendingField = (val: string | undefined | null, fallback: string) => {
    const text = val && val.trim() ? val : fallback;
    if (isReview && isPendingValue(text)) {
      return (
        <span className="text-amber-800 bg-amber-50 px-1 italic underline decoration-amber-400">
          {text}
        </span>
      );
    }
    return <span>{text}</span>;
  };

  const safeCompany = (org.company_name || 'Empresa').replace(/"/g, '\\"');
  const safeCnpj = (org.cnpj || '').replace(/"/g, '\\"');
  const safeNum = (contract.contract_number || '').replace(/"/g, '\\"');
  const pageHeaderRight = `Contrato ${safeNum}${isReview ? (isPublicView ? ' (MINUTA)' : ' (REVISÃO)') : ''}`;
  const pageFooterLeft = `${safeCompany}${safeCnpj ? ` | CNPJ ${safeCnpj}` : ''} | Contrato ${safeNum}`;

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
          PRIMEIRA PÁGINA — ABERTURA INSTITUCIONAL
         ===================================================================== */}
      <header className="pb-4 mb-6 border-b-2" style={{ borderColor: brandColor }}>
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

      {/* Marca discreta apenas em Modo Revisão (NUNCA aparece em Modo Oficial) */}
      {isReview && (
        <div
          className={
            isPublicView
              ? 'mb-5 py-1.5 px-3 border-l-2 border-slate-500 bg-slate-50 text-[8.5pt] text-slate-700 flex items-center justify-between'
              : 'mb-5 py-1.5 px-3 border-l-2 border-amber-500 bg-amber-50/70 text-[8.5pt] text-amber-900 flex items-center justify-between'
          }
        >
          <span>
            {isPublicView ? (
              <>
                <strong>MINUTA CONTRATUAL PARA CONFERÊNCIA</strong> — Documento encaminhado para análise e validação antes da assinatura.
              </>
            ) : (
              <>
                <strong>MINUTA EM REVISÃO INTERNA</strong> — Campos destacados em âmbar exigem confirmação antes da emissão oficial.
              </>
            )}
          </span>
          <span className="font-mono font-semibold">v{contract.version || 1}</span>
        </div>
      )}

      {/* Título e Identificação Formal */}
      <section className="mb-4">
        <p className="text-[8pt] font-bold uppercase tracking-[0.16em] text-slate-500 mb-0.5">
          Instrumento Particular de Prestação de Serviços Técnicos
        </p>
        <h1 className="text-[14.5pt] font-bold leading-snug tracking-tight" style={{ color: brandColor }}>
          {contract.title}
        </h1>
        <p className="text-[9pt] text-slate-600 mt-0.5">{modalityLabel}</p>

        {/* Barra minimalista de metadados (sem cards) */}
        <div className="mt-3 py-2 border-y border-slate-200 grid grid-cols-5 gap-3 text-[8.5pt]">
          <div>
            <span className="block uppercase text-[7.5pt] tracking-wider text-slate-400">Contrato nº</span>
            <strong className="font-mono text-slate-900">{contract.contract_number}</strong>
          </div>
          <div>
            <span className="block uppercase text-[7.5pt] tracking-wider text-slate-400">Versão</span>
            <strong className="text-slate-900">v{contract.version || 1}</strong>
          </div>
          <div>
            <span className="block uppercase text-[7.5pt] tracking-wider text-slate-400">Início</span>
            <strong className="text-slate-900">{formatDateBr(contract.start_date)}</strong>
          </div>
          <div>
            <span className="block uppercase text-[7.5pt] tracking-wider text-slate-400">Vigência</span>
            <strong className="text-slate-900">{contract.duration_months} meses</strong>
          </div>
          <div>
            <span className="block uppercase text-[7.5pt] tracking-wider text-slate-400">Periodicidade</span>
            <strong className="text-slate-900">{freqLabel}</strong>
          </div>
        </div>
      </section>

      {/* Qualificação Formal das Partes (formato documental limpo, sem cards) */}
      <section className="mb-4">
        <h2 className="contract-section-heading" style={{ color: brandColor }}>
          1. Qualificação das Partes
        </h2>

        <div className="space-y-2 text-[9.5pt] leading-relaxed text-justify">
          <p>
            <strong className="text-slate-900">CONTRATADA:</strong>{' '}
            <strong>{org.company_name}</strong>, pessoa jurídica de direito privado, inscrita no CNPJ sob nº{' '}
            <strong>{org.cnpj}</strong>, com sede em {org.city}/{org.state}, neste ato representada por seu responsável{' '}
            <strong>{org.responsible_name || org.pix_receiver}</strong>
            {org.technical_registry ? ` (${org.technical_registry})` : ''}, telefone {org.phone}
            {org.email ? `, e-mail ${org.email}` : ''}.
          </p>

          <p>
            <strong className="text-slate-900">CONTRATANTE:</strong>{' '}
            <strong>{pendingField(contract.partner_name, '[Razão Social da Contratante]')}</strong>, pessoa jurídica de
            direito privado, inscrita no CNPJ sob nº{' '}
            <strong>{pendingField(contract.partner_cnpj, '[CNPJ da Contratante]')}</strong>
            {contract.partner_address ? `, com sede na ${contract.partner_address}` : ''}
            {contract.partner_contact ? `, representada por ${contract.partner_contact}` : ''}
            {contract.partner_phone ? `, telefone ${contract.partner_phone}` : ''}
            {contract.partner_email ? `, e-mail ${contract.partner_email}` : ''}.
          </p>

          {isSubcontract && (
            <p className="pl-3.5 border-l-2 border-slate-300 text-slate-700">
              <strong className="text-slate-900">
                {contract.end_client_is_intervening
                  ? 'CLIENTE FINAL (INTERVENIENTE ANUENTE):'
                  : 'LOCAL DE EXECUÇÃO / CLIENTE FINAL (Não signatário):'}
              </strong>{' '}
              <strong>{pendingField(contract.end_client_name, '[Nome do Cliente Final]')}</strong>
              {contract.end_client_unit ? ` — ${contract.end_client_unit}` : ''}, situado à{' '}
              {pendingField(contract.end_client_address, '[Endereço completo do local de execução]')},{' '}
              {contract.end_client_city || 'Campinas'}/SP.{' '}
              {!contract.end_client_is_intervening &&
                'Identificado exclusivamente como local de execução dos serviços, permanecendo a relação jurídica e financeira integralmente estabelecida entre CONTRATADA e CONTRATANTE.'}
            </p>
          )}
        </div>
      </section>

      {/* Quadro-Resumo Comercial (tabela minimalista institucional, sem visual de dashboard) */}
      <section className="mb-7 break-inside-avoid">
        <h2 className="contract-section-heading" style={{ color: brandColor }}>
          2. Quadro-Resumo Comercial e Operacional
        </h2>

        <table className="contract-summary-table">
          <tbody>
            <tr>
              <th>Objeto Resumido</th>
              <td>
                Ciclo {freqLabel.toLowerCase()} de manutenção preventiva em{' '}
                <strong>{contract.scope_items.length} pontos/equipamentos</strong> ({scopeSummaryText}), conforme Anexo I.{' '}
                <span className="text-slate-500">Não constitui PMOC.</span>
              </td>
            </tr>
            <tr>
              <th>Valor Contratado</th>
              <td>
                <strong className="text-slate-900">
                  R$ {Number(contract.monthly_amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                </strong>{' '}
                por ciclo ({freqLabel.toLowerCase()}) · {contract.requires_nf ? 'Mediante emissão de NF' : 'Mediante recibo'}
              </td>
            </tr>
            <tr>
              <th>Pagamento e Inadimplência</th>
              <td>
                {pendingField(contract.payment_terms, '[Definir prazo de pagamento e vencimento]')} · Multa de{' '}
                {contract.late_fee_pct ?? 2}%, juros de {contract.monthly_interest_pct ?? 1}% a.m. e correção pelo{' '}
                {contract.adjustment_index || 'IPCA'}.
              </td>
            </tr>
            <tr>
              <th>Janela e Teto Operacional</th>
              <td>
                {contract.execution_window} · Teto de referência: até <strong>{contract.monthly_hours_cap}h por ciclo</strong>{' '}
                (modelo por entregável, sem cessão de mão de obra).
              </td>
            </tr>
            <tr>
              <th>Materiais, Peças e Corretivas</th>
              <td>{contract.parts_responsibility}</td>
            </tr>
            <tr>
              <th>Prazo, Reajuste e Aceite</th>
              <td>
                Vigência de {contract.duration_months} meses · Reajuste anual ({contract.adjustment_index || 'IPCA'}) ·
                Prazo de contestação do relatório: {contract.acceptance_days ?? 5} dias úteis · Aviso prévio de rescisão:{' '}
                {contract.notice_days} dias.
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* =====================================================================
          CORPO DO CONTRATO — CLÁUSULAS CONTRATUAIS
         ===================================================================== */}
      <section>
        <h2 className="contract-section-heading" style={{ color: brandColor }}>
          3. Cláusulas e Condições Contratuais
        </h2>

        <div>
          {activeClauses.map((cl, idx) => {
            const cleanTitle = cl.title.replace(/^\d+\.\s*/, '');
            return (
              <div key={cl.id} className="contract-clause">
                <h3 className="contract-clause-title" style={{ color: brandColor }}>
                  CLÁUSULA {idx + 1}ª — {cleanTitle}
                </h3>
                <p className="contract-clause-body whitespace-pre-line">{cl.body}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* =====================================================================
          ENCERRAMENTO FORMAL & ASSINATURAS
         ===================================================================== */}
      <section className="contract-signatures-block">
        <h2 className="contract-section-heading" style={{ color: brandColor }}>
          4. Encerramento e Assinaturas
        </h2>

        <p className="text-[10pt] text-slate-700 leading-relaxed text-justify mb-6">
          E, por estarem assim justas, acordadas e contratadas, as partes firmam o presente Instrumento Particular em 2
          (duas) vias de igual teor e forma — ou por meio de assinatura eletrônica legalmente válida — na presença das
          testemunhas abaixo identificadas.
        </p>

        <p className="text-[10pt] font-medium text-slate-800 mb-12">
          {contract.forum_city || `${org.city}/${org.state}`}, ____ de __________________________ de{' '}
          {new Date().getFullYear()}.
        </p>

        {/* Assinaturas das Partes */}
        <div className="grid grid-cols-2 gap-12 mb-12 text-center">
          <div>
            <div className="h-12 border-b border-slate-700 mb-2" />
            <p className="text-[9.5pt] font-bold text-slate-900">{org.company_name}</p>
            <p className="text-[8.5pt] text-slate-600">CONTRATADA · CNPJ {org.cnpj}</p>
            <p className="text-[8pt] text-slate-500 mt-0.5">
              Resp.: {org.responsible_name || org.pix_receiver}
            </p>
          </div>

          <div>
            <div className="h-12 border-b border-slate-700 mb-2" />
            <p className="text-[9.5pt] font-bold text-slate-900">
              {pendingField(contract.partner_name, '[Razão Social da Contratante]')}
            </p>
            <p className="text-[8.5pt] text-slate-600">
              CONTRATANTE · CNPJ {contract.partner_cnpj || '[CNPJ]'}
            </p>
            <p className="text-[8pt] text-slate-500 mt-0.5">
              Resp.: {contract.partner_contact || 'Representante Legal'}
            </p>
          </div>
        </div>

        {/* Interveniente Anuente (apenas se aplicável) */}
        {isSubcontract && contract.end_client_is_intervening && (
          <div className="max-w-xs mx-auto mb-10 text-center">
            <div className="h-10 border-b border-slate-600 mb-2" />
            <p className="text-[9pt] font-bold text-slate-900">{contract.end_client_name}</p>
            <p className="text-[8pt] text-slate-500">INTERVENIENTE ANUENTE</p>
          </div>
        )}

        {/* 2 Testemunhas */}
        <div className="grid grid-cols-2 gap-12 text-[8.5pt] text-slate-600">
          <div>
            <div className="h-10 border-b border-slate-400 mb-1.5" />
            <p className="font-semibold text-slate-800">Testemunha 1</p>
            <p>Nome: ________________________________________</p>
            <p className="mt-0.5">CPF: _________________________________________</p>
          </div>
          <div>
            <div className="h-10 border-b border-slate-400 mb-1.5" />
            <p className="font-semibold text-slate-800">Testemunha 2</p>
            <p>Nome: ________________________________________</p>
            <p className="mt-0.5">CPF: _________________________________________</p>
          </div>
        </div>
      </section>

      {/* =====================================================================
          ANEXO I — INVENTÁRIO INDIVIDUALIZADO DE PONTOS / EQUIPAMENTOS
         ===================================================================== */}
      {contract.scope_items.length > 0 && (
        <section className="contract-annex-section">
          <div className="mb-4">
            <p className="text-[8pt] font-bold uppercase tracking-[0.14em] text-slate-500">
              Anexo I — Parte Integrante do Contrato nº {contract.contract_number} (v{contract.version || 1})
            </p>
            <h2 className="text-[13pt] font-bold mt-0.5" style={{ color: brandColor }}>
              Inventário Individualizado de Pontos e Equipamentos ({contract.scope_items.length} itens)
            </h2>
            <p className="text-[9pt] text-slate-600 mt-0.5">
              Local: <strong>{contract.end_client_name}</strong>
              {contract.end_client_address ? ` — ${contract.end_client_address}` : ''}
              {contract.end_client_city ? `, ${contract.end_client_city}/SP` : ''}
            </p>
          </div>

          <table className="contract-annex-table">
            <thead>
              <tr>
                <th style={{ width: '5%' }}>#</th>
                <th style={{ width: '11%' }}>Tag</th>
                <th style={{ width: '27%' }}>Equipamento / Categoria</th>
                <th style={{ width: '35%' }}>Localização / Bloco</th>
                <th style={{ width: '22%' }}>Acesso</th>
              </tr>
            </thead>
            <tbody>
              {contract.scope_items.map((pt, i) => {
                const locPending = isPendingValue(pt.location);
                return (
                  <tr key={`${pt.tag}-${i}`}>
                    <td className="font-mono text-slate-400">{String(i + 1).padStart(2, '0')}</td>
                    <td className="font-mono font-bold text-slate-900 whitespace-nowrap">{pt.tag}</td>
                    <td>{ASSET_CATEGORY_LABELS[pt.category] || pt.category}</td>
                    <td>
                      {locPending ? (
                        <span className={isReview ? 'text-amber-800 italic' : 'text-slate-500 italic'}>
                          {isReview ? pt.location : 'A confirmar em vistoria técnica'}
                        </span>
                      ) : (
                        pt.location
                      )}
                    </td>
                    <td className="whitespace-nowrap">{ACCESS_LABEL[pt.access_type] || pt.access_type}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
