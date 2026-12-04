'use client';

import React, { useState } from 'react';
import { History, Clock, GitCompare, ShieldCheck } from 'lucide-react';
import type { ServiceContract } from '@/lib/service-contracts-types';

export function ContractHistoryTab({ contract }: { contract: ServiceContract }) {
  const versions = contract.versions || [];
  const auditTrail = contract.audit_trail || [];
  const [compareVersion, setCompareVersion] = useState<number | null>(
    versions[0]?.version ?? null
  );

  const selectedSnap = versions.find((v) => v.version === compareVersion) || null;

  return (
    <div className="p-4 sm:p-5 space-y-6 text-xs">
      {/* Comparação de Versões */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="border border-slate-200 rounded-xl p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
              <History className="w-4 h-4 text-indigo-600" />
              Versões Preservadas ({versions.length + 1})
            </h3>
            <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-900 text-white">
              Atual: v{contract.version || 1}
            </span>
          </div>

          <div className="space-y-2">
            <div className="border border-emerald-200 bg-emerald-50/50 rounded-lg p-3">
              <div className="flex justify-between font-bold text-slate-900">
                <span>Versão Atual — v{contract.version || 1} ({contract.status})</span>
                <span>R$ {Number(contract.monthly_amount).toLocaleString('pt-BR')}</span>
              </div>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Template v{contract.template_version || '2.0.0'} · {contract.scope_items.length} pontos ·{' '}
                {(contract.clauses || []).filter((c) => c.enabled !== false).length} cláusulas ativas
              </p>
            </div>

            {versions.length === 0 ? (
              <p className="text-[11px] text-slate-400 py-2">
                Nenhum snapshot anterior ainda. Ao salvar uma nova versão ou aplicar a Biblioteca Central, a versão anterior fica preservada aqui automaticamente.
              </p>
            ) : (
              versions.map((v, i) => (
                <button
                  key={`${v.version}-${i}`}
                  onClick={() => setCompareVersion(v.version)}
                  className={`w-full text-left border rounded-lg p-3 transition ${
                    compareVersion === v.version
                      ? 'border-indigo-500 bg-indigo-50/50'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <div className="flex justify-between font-bold text-slate-800">
                    <span>v{v.version} · {v.status}</span>
                    <span>R$ {Number(v.monthly_amount).toLocaleString('pt-BR')}</span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-0.5">{v.summary}</p>
                  <p className="text-[10px] text-slate-400 mt-1">
                    Salva por {v.saved_by} em {new Date(v.saved_at).toLocaleString('pt-BR')} · {v.clauses_count} cláusulas · {v.scope_count} pontos
                  </p>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Painel de Comparação Rápida (Atual vs Snapshot) */}
        <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/40">
          <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
            <GitCompare className="w-4 h-4 text-slate-600" />
            Comparação Rápida (v{contract.version || 1} vs {selectedSnap ? `v${selectedSnap.version}` : '—'})
          </h3>

          {!selectedSnap ? (
            <p className="text-[11px] text-slate-400">
              Selecione uma versão anterior à esquerda para comparar valores, quantidade de cláusulas e escopo.
            </p>
          ) : (
            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-2 text-[11px] font-semibold text-slate-500 border-b border-slate-200 pb-1.5">
                <span>Indicador</span>
                <span>v{selectedSnap.version} (Anterior)</span>
                <span>v{contract.version || 1} (Atual)</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <span className="text-slate-600">Valor Mensal</span>
                <span className="font-mono">R$ {Number(selectedSnap.monthly_amount).toLocaleString('pt-BR')}</span>
                <span className="font-mono font-bold text-slate-900">
                  R$ {Number(contract.monthly_amount).toLocaleString('pt-BR')}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <span className="text-slate-600">Cláusulas Ativas</span>
                <span className="font-mono">{selectedSnap.clauses_count}</span>
                <span className="font-mono font-bold text-slate-900">
                  {(contract.clauses || []).filter((c) => c.enabled !== false).length}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <span className="text-slate-600">Pontos no Escopo</span>
                <span className="font-mono">{selectedSnap.scope_count}</span>
                <span className="font-mono font-bold text-slate-900">{contract.scope_items.length}</span>
              </div>
              <div className="pt-2 border-t border-slate-200">
                <p className="text-[11px] font-semibold text-slate-700 mb-1">Cláusulas da v{selectedSnap.version}:</p>
                <ul className="space-y-1 max-h-40 overflow-y-auto text-[11px] text-slate-600">
                  {(selectedSnap.clauses || []).map((c) => (
                    <li key={c.id} className="truncate">• {c.title}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Log Cronológico de Auditoria */}
      <div className="border border-slate-200 rounded-xl p-4 space-y-3">
        <h3 className="font-bold text-slate-900 flex items-center gap-1.5">
          <Clock className="w-4 h-4 text-slate-600" />
          Trilha de Auditoria (Alterações Registradas)
        </h3>
        {auditTrail.length === 0 ? (
          <p className="text-[11px] text-slate-400">Nenhuma alteração registrada ainda.</p>
        ) : (
          <div className="divide-y divide-slate-100 max-h-64 overflow-y-auto">
            {auditTrail.map((entry) => (
              <div key={entry.id} className="py-2 flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <div>
                  <span className="font-semibold text-slate-800">{entry.user_name}</span>{' '}
                  <span className="text-slate-600">— {entry.description}</span>
                </div>
                <span className="text-[10px] font-mono text-slate-400 shrink-0">
                  {new Date(entry.timestamp).toLocaleString('pt-BR')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex items-center gap-2 text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
        <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
        Contratos marcados como <strong>Assinado</strong> tornam-se automaticamente imutáveis no backend para preservar o documento original.
      </div>
    </div>
  );
}
