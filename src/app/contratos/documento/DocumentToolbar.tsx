'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Printer,
  ShieldAlert,
  ShieldCheck,
  Eye,
  FileCheck2,
  MessageSquare,
  Copy,
  Check,
  FileText,
  Sparkles,
  Pencil,
} from 'lucide-react';
import type { DocumentRenderMode } from '@/components/contracts/ContractDocumentTemplate';
import { contractDocumentUrl, extractBrazilianWhatsApp, msgContract } from '@/lib/whatsapp-messages';
import { publicOriginForTenant } from '@/lib/agenda';
import { useTenant } from '@/components/tenant/TenantProvider';

export type DocumentFormat = 'resumo' | 'completo';

interface Props {
  contractId: string;
  contractNumber: string;
  contractTitle: string;
  partnerName: string;
  partnerContact?: string;
  partnerPhone?: string;
  endClientName?: string;
  monthlyAmount: number;
  shareToken: string;
  companyName: string;
  isPublicView: boolean;
  mode: DocumentRenderMode;
  format: DocumentFormat;
  canIssueOfficial: boolean;
  unresolvedCriticals: number;
  score: number;
  canEditInPanel?: boolean;
}

export function DocumentToolbar({
  contractId,
  contractNumber,
  contractTitle,
  partnerName,
  partnerContact,
  partnerPhone,
  endClientName,
  monthlyAmount,
  shareToken,
  companyName,
  isPublicView,
  mode,
  format,
  canIssueOfficial,
  unresolvedCriticals,
  score,
  canEditInPanel = false,
}: Props) {
  const router = useRouter();
  const { tenant } = useTenant();
  const shareBaseUrl =
    companyName.toLowerCase().includes('w.a.') || tenant?.slug === 'wa-climatizacao'
      ? 'https://waarcondicionado.com.br'
      : publicOriginForTenant(tenant);
  const [copied, setCopied] = useState(false);

  function switchFormat(next: DocumentFormat) {
    if (isPublicView) {
      router.push(`/contratos/documento?token=${shareToken}&format=${next}`);
    } else {
      router.push(`/contratos/documento?id=${contractId}&mode=${mode}&format=${next}`);
    }
  }

  // Visão limpa para cliente/parceira que recebeu o link por WhatsApp (zero info interna!)
  if (isPublicView) {
    return (
      <div className="print:hidden max-w-[210mm] mx-auto mb-5">
        <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
          <div className="text-xs text-slate-600">
            <strong className="text-slate-900">{companyName}</strong> ·{' '}
            <span className="font-mono font-semibold">{contractNumber}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => switchFormat('resumo')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md transition ${
                  format === 'resumo'
                    ? 'bg-[#0B2545] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                Resumo (2 págs)
              </button>
              <button
                type="button"
                onClick={() => switchFormat('completo')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md transition ${
                  format === 'completo'
                    ? 'bg-[#0B2545] text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                Contrato Completo
              </button>
            </div>

            {canEditInPanel && (
              <a
                href={`/contratos?id=${contractId}&tab=dados`}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold"
              >
                <Pencil className="w-3.5 h-3.5" />
                Editar Contrato no Painel
              </a>
            )}
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir / Salvar PDF
            </button>
          </div>
        </div>
      </div>
    );
  }

  function handleWhatsApp() {
    const suggested =
      extractBrazilianWhatsApp(partnerContact) ||
      extractBrazilianWhatsApp(partnerPhone);
    const labelDoc = format === 'resumo' ? 'a proposta resumida (2 págs)' : 'o contrato completo';
    const input = window.prompt(
      `Confirme o número do WhatsApp com DDD para enviar ${labelDoc} (ou deixe em branco para escolher no WhatsApp):`,
      suggested ? suggested.replace(/^55/, '') : ''
    );
    if (input === null) return;
    const clean = input.replace(/\D/g, '');
    const waPhone = clean.length >= 10 ? (clean.startsWith('55') ? clean : `55${clean}`) : '';

    const text = msgContract({
      contactName: partnerContact,
      partnerName,
      contractNumber,
      title: contractTitle,
      endClientName,
      monthlyAmount,
      contractToken: shareToken,
      companyName,
      baseUrl: shareBaseUrl,
      format,
    });
    const url = waPhone
      ? `https://wa.me/${waPhone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
  }

  function handleCopyLink() {
    navigator.clipboard.writeText(contractDocumentUrl(shareToken, shareBaseUrl, format));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function switchMode(next: DocumentRenderMode) {
    if (next === 'oficial' && !canIssueOfficial) {
      alert(
        `Não é possível emitir em Modo Oficial: existem ${unresolvedCriticals} pendência(s) CRÍTICA(S) na Auditoria Contratual. Resolva ou registre exceção formal na aba Auditoria.`
      );
      return;
    }
    router.push(`/contratos/documento?id=${contractId}&mode=${next}&format=${format}`);
  }

  return (
    <div className="print:hidden max-w-[210mm] mx-auto mb-5 space-y-2.5">
      <div className="bg-white border border-slate-200 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xs">
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href="/contratos"
            className="text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            ← Voltar
          </a>
          <a
            href={`/contratos?id=${contractId}&tab=dados`}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 hover:bg-amber-100 text-xs font-bold"
          >
            <Pencil className="w-3 h-3" /> Editar Cláusulas &amp; Dados
          </a>
          <span className="text-slate-300">|</span>

          {/* Seletor de Formato: Resumo (2 págs) vs Contrato Completo */}
          <div className="inline-flex items-center rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => switchFormat('resumo')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md transition ${
                format === 'resumo'
                  ? 'bg-[#0B2545] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Versão amigável de 2 páginas (ideal para enviar primeiro ao cliente)"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Resumo (2 págs)
            </button>
            <button
              type="button"
              onClick={() => switchFormat('completo')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md transition ${
                format === 'completo'
                  ? 'bg-[#0B2545] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
              title="Instrumento jurídico completo com todas as cláusulas e Anexo I"
            >
              <FileText className="w-3.5 h-3.5" />
              Completo
            </button>
          </div>

          {/* Seletor de Modo: Revisão vs Oficial */}
          <div className="inline-flex items-center rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-[11px] font-semibold">
            <button
              type="button"
              onClick={() => switchMode('revisao')}
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md transition ${
                mode === 'revisao'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Eye className="w-3.5 h-3.5" />
              Revisão
            </button>
            <button
              type="button"
              onClick={() => switchMode('oficial')}
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md transition ${
                mode === 'oficial'
                  ? 'bg-emerald-700 text-white'
                  : canIssueOfficial
                  ? 'text-slate-600 hover:text-slate-900'
                  : 'text-slate-400 cursor-not-allowed'
              }`}
              title={
                canIssueOfficial
                  ? 'Documento oficial limpo para assinatura'
                  : `Bloqueado: ${unresolvedCriticals} pendência(s) crítica(s) na auditoria`
              }
            >
              <FileCheck2 className="w-3.5 h-3.5" />
              Oficial
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canIssueOfficial ? (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              <ShieldCheck className="w-3.5 h-3.5" /> Score {score}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200">
              <ShieldAlert className="w-3.5 h-3.5" /> {unresolvedCriticals} Crítico(s)
            </span>
          )}

          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copiado!' : 'Link'}
          </button>

          <button
            type="button"
            onClick={handleWhatsApp}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
          >
            <MessageSquare className="w-3.5 h-3.5" />
            WhatsApp
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
          >
            <Printer className="w-3.5 h-3.5" />
            {format === 'resumo' ? 'PDF Resumo' : mode === 'oficial' ? 'PDF Oficial' : 'PDF Completo'}
          </button>
        </div>
      </div>

      {!canIssueOfficial && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-2 text-[11px] text-amber-900">
          <strong>Nota interna (não sai no PDF):</strong> o <strong>Modo Oficial</strong> será liberado automaticamente assim que você resolver os {unresolvedCriticals} apontamento(s) crítico(s) na aba Auditoria. Ao imprimir no Chrome/Edge, desmarque &ldquo;Cabeçalhos e rodapés&rdquo; do navegador para exibir apenas o rodapé institucional oficial.
        </div>
      )}
    </div>
  );
}
