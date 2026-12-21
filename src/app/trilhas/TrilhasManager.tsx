'use client';

import { useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  Copy,
  ExternalLink,
  FileJson,
  FileText,
  Home,
  Layers,
  MessageSquare,
  Play,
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
  type LearningFormat,
  type SkillTrend,
  type MilestoneKind,
} from '@/lib/learning-trails';
import {
  GRADE_CURRICULUM_POOL,
  TRAIL_PROFILES_POOL,
  type SchoolGradeKey,
} from '@/lib/learning-trails-pool';
import {
  NEURO_AGE_BANDS,
  NEURO_EXECUTIVE_MISSIONS,
  NEURO_FOCUS_PROFILES,
  type NeuroAgeBand,
  type NeuroFocusProfile,
} from '@/lib/neuro-missions';

export function TrilhasManager({
  initialTrails,
  customers,
  segment,
  initialCustomerId,
}: {
  initialTrails: any[];
  customers: Array<{ id: string; name: string; phone?: string; metadata?: any }>;
  segment?: string;
  initialCustomerId?: string;
}) {
  const initialMatchingTrail = initialCustomerId
    ? initialTrails.find((t) => t.customer_id === initialCustomerId)
    : null;

  const [trails, setTrails] = useState<any[]>(initialTrails);
  const [customerList, setCustomerList] = useState<any[]>(customers);
  const [selectedId, setSelectedId] = useState<string>(
    initialMatchingTrail?.id || initialTrails[0]?.id || ''
  );
  const [newCustomerId, setNewCustomerId] = useState<string>(
    initialCustomerId || customers[0]?.id || ''
  );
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

  // Pilar 1: Repositório 1º ao 5º Ano + 5 Perfis
  const [showPoolPanel, setShowPoolPanel] = useState(false);
  const [repoTab, setRepoTab] = useState<SchoolGradeKey | 'perfis'>('2_ano');
  const [applyingPoolKey, setApplyingPoolKey] = useState<string | null>(null);
  const [copiedHomeworkId, setCopiedHomeworkId] = useState<string | null>(null);
  const [mainTab, setMainTab] = useState<'evolucao' | 'atividades' | 'ficha' | 'catalogo'>('evolucao');
  const [catType, setCatType] = useState<'todos' | 'neuro' | 'escolar' | 'perfis'>('todos');
  const [catSeries, setCatSeries] = useState<string>('todas');
  const [catComplexity, setCatComplexity] = useState<'todas' | 'iniciante' | 'intermediario' | 'avancado'>('todas');
  const [catSearch, setCatSearch] = useState('');
  const [addingCatalogId, setAddingCatalogId] = useState<string | null>(null);
  const [neuroAge, setNeuroAge] = useState<NeuroAgeBand>('8-9');

  async function handleAddCatalogMission(mission: any) {
    if (!selected) return;
    setAddingCatalogId(mission.id);
    setFeedback(null);
    try {
      const res = await fetch('/api/trilhas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add_mission', trailId: selected.id, mission }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao adicionar atividade.');
      setTrails((prev) => prev.map((t) => (t.id === json.trail.id ? json.trail : t)));
      setFeedback(`"${mission.title}" adicionada à trilha de ${selected.child_name}!`);
    } catch (e: any) {
      setFeedback(e?.message || 'Erro ao adicionar atividade.');
    } finally {
      setAddingCatalogId(null);
    }
  }
  const [neuroFocus, setNeuroFocus] = useState<NeuroFocusProfile>('geral');
  const [applyingMatrix, setApplyingMatrix] = useState(false);

  async function handleApplyNeuroMatrix() {
    if (!selected) return;
    setApplyingMatrix(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/trilhas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'apply_neuro_matrix',
          trailId: selected.id,
          ageBand: neuroAge,
          focusProfile: neuroFocus,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao aplicar roteiro técnico.');
      setTrails((prev) => prev.map((t) => (t.id === json.trail.id ? json.trail : t)));
      setFeedback(`Roteiro neuropsicopedagógico (${neuroAge} anos) aplicado para ${selected.child_name}!`);
    } catch (e: any) {
      setFeedback(e?.message || 'Erro ao aplicar roteiro técnico.');
    } finally {
      setApplyingMatrix(false);
    }
  }

  // Pilar 2: Construtor Visual de Missão (sem JSON)
  const [showBuilderPanel, setShowBuilderPanel] = useState(false);
  const [bTitle, setBTitle] = useState('');
  const [bSubject, setBSubject] = useState('Português / Interpretação');
  const [bFormat, setBFormat] = useState<LearningFormat>('micropassos');
  const [bContext, setBContext] = useState('');
  const [bHighlight, setBHighlight] = useState('');
  const [bPrompt, setBPrompt] = useState('');
  const [bOpt0, setBOpt0] = useState('');
  const [bOpt1, setBOpt1] = useState('');
  const [bOpt2, setBOpt2] = useState('');
  const [bCorrect, setBCorrect] = useState(0);
  const [bHint, setBHint] = useState('');
  const [bExplanation, setBExplanation] = useState('');
  const [savingBuilder, setSavingBuilder] = useState(false);

  // Pilar 3: Upload / Análise de Laudo ou Relato -> Trilha Automática
  const [showReportPanel, setShowReportPanel] = useState(false);
  const [reportText, setReportText] = useState('');
  const [reportConsent, setReportConsent] = useState(false);
  const [analyzingReport, setAnalyzingReport] = useState(false);
  const [reportProposal, setReportProposal] = useState<any | null>(null);
  const [applyingReport, setApplyingReport] = useState(false);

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

  async function handleApplyPool(profileKey: string) {
    if (!selected) return;
    setApplyingPoolKey(profileKey);
    setFeedback(null);
    try {
      const res = await fetch('/api/trilhas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'apply_pool_profile',
          trailId: selected.id,
          profileKey,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao aplicar perfil do pool.');
      setTrails((prev) => prev.map((t) => (t.id === json.trail.id ? json.trail : t)));
      if (json.profile) {
        setCustomerList((prev) =>
          prev.map((c) =>
            c.id === selected.customer_id
              ? { ...c, metadata: { ...(c.metadata || {}), learning_profile: c.metadata?.learning_profile || json.profile } }
              : c
          )
        );
      }
      setShowPoolPanel(false);
      setFeedback(`Pacote carregado na trilha de ${selected.child_name} (+${json.addedCount} missões)!`);
    } catch (e: any) {
      setFeedback(e?.message || 'Erro ao aplicar pacote.');
    } finally {
      setApplyingPoolKey(null);
    }
  }

  async function handleApplyGradePack(gradeKey: SchoolGradeKey) {
    if (!selected) return;
    setApplyingPoolKey(gradeKey);
    setFeedback(null);
    try {
      const res = await fetch('/api/trilhas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'apply_grade_pack',
          trailId: selected.id,
          gradeKey,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao carregar aulas da série.');
      setTrails((prev) => prev.map((t) => (t.id === json.trail.id ? json.trail : t)));
      setFeedback(`${json.gradeLabel} carregado para ${selected.child_name} (+${json.addedCount} aulas)!`);
    } catch (e: any) {
      setFeedback(e?.message || 'Erro ao carregar série.');
    } finally {
      setApplyingPoolKey(null);
    }
  }

  async function handleAddSingleRepoMission(mission: any) {
    if (!selected) return;
    setApplyingPoolKey(mission.id);
    setFeedback(null);
    try {
      const res = await fetch('/api/trilhas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add_mission', trailId: selected.id, mission }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao adicionar aula.');
      setTrails((prev) => prev.map((t) => (t.id === json.trail.id ? json.trail : t)));
      setFeedback(`Aula "${mission.title}" adicionada na trilha de ${selected.child_name}!`);
    } catch (e: any) {
      setFeedback(e?.message || 'Erro ao adicionar aula.');
    } finally {
      setApplyingPoolKey(null);
    }
  }

  function sendHomeworkToParents(mission?: any) {
    if (!selected) return;
    const cust: any = customerList.find((c: any) => c.id === selected.customer_id);
    const rawPhone = String(cust?.phone || '').replace(/\D/g, '');
    const url = mission
      ? `${familyLink(selected.share_token)}&mission=${encodeURIComponent(mission.id)}`
      : familyLink(selected.share_token);
    const msg = mission
      ? `Olá! Separei o exercício "${mission.title}" (~${mission.estimatedMinutes || 5} min) da trilha de ${selected.child_name} para praticarem em casa com calma:\n${url}`
      : `Olá! Segue o link da trilha de atividades de ${selected.child_name} para praticarem em casa:\n${url}`;

    if (rawPhone.length >= 10) {
      const waPhone = rawPhone.startsWith('55') ? rawPhone : `55${rawPhone}`;
      window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`, '_blank');
    } else {
      navigator.clipboard?.writeText(msg).catch(() => {});
      const cid = mission ? mission.id : 'all';
      setCopiedHomeworkId(cid);
      setTimeout(() => setCopiedHomeworkId(null), 2500);
      setFeedback('Mensagem + link de dever de casa copiados! Cole no WhatsApp dos pais.');
    }
  }

  async function handleSaveVisualMission() {
    if (!selected || !bTitle.trim() || !bPrompt.trim() || !bOpt0.trim() || !bOpt1.trim()) {
      setFeedback('Preencha Título, Pergunta e pelo menos 2 alternativas.');
      return;
    }
    setSavingBuilder(true);
    setFeedback(null);
    try {
      const options = [bOpt0.trim(), bOpt1.trim(), bOpt2.trim()].filter(Boolean);
      const mission = {
        id: `prof-${Date.now()}`,
        title: bTitle.trim(),
        subject: bSubject.trim() || 'Reforço',
        format: bFormat,
        estimatedMinutes: 5,
        badgeIcon: '🌟',
        badgeName: bTitle.trim(),
        description: `Missão criada pela profissional para ${selected.child_name}.`,
        steps: [
          {
            id: `st-${Date.now()}`,
            kind: 'choice',
            contextText: bContext.trim() || undefined,
            highlightWord: bHighlight.trim() || undefined,
            prompt: bPrompt.trim(),
            options,
            correctIndex: Math.min(bCorrect, options.length - 1),
            hint: bHint.trim() || 'Leia devagar a pergunta e tente novamente sem pressa.',
            explanation: bExplanation.trim() || 'Muito bem! Você mandou super bem nessa etapa.',
          },
        ],
      };
      const res = await fetch('/api/trilhas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'add_mission', trailId: selected.id, mission }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao salvar missão.');
      setTrails((prev) => prev.map((t) => (t.id === json.trail.id ? json.trail : t)));
      setBTitle('');
      setBContext('');
      setBHighlight('');
      setBPrompt('');
      setBOpt0('');
      setBOpt1('');
      setBOpt2('');
      setBHint('');
      setBExplanation('');
      setShowBuilderPanel(false);
      setFeedback(`Missão "${mission.title}" adicionada à trilha de ${selected.child_name}!`);
    } catch (e: any) {
      setFeedback(e?.message || 'Erro ao salvar missão.');
    } finally {
      setSavingBuilder(false);
    }
  }

  async function handleAnalyzeReport() {
    if (!reportConsent) {
      setFeedback('Marque a confirmação de autorização da família para analisar o documento.');
      return;
    }
    setAnalyzingReport(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/trilhas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'analyze_report',
          reportText,
          consentConfirmed: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao analisar laudo/relato.');
      setReportProposal(json.proposal);
    } catch (e: any) {
      setFeedback(e?.message || 'Erro ao analisar laudo.');
    } finally {
      setAnalyzingReport(false);
    }
  }

  async function handleApproveReportPlan() {
    if (!selected || !reportProposal) return;
    setApplyingReport(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/trilhas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'apply_report_plan',
          trailId: selected.id,
          customerId: selected.customer_id,
          proposal: reportProposal,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao carregar trilha do laudo.');
      setTrails((prev) => prev.map((t) => (t.id === json.trail.id ? json.trail : t)));
      setCustomerList((prev) =>
        prev.map((c) =>
          c.id === selected.customer_id
            ? {
                ...c,
                metadata: {
                  ...(c.metadata || {}),
                  learning_profile: json.learningProfile,
                  learning_longitudinal: json.longitudinal,
                },
              }
            : c
        )
      );
      setReportProposal(null);
      setReportText('');
      setReportConsent(false);
      setShowReportPanel(false);
      setFeedback(`Trilha personalizada aprovada e carregada para ${selected.child_name}!`);
    } catch (e: any) {
      setFeedback(e?.message || 'Erro ao aprovar plano.');
    } finally {
      setApplyingReport(false);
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

          {/* Detalhe + Aulas da Sessão + Relatório Observacional */}
          {selected && insights && (
            <div className="space-y-4">
              {/* HERO CARD DA PROFESSORA: INICIAR AULA AGORA OU ENVIAR PARA CASA */}
              {(() => {
                const allMissions: any[] = Array.isArray(selected.missions) ? selected.missions : [];
                const pendingRevs: any[] = (Array.isArray(selected.reviews) ? selected.reviews : []).filter(
                  (r: any) => !r.completedAt
                );
                const nextInClass =
                  pendingRevs[0] || allMissions.find((m) => !m.completedAt) || allMissions[0] || null;

                return (
                  <div className="bg-white border-2 border-emerald-700/30 rounded-2xl p-4 space-y-4 shadow-2xs">
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                      <div>
                        <span className="inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-900 border border-emerald-200 mb-1">
                          👩‍🏫 Sessão de Aula &amp; Dever de Casa
                        </span>
                        <h2 className="text-base font-bold text-slate-900">
                          Aulas da Trilha de {selected.child_name}
                        </h2>
                        <p className="text-[11px] text-slate-600">
                          Escolha uma atividade abaixo para <strong>fazer agora na aula junto com {selected.child_name}</strong> ou <strong>enviar de tarefa para casa</strong>.
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {nextInClass && (
                          <a
                            href={`/trilha?token=${selected.share_token}&mission=${encodeURIComponent(nextInClass.id)}&mode=aula`}
                            className="h-10 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center gap-2 shadow-xs"
                          >
                            <Play className="w-4 h-4 fill-current" />
                            Iniciar Aula Agora ({nextInClass.title})
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => sendHomeworkToParents()}
                          className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 font-semibold inline-flex items-center gap-1.5"
                        >
                          <Home className="w-3.5 h-3.5 text-emerald-700" />
                          {copiedHomeworkId === 'all' ? 'Copiado p/ WhatsApp!' : 'Enviar Trilha p/ Casa'}
                        </button>
                      </div>
                    </div>

                    {/* BARRA DE 3 ABAS SIMPLES (1 ASSUNTO POR VEZ) */}
                    <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
                      <button
                        type="button"
                        onClick={() => setMainTab('evolucao')}
                        className={`h-10 px-4 rounded-xl text-xs font-bold transition ${
                          mainTab === 'evolucao'
                            ? 'bg-emerald-800 text-white shadow-xs'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        📊 1. Evolução &amp; Próximo Passo ({(selected.check_ins || []).length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setMainTab('atividades')}
                        className={`h-10 px-4 rounded-xl text-xs font-bold transition ${
                          mainTab === 'atividades'
                            ? 'bg-emerald-800 text-white shadow-xs'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        🎯 2. Atividades (Aula &amp; Casa) ({allMissions.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setMainTab('ficha')}
                        className={`h-10 px-4 rounded-xl text-xs font-bold transition ${
                          mainTab === 'ficha'
                            ? 'bg-emerald-800 text-white shadow-xs'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        📁 3. Ficha &amp; Níveis (N1–N5)
                      </button>
                      <button
                        type="button"
                        onClick={() => setMainTab('catalogo')}
                        className={`h-10 px-4 rounded-xl text-xs font-bold transition ${
                          mainTab === 'catalogo'
                            ? 'bg-emerald-800 text-white shadow-xs'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        📚 4. Catálogo &amp; Sequência de Aulas
                      </button>
                    </div>

                    {/* ABA 4: CATÁLOGO COMPLETO COM SEQUÊNCIA DE AULAS (AULA 1, 2, 3...) E FILTROS */}
                    {mainTab === 'catalogo' && (() => {
                      const existingIds = new Set(allMissions.map((m) => m.id));
                      const catalogRows: Array<{
                        uid: string;
                        lessonOrder: number;
                        category: 'neuro' | 'escolar' | 'perfis';
                        seriesLabel: string;
                        complexity: 'iniciante' | 'intermediario' | 'avancado';
                        mission: any;
                      }> = [];

                      NEURO_EXECUTIVE_MISSIONS.forEach((m, idx) => {
                        catalogRows.push({
                          uid: `neuro-${m.id}`,
                          lessonOrder: idx + 1,
                          category: 'neuro',
                          seriesLabel:
                            idx < 4
                              ? 'Módulo 1 · Base Executiva (Aulas 1–4)'
                              : idx < 8
                              ? 'Módulo 2 · Estratégia de Estudo (Aulas 5–8)'
                              : 'Módulo 3 · Autonomia & Performance (Aulas 9–12)',
                          complexity: idx < 4 ? 'iniciante' : idx < 8 ? 'intermediario' : 'avancado',
                          mission: m,
                        });
                      });

                      GRADE_CURRICULUM_POOL.forEach((g) => {
                        g.missions.forEach((m, idx) => {
                          const comp: 'iniciante' | 'intermediario' | 'avancado' =
                            idx === 0 ? 'iniciante' : idx === 1 ? 'intermediario' : 'avancado';
                          catalogRows.push({
                            uid: `grade-${g.gradeKey}-${m.id}`,
                            lessonOrder: idx + 1,
                            category: 'escolar',
                            seriesLabel: g.gradeLabel,
                            complexity: comp,
                            mission: m,
                          });
                        });
                      });

                      TRAIL_PROFILES_POOL.forEach((p) => {
                        p.missions.forEach((m, idx) => {
                          const comp: 'iniciante' | 'intermediario' | 'avancado' =
                            idx === 0 ? 'iniciante' : idx === 1 ? 'intermediario' : 'avancado';
                          catalogRows.push({
                            uid: `profile-${p.key}-${m.id}`,
                            lessonOrder: idx + 1,
                            category: 'perfis',
                            seriesLabel: p.title,
                            complexity: comp,
                            mission: m,
                          });
                        });
                      });

                      const seriesOptions = Array.from(new Set(catalogRows.map((r) => r.seriesLabel)));
                      const q = catSearch.trim().toLowerCase();
                      const filteredRows = catalogRows.filter((r) => {
                        if (catType !== 'todos' && r.category !== catType) return false;
                        if (catSeries !== 'todas' && r.seriesLabel !== catSeries) return false;
                        if (catComplexity !== 'todas' && r.complexity !== catComplexity) return false;
                        if (q) {
                          const hay = `${r.mission.title} ${r.mission.subject || ''} ${r.mission.description || ''} ${r.seriesLabel}`.toLowerCase();
                          if (!hay.includes(q)) return false;
                        }
                        return true;
                      });

                      const compBadge = (c: 'iniciante' | 'intermediario' | 'avancado') =>
                        c === 'iniciante'
                          ? { label: '🟢 Nível 1 · Iniciante', cls: 'bg-emerald-50 text-emerald-800 border-emerald-200' }
                          : c === 'intermediario'
                          ? { label: '🟡 Nível 2 · Intermediário', cls: 'bg-amber-50 text-amber-900 border-amber-200' }
                          : { label: '🔵 Nível 3 · Avançado', cls: 'bg-sky-50 text-sky-900 border-sky-200' };

                      return (
                        <div className="space-y-4">
                          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <h3 className="text-sm font-bold text-slate-900">
                                  📚 Catálogo Completo &amp; Ordem Sugerida de Aplicação (Aula 1 a 12)
                                </h3>
                                <p className="text-xs text-slate-600">
                                  Filtre por tipo, módulo/série ou complexidade, veja a sequência conectada e adicione em 1 clique na trilha de <strong>{selected.child_name}</strong>.
                                </p>
                              </div>
                              <button
                                type="button"
                                disabled={applyingMatrix}
                                onClick={handleApplyNeuroMatrix}
                                className="h-9 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shrink-0 disabled:opacity-50"
                              >
                                {applyingMatrix ? 'Carregando...' : '⚡ Carregar Trilha Completa (12 Aulas)'}
                              </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 text-xs">
                              <select
                                value={catType}
                                onChange={(e) => setCatType(e.target.value as any)}
                                className="h-9 px-3 rounded-xl border border-slate-300 bg-white font-semibold text-slate-800"
                              >
                                <option value="todos">Tipo: Todos ({catalogRows.length})</option>
                                <option value="neuro">🧠 Funções Executivas (Neuro)</option>
                                <option value="escolar">📖 Currículo Escolar (1º ao 5º)</option>
                                <option value="perfis">🎯 Perfis de Apoio (TDAH, etc.)</option>
                              </select>

                              <select
                                value={catSeries}
                                onChange={(e) => setCatSeries(e.target.value)}
                                className="h-9 px-3 rounded-xl border border-slate-300 bg-white font-semibold text-slate-800"
                              >
                                <option value="todas">Série / Faixa: Todas</option>
                                {seriesOptions.map((opt) => (
                                  <option key={opt} value={opt}>
                                    {opt}
                                  </option>
                                ))}
                              </select>

                              <select
                                value={catComplexity}
                                onChange={(e) => setCatComplexity(e.target.value as any)}
                                className="h-9 px-3 rounded-xl border border-slate-300 bg-white font-semibold text-slate-800"
                              >
                                <option value="todas">Complexidade: Todas</option>
                                <option value="iniciante">🟢 Nível 1 · Iniciante</option>
                                <option value="intermediario">🟡 Nível 2 · Intermediário</option>
                                <option value="avancado">🔵 Nível 3 · Avançado</option>
                              </select>

                              <input
                                type="text"
                                value={catSearch}
                                onChange={(e) => setCatSearch(e.target.value)}
                                placeholder="Buscar por tema ou habilidade..."
                                className="h-9 px-3 rounded-xl border border-slate-300 bg-white text-slate-800"
                              />
                            </div>
                          </div>

                          <div className="text-xs text-slate-500 font-semibold">
                            Mostrando {filteredRows.length} atividades ordenadas pela sequência recomendada de aula:
                          </div>

                          <div className="space-y-2">
                            {filteredRows.map((row) => {
                              const alreadyIn = existingIds.has(row.mission.id);
                              const cb = compBadge(row.complexity);
                              return (
                                <div
                                  key={row.uid}
                                  className="p-3.5 rounded-2xl bg-white border border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                                >
                                  <div className="space-y-1 min-w-0">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                      <span className="px-2.5 py-0.5 rounded-full bg-slate-900 text-white font-black text-[10px] uppercase">
                                        Aula {row.lessonOrder}
                                      </span>
                                      <span className={`px-2 py-0.5 rounded-full border font-bold text-[10px] ${cb.cls}`}>
                                        {cb.label}
                                      </span>
                                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold text-[10px]">
                                        {row.seriesLabel}
                                      </span>
                                      <span className="text-[10px] text-slate-400">
                                        ~{row.mission.estimatedMinutes || 6} min
                                      </span>
                                    </div>
                                    <p className="font-bold text-slate-900 text-sm">
                                      {row.mission.badgeIcon || '✨'} {row.mission.title}
                                    </p>
                                    <p className="text-slate-600">{row.mission.description}</p>
                                  </div>

                                  <div className="shrink-0">
                                    {alreadyIn ? (
                                      <span className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold">
                                        ✓ Já está na trilha
                                      </span>
                                    ) : (
                                      <button
                                        type="button"
                                        disabled={addingCatalogId === row.mission.id}
                                        onClick={() => handleAddCatalogMission(row.mission)}
                                        className="h-9 px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold disabled:opacity-50"
                                      >
                                        {addingCatalogId === row.mission.id ? 'Adicionando...' : '+ Adicionar à Trilha'}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}

                    {/* ABA 1: EVOLUÇÃO, CORREÇÃO POR MISSÃO & PRÓXIMOS PASSOS */}
                    {mainTab === 'evolucao' && ((selected.check_ins || []).length === 0 && (selected.telemetry || []).length === 0) && (
                      <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
                        <p className="text-sm font-bold text-slate-800">
                          {selected.child_name} ainda não concluiu nenhuma atividade.
                        </p>
                        <p className="text-xs text-slate-500">
                          Clique em <strong>Atividades (Aula &amp; Casa)</strong> para iniciar na aula ou enviar o link para os pais.
                        </p>
                        <button
                          type="button"
                          onClick={() => setMainTab('atividades')}
                          className="h-9 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
                        >
                          Ir para Atividades →
                        </button>
                      </div>
                    )}

                    {mainTab === 'evolucao' && ((selected.check_ins || []).length > 0 || (selected.telemetry || []).length > 0) && (() => {
                      const telList: any[] = Array.isArray(selected.telemetry) ? selected.telemetry : [];
                      const ciList: any[] = Array.isArray(selected.check_ins) ? selected.check_ins : [];
                      const totalMissions = allMissions.length;
                      const doneMissions = allMissions.filter((m) => Boolean(m.completedAt)).length;
                      const fastTotal = telList.filter((t) => t.isFastGuess).length;
                      const totalSteps = telList.length;
                      const firstTryCount = telList.filter((t) => t.firstAttemptCorrect).length;
                      const firstTryPct = totalSteps > 0 ? Math.round((firstTryCount / totalSteps) * 100) : 0;

                      const teacherSummary =
                        doneMissions >= totalMissions && totalMissions > 0
                          ? `${selected.child_name} já concluiu todas as ${totalMissions} atividades desta trilha.`
                          : `${selected.child_name} concluiu ${doneMissions} de ${totalMissions} atividades até agora.`;

                      const teacherActionText =
                        pendingRevs.length > 0
                          ? `Próximo passo recomendado: fazer a revisão rápida de memória (${pendingRevs[0].title}) na próxima aula para fixar o que ela aprendeu.`
                          : nextInClass
                          ? `Próximo passo recomendado: aplicar "${nextInClass.title}" com ela na próxima aula ou enviar para fazer em casa.`
                          : `Próximo passo recomendado: abrir a aba "2. Atividades" → "Repositório" para escolher a próxima trilha ou subir o nível.`;

                      return (
                        <div className="space-y-4">
                          {/* CARTÃO 1: O QUE A PROFESSORA PRECISA FAZER AGORA */}
                          <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-200 space-y-2.5">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                              👩‍🏫 Resumo para a Professora
                            </p>
                            <p className="text-sm font-bold text-slate-900">{teacherSummary}</p>
                            <p className="text-xs text-slate-700 leading-relaxed">{teacherActionText}</p>
                            <div className="flex flex-wrap gap-2 pt-1 text-[11px]">
                              <span className="px-2.5 py-1 rounded-full bg-white border border-emerald-200 font-semibold text-slate-800">
                                Aproveitamento geral: <strong>{firstTryPct}%</strong> sem precisar repetir
                              </span>
                              {fastTotal > 0 ? (
                                <span className="px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 font-semibold text-amber-900">
                                  ⚠️ Sinal de pressa em {fastTotal} {fastTotal === 1 ? 'questão' : 'questões'} (trabalhar calma ao ler)
                                </span>
                              ) : (
                                <span className="px-2.5 py-1 rounded-full bg-white border border-emerald-200 font-semibold text-emerald-800">
                                  ✅ Respondeu com calma, sem chutes apressados
                                </span>
                              )}
                            </div>
                          </div>

                          {/* CARTÃO 1B: PLANO SEMANAL AUTOMÁTICO (LINHA DO TEMPO DO TRIMESTRE) */}
                          {allMissions.length > 0 && (() => {
                            const nextIdx = allMissions.findIndex((m) => !m.completedAt);
                            return (
                              <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div>
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                                      🗓️ Plano Semanal Automático ({allMissions.length} semanas · ~{Math.max(1, Math.ceil(allMissions.length / 4))} {Math.ceil(allMissions.length / 4) === 1 ? 'mês' : 'meses'})
                                    </h3>
                                    <p className="text-[11px] text-slate-500">
                                      Ritmo sugerido: <strong>1 aula/semana (10 min em sala) + Revisão D+1 em casa (5 min)</strong>. Adapta-se automaticamente ao que você customizar.
                                    </p>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => setMainTab('catalogo')}
                                    className="h-8 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-[11px] font-bold shrink-0"
                                  >
                                    ✏️ Trocar / Customizar Plano
                                  </button>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                                  {allMissions.map((m, idx) => {
                                    const isDone = Boolean(m.completedAt);
                                    const isCurrent = idx === nextIdx;
                                    const monthNum = Math.floor(idx / 4) + 1;
                                    return (
                                      <div
                                        key={m.id}
                                        className={`p-3 rounded-xl border text-xs space-y-1.5 transition ${
                                          isCurrent
                                            ? 'bg-emerald-50/80 border-emerald-400 ring-1 ring-emerald-300'
                                            : isDone
                                            ? 'bg-slate-50 border-slate-200 opacity-85'
                                            : 'bg-white border-slate-200'
                                        }`}
                                      >
                                        <div className="flex items-center justify-between gap-1.5">
                                          <span className="text-[10px] font-black uppercase text-slate-500">
                                            Semana {idx + 1} · Mês {monthNum}
                                          </span>
                                          {isDone ? (
                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                              ✅ Feita
                                            </span>
                                          ) : isCurrent ? (
                                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-700 text-white">
                                              👉 Aula Atual
                                            </span>
                                          ) : (
                                            <span className="text-[10px] font-semibold text-slate-400">
                                              ⏳ Planejada
                                            </span>
                                          )}
                                        </div>
                                        <p className="font-bold text-slate-900 leading-snug">
                                          {m.badgeIcon || '✨'} {m.title}
                                        </p>
                                        {isCurrent && (
                                          <div className="flex flex-wrap gap-1.5 pt-1">
                                            <a
                                              href={`/trilha?token=${selected.share_token}&mission=${encodeURIComponent(m.id)}&mode=aula`}
                                              className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold"
                                            >
                                              ▶ Fazer na Aula
                                            </a>
                                            <button
                                              type="button"
                                              onClick={() => sendHomeworkToParents(m)}
                                              className="px-2.5 py-1 rounded-lg border border-emerald-300 bg-white hover:bg-emerald-50 text-emerald-900 text-[11px] font-bold"
                                            >
                                              🏠 Mandar p/ Casa
                                            </button>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            );
                          })()}

                          {/* CARTÃO 2: COMO FOI CADA ATIVIDADE (EM LINGUAGEM DE PROFESSORA) */}
                          {ciList.length > 0 && (
                            <div className="space-y-2">
                              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                Como {selected.child_name} se saiu em cada atividade ({ciList.length})
                              </h3>
                              <div className="space-y-2">
                                {[...ciList].reverse().map((ci: any) => {
                                  const mTel = telList.filter((t) => t.missionId === ci.missionId);
                                  const mFirst = mTel.filter((t) => t.firstAttemptCorrect).length;
                                  const mFast = mTel.filter((t) => t.isFastGuess).length;
                                  const mHints = mTel.filter((t) => t.hintUsed).length;
                                  const feeling = ci.childFeeling
                                    ? CHILD_FEELING_META[ci.childFeeling as keyof typeof CHILD_FEELING_META]
                                    : null;

                                  let statusBadge = { label: '🟢 Foi bem', cls: 'bg-emerald-100 text-emerald-900' };
                                  let humanReading = 'Concluiu com tranquilidade e boa compreensão.';
                                  if (mTel.length > 0 && mFirst < mTel.length / 2) {
                                    statusBadge = { label: '🔴 Reforçar em aula', cls: 'bg-rose-100 text-rose-900' };
                                    humanReading =
                                      'Teve dificuldade em mais da metade das etapas — vale retomar essa estratégia juntas na próxima aula.';
                                  } else if (mFast > 0 || mHints > 0 || (mTel.length > 0 && mFirst < mTel.length)) {
                                    statusBadge = { label: '🟡 Atenção', cls: 'bg-amber-100 text-amber-900' };
                                    humanReading =
                                      mFast > 0
                                        ? 'Respondeu rápido demais em algum ponto — lembrar de ler a regra até o fim antes de escolher.'
                                        : 'Precisou de ajuda/dica para concluir — está no caminho certo, vale reforçar o hábito.';
                                  }

                                  return (
                                    <div
                                      key={ci.id}
                                      className="bg-white rounded-2xl p-3.5 border border-slate-200 space-y-1.5 text-xs"
                                    >
                                      <div className="flex flex-wrap items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                          <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${statusBadge.cls}`}>
                                            {statusBadge.label}
                                          </span>
                                          <strong className="text-slate-900 text-sm">{ci.missionTitle}</strong>
                                        </div>
                                        <span className="text-[11px] text-slate-400">
                                          {ci.timestamp ? new Date(ci.timestamp).toLocaleDateString('pt-BR') : ''}
                                        </span>
                                      </div>
                                      <p className="text-slate-700">{humanReading}</p>
                                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                                        {feeling && (
                                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                                            Criança disse: {feeling.emoji} {feeling.label}
                                          </span>
                                        )}
                                        {Array.isArray(ci.parentTags) &&
                                          ci.parentTags.map((tag: any) => {
                                            const pm = PARENT_TAG_META[tag as keyof typeof PARENT_TAG_META];
                                            return pm ? (
                                              <span
                                                key={tag}
                                                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full border ${pm.activeClass}`}
                                              >
                                                Família: {pm.emoji} {pm.label}
                                              </span>
                                            ) : null;
                                          })}
                                      </div>
                                      {ci.parentNote && (
                                        <p className="text-[11px] text-slate-700 bg-slate-50 rounded-xl px-3 py-2 border border-slate-100">
                                          <strong>Observação:</strong> {ci.parentNote}
                                        </p>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })()}

                    {/* Revisões D+1 Pendentes */}
                    {mainTab === 'evolucao' && pendingRevs.length > 0 && (
                      <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                        <p className="text-[11px] font-bold text-amber-900">
                          ⚡ Revisões D+1 prontas para fazer (fixação de memória):
                        </p>
                        <div className="space-y-1.5">
                          {pendingRevs.map((rev) => (
                            <div
                              key={rev.id}
                              className="bg-white rounded-xl p-2.5 border border-amber-200 flex flex-wrap items-center justify-between gap-2"
                            >
                              <div>
                                <strong className="text-slate-900">{rev.title}</strong>
                                <span className="text-[11px] text-slate-500 ml-2">~{rev.estimatedMinutes || 3} min</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <a
                                  href={`/trilha?token=${selected.share_token}&mission=${encodeURIComponent(rev.id)}&mode=aula`}
                                  className="h-8 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold inline-flex items-center gap-1"
                                >
                                  <Play className="w-3 h-3 fill-current" /> Fazer na Aula
                                </a>
                                <button
                                  type="button"
                                  onClick={() => sendHomeworkToParents(rev)}
                                  className="h-8 px-2.5 rounded-lg border border-amber-300 bg-white text-amber-900 font-semibold inline-flex items-center gap-1"
                                >
                                  <MessageSquare className="w-3 h-3" /> Mandar p/ Casa
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Lista completa de Aulas / Missões do Aluno */}
                    {mainTab === 'atividades' && (
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Aulas &amp; Exercícios disponíveis para {selected.child_name} ({allMissions.length})
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setShowPoolPanel((v) => !v);
                              setShowBuilderPanel(false);
                              setShowReportPanel(false);
                            }}
                            className="h-8 px-3 rounded-xl border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-950 font-bold inline-flex items-center gap-1.5"
                          >
                            <Layers className="w-3.5 h-3.5" /> Repositório 1º ao 5º Ano &amp; Perfis
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowBuilderPanel((v) => !v);
                              setShowPoolPanel(false);
                              setShowReportPanel(false);
                            }}
                            className="h-8 px-3 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-900 font-semibold inline-flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" /> Criar Aula
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setShowReportPanel((v) => !v);
                              setShowPoolPanel(false);
                              setShowBuilderPanel(false);
                            }}
                            className="h-8 px-3 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold inline-flex items-center gap-1"
                          >
                            <FileText className="w-3.5 h-3.5" /> Laudo → Trilha
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              navigator.clipboard?.writeText(familyLink(selected.share_token)).catch(() => {});
                              setCopiedId(selected.id);
                              setTimeout(() => setCopiedId(null), 2000);
                            }}
                            className="h-8 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 font-semibold inline-flex items-center gap-1"
                            title="Copiar link geral da família"
                          >
                            {copiedId === selected.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            {copiedId === selected.id ? 'Copiado!' : 'Link Geral'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setShowJsonImport((v) => !v)}
                            className="h-8 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 font-semibold inline-flex items-center gap-1"
                          >
                            <FileJson className="w-3.5 h-3.5" /> JSON
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {allMissions.map((m) => {
                          const fMeta = FORMAT_META[m.format as LearningFormat] || FORMAT_META.micropassos;
                          return (
                            <div
                              key={m.id}
                              className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between gap-2.5"
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-base">{m.badgeIcon || fMeta.emoji}</span>
                                    <strong className="text-slate-900 text-xs">{m.title}</strong>
                                  </div>
                                  <p className="text-[11px] text-slate-500 mt-0.5">
                                    {m.subject} · {fMeta.label} · {(m.steps || []).length} etapas (~{m.estimatedMinutes || 5} min)
                                  </p>
                                </div>
                                {m.completedAt && (
                                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 shrink-0">
                                    ✓ Feita
                                  </span>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-200/70">
                                <a
                                  href={`/trilha?token=${selected.share_token}&mission=${encodeURIComponent(m.id)}&mode=aula`}
                                  className="flex-1 min-w-[130px] h-8 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold inline-flex items-center justify-center gap-1.5"
                                >
                                  <Play className="w-3 h-3 fill-current" /> Fazer Agora na Aula
                                </a>
                                <button
                                  type="button"
                                  onClick={() => sendHomeworkToParents(m)}
                                  className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-semibold inline-flex items-center gap-1"
                                  title="Enviar este exercício para fazer em casa com os pais"
                                >
                                  <Home className="w-3 h-3 text-slate-500" />
                                  {copiedHomeworkId === m.id ? 'Copiado!' : 'Mandar p/ Casa'}
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    )}
                  </div>
                );
              })()}

              {/* PILAR 1: REPOSITÓRIO CURRICULAR 1º AO 5º ANO + 5 PERFIS */}
              {mainTab === 'atividades' && showPoolPanel && (
                <div className="bg-white border-2 border-emerald-200 rounded-2xl p-4 space-y-4">
                  {/* Matriz Neuropsicopedagógica (Faixa Etária × Perfil Cognitivo) */}
                  <div className="bg-emerald-50/70 border border-emerald-200 rounded-xl p-3.5 space-y-3">
                    <div>
                      <h3 className="font-bold text-emerald-950 text-xs">
                        🧠 Matriz Neuropsicopedagógica (Faixa Etária × Perfil Cognitivo)
                      </h3>
                      <p className="text-[11px] text-emerald-900/80">
                        Baseada em PIAFEx, Adele Diamond, Dawson &amp; Guare e Flavell — independente do colégio.
                      </p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      {NEURO_AGE_BANDS.map((band) => (
                        <button
                          key={band.id}
                          type="button"
                          onClick={() => setNeuroAge(band.id)}
                          className={`text-left p-2.5 rounded-xl border text-xs transition ${
                            neuroAge === band.id
                              ? 'bg-emerald-800 text-white border-emerald-800'
                              : 'bg-white border-emerald-200 text-slate-800 hover:bg-emerald-50'
                          }`}
                        >
                          <div className="font-bold">{band.label} · {band.minutes}</div>
                          <div className={`text-[10px] mt-0.5 ${neuroAge === band.id ? 'text-emerald-100' : 'text-slate-500'}`}>
                            {band.subtitle}
                          </div>
                        </button>
                      ))}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {NEURO_FOCUS_PROFILES.map((pf) => (
                        <button
                          key={pf.id}
                          type="button"
                          onClick={() => setNeuroFocus(pf.id)}
                          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold transition ${
                            neuroFocus === pf.id
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {pf.emoji} {pf.label}
                        </button>
                      ))}
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-emerald-900">
                        {NEURO_FOCUS_PROFILES.find((p) => p.id === neuroFocus)?.description}
                      </span>
                      <button
                        type="button"
                        disabled={applyingMatrix}
                        onClick={handleApplyNeuroMatrix}
                        className="h-9 px-4 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shrink-0 disabled:opacity-50"
                      >
                        {applyingMatrix ? 'Aplicando...' : 'Aplicar Roteiro Técnico'}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="font-bold text-slate-900">
                        📚 Repositório de Aulas (1º ao 5º Ano + Perfis de Apoio)
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Selecione a série escolar (1º ao 5º Ano) ou um perfil de condição para adicionar aulas prontas na trilha de {selected.child_name}.
                      </p>
                    </div>
                  </div>

                  {/* Abas 1º ao 5º Ano + Perfis */}
                  <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-2.5">
                    {GRADE_CURRICULUM_POOL.map((g) => (
                      <button
                        key={g.gradeKey}
                        type="button"
                        onClick={() => setRepoTab(g.gradeKey)}
                        className={`h-8 px-3 rounded-xl font-bold text-xs transition ${
                          repoTab === g.gradeKey
                            ? 'bg-emerald-700 text-white'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                        }`}
                      >
                        {g.gradeLabel.split(' ')[0]} {g.gradeLabel.split(' ')[1]}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setRepoTab('perfis')}
                      className={`h-8 px-3 rounded-xl font-bold text-xs transition ${
                        repoTab === 'perfis'
                          ? 'bg-slate-900 text-white'
                          : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200'
                      }`}
                    >
                      🎯 Perfis (Sem Laudo / TDAH / Dislexia / Matemática / Calma)
                    </button>
                  </div>

                  {repoTab === 'perfis' ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                      {TRAIL_PROFILES_POOL.map((preset) => (
                        <div key={preset.key} className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between gap-2.5">
                          <div className="space-y-1">
                            <span className="inline-block text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-700">
                              {preset.badge}
                            </span>
                            <p className="font-bold text-slate-900 text-xs">{preset.title}</p>
                            <p className="text-[11px] text-slate-600">{preset.subtitle}</p>
                            <p className="text-[10px] text-slate-500">{preset.missions.length} aulas interativas</p>
                          </div>
                          <button
                            type="button"
                            disabled={applyingPoolKey === preset.key}
                            onClick={() => handleApplyPool(preset.key)}
                            className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold text-[11px] disabled:opacity-50"
                          >
                            {applyingPoolKey === preset.key ? 'Carregando...' : 'Carregar Pacote na Trilha'}
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    (() => {
                      const activeGrade =
                        GRADE_CURRICULUM_POOL.find((g) => g.gradeKey === repoTab) || GRADE_CURRICULUM_POOL[0];
                      const existingIds = new Set(
                        (Array.isArray(selected.missions) ? selected.missions : []).map((m: any) => m.id)
                      );
                      return (
                        <div className="space-y-3">
                          <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200 flex flex-wrap items-center justify-between gap-2">
                            <div>
                              <strong className="text-emerald-950">
                                {activeGrade.gradeLabel} ({activeGrade.ageRange})
                              </strong>
                              <p className="text-[11px] text-emerald-900">{activeGrade.summary}</p>
                            </div>
                            <button
                              type="button"
                              disabled={applyingPoolKey === activeGrade.gradeKey}
                              onClick={() => handleApplyGradePack(activeGrade.gradeKey)}
                              className="h-8 px-3.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-[11px] disabled:opacity-50"
                            >
                              {applyingPoolKey === activeGrade.gradeKey
                                ? 'Carregando...'
                                : `+ Carregar Todas do ${activeGrade.gradeLabel.split(' (')[0]}`}
                            </button>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                            {activeGrade.missions.map((m) => {
                              const alreadyAdded = existingIds.has(m.id);
                              return (
                                <div
                                  key={m.id}
                                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/60 flex flex-col justify-between gap-2.5"
                                >
                                  <div className="space-y-1">
                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
                                      {m.subject}
                                    </span>
                                    <p className="font-bold text-slate-900 text-xs mt-1">
                                      {m.badgeIcon} {m.title}
                                    </p>
                                    <p className="text-[11px] text-slate-600">{m.description}</p>
                                  </div>
                                  <button
                                    type="button"
                                    disabled={alreadyAdded || applyingPoolKey === m.id}
                                    onClick={() => handleAddSingleRepoMission(m)}
                                    className={`h-8 px-3 rounded-lg font-semibold text-[11px] ${
                                      alreadyAdded
                                        ? 'bg-emerald-100 text-emerald-800 cursor-default'
                                        : 'bg-slate-900 hover:bg-slate-800 text-white'
                                    }`}
                                  >
                                    {alreadyAdded
                                      ? '✓ Já está na trilha'
                                      : applyingPoolKey === m.id
                                      ? 'Adicionando...'
                                      : '+ Adicionar esta Aula'}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()
                  )}
                </div>
              )}

              {/* PILAR 2: CONSTRUTOR VISUAL DE MISSÃO PELA PROFESSORA (SEM JSON) */}
              {showBuilderPanel && (
                <div className="bg-white border border-sky-200 rounded-2xl p-4 space-y-3">
                  <h3 className="font-bold text-slate-900">✏️ Criar Missão Personalizada (para {selected.child_name})</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Título da missão (ex.: Tabuada do 3)"
                      value={bTitle}
                      onChange={(e) => setBTitle(e.target.value)}
                      className="h-9 px-3 rounded-lg border border-slate-200 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Matéria / Foco (ex.: Matemática)"
                      value={bSubject}
                      onChange={(e) => setBSubject(e.target.value)}
                      className="h-9 px-3 rounded-lg border border-slate-200 text-xs"
                    />
                    <select
                      value={bFormat}
                      onChange={(e) => setBFormat(e.target.value as LearningFormat)}
                      className="h-9 px-3 rounded-lg border border-slate-200 text-xs bg-white"
                    >
                      <option value="micropassos">🪜 Micropassos</option>
                      <option value="visual">🔍 Visual</option>
                      <option value="narrativa">📖 Narrativa</option>
                      <option value="auditivo">🎧 Auditivo</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Texto de contexto / enunciado (opcional)"
                      value={bContext}
                      onChange={(e) => setBContext(e.target.value)}
                      className="sm:col-span-2 h-9 px-3 rounded-lg border border-slate-200 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Palavra-chave em destaque (opcional)"
                      value={bHighlight}
                      onChange={(e) => setBHighlight(e.target.value)}
                      className="h-9 px-3 rounded-lg border border-slate-200 text-xs"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Pergunta principal para a criança"
                    value={bPrompt}
                    onChange={(e) => setBPrompt(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg border border-slate-200 text-xs"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <input
                      type="text"
                      placeholder="Alternativa 1"
                      value={bOpt0}
                      onChange={(e) => setBOpt0(e.target.value)}
                      className="h-9 px-3 rounded-lg border border-slate-200 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Alternativa 2"
                      value={bOpt1}
                      onChange={(e) => setBOpt1(e.target.value)}
                      className="h-9 px-3 rounded-lg border border-slate-200 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Alternativa 3 (opcional)"
                      value={bOpt2}
                      onChange={(e) => setBOpt2(e.target.value)}
                      className="h-9 px-3 rounded-lg border border-slate-200 text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    <select
                      value={bCorrect}
                      onChange={(e) => setBCorrect(Number(e.target.value))}
                      className="h-9 px-3 rounded-lg border border-slate-200 text-xs bg-white"
                    >
                      <option value={0}>Resposta certa: Alternativa 1</option>
                      <option value={1}>Resposta certa: Alternativa 2</option>
                      <option value={2}>Resposta certa: Alternativa 3</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Dica acolhedora (se precisar)"
                      value={bHint}
                      onChange={(e) => setBHint(e.target.value)}
                      className="h-9 px-3 rounded-lg border border-slate-200 text-xs"
                    />
                    <input
                      type="text"
                      placeholder="Explicação ao acertar"
                      value={bExplanation}
                      onChange={(e) => setBExplanation(e.target.value)}
                      className="h-9 px-3 rounded-lg border border-slate-200 text-xs"
                    />
                  </div>
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowBuilderPanel(false)}
                      className="h-8 px-3 rounded-lg border border-slate-200 bg-white font-semibold"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={savingBuilder}
                      onClick={handleSaveVisualMission}
                      className="h-8 px-4 rounded-lg bg-slate-900 text-white font-semibold disabled:opacity-50"
                    >
                      {savingBuilder ? 'Salvando...' : 'Adicionar Missão na Trilha'}
                    </button>
                  </div>
                </div>
              )}

              {/* PILAR 3: LAUDO / RELATO -> TRILHA AUTOMÁTICA COM REVISÃO */}
              {showReportPanel && (
                <div className="bg-white border border-amber-200 rounded-2xl p-4 space-y-3">
                  <div>
                    <h3 className="font-bold text-slate-900">📄 Laudo ou Relato da Professora → Trilha Automática</h3>
                    <p className="text-[11px] text-slate-500">
                      Cole o trecho do laudo enviado pelos pais (ou sua observação pedagógica) ou carregue um arquivo .txt. O sistema sugere o perfil e as missões para você revisar antes de aplicar.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="h-8 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 font-semibold inline-flex items-center gap-1.5 cursor-pointer text-[11px]">
                      <BookOpen className="w-3.5 h-3.5" /> Carregar arquivo (.txt)
                      <input
                        type="file"
                        accept=".txt,.md"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const reader = new FileReader();
                          reader.onload = () => setReportText(String(reader.result || ''));
                          reader.readAsText(file);
                        }}
                      />
                    </label>
                  </div>
                  <textarea
                    rows={4}
                    placeholder="Cole aqui os pontos principais do laudo ou o que você observou na criança (ex.: dificuldade de manter atenção em enunciados longos, troca de letras, ansiedade em provas, facilidade com áudio/desenho)..."
                    value={reportText}
                    onChange={(e) => setReportText(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs"
                  />
                  <label className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={reportConsent}
                      onChange={(e) => setReportConsent(e.target.checked)}
                    />
                    Confirmo que há autorização da família para usar este relato exclusivamente como apoio pedagógico.
                  </label>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={analyzingReport || !reportConsent || reportText.trim().length < 20}
                      onClick={handleAnalyzeReport}
                      className="h-9 px-4 rounded-xl bg-slate-900 text-white font-semibold disabled:opacity-50"
                    >
                      {analyzingReport ? 'Analisando...' : 'Analisar e Sugerir Trilha'}
                    </button>
                  </div>

                  {reportProposal && (
                    <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <strong className="text-emerald-950">Proposta pronta para sua revisão:</strong>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-emerald-800">
                          {reportProposal.learningProfile?.summary}
                        </span>
                      </div>
                      <p className="text-[11px] text-emerald-900">
                        Sinais identificados: {(reportProposal.detectedSignals || []).join(' · ')}
                      </p>
                      <p className="text-[11px] text-emerald-900">
                        Missões sugeridas: {(reportProposal.suggestedMissions || []).map((m: any) => m.title).join(', ')}
                      </p>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setReportProposal(null)}
                          className="h-8 px-3 rounded-lg border border-emerald-300 bg-white text-emerald-900 font-semibold"
                        >
                          Descartar
                        </button>
                        <button
                          type="button"
                          disabled={applyingReport}
                          onClick={handleApproveReportPlan}
                          className="h-8 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-semibold disabled:opacity-50"
                        >
                          {applyingReport ? 'Aplicando...' : '✓ Aprovar e Carregar Trilha'}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {mainTab === 'ficha' && (() => {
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
              {mainTab === 'ficha' && (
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
              )}

              {/* Registros privados pós-sessão dos pais */}
              {mainTab === 'ficha' && (selected.check_ins || []).length > 0 && (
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
