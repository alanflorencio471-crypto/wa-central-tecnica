'use client';

import { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  FileJson,
  Plus,
  Printer,
  Sparkles,
  Users,
} from 'lucide-react';
import {
  computeLearningInsights,
  FORMAT_META,
  PARENT_TAG_META,
  CHILD_FEELING_META,
  getDefaultSkills,
  LEVEL_LABELS,
  TREND_META,
  type SkillTrend,
  type MilestoneKind,
} from '@/lib/learning-trails';

export function TrilhasManager({
  initialTrails,
  customers,
  segment,
}: {
  initialTrails: any[];
  customers: Array<{ id: string; name: string; phone?: string }>;
  segment?: string;
}) {
  const [trails, setTrails] = useState<any[]>(initialTrails);
  const [customerList, setCustomerList] = useState<any[]>(customers);
  const [selectedId, setSelectedId] = useState<string>(initialTrails[0]?.id || '');
  const [newCustomerId, setNewCustomerId] = useState<string>(customers[0]?.id || '');
  const [creating, setCreating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [showJsonImport, setShowJsonImport] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [savingSkill, setSavingSkill] = useState<string | null>(null);
  const [showMilestoneForm, setShowMilestoneForm] = useState(false);
  const [msTitle, setMsTitle] = useState('');
  const [msNote, setMsNote] = useState('');
  const [msKind, setMsKind] = useState<MilestoneKind>('marco');
  const [msDate, setMsDate] = useState(() => new Date().toISOString().slice(0, 10));

  const selected = useMemo(
    () => trails.find((t) => t.id === selectedId) || trails[0] || null,
    [trails, selectedId]
  );

  const insights = useMemo(() => {
    if (!selected) return null;
    return computeLearningInsights(selected.telemetry || [], selected.check_ins || []);
  }, [selected]);

  async function handleCreateTrail() {
    if (!newCustomerId) return;
    setCreating(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/trilhas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId: newCustomerId }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao ativar trilha.');
      setTrails((prev) => {
        const exists = prev.some((t) => t.id === json.trail.id);
        return exists ? prev : [json.trail, ...prev];
      });
      setSelectedId(json.trail.id);
      setFeedback(`Trilha ativada para ${json.trail.child_name} com os 4 formatos iniciais!`);
    } catch (e: any) {
      setFeedback(e?.message || 'Erro ao ativar trilha.');
    } finally {
      setCreating(false);
    }
  }

  async function handleImportJson() {
    if (!selected || !jsonInput.trim()) return;
    setFeedback(null);
    try {
      const parsed = JSON.parse(jsonInput);
      const res = await fetch('/api/trilhas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add_mission', trailId: selected.id, mission: parsed }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao importar JSON.');
      setTrails((prev) => prev.map((t) => (t.id === json.trail.id ? json.trail : t)));
      setJsonInput('');
      setShowJsonImport(false);
      setFeedback('Nova missão importada com sucesso!');
    } catch (e: any) {
      setFeedback(e?.message || 'JSON inválido. Verifique a estrutura da missão.');
    }
  }

  function familyLink(token: string) {
    if (typeof window === 'undefined') return `/trilha?token=${token}`;
    return `${window.location.origin}/trilha?token=${token}`;
  }

  async function handleUpdateSkill(
    customerId: string,
    skillKey: string,
    label: string,
    level: number,
    trend: SkillTrend
  ) {
    setSavingSkill(skillKey);
    try {
      const res = await fetch('/api/trilhas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'update_skill_level',
          customerId,
          skillKey,
          label,
          level,
          trend,
        }),
      });
      const json = await res.json();
      if (res.ok && json.longitudinal) {
        setCustomerList((prev) =>
          prev.map((c) =>
            c.id === customerId
              ? { ...c, metadata: { ...(c.metadata || {}), learning_longitudinal: json.longitudinal } }
              : c
          )
        );
      }
    } finally {
      setSavingSkill(null);
    }
  }

  async function handleAddMilestone(customerId: string) {
    if (!msTitle.trim()) return;
    const res = await fetch('/api/trilhas', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'add_milestone',
        customerId,
        title: msTitle.trim(),
        note: msNote.trim(),
        kind: msKind,
        date: msDate,
      }),
    });
    const json = await res.json();
    if (res.ok && json.longitudinal) {
      setCustomerList((prev) =>
        prev.map((c) =>
          c.id === customerId
            ? { ...c, metadata: { ...(c.metadata || {}), learning_longitudinal: json.longitudinal } }
            : c
        )
      );
      setMsTitle('');
      setMsNote('');
      setShowMilestoneForm(false);
      setFeedback('Marco registrado na linha do tempo longitudinal!');
    }
  }

  function copyProfessionalSummary() {
    if (!selected || !insights) return;
    const lines = [
      `RELATÓRIO OBSERVACIONAL — ${selected.child_name}`,
      `(Não substitui avaliação clínica/diagnóstico)`,
      '',
      'PRÓXIMOS PASSOS:',
      ...insights.nextSteps.map((s) => `- ${s}`),
      '',
      'DESEMPENHO POR FORMATO:',
      ...insights.byFormat.map(
        (b) =>
          `- ${FORMAT_META[b.format].label}: Inicial ${b.initialAcc ?? '—'}% | D+1 ${b.reviewAcc ?? '—'}% | 1ª ação ${b.avgFirstSec}s | <1,5s: ${b.fastGuesses} | Dicas: ${b.hints}`
      ),
    ];
    navigator.clipboard?.writeText(lines.join('\n')).catch(() => {});
    setCopiedSummary(true);
    setTimeout(() => setCopiedSummary(false), 2500);
  }

  return (
    <div className="space-y-4 text-xs">
      {/* Barra superior: ativar trilha para um aluno/paciente */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Users className="w-4 h-4 text-slate-500" />
          <select
            value={newCustomerId}
            onChange={(e) => setNewCustomerId(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white min-w-[200px]"
          >
            {customers.length === 0 ? (
              <option value="">Cadastre um aluno/paciente primeiro</option>
            ) : (
              customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))
            )}
          </select>
          <button
            type="button"
            disabled={creating || !newCustomerId}
            onClick={handleCreateTrail}
            className="h-9 px-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            {creating ? 'Ativando...' : 'Ativar Trilha (4 formatos)'}
          </button>
        </div>
        <span className="text-[11px] text-slate-500">
          {segment === 'saude_estetica'
            ? 'Sigilo clínico ativo: visível apenas ao profissional responsável.'
            : 'Ponte escola ↔ casa com Revisão D+1 automática.'}
        </span>
      </div>

      {feedback && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl px-4 py-2.5 font-medium">
          {feedback}
        </div>
      )}

      {trails.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-slate-500">
          Nenhuma trilha ativa ainda. Selecione um aluno/paciente acima e clique em <strong>Ativar Trilha</strong>.
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-4">
          {/* Lista de crianças/alunos com trilha */}
          <div className="bg-white border border-slate-200 rounded-2xl p-3 space-y-1.5">
            <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              Trilhas Ativas ({trails.length})
            </p>
            {trails.map((t) => {
              const pendingRev = (t.reviews || []).filter((r: any) => !r.completedAt).length;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full text-left p-3 rounded-xl border transition ${
                    selected?.id === t.id
                      ? 'border-slate-900 bg-slate-50'
                      : 'border-slate-100 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-slate-900 truncate">{t.child_name}</strong>
                    {pendingRev > 0 && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-900">
                        {pendingRev} D+1
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {(t.badges || []).length} figurinhas · {(t.check_ins || []).length} sessões
                  </p>
                </button>
              );
            })}
          </div>

          {/* Detalhe + Relatório Observacional */}
          {selected && insights && (
            <div className="space-y-4">
              {/* Cabeçalho + Link da Família */}
              <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-slate-900">{selected.child_name}</h2>
                  <p className="text-[11px] text-slate-500">
                    Link da família (1 foco por tela, sem login, com pós-sessão privado dos pais)
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(familyLink(selected.share_token)).catch(() => {});
                      setCopiedId(selected.id);
                      setTimeout(() => setCopiedId(null), 2000);
                    }}
                    className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 font-semibold inline-flex items-center gap-1.5"
                  >
                    {copiedId === selected.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedId === selected.id ? 'Link copiado!' : 'Copiar Link da Família'}
                  </button>
                  <a
                    href={`/trilha?token=${selected.share_token}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-9 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold inline-flex items-center gap-1.5"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> Abrir como Criança/Pais
                  </a>
                  <button
                    type="button"
                    onClick={() => setShowJsonImport((v) => !v)}
                    className="h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 font-semibold inline-flex items-center gap-1.5"
                  >
                    <FileJson className="w-3.5 h-3.5" /> Importar Missão (JSON)
                  </button>
                </div>
              </div>

              {(() => {
                const cust: any = customerList.find((c: any) => c.id === selected.customer_id);
                const prof = cust?.metadata?.learning_profile;
                const savedLong = cust?.metadata?.learning_longitudinal;
                const skills: any[] =
                  Array.isArray(savedLong?.skills) && savedLong.skills.length > 0
                    ? savedLong.skills
                    : getDefaultSkills();
                const milestones: any[] = Array.isArray(savedLong?.milestones) ? savedLong.milestones : [];

                return (
                  <>
                    {prof && (
                      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-bold text-slate-900">
                            Perfil Pedagógico &amp; Formas de Contorno
                          </h3>
                          {prof.summary && (
                            <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                              {prof.summary}
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                          {Array.isArray(prof.strengths) && prof.strengths.length > 0 && (
                            <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
                              <p className="font-bold text-emerald-900">Superpoderes (Forças)</p>
                              <ul className="list-disc pl-4 space-y-1 text-emerald-950">
                                {prof.strengths.map((s: string, i: number) => <li key={i}>{s}</li>)}
                              </ul>
                            </div>
                          )}
                          {Array.isArray(prof.focus_areas) && prof.focus_areas.length > 0 && (
                            <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200 space-y-1.5">
                              <p className="font-bold text-amber-900">Alvos de Apoio</p>
                              <ul className="list-disc pl-4 space-y-1 text-amber-950">
                                {prof.focus_areas.map((f: string, i: number) => <li key={i}>{f}</li>)}
                              </ul>
                            </div>
                          )}
                          {Array.isArray(prof.accommodations) && prof.accommodations.length > 0 && (
                            <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200 space-y-1.5">
                              <p className="font-bold text-sky-900">Formas de Contorno (Casa &amp; Escola)</p>
                              <ul className="list-disc pl-4 space-y-1 text-sky-950">
                                {prof.accommodations.map((a: string, i: number) => <li key={i}>{a}</li>)}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    )}

                    {/* ACOMPANHAMENTO LONGITUDINAL (1 A 3+ ANOS): NÍVEIS N1-N5 + MARCOS */}
                    {cust && (
                      <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <h3 className="font-bold text-slate-900">
                              Acompanhamento Longitudinal (Níveis N1–N5 &amp; Evolução)
                            </h3>
                            <p className="text-[11px] text-slate-500">
                              Suba ou revise níveis por habilidade e catalogue evoluções, involuções e marcos ao longo dos anos.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setShowMilestoneForm((v) => !v)}
                            className="h-8 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold inline-flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> Registrar Marco / Devolutiva
                          </button>
                        </div>

                        {showMilestoneForm && (
                          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <input
                                type="date"
                                value={msDate}
                                onChange={(e) => setMsDate(e.target.value)}
                                className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs"
                              />
                              <select
                                value={msKind}
                                onChange={(e) => setMsKind(e.target.value as MilestoneKind)}
                                className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs"
                              >
                                <option value="marco">📌 Marco Pedagógico / Rotina</option>
                                <option value="laudo_devolutiva">📄 Laudo / Devolutiva aos Pais</option>
                                <option value="subiu_nivel">🟢 Salto de Evolução</option>
                                <option value="alerta_involucao">🔴 Alerta de Involução / Regressão</option>
                              </select>
                              <input
                                type="text"
                                placeholder="Título (ex.: Início 3º EF, Reunião escola...)"
                                value={msTitle}
                                onChange={(e) => setMsTitle(e.target.value)}
                                className="h-9 px-2.5 rounded-lg border border-slate-200 bg-white text-xs"
                              />
                            </div>
                            <textarea
                              rows={2}
                              placeholder="Observação clínica/pedagógica (o que mudou, estratégias que funcionaram...)"
                              value={msNote}
                              onChange={(e) => setMsNote(e.target.value)}
                              className="w-full p-2.5 rounded-lg border border-slate-200 bg-white text-xs"
                            />
                            <div className="flex justify-end gap-2">
                              <button
                                type="button"
                                onClick={() => setShowMilestoneForm(false)}
                                className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-slate-700 font-semibold"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                onClick={() => handleAddMilestone(cust.id)}
                                className="h-8 px-4 rounded-lg bg-slate-900 text-white font-semibold"
                              >
                                Salvar na Linha do Tempo
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Matriz de Habilidades N1-N5 */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                          {skills.map((sk) => {
                            const lvl = (Math.min(5, Math.max(1, Number(sk.level) || 1)) as 1 | 2 | 3 | 4 | 5);
                            const trend = (sk.trend || 'estavel') as SkillTrend;
                            const isBusy = savingSkill === sk.skillKey;
                            return (
                              <div
                                key={sk.skillKey}
                                className="p-3 rounded-xl border border-slate-200 bg-slate-50/50 flex flex-col gap-2"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <strong className="text-slate-900">{sk.label}</strong>
                                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${TREND_META[trend].badge}`}>
                                    {TREND_META[trend].label}
                                  </span>
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="inline-flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      disabled={isBusy || lvl <= 1}
                                      onClick={() => handleUpdateSkill(cust.id, sk.skillKey, sk.label, lvl - 1, 'involucao')}
                                      className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 font-bold disabled:opacity-40"
                                      title="Descer / revisar nível"
                                    >
                                      −
                                    </button>
                                    <span className="px-2.5 py-1 rounded-lg bg-slate-900 text-white font-bold text-[11px]">
                                      {LEVEL_LABELS[lvl]}
                                    </span>
                                    <button
                                      type="button"
                                      disabled={isBusy || lvl >= 5}
                                      onClick={() => handleUpdateSkill(cust.id, sk.skillKey, sk.label, lvl + 1, 'evolucao')}
                                      className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 font-bold disabled:opacity-40"
                                      title="Subir nível"
                                    >
                                      +
                                    </button>
                                  </div>
                                  <select
                                    disabled={isBusy}
                                    value={trend}
                                    onChange={(e) =>
                                      handleUpdateSkill(cust.id, sk.skillKey, sk.label, lvl, e.target.value as SkillTrend)
                                    }
                                    className="h-7 px-2 rounded-lg border border-slate-200 bg-white text-[11px] font-medium"
                                  >
                                    <option value="evolucao">🟢 Evolução</option>
                                    <option value="estavel">🟡 Estável</option>
                                    <option value="involucao">🔴 Involução</option>
                                  </select>
                                </div>
                              </div>
                            );
                          })}
                        </div>

                        {/* Linha do Tempo de Marcos (1 a 3+ anos) */}
                        <div className="space-y-2 pt-1 border-t border-slate-100">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Linha do Tempo ({milestones.length} {milestones.length === 1 ? 'registro' : 'registros'})
                          </p>
                          {milestones.length === 0 ? (
                            <p className="text-slate-500 text-[11px]">
                              Suba/revise um nível acima ou clique em <strong>Registrar Marco / Devolutiva</strong> para iniciar o histórico longitudinal.
                            </p>
                          ) : (
                            <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                              {milestones.map((m) => (
                                <div key={m.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-3">
                                  <div className="space-y-0.5">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                                        {m.cycle}
                                      </span>
                                      <strong className="text-slate-900">{m.title}</strong>
                                    </div>
                                    {m.note && <p className="text-[11px] text-slate-600">{m.note}</p>}
                                  </div>
                                  <span className="text-[10px] text-slate-400 shrink-0">{m.date}</span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}

              {showJsonImport && (
                <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2">
                  <p className="font-bold text-slate-800">Cole o JSON de uma missão gerada por IA:</p>
                  <textarea
                    rows={4}
                    value={jsonInput}
                    onChange={(e) => setJsonInput(e.target.value)}
                    placeholder='{"title":"...","subject":"Matemática","format":"visual","steps":[...]}'
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-mono text-[11px]"
                  />
                  <button
                    type="button"
                    onClick={handleImportJson}
                    className="h-9 px-4 rounded-xl bg-slate-900 text-white font-semibold"
                  >
                    Validar e adicionar à trilha
                  </button>
                </div>
              )}

              {/* Mapa de Aprendizagem & Próximos Passos */}
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-emerald-600" />
                      Mapa de Aprendizagem & Próximos Passos
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      Relatório observacional para pais e profissionais — não substitui avaliação clínica ou diagnóstico.
                    </p>
                  </div>
                  <div className="flex gap-2 no-print">
                    <button
                      type="button"
                      onClick={copyProfessionalSummary}
                      className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 font-semibold inline-flex items-center gap-1"
                    >
                      {copiedSummary ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      {copiedSummary ? 'Copiado!' : 'Copiar resumo'}
                    </button>
                    <button
                      type="button"
                      onClick={() => window.print()}
                      className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 font-semibold inline-flex items-center gap-1"
                    >
                      <Printer className="w-3.5 h-3.5" /> Imprimir / PDF
                    </button>
                  </div>
                </div>

                <ul className="space-y-1.5">
                  {insights.nextSteps.map((step, i) => (
                    <li key={i} className="bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-slate-700">
                      • {step}
                    </li>
                  ))}
                </ul>

                {/* Tabela comparativa dos 4 formatos */}
                <div className="overflow-x-auto pt-2">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-[10px] uppercase text-slate-500">
                        <th className="py-2 pr-3">Formato</th>
                        <th className="py-2 px-2">Inicial</th>
                        <th className="py-2 px-2">D+1</th>
                        <th className="py-2 px-2">1ª ação</th>
                        <th className="py-2 px-2">&lt;1,5s</th>
                        <th className="py-2 px-2">Dicas</th>
                        <th className="py-2 pl-2">Sensação</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {insights.byFormat.map((row) => (
                        <tr key={row.format}>
                          <td className="py-2 pr-3 font-semibold text-slate-900">
                            {FORMAT_META[row.format].emoji} {FORMAT_META[row.format].label}
                          </td>
                          <td className="py-2 px-2">{row.initialAcc !== null ? `${row.initialAcc}%` : '—'}</td>
                          <td className="py-2 px-2">{row.reviewAcc !== null ? `${row.reviewAcc}%` : '—'}</td>
                          <td className="py-2 px-2">{row.avgFirstSec}s</td>
                          <td className="py-2 px-2">{row.fastGuesses}</td>
                          <td className="py-2 px-2">{row.hints}</td>
                          <td className="py-2 pl-2">
                            {row.lastFeeling
                              ? `${CHILD_FEELING_META[row.lastFeeling].emoji} ${CHILD_FEELING_META[row.lastFeeling].label}`
                              : '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Registros privados pós-sessão dos pais */}
              {(selected.check_ins || []).length > 0 && (
                <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Registros Privados dos Pais (Pós-Sessão)
                  </h3>
                  <div className="divide-y divide-slate-100">
                    {[...(selected.check_ins || [])].reverse().slice(0, 6).map((ci: any) => (
                      <div key={ci.id} className="py-2 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <strong className="text-slate-900">{ci.missionTitle}</strong>
                          <span className="text-[10px] text-slate-400">
                            {ci.timeOfDay ? `${ci.timeOfDay} · ` : ''}
                            {new Date(ci.timestamp).toLocaleDateString('pt-BR')}
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {(ci.parentTags || []).map((tag: keyof typeof PARENT_TAG_META) => (
                            <span key={tag} className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${PARENT_TAG_META[tag]?.activeClass || ''}`}>
                              {PARENT_TAG_META[tag]?.emoji} {PARENT_TAG_META[tag]?.label}
                            </span>
                          ))}
                        </div>
                        {ci.parentNote && <p className="text-slate-600">{ci.parentNote}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
