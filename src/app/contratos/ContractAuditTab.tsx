'use client';

import React, { useMemo, useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  Info,
  Sparkles,
  Lock,
  CheckCircle2,
  FileCheck2,
} from 'lucide-react';
import type { ServiceContract, ValidationSeverity } from '@/lib/service-contracts-types';
import { auditServiceContract } from '@/lib/contracts-validator';

interface Props {
  contract: ServiceContract;
  canEdit: boolean;
  saving: boolean;
  onApplyLibrary: () => void;
  onApproveException: (issueId: string, justification: string) => void;
  onLockStatus: (targetStatus: 'aprovado_assinatura' | 'assinado') => void;
}

const SEV_STYLE: Record<ValidationSeverity, { label: string; cls: string; border: string; icon: any }> = {
  CRITICO: {
    label: 'CRÍTICO',
    cls: 'bg-rose-100 text-rose-800 border-rose-300',
    border: 'border-l-rose-600',
    icon: ShieldAlert,
  },
  ALTO: {
    label: 'ALTO',
    cls: 'bg-amber-100 text-amber-800 border-amber-300',
    border: 'border-l-amber-500',
    icon: AlertTriangle,
  },
  ATENCAO: {
    label: 'ATENÇÃO',
    cls: 'bg-sky-100 text-sky-800 border-sky-300',
    border: 'border-l-sky-500',
    icon: Info,
  },
  INFORMATIVO: {
    label: 'INFORMATIVO',
    cls: 'bg-slate-100 text-slate-700 border-slate-300',
    border: 'border-l-slate-400',
    icon: Info,
  },
};

export function ContractAuditTab({
  contract,
  canEdit,
  saving,
  onApplyLibrary,
  onApproveException,
  onLockStatus,
}: Props) {
  const audit = useMemo(() => auditServiceContract(contract), [contract]);
  const [sevFilter, setSevFilter] = useState<string>('todos');
  const [exceptionTarget, setExceptionTarget] = useState<string | null>(null);
  const [justification, setJustification] = useState('');

  const filteredIssues = audit.issues.filter((iss) =>
    sevFilter === 'todos' ? true : iss.severity === sevFilter
  );

  const isLocked = Boolean(contract.is_locked || contract.status === 'assinado');

  return (
    <div className="p-4 sm:p-5 space-y-5">
      {/* Banner de Score e Situação de Aprovação */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div
          className={`lg:col-span-2 rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            audit.canReleaseForSignature
              ? 'bg-emerald-50/70 border-emerald-200'
              : 'bg-rose-50/60 border-rose-200'
          }`}
        >
          <div className="flex items-start gap-3">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 font-bold text-base ${
                audit.canReleaseForSignature
                  ? 'bg-emerald-600 text-white'
                  : 'bg-rose-600 text-white'
              }`}
            >
              {audit.score}
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-slate-900">
                  {isLocked
                    ? `Contrato Assinado e Imutável (v${contract.version || 1})`
                    : audit.canReleaseForSignature
                    ? 'Apto para Liberação / Assinatura'
                    : `Bloqueado para Assinatura (${audit.unresolvedCriticals} Crítico${audit.unresolvedCriticals > 1 ? 's' : ''})`}
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                  Score {audit.score}/100 · v{contract.version || 1}
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                {isLocked
                  ? `Travado por ${contract.signed_by || 'Administrador'} em ${contract.signed_at ? new Date(contract.signed_at).toLocaleDateString('pt-BR') : '—'}. Alterações contratuais bloqueadas.`
                  : audit.canReleaseForSignature
                  ? 'Todos os pontos críticos de proteção financeira, comercial e jurídica foram atendidos ou formalmente justificados.'
                  : 'Resolva os apontamentos CRÍTICOS abaixo ou registre uma exceção formal justificada antes de liberar o documento.'}
              </p>
            </div>
          </div>

          {canEdit && !isLocked && (
            <div className="flex flex-wrap gap-2 shrink-0">
              <button
                disabled={saving}
                onClick={onApplyLibrary}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                title="Aplica todas as cláusulas recomendadas da Biblioteca Central criando nova versão"
              >
                <Sparkles className="w-3.5 h-3.5" />
                Aplicar Biblioteca Central
              </button>
              <button
                disabled={saving || !audit.canReleaseForSignature}
                onClick={() => onLockStatus('aprovado_assinatura')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-40"
              >
                <FileCheck2 className="w-3.5 h-3.5" />
                Liberar Assinatura
              </button>
              <button
                disabled={saving || !audit.canReleaseForSignature}
                onClick={() => onLockStatus('assinado')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-40"
              >
                <Lock className="w-3.5 h-3.5" />
                Travar Assinado
              </button>
            </div>
          )}
        </div>

        {/* Contadores por Severidade */}
        <div className="grid grid-cols-2 gap-2">
          {(['CRITICO', 'ALTO', 'ATENCAO', 'INFORMATIVO'] as ValidationSeverity[]).map((sev) => {
            const st = SEV_STYLE[sev];
            const active = sevFilter === sev;
            return (
              <button
                key={sev}
                onClick={() => setSevFilter(active ? 'todos' : sev)}
                className={`rounded-xl border p-2.5 text-left transition ${
                  active ? 'ring-2 ring-slate-900 bg-white' : 'bg-slate-50/70 border-slate-200 hover:bg-white'
                }`}
              >
                <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded border ${st.cls}`}>
                  {st.label}
                </span>
                <p className="text-lg font-bold text-slate-900 mt-1">{audit.counts[sev]}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Lista de Apontamentos da Auditoria */}
      {filteredIssues.length === 0 ? (
        <div className="border border-emerald-200 bg-emerald-50/50 rounded-xl p-8 text-center space-y-2">
          <ShieldCheck className="w-8 h-8 text-emerald-600 mx-auto" />
          <p className="text-sm font-bold text-emerald-900">Nenhum apontamento encontrado neste filtro!</p>
          <p className="text-xs text-emerald-700">O contrato atende às políticas permanentes de proteção empresarial.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredIssues.map((iss) => {
            const st = SEV_STYLE[iss.severity];
            const Icon = st.icon;
            const existingEx = (contract.validation_exceptions || []).find((e) => e.issue_id === iss.id);
            const isOpeningEx = exceptionTarget === iss.id;

            return (
              <div
                key={iss.id}
                className={`border border-slate-200 border-l-4 ${st.border} rounded-xl p-4 bg-white space-y-2`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded border ${st.cls}`}>
                        <Icon className="w-3 h-3" />
                        {st.label}
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                        {iss.category}
                      </span>
                      {existingEx && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                          <CheckCircle2 className="w-3 h-3" /> Exceção justificada
                        </span>
                      )}
                    </div>
                    <h4 className="text-xs font-bold text-slate-900">{iss.title}</h4>
                    <p className="text-xs text-slate-600">
                      <strong>Por que importa:</strong> {iss.reason}
                    </p>
                    <p className="text-xs text-indigo-800 bg-indigo-50/60 border border-indigo-100 rounded-lg px-2.5 py-1.5">
                      <strong>Correção sugerida:</strong> {iss.suggestion}
                    </p>
                    {existingEx && (
                      <p className="text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
                        <strong>Exceção registrada por {existingEx.approved_by}:</strong> {existingEx.justification}
                      </p>
                    )}
                  </div>

                  {canEdit && !isLocked && (iss.severity === 'CRITICO' || iss.severity === 'ALTO') && (
                    <button
                      onClick={() => {
                        setExceptionTarget(isOpeningEx ? null : iss.id);
                        setJustification(existingEx?.justification || '');
                      }}
                      className="text-[11px] font-semibold px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 shrink-0"
                    >
                      {existingEx ? 'Editar Exceção' : 'Justificar Exceção'}
                    </button>
                  )}
                </div>

                {isOpeningEx && (
                  <div className="pt-2 flex flex-col sm:flex-row gap-2">
                    <input
                      value={justification}
                      onChange={(e) => setJustification(e.target.value)}
                      placeholder="Justificativa formal para aprovar esta exceção (fica gravada na auditoria)..."
                      className="flex-1 text-xs border border-slate-300 rounded-lg px-3 py-1.5"
                    />
                    <button
                      disabled={saving || justification.trim().length < 5}
                      onClick={() => {
                        onApproveException(iss.id, justification);
                        setExceptionTarget(null);
                        setJustification('');
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-40"
                    >
                      Registrar Exceção
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
