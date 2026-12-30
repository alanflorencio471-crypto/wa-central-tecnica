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
  ENGLISH_KIDS_MISSIONS,
  NEURO_AGE_BANDS,
  NEURO_EXECUTIVE_MISSIONS,
  NEURO_FOCUS_PROFILES,
  type NeuroAgeBand,
  type NeuroFocusProfile,
} from '@/lib/neuro-missions';
import {
  enrichMissionWithHomePair,
  enrichMissionsWithHomePairs,
} from '@/lib/home-companion-pairs';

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
  const [expandedXrayId, setExpandedXrayId] = useState<string | null>(null);
  const [mainTab, setMainTab] = useState<'evolucao' | 'atividades' | 'graficos' | 'ficha' | 'catalogo'>('atividades');
  const [catType, setCatType] = useState<'todos' | 'neuro' | 'escolar' | 'perfis' | 'ingles'>('todos');
  const [catSeries, setCatSeries] = useState<string>('todas');
  const [catComplexity, setCatComplexity] = useState<'todas' | 'iniciante' | 'intermediario' | 'avancado'>('todas');
  const [catSearch, setCatSearch] = useState('');
  const [addingCatalogId, setAddingCatalogId] = useState<string | null>(null);
  const [applyingBatch, setApplyingBatch] = useState(false);
  const [neuroAge, setNeuroAge] = useState<NeuroAgeBand>('8-9');

  async function handleApplyFilteredBatch(missionsToApply: any[], replace = false) {
    if (!selected || missionsToApply.length === 0) return;
    setApplyingBatch(true);
    setFeedback(null);
    try {
      const res = await fetch('/api/trilhas', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'apply_mission_batch',
          trailId: selected.id,
          missions: missionsToApply,
          replace,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao aplicar sequência de aulas.');
      setTrails((prev) => prev.map((t) => (t.id === json.trail.id ? json.trail : t)));
      setFeedback(
        replace
          ? `Plano substituído pela sequência selecionada (${missionsToApply.length} aulas) para ${selected.child_name}!`
          : `Sequência adicionada à trilha de ${selected.child_name}!`
      );
      setMainTab('evolucao');
    } catch (e: any) {
      setFeedback(e?.message || 'Erro ao aplicar sequência.');
    } finally {
      setApplyingBatch(false);
    }
  }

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
  const [bHomePrompt, setBHomePrompt] = useState('');
  const [bHomeOpt0, setBHomeOpt0] = useState('');
  const [bHomeOpt1, setBHomeOpt1] = useState('');
  const [bHomeOpt2, setBHomeOpt2] = useState('');
  const [bHomeCorrect, setBHomeCorrect] = useState(0);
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

  function sendClassToStudent(mission: any, weekNumber?: number) {
    if (!selected || !mission) return;
    const cust: any = customerList.find((c: any) => c.id === selected.customer_id);
    const rawPhone = String(cust?.phone || '').replace(/\D/g, '');
    const url = `${familyLink(selected.share_token)}&mission=${encodeURIComponent(mission.id)}&mode=aula`;
    const chapterTag = weekNumber ? `Capítulo ${weekNumber} · ` : '';
    const msg = `🚀 Oi, ${selected.child_name}! Hora da sua próxima missão!\n\n✨ ${chapterTag}${mission.title} (~${mission.estimatedMinutes || 6} min)\nToque no link abaixo para começar a aventura, usar seu truque de aprendizagem e ganhar mais estrelas ⭐:\n${url}`;

    if (rawPhone.length >= 10) {
      const waPhone = rawPhone.startsWith('55') ? rawPhone : `55${rawPhone}`;
      window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`, '_blank');
    } else {
      navigator.clipboard?.writeText(msg).catch(() => {});
      setCopiedHomeworkId(`aula-${mission.id}`);
      setTimeout(() => setCopiedHomeworkId(null), 2500);
      setFeedback('Mensagem divertida + link da Etapa 1 (Aula) copiados! Cole no WhatsApp.');
    }
  }

  function sendHomeworkToParents(mission?: any, weekNumber?: number) {
    if (!selected) return;
    const cust: any = customerList.find((c: any) => c.id === selected.customer_id);
    const rawPhone = String(cust?.phone || '').replace(/\D/g, '');
    const paired = mission && !mission.isReview ? enrichMissionWithHomePair(mission) : mission;
    const url = paired
      ? `${familyLink(selected.share_token)}&mission=${encodeURIComponent(paired.id)}`
      : familyLink(selected.share_token);
    const homeLabel = paired?.homeTitle || paired?.title;
    const chapterTag = weekNumber ? `Capítulo ${weekNumber} · ` : '';
    const parentTip = paired?.homeParentGoal ? `\n💡 Dica para os pais: ${paired.homeParentGoal}` : '';
    const msg = paired
      ? `🏠⭐ Oi, ${selected.child_name}! Chegou a Etapa 2 da sua aventura (Par de Casa)!\n\n🎯 ${chapterTag}${homeLabel} (~${paired.estimatedMinutes || 5} min)\nComplete esse desafio inédito com a família para dobrar suas estrelas:${parentTip}\n${url}`
      : `🏠⭐ Oi! Segue o link da trilha de aventuras de ${selected.child_name} para acompanhar as missões e estrelas:\n${url}`;

    if (rawPhone.length >= 10) {
      const waPhone = rawPhone.startsWith('55') ? rawPhone : `55${rawPhone}`;
      window.open(`https://wa.me/${waPhone}?text=${encodeURIComponent(msg)}`, '_blank');
    } else {
      navigator.clipboard?.writeText(msg).catch(() => {});
      const cid = paired ? paired.id : 'all';
      setCopiedHomeworkId(cid);
      setTimeout(() => setCopiedHomeworkId(null), 2500);
      setFeedback('Mensagem + link do Exercício-Par de Casa copiados! Cole no WhatsApp dos pais.');
    }
  }

  async function handleSaveVisualMission() {
    if (!selected || !bTitle.trim() || !bPrompt.trim() || !bOpt0.trim() || !bOpt1.trim()) {
      setFeedback('Preencha Título, Pergunta da Sala e pelo menos 2 alternativas.');
      return;
    }
    setSavingBuilder(true);
    setFeedback(null);
    try {
      const options = [bOpt0.trim(), bOpt1.trim(), bOpt2.trim()].filter(Boolean);
      const homeOptions = [bHomeOpt0.trim(), bHomeOpt1.trim(), bHomeOpt2.trim()].filter(Boolean);
      const hasCustomHome = Boolean(bHomePrompt.trim() && homeOptions.length >= 2);
      const baseMission: any = {
        id: `prof-${Date.now()}`,
        title: bTitle.trim(),
        homeTitle: `Par de Casa · ${bTitle.trim()}`,
        homeParentGoal: `Praticar em casa, com supervisão acolhedora dos pais, um exercício complementar distinto sobre "${bTitle.trim()}".`,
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
        ...(hasCustomHome
          ? {
              homeSteps: [
                {
                  id: `hst-${Date.now()}`,
                  kind: 'choice',
                  prompt: bHomePrompt.trim(),
                  options: homeOptions,
                  correctIndex: Math.min(bHomeCorrect, homeOptions.length - 1),
                  hint: 'Converse com calma com o responsável e releia a pista antes de marcar.',
                  explanation: 'Excelente! Você completou também o exercício-par de casa e ganhou mais estrelas!',
                },
              ],
            }
          : {}),
      };
      const mission = enrichMissionWithHomePair(baseMission);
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
      setBHomePrompt('');
      setBHomeOpt0('');
      setBHomeOpt1('');
      setBHomeOpt2('');
      setShowBuilderPanel(false);
      setFeedback(`Aula + Exercício-Par de Casa "${mission.title}" adicionados à trilha de ${selected.child_name}!`);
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
            <div className="space-y-4 min-w-0 overflow-hidden">
              {/* HERO CARD DA PROFESSORA: INICIAR AULA AGORA OU ENVIAR PARA CASA */}
              {(() => {
                const allMissions: any[] = enrichMissionsWithHomePairs(
                  Array.isArray(selected.missions) ? selected.missions : []
                );
                const pendingRevs: any[] = (Array.isArray(selected.reviews) ? selected.reviews : []).filter(
                  (r: any) => !r.completedAt
                );
                const isClassStageDone = (m: any) => Boolean(m.completedClassAt);
                const isHomeStageDone = (m: any) =>
                  Boolean(m.completedHomeAt || (!m.completedClassAt && m.completedAt));

                const nextInClass =
                  pendingRevs[0] ||
                  allMissions.find((m) => !isClassStageDone(m)) ||
                  allMissions[0] ||
                  null;
                const unlockedHomePair =
                  allMissions.find((m) => isClassStageDone(m) && !isHomeStageDone(m)) ||
                  allMissions.find((m) => !isHomeStageDone(m)) ||
                  null;

                const classDoneCount = allMissions.filter(isClassStageDone).length;
                const homeDoneCount = allMissions.filter(isHomeStageDone).length;
                const totalStages = allMissions.length * 2;
                const completedStages = classDoneCount + homeDoneCount;
                const progressPct = totalStages > 0 ? Math.round((completedStages / totalStages) * 100) : 0;

                const telAll: any[] = Array.isArray(selected.telemetry) ? selected.telemetry : [];
                const calcStarsForStage = (st: 'aula' | 'casa') => {
                  const stageTel = telAll.filter((t) =>
                    st === 'aula' ? t.stage === 'aula' : t.stage === 'casa' || !t.stage
                  );
                  const stepStars = stageTel.reduce(
                    (acc, t) => acc + (t.firstAttemptCorrect && !t.isFastGuess ? 3 : t.firstAttemptCorrect ? 2 : 1),
                    0
                  );
                  const bonusStars = (st === 'aula' ? classDoneCount : homeDoneCount) * 3;
                  return stepStars + bonusStars;
                };
                const classStars = calcStarsForStage('aula');
                const homeStars = calcStarsForStage('casa');
                const totalStars = classStars + homeStars;

                return (
                  <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5 shadow-2xs">
                    {/* Cabeçalho limpo com dupla etapa (Sala + Par de Casa) e Estrelas somadas */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="space-y-2 min-w-0">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h2 className="text-lg font-bold text-slate-900 truncate">{selected.child_name}</h2>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold">
                            ⭐ {totalStars} estrelas ({classStars} Sala + {homeStars} Casa)
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
                          <span className="inline-flex items-center gap-1 font-medium">
                            👩‍🏫 Trilha em Sala: <strong className="text-slate-900">{classDoneCount}/{allMissions.length}</strong>
                          </span>
                          <span className="text-slate-300">·</span>
                          <span className="inline-flex items-center gap-1 font-medium">
                            🏠 Par Complementar (Casa): <strong className="text-slate-900">{homeDoneCount}/{allMissions.length}</strong>
                          </span>
                          <span className="text-slate-400">({progressPct}%)</span>
                        </div>
                        <div className="w-64 max-w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-600 transition-all"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {nextInClass && (
                          <a
                            href={`/trilha?token=${selected.share_token}&mission=${encodeURIComponent(nextInClass.id)}&mode=aula`}
                            className="h-9 px-4 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition"
                          >
                            <Play className="w-3.5 h-3.5 fill-current" />
                            Iniciar Aula em Sala
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => sendHomeworkToParents(unlockedHomePair || undefined)}
                          className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 transition"
                        >
                          <Home className="w-3.5 h-3.5 text-slate-500" />
                          {copiedHomeworkId === (unlockedHomePair?.id || 'all')
                            ? 'Link do Par copiado'
                            : 'Enviar Par p/ Casa'}
                        </button>
                      </div>
                    </div>

                    {/* Abas horizontais limpas (1 objetivo por aba) */}
                    <div className="flex items-center gap-6 border-b border-slate-200 overflow-x-auto overflow-y-hidden">
                      {[
                        { id: 'atividades' as const, label: `Aulas (${allMissions.length})` },
                        { id: 'evolucao' as const, label: 'Evolução' },
                        { id: 'graficos' as const, label: 'Gráficos' },
                        { id: 'catalogo' as const, label: 'Catálogo' },
                        { id: 'ficha' as const, label: 'Ficha & Níveis' },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setMainTab(tab.id)}
                          className={`pb-2.5 text-xs font-semibold whitespace-nowrap border-b-2 transition -mb-px ${
                            mainTab === tab.id
                              ? 'border-emerald-700 text-emerald-800'
                              : 'border-transparent text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {/* ABA 4: CATÁLOGO COMPLETO COM SEQUÊNCIA DE AULAS (AULA 1, 2, 3...) E FILTROS */}
                    {mainTab === 'catalogo' && (() => {
                      const existingIds = new Set(allMissions.map((m) => m.id));
                      const catalogRows: Array<{
                        uid: string;
                        lessonOrder: number;
                        category: 'neuro' | 'escolar' | 'perfis' | 'ingles';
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
                            m.moduleLabel ||
                            (idx < 4
                              ? 'Módulo 1 · Base Executiva (Aulas 1–4)'
                              : idx < 8
                              ? 'Módulo 2 · Estratégia de Estudo (Aulas 5–8)'
                              : 'Módulo 3 · Autonomia & Performance (Aulas 9–12)'),
                          complexity:
                            m.difficultyLevel || (idx < 4 ? 'iniciante' : idx < 8 ? 'intermediario' : 'avancado'),
                          mission: m,
                        });
                      });

                      GRADE_CURRICULUM_POOL.forEach((g) => {
                        g.missions.forEach((m, idx) => {
                          catalogRows.push({
                            uid: `grade-${g.gradeKey}-${m.id}`,
                            lessonOrder: idx + 1,
                            category: 'escolar',
                            seriesLabel: g.gradeLabel,
                            complexity:
                              m.difficultyLevel || (idx === 0 ? 'iniciante' : idx < 3 ? 'intermediario' : 'avancado'),
                            mission: m,
                          });
                        });
                      });

                      TRAIL_PROFILES_POOL.forEach((p) => {
                        p.missions.forEach((m, idx) => {
                          catalogRows.push({
                            uid: `profile-${p.key}-${m.id}`,
                            lessonOrder: idx + 1,
                            category: 'perfis',
                            seriesLabel: p.title,
                            complexity:
                              m.difficultyLevel || (idx === 0 ? 'iniciante' : idx === 1 ? 'intermediario' : 'avancado'),
                            mission: m,
                          });
                        });
                      });

                      ENGLISH_KIDS_MISSIONS.forEach((m, idx) => {
                        catalogRows.push({
                          uid: `eng-${m.id}`,
                          lessonOrder: idx + 1,
                          category: 'ingles',
                          seriesLabel: m.moduleLabel || 'Módulo 1 · Starter (Chunks & Vocabulário)',
                          complexity:
                            m.difficultyLevel || (idx < 2 ? 'iniciante' : idx < 4 ? 'intermediario' : 'avancado'),
                          mission: m,
                        });
                      });

                      // Regra estrita de validação de dados em cascata:
                      // Passo 2 (Série/Módulo) só habilita após escolher Passo 1 (Especialidade).
                      // Passo 3 (Nível) só habilita após escolher Passo 1, exibindo apenas níveis com itens disponíveis.
                      const isSpecialtySelected = catType !== 'todos';
                      const rowsByType = isSpecialtySelected
                        ? catalogRows.filter((r) => r.category === catType)
                        : catalogRows;

                      const seriesOptions = isSpecialtySelected
                        ? Array.from(new Set(rowsByType.map((r) => r.seriesLabel)))
                        : [];
                      const effectiveSeries =
                        isSpecialtySelected && seriesOptions.includes(catSeries) ? catSeries : 'todas';

                      const rowsBySeries =
                        effectiveSeries === 'todas'
                          ? rowsByType
                          : rowsByType.filter((r) => r.seriesLabel === effectiveSeries);

                      const availableComplexities = isSpecialtySelected
                        ? Array.from(new Set(rowsBySeries.map((r) => r.complexity)))
                        : [];
                      const effectiveComplexity =
                        isSpecialtySelected && availableComplexities.includes(catComplexity as any)
                          ? catComplexity
                          : 'todas';

                      const countByType = (c: 'neuro' | 'perfis' | 'escolar' | 'ingles') =>
                        catalogRows.filter((r) => r.category === c).length;
                      const countBySeries = (s: string) => rowsByType.filter((r) => r.seriesLabel === s).length;
                      const countByComplexity = (c: 'iniciante' | 'intermediario' | 'avancado') =>
                        rowsBySeries.filter((r) => r.complexity === c).length;

                      const q = catSearch.trim().toLowerCase();
                      const filteredRows = rowsBySeries.filter((r) => {
                        if (effectiveComplexity !== 'todas' && r.complexity !== effectiveComplexity) return false;
                        if (q) {
                          const hay = `${r.mission.title} ${r.mission.subject || ''} ${r.mission.description || ''} ${r.mission.cognitiveDomain || ''} ${r.mission.scientificBasis || ''} ${r.seriesLabel}`.toLowerCase();
                          if (!hay.includes(q)) return false;
                        }
                        return true;
                      });

                      const newInFiltered = filteredRows.filter((r) => !existingIds.has(r.mission.id));
                      const hasActiveFilters = catType !== 'todos' || catSearch.trim().length > 0;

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
                                  Catálogo de Trilhas Fundamentadas ({catalogRows.length} aulas)
                                </h3>
                                <p className="text-xs text-slate-600">
                                  Selecione <strong>1º a Especialidade</strong> para liberar os <strong>Módulos/Séries</strong> correspondentes e os <strong>Níveis</strong> disponíveis.
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                {isSpecialtySelected && filteredRows.length > 0 && (
                                  <>
                                    {newInFiltered.length > 0 && (
                                      <button
                                        type="button"
                                        disabled={applyingBatch}
                                        onClick={() =>
                                          handleApplyFilteredBatch(
                                            filteredRows.map((r) => r.mission),
                                            false
                                          )
                                        }
                                        className="h-9 px-3.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shrink-0 disabled:opacity-50"
                                      >
                                        {applyingBatch
                                          ? 'Aplicando...'
                                          : `+ Adicionar sequência (${newInFiltered.length} novas)`}
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      disabled={applyingBatch}
                                      onClick={() =>
                                        handleApplyFilteredBatch(
                                          filteredRows.map((r) => r.mission),
                                          true
                                        )
                                      }
                                      className="h-9 px-3.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold shrink-0 disabled:opacity-50"
                                    >
                                      Usar como plano principal ({filteredRows.length})
                                    </button>
                                  </>
                                )}
                              </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-2.5 text-xs">
                              <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                  1. Especialidade
                                </label>
                                <select
                                  value={catType}
                                  onChange={(e) => {
                                    setCatType(e.target.value as any);
                                    setCatSeries('todas');
                                    setCatComplexity('todas');
                                  }}
                                  className="w-full h-9 px-3 rounded-xl border border-slate-300 bg-white font-semibold text-slate-800 truncate"
                                >
                                  <option value="todos">Todas ({catalogRows.length})</option>
                                  <option value="neuro">Neuropsicopedagogia ({countByType('neuro')})</option>
                                  <option value="perfis">Psicopedagogia ({countByType('perfis')})</option>
                                  <option value="escolar">Reforço Escolar ({countByType('escolar')})</option>
                                  <option value="ingles">Inglês Kids ({countByType('ingles')})</option>
                                </select>
                              </div>

                              <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                  2. Série / Módulo
                                </label>
                                <select
                                  value={effectiveSeries}
                                  disabled={!isSpecialtySelected}
                                  onChange={(e) => {
                                    setCatSeries(e.target.value);
                                    setCatComplexity('todas');
                                  }}
                                  className="w-full h-9 px-3 rounded-xl border border-slate-300 bg-white font-semibold text-slate-800 truncate disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                                >
                                  {!isSpecialtySelected ? (
                                    <option value="todas">Escolha o item 1 primeiro</option>
                                  ) : (
                                    <>
                                      <option value="todas">Todos ({rowsByType.length})</option>
                                      {seriesOptions.map((opt) => (
                                        <option key={opt} value={opt}>
                                          {opt} ({countBySeries(opt)})
                                        </option>
                                      ))}
                                    </>
                                  )}
                                </select>
                              </div>

                              <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                  3. Nível de Dificuldade
                                </label>
                                <select
                                  value={effectiveComplexity}
                                  disabled={!isSpecialtySelected}
                                  onChange={(e) => setCatComplexity(e.target.value as any)}
                                  className="w-full h-9 px-3 rounded-xl border border-slate-300 bg-white font-semibold text-slate-800 truncate disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
                                >
                                  {!isSpecialtySelected ? (
                                    <option value="todas">Escolha o item 1 primeiro</option>
                                  ) : (
                                    <>
                                      <option value="todas">Todos ({rowsBySeries.length})</option>
                                      {availableComplexities.includes('iniciante') && (
                                        <option value="iniciante">
                                          Nível 1 · Iniciante ({countByComplexity('iniciante')})
                                        </option>
                                      )}
                                      {availableComplexities.includes('intermediario') && (
                                        <option value="intermediario">
                                          Nível 2 · Intermediário ({countByComplexity('intermediario')})
                                        </option>
                                      )}
                                      {availableComplexities.includes('avancado') && (
                                        <option value="avancado">
                                          Nível 3 · Avançado ({countByComplexity('avancado')})
                                        </option>
                                      )}
                                    </>
                                  )}
                                </select>
                              </div>

                              <div className="space-y-1">
                                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                                  4. Busca Rápida
                                </label>
                                <input
                                  type="text"
                                  value={catSearch}
                                  onChange={(e) => setCatSearch(e.target.value)}
                                  placeholder="Buscar tema ou autor..."
                                  className="w-full h-9 px-3 rounded-xl border border-slate-300 bg-white text-slate-800"
                                />
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 font-semibold">
                            <span>
                              Mostrando {filteredRows.length} de {catalogRows.length} aulas ordenadas pela sequência recomendada:
                            </span>
                            {hasActiveFilters && (
                              <button
                                type="button"
                                onClick={() => {
                                  setCatType('todos');
                                  setCatSeries('todas');
                                  setCatComplexity('todas');
                                  setCatSearch('');
                                }}
                                className="text-emerald-800 hover:underline"
                              >
                                Limpar filtros
                              </button>
                            )}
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
                                    {(() => {
                                      const pairedRow = enrichMissionWithHomePair(row.mission);
                                      return (
                                        <p className="text-[11px] text-emerald-900 bg-emerald-50/70 border border-emerald-200/70 rounded-lg px-2.5 py-1 inline-flex flex-wrap items-center gap-1.5">
                                          <span>👩‍🏫 <strong>Sala:</strong> {(pairedRow.steps || []).length} etapas</span>
                                          <span className="text-emerald-400">↔</span>
                                          <span>🏠 <strong>{pairedRow.homeTitle}:</strong> {(pairedRow.homeSteps || []).length} etapas inéditas c/ supervisão dos pais</span>
                                        </p>
                                      );
                                    })()}
                                    {(row.mission.cognitiveDomain || row.mission.scientificBasis) && (
                                      <p className="text-[11px] text-slate-500 pt-0.5">
                                        {row.mission.cognitiveDomain && (
                                          <strong className="text-slate-700">{row.mission.cognitiveDomain}</strong>
                                        )}
                                        {row.mission.cognitiveDomain && row.mission.scientificBasis ? ' · ' : ''}
                                        {row.mission.scientificBasis && <span>{row.mission.scientificBasis}</span>}
                                      </p>
                                    )}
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

                    {/* ABA GRÁFICOS: AULA × EVOLUÇÃO & INDICADORES PEDAGÓGICOS */}
                    {mainTab === 'graficos' && (() => {
                      const telList: any[] = Array.isArray(selected.telemetry) ? selected.telemetry : [];
                      if (telList.length === 0) {
                        return (
                          <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
                            <p className="text-sm font-bold text-slate-800">
                              Ainda não há dados suficientes para gerar os gráficos de {selected.child_name}.
                            </p>
                            <p className="text-xs text-slate-500">
                              Assim que ela concluir a primeira aula, a curva Aula × Evolução aparecerá aqui automaticamente.
                            </p>
                          </div>
                        );
                      }

                      // Agrupa por sessão/aula em ordem cronológica crescente (Aula 1 -> Aula N)
                      const sessMap = new Map<string, { title: string; stage: string; ts: string; steps: any[] }>();
                      telList.forEach((t) => {
                        const st = t.stage === 'aula' ? 'aula' : 'casa';
                        const key = `${t.missionId || t.missionTitle || 'm'}::${st}`;
                        const cur = sessMap.get(key) || {
                          title: t.missionTitle || 'Aula',
                          stage: st,
                          ts: t.timestamp || '',
                          steps: [] as any[],
                        };
                        if (t.timestamp && (!cur.ts || t.timestamp < cur.ts)) cur.ts = t.timestamp;
                        cur.steps.push(t);
                        sessMap.set(key, cur);
                      });

                      const points = Array.from(sessMap.values())
                        .sort((a, b) => (a.ts || '').localeCompare(b.ts || ''))
                        .map((s, idx) => {
                          const total = s.steps.length;
                          const firstOk = s.steps.filter((x) => x.firstAttemptCorrect).length;
                          const pct = total > 0 ? Math.round((firstOk / total) * 100) : 0;
                          const avgSec =
                            total > 0
                              ? Number(
                                  (
                                    s.steps.reduce((acc, x) => acc + (Number(x.durationMs) || 6000), 0) /
                                    total /
                                    1000
                                  ).toFixed(1)
                                )
                              : 0;
                          const dateStr = s.ts
                            ? new Date(s.ts).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
                            : '';
                          return {
                            idx: idx + 1,
                            label: `A${idx + 1}`,
                            title: s.title,
                            stage: s.stage,
                            dateStr,
                            pct,
                            avgSec,
                          };
                        });

                      // Dimensões SVG do gráfico Aula x Evolução
                      const svgW = 640;
                      const svgH = 210;
                      const padL = 38;
                      const padR = 20;
                      const padT = 20;
                      const padB = 34;
                      const plotW = svgW - padL - padR;
                      const plotH = svgH - padT - padB;
                      const getX = (i: number) =>
                        points.length <= 1 ? padL + plotW / 2 : padL + (i / (points.length - 1)) * plotW;
                      const getY = (pct: number) => padT + plotH - (pct / 100) * plotH;
                      const linePath = points
                        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${getX(i).toFixed(1)} ${getY(p.pct).toFixed(1)}`)
                        .join(' ');
                      const areaPath =
                        points.length > 0
                          ? `${linePath} L ${getX(points.length - 1).toFixed(1)} ${(padT + plotH).toFixed(1)} L ${getX(0).toFixed(1)} ${(padT + plotH).toFixed(1)} Z`
                          : '';

                      // Indicadores por Formato (4 formatos)
                      const formatStats = (['micropassos', 'visual', 'narrativa', 'auditivo'] as LearningFormat[]).map(
                        (fmt) => {
                          const list = telList.filter((t) => t.format === fmt);
                          const ok = list.filter((t) => t.firstAttemptCorrect).length;
                          const pct = list.length > 0 ? Math.round((ok / list.length) * 100) : null;
                          return { fmt, meta: FORMAT_META[fmt], count: list.length, pct };
                        }
                      );

                      // Sala vs Casa
                      const salaTel = telList.filter((t) => t.stage === 'aula');
                      const casaTel = telList.filter((t) => t.stage !== 'aula');
                      const salaPct =
                        salaTel.length > 0
                          ? Math.round((salaTel.filter((t) => t.firstAttemptCorrect).length / salaTel.length) * 100)
                          : null;
                      const casaPct =
                        casaTel.length > 0
                          ? Math.round((casaTel.filter((t) => t.firstAttemptCorrect).length / casaTel.length) * 100)
                          : null;

                      // Autonomia (sem dica) & Áudio
                      const noHintCount = telList.filter((t) => !t.hintUsed).length;
                      const autonomyPct = Math.round((noHintCount / Math.max(1, telList.length)) * 100);
                      const audioCount = telList.reduce((acc, t) => acc + (Number(t.audioReplays) || 0), 0);
                      const maxSec = Math.max(20, ...points.map((p) => p.avgSec));

                      // Resumo automático em português claro (ponto forte + ponto de atenção)
                      const validFormats = formatStats.filter((f) => f.pct !== null) as Array<{
                        fmt: LearningFormat;
                        meta: (typeof FORMAT_META)[LearningFormat];
                        count: number;
                        pct: number;
                      }>;
                      const bestFormat = [...validFormats].sort((a, b) => b.pct - a.pct)[0] || null;
                      const weakestFormat =
                        validFormats.length >= 2 ? [...validFormats].sort((a, b) => a.pct - b.pct)[0] : null;
                      const fastCount = telList.filter(
                        (t) => Boolean(t.isFastGuess) || (typeof t.timeToFirstActionMs === 'number' && t.timeToFirstActionMs < 2500)
                      ).length;

                      return (
                        <div className="space-y-5">
                          {/* 0. RESUMO EM PORTUGUÊS CLARO (3 SEGUNDOS PARA ENTENDER) */}
                          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 space-y-1.5 text-xs">
                            <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                              💡 Leitura rápida de {selected.child_name}
                            </p>
                            <ul className="space-y-1 text-slate-700">
                              {bestFormat && (
                                <li>
                                  • <strong>Ponto forte:</strong> ótimo desempenho em atividades de{' '}
                                  <strong>{bestFormat.meta.label}</strong> ({bestFormat.pct}% de acerto de 1ª).
                                </li>
                              )}
                              {weakestFormat && weakestFormat.fmt !== bestFormat?.fmt && (
                                <li>
                                  • <strong>Onde reforçar:</strong> atividades de{' '}
                                  <strong>{weakestFormat.meta.label}</strong> ({weakestFormat.pct}% de 1ª) merecem mais prática calma.
                                </li>
                              )}
                              <li>
                                • <strong>Atenção &amp; Autonomia:</strong> {autonomyPct}% das etapas feitas sem dica
                                {fastCount > 0
                                  ? ` · houve pressa em ${fastCount} ${fastCount === 1 ? 'etapa' : 'etapas'} (incentivar leitura calma).`
                                  : ' · ritmo calmo e sem chutes impulsivos.'}
                              </li>
                            </ul>
                          </div>

                          {/* 1. GRÁFICO PRINCIPAL: AULA × EVOLUÇÃO */}
                          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <h3 className="text-sm font-bold text-slate-900">
                                  📈 Aula × Evolução (% de acerto de 1ª tentativa)
                                </h3>
                                <p className="text-xs text-slate-500">
                                  Acompanhe a curva de evolução de {selected.child_name} aula após aula ({points.length}{' '}
                                  {points.length === 1 ? 'sessão' : 'sessões'}).
                                </p>
                              </div>
                              {points.length >= 2 && (
                                <span
                                  className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                    points[points.length - 1].pct >= points[0].pct
                                      ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                      : 'bg-amber-50 text-amber-900 border border-amber-200'
                                  }`}
                                >
                                  {points[points.length - 1].pct >= points[0].pct
                                    ? `↗ +${points[points.length - 1].pct - points[0].pct}% desde a 1ª aula`
                                    : `↘ ${points[points.length - 1].pct - points[0].pct}% vs. 1ª aula`}
                                </span>
                              )}
                            </div>

                            <div className="w-full overflow-x-auto">
                              <svg
                                viewBox={`0 0 ${svgW} ${svgH}`}
                                className="w-full min-w-[420px] h-auto"
                                role="img"
                                aria-label="Gráfico Aula por Evolução"
                              >
                                <defs>
                                  <linearGradient id="evolAreaGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
                                    <stop offset="100%" stopColor="#10B981" stopOpacity="0.02" />
                                  </linearGradient>
                                </defs>
                                {[0, 25, 50, 75, 100].map((tick) => {
                                  const y = getY(tick);
                                  return (
                                    <g key={tick}>
                                      <line
                                        x1={padL}
                                        y1={y}
                                        x2={svgW - padR}
                                        y2={y}
                                        stroke="#E2E8F0"
                                        strokeDasharray={tick === 0 ? undefined : '4 4'}
                                      />
                                      <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="10" fill="#94A3B8">
                                        {tick}%
                                      </text>
                                    </g>
                                  );
                                })}
                                {points.length >= 2 && <path d={areaPath} fill="url(#evolAreaGrad)" />}
                                {points.length >= 2 && (
                                  <path
                                    d={linePath}
                                    fill="none"
                                    stroke="#059669"
                                    strokeWidth="3"
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                  />
                                )}
                                {points.map((p, i) => {
                                  const cx = getX(i);
                                  const cy = getY(p.pct);
                                  return (
                                    <g key={p.idx}>
                                      <circle cx={cx} cy={cy} r="5" fill="#059669" stroke="#FFFFFF" strokeWidth="2" />
                                      <text
                                        x={cx}
                                        y={Math.max(12, cy - 10)}
                                        textAnchor="middle"
                                        fontSize="10"
                                        fontWeight="700"
                                        fill="#065F46"
                                      >
                                        {p.pct}%
                                      </text>
                                      <text
                                        x={cx}
                                        y={svgH - 14}
                                        textAnchor="middle"
                                        fontSize="10"
                                        fontWeight="600"
                                        fill="#475569"
                                      >
                                        {p.label}
                                      </text>
                                      {p.dateStr && (
                                        <text x={cx} y={svgH - 3} textAnchor="middle" fontSize="9" fill="#94A3B8">
                                          {p.dateStr}
                                        </text>
                                      )}
                                    </g>
                                  );
                                })}
                              </svg>
                            </div>
                          </div>

                          {/* 2. GRÁFICO DE VELOCIDADE / RITMO POR AULA */}
                          <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 space-y-3">
                            <div>
                              <h3 className="text-sm font-bold text-slate-900">
                                ⏱️ Ritmo por Aula (Tempo médio por pergunta)
                              </h3>
                              <p className="text-xs text-slate-500">
                                🟢 Verde = calma ideal (2,5s–15s) · ⚡ Âmbar = rápido demais (&lt;2,5s) · 🐢 Azul = mais lento (&gt;15s)
                              </p>
                            </div>
                            <div className="flex items-end gap-2 h-36 pt-4 overflow-x-auto">
                              {points.map((p) => {
                                const hPct = Math.max(12, Math.min(100, Math.round((p.avgSec / maxSec) * 100)));
                                const barCls =
                                  p.avgSec < 2.5
                                    ? 'bg-amber-400'
                                    : p.avgSec > 15
                                    ? 'bg-sky-400'
                                    : 'bg-emerald-500';
                                return (
                                  <div
                                    key={p.idx}
                                    className="flex-1 min-w-[36px] flex flex-col items-center gap-1 h-full justify-end"
                                    title={`${p.title} (${p.avgSec}s)`}
                                  >
                                    <span className="text-[10px] font-bold text-slate-600">{p.avgSec}s</span>
                                    <div className="w-full max-w-[34px] flex-1 flex items-end">
                                      <div
                                        className={`w-full rounded-t-lg transition-all ${barCls}`}
                                        style={{ height: `${hPct}%` }}
                                      />
                                    </div>
                                    <span className="text-[10px] font-semibold text-slate-500">{p.label}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </div>

                          {/* 3. INDICADORES COMPLEMENTARES (FORMATOS + SALA × CASA + AUTONOMIA) */}
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                              <div>
                                <h3 className="text-sm font-bold text-slate-900">
                                  📚 Desempenho por Tipo de Atividade
                                </h3>
                                <p className="text-[11px] text-slate-500">
                                  Acerto de 1ª tentativa por estilo de exercício (independente de usar o botão Ouvir).
                                </p>
                              </div>
                              <div className="space-y-2.5">
                                {formatStats.map((fs) => (
                                  <div key={fs.fmt} className="space-y-1">
                                    <div className="flex items-center justify-between text-xs">
                                      <span className="font-semibold text-slate-700">
                                        {fs.meta.emoji} {fs.meta.label}
                                      </span>
                                      <span className="text-slate-500 font-semibold">
                                        {fs.pct !== null ? `${fs.pct}% (${fs.count} etapas)` : 'Sem dados'}
                                      </span>
                                    </div>
                                    <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                                      <div
                                        className="h-full rounded-full bg-emerald-600"
                                        style={{ width: `${fs.pct ?? 0}%` }}
                                      />
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>

                            <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                              <h3 className="text-sm font-bold text-slate-900">
                                🎯 Sala × Casa &amp; Autonomia
                              </h3>
                              <div className="grid grid-cols-2 gap-2.5 text-xs">
                                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                                  <p className="text-slate-500 font-medium">👩‍🏫 Em Sala</p>
                                  <p className="text-lg font-black text-slate-900 mt-0.5">
                                    {salaPct !== null ? `${salaPct}%` : '—'}
                                  </p>
                                  <p className="text-[10px] text-slate-500">{salaTel.length} etapas</p>
                                </div>
                                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                                  <p className="text-slate-500 font-medium">🏠 Em Casa</p>
                                  <p className="text-lg font-black text-slate-900 mt-0.5">
                                    {casaPct !== null ? `${casaPct}%` : '—'}
                                  </p>
                                  <p className="text-[10px] text-slate-500">{casaTel.length} etapas</p>
                                </div>
                                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                                  <p className="text-emerald-800 font-medium">✨ Autonomia</p>
                                  <p className="text-lg font-black text-emerald-950 mt-0.5">{autonomyPct}%</p>
                                  <p className="text-[10px] text-emerald-700">sem precisar de dica</p>
                                </div>
                                <div className="p-3 rounded-xl bg-sky-50/70 border border-sky-200/80">
                                  <p className="text-sky-800 font-medium">🔊 Apoio de Áudio</p>
                                  <p className="text-lg font-black text-sky-950 mt-0.5">{audioCount}x</p>
                                  <p className="text-[10px] text-sky-700">vezes que ouviu</p>
                                </div>
                              </div>
                            </div>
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

                    {mainTab === 'evolucao' && allMissions.length > 0 && (() => {
                      const telList: any[] = Array.isArray(selected.telemetry) ? selected.telemetry : [];
                      const ciList: any[] = Array.isArray(selected.check_ins) ? selected.check_ins : [];
                      const nextIdx = allMissions.findIndex(
                        (m) => !(isClassStageDone(m) && isHomeStageDone(m))
                      );
                      const isFastStep = (t: any) =>
                        Boolean(t.isFastGuess) || (typeof t.timeToFirstActionMs === 'number' && t.timeToFirstActionMs < 2500);
                      const isSlowStep = (t: any) =>
                        !isFastStep(t) && ((typeof t.durationMs === 'number' && t.durationMs > 15000) || Boolean(t.hintUsed));
                      const fastSteps = telList.filter(isFastStep);
                      const slowSteps = telList.filter(isSlowStep);
                      const calmGoodSteps = telList.filter((t) => !isFastStep(t) && !isSlowStep(t));
                      const avgSec =
                        telList.length > 0
                          ? Number(
                              (
                                telList.reduce((acc, t) => acc + (Number(t.durationMs) || 6000), 0) /
                                telList.length /
                                1000
                              ).toFixed(1)
                            )
                          : null;
                      const fastTotal = fastSteps.length;
                      const firstTryCount = telList.filter((t) => t.firstAttemptCorrect).length;
                      const firstTryPct = telList.length > 0 ? Math.round((firstTryCount / telList.length) * 100) : null;
                      const fastPct = telList.length > 0 ? Math.round((fastSteps.length / telList.length) * 100) : 0;
                      const slowPct = telList.length > 0 ? Math.round((slowSteps.length / telList.length) * 100) : 0;
                      const idealPct = telList.length > 0 ? Math.max(0, 100 - fastPct - slowPct) : 0;

                      // Agrupa telemetria por missão + etapa para o Raio-X Visual (mais recente primeiro, com data)
                      const byMissionMap = new Map<string, { title: string; stage: string; lastTs: string; steps: any[] }>();
                      telList.forEach((t) => {
                        const stageKey = t.stage === 'aula' ? 'aula' : 'casa';
                        const key = `${t.missionId || t.missionTitle || 'missao'}::${stageKey}`;
                        const cur = byMissionMap.get(key) || {
                          title: t.missionTitle || 'Atividade',
                          stage: stageKey,
                          lastTs: t.timestamp || '',
                          steps: [] as any[],
                        };
                        if (t.timestamp && t.timestamp > cur.lastTs) cur.lastTs = t.timestamp;
                        cur.steps.push(t);
                        byMissionMap.set(key, cur);
                      });
                      const missionXrayList = Array.from(byMissionMap.entries())
                        .sort((a, b) => (b[1].lastTs || '').localeCompare(a[1].lastTs || ''))
                        .map(([id, g]) => {
                          const total = g.steps.length;
                          const firstOk = g.steps.filter((s) => s.firstAttemptCorrect).length;
                          const pct = total > 0 ? Math.round((firstOk / total) * 100) : 0;
                          const mAvgSec =
                            total > 0
                              ? Number(
                                  (
                                    g.steps.reduce((a, s) => a + (Number(s.durationMs) || 6000), 0) /
                                    total /
                                    1000
                                  ).toFixed(1)
                                )
                              : 0;
                          const hasFast = g.steps.some(isFastStep);
                          const hasSlow = g.steps.some(isSlowStep);
                          const pace = hasFast
                            ? { emoji: '⚡', label: 'Rápido demais', cls: 'bg-amber-100 text-amber-900 border-amber-200' }
                            : hasSlow
                            ? { emoji: '🐢', label: 'Mais lento', cls: 'bg-sky-100 text-sky-900 border-sky-200' }
                            : { emoji: '🟢', label: 'Ritmo ideal', cls: 'bg-emerald-100 text-emerald-900 border-emerald-200' };
                          const dateStr = g.lastTs
                            ? new Date(g.lastTs).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
                            : '';
                          return { id, title: g.title, stage: g.stage, dateStr, steps: g.steps, pct, mAvgSec, pace };
                        });

                      const months = [
                        { num: 1, title: 'Mês 1 · Base Executiva', items: allMissions.slice(0, 4), offset: 0 },
                        { num: 2, title: 'Mês 2 · Estratégia de Estudo', items: allMissions.slice(4, 8), offset: 4 },
                        { num: 3, title: 'Mês 3 · Autonomia & Performance', items: allMissions.slice(8), offset: 8 },
                      ].filter((g) => g.items.length > 0);

                      return (
                        <div className="space-y-6">
                          {/* PAINEL VISUAL & LÚDICO DE EVOLUÇÃO (BOM · RÁPIDO · LENTO) */}
                          {telList.length > 0 && (
                            <div className="rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 via-white to-emerald-50/30 p-4 sm:p-5 space-y-4">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div>
                                  <h3 className="text-sm font-black text-slate-900">
                                    📊 Raio-X Visual de Evolução — {selected.child_name}
                                  </h3>
                                  <p className="text-xs text-slate-500">
                                    Veja de forma rápida onde foi muito bem, onde clicou com pressa e onde precisou de mais tempo.
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => setMainTab('catalogo')}
                                  className="text-xs text-emerald-800 font-semibold hover:underline"
                                >
                                  Customizar plano →
                                </button>
                              </div>

                              {/* 4 Medidores Lúdicos */}
                              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
                                <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 space-y-1">
                                  <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
                                    <span>🟢 Ritmo ideal</span>
                                    <span>{idealPct}%</span>
                                  </div>
                                  <p className="text-lg font-black text-emerald-950">
                                    {calmGoodSteps.length} <span className="text-xs font-semibold text-emerald-700">etapas</span>
                                  </p>
                                  <div className="w-full h-1.5 rounded-full bg-emerald-200/70 overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-emerald-600"
                                      style={{ width: `${idealPct}%` }}
                                    />
                                  </div>
                                  <p className="text-[10px] text-emerald-800">Entre 2,5s e 15s (calma)</p>
                                </div>

                                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 space-y-1">
                                  <div className="flex items-center justify-between text-xs font-bold text-amber-900">
                                    <span>⚡ Rápido demais</span>
                                    <span>{fastPct}%</span>
                                  </div>
                                  <p className="text-lg font-black text-amber-950">
                                    {fastSteps.length} <span className="text-xs font-semibold text-amber-700">etapas</span>
                                  </p>
                                  <div className="w-full h-1.5 rounded-full bg-amber-200/70 overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-amber-500"
                                      style={{ width: `${fastPct}%` }}
                                    />
                                  </div>
                                  <p className="text-[10px] text-amber-800">Clicou em menos de 2,5s</p>
                                </div>

                                <div className="rounded-xl bg-sky-50 border border-sky-200 p-3 space-y-1">
                                  <div className="flex items-center justify-between text-xs font-bold text-sky-900">
                                    <span>🐢 Mais lento</span>
                                    <span>{slowPct}%</span>
                                  </div>
                                  <p className="text-lg font-black text-sky-950">
                                    {slowSteps.length} <span className="text-xs font-semibold text-sky-700">etapas</span>
                                  </p>
                                  <div className="w-full h-1.5 rounded-full bg-sky-200/70 overflow-hidden">
                                    <div
                                      className="h-full rounded-full bg-sky-500"
                                      style={{ width: `${slowPct}%` }}
                                    />
                                  </div>
                                  <p className="text-[10px] text-sky-800">&gt;15s ou pediu dica</p>
                                </div>

                                <div className="rounded-xl bg-white border border-slate-200 p-3 space-y-1">
                                  <div className="flex items-center justify-between text-xs font-bold text-slate-700">
                                    <span>⏱️ Tempo médio</span>
                                    <span>{telList.length} resp.</span>
                                  </div>
                                  <p className="text-lg font-black text-slate-900">
                                    {avgSec ?? '—'}s <span className="text-xs font-semibold text-slate-500">/ etapa</span>
                                  </p>
                                  <p className="text-[10px] font-semibold text-slate-600 pt-1">
                                    {avgSec !== null && avgSec < 3
                                      ? '⚡ Ritmo acelerado — incentivar pausa'
                                      : avgSec !== null && avgSec > 15
                                      ? '🐢 Ritmo reflexivo — dando tempo p/ pensar'
                                      : '🟢 Ritmo equilibrado e saudável'}
                                  </p>
                                </div>
                              </div>

                              {/* Mapa Visual por Missão (1 linha limpa por lição; clique para expandir etapas) */}
                              {missionXrayList.length > 0 && (
                                <div className="space-y-2 pt-2">
                                  <div className="flex items-center justify-between">
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                      Lições realizadas ({missionXrayList.length})
                                    </p>
                                    <span className="text-[11px] text-slate-400">
                                      Clique em uma lição para ver etapa por etapa
                                    </span>
                                  </div>
                                  <div className="divide-y divide-slate-100 rounded-xl border border-slate-200/80 bg-white overflow-hidden">
                                    {missionXrayList.map((mx) => {
                                      const isExpanded = expandedXrayId === mx.id;
                                      return (
                                        <div key={mx.id} className="p-3 space-y-2">
                                          <button
                                            type="button"
                                            onClick={() => setExpandedXrayId(isExpanded ? null : mx.id)}
                                            className="w-full text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                                          >
                                            <div className="min-w-0 flex-1 space-y-1.5">
                                              <div className="flex items-center justify-between gap-2 text-xs">
                                                <div className="flex items-center gap-1.5 min-w-0">
                                                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0">
                                                    {mx.stage === 'aula' ? '👩‍🏫 Sala' : '🏠 Casa'}
                                                  </span>
                                                  {mx.dateStr && (
                                                    <span className="text-[10px] font-semibold text-slate-400 shrink-0">
                                                      {mx.dateStr}
                                                    </span>
                                                  )}
                                                  <strong className="text-slate-900 truncate">{mx.title}</strong>
                                                </div>
                                                <span className="text-[11px] font-bold text-slate-600 shrink-0">
                                                  {mx.pct}% de 1ª
                                                </span>
                                              </div>
                                              <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                                                <div
                                                  className={`h-full rounded-full ${
                                                    mx.pct >= 75
                                                      ? 'bg-emerald-500'
                                                      : mx.pct >= 50
                                                      ? 'bg-amber-400'
                                                      : 'bg-rose-400'
                                                  }`}
                                                  style={{ width: `${Math.max(8, mx.pct)}%` }}
                                                />
                                              </div>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0 sm:pl-3">
                                              <span
                                                className={`px-2.5 py-0.5 rounded-full border text-[10px] font-bold ${mx.pace.cls}`}
                                              >
                                                {mx.pace.emoji} {mx.pace.label} · {mx.mAvgSec}s
                                              </span>
                                              <span className="text-[11px] text-slate-400">
                                                {isExpanded ? '▲' : '▼'}
                                              </span>
                                            </div>
                                          </button>

                                          {isExpanded && (
                                            <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-100">
                                              {mx.steps.map((st, sIdx) => {
                                                const sec = Number(((Number(st.durationMs) || 5000) / 1000).toFixed(1));
                                                const isFast =
                                                  Boolean(st.isFastGuess) ||
                                                  (typeof st.timeToFirstActionMs === 'number' &&
                                                    st.timeToFirstActionMs < 2500);
                                                const isSlow = sec > 15 || Boolean(st.hintUsed);
                                                const badge = isFast
                                                  ? { icon: '⚡', cls: 'bg-amber-50 border-amber-200 text-amber-900', tag: 'Rápido' }
                                                  : isSlow
                                                  ? { icon: '🐢', cls: 'bg-sky-50 border-sky-200 text-sky-900', tag: st.hintUsed ? 'Dica' : 'Lento' }
                                                  : st.firstAttemptCorrect
                                                  ? { icon: '🟢', cls: 'bg-emerald-50 border-emerald-200 text-emerald-900', tag: 'De 1ª' }
                                                  : { icon: '🟡', cls: 'bg-slate-50 border-slate-200 text-slate-700', tag: `${st.attempts || 2}x` };
                                                return (
                                                  <span
                                                    key={st.id || sIdx}
                                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border text-[10px] font-semibold ${badge.cls}`}
                                                  >
                                                    {badge.icon} Etapa {sIdx + 1}: {sec}s · {badge.tag}
                                                  </span>
                                                );
                                              })}
                                            </div>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}

                          {/* Próxima aula em destaque (1 único card limpo em vez de 13 cards empilhados) */}
                          {nextIdx >= 0 && allMissions[nextIdx] && (
                            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="space-y-0.5 min-w-0">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800">
                                  Próxima aula da sequência · Semana {nextIdx + 1}
                                </p>
                                <p className="text-sm font-bold text-slate-900 truncate">
                                  {allMissions[nextIdx].title}
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                <a
                                  href={`/trilha?token=${selected.share_token}&mission=${encodeURIComponent(allMissions[nextIdx].id)}&mode=aula`}
                                  className="h-8 px-3 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold inline-flex items-center"
                                >
                                  Iniciar em Sala
                                </a>
                                <button
                                  type="button"
                                  onClick={() => sendClassToStudent(allMissions[nextIdx], nextIdx + 1)}
                                  className="h-8 px-3 rounded-lg border border-emerald-200 bg-white hover:bg-emerald-50 text-emerald-900 text-xs font-medium"
                                >
                                  {copiedHomeworkId === `aula-${allMissions[nextIdx].id}` ? 'Copiado!' : 'Enviar Aula'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setMainTab('atividades')}
                                  className="h-8 px-3 rounded-lg text-slate-600 hover:text-slate-900 text-xs font-semibold"
                                >
                                  Ver todas ({allMissions.length}) →
                                </button>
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
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-1">
                        <p className="text-xs text-slate-500">
                          Sequência ordenada de <strong className="text-slate-900">{selected.child_name}</strong> ({allMissions.length} aulas)
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setShowBuilderPanel((v) => !v);
                              setShowPoolPanel(false);
                              setShowReportPanel(false);
                            }}
                            className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium inline-flex items-center gap-1"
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
                            className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium inline-flex items-center gap-1"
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
                            className="h-8 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium inline-flex items-center gap-1"
                          >
                            {copiedId === selected.id ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                            {copiedId === selected.id ? 'Copiado!' : 'Link da Família'}
                          </button>
                        </div>
                      </div>

                      {(() => {
                        const fmtShortDate = (iso?: string) => {
                          if (!iso) return null;
                          const d = new Date(iso);
                          if (Number.isNaN(d.getTime())) return null;
                          return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
                        };

                        const indexed = allMissions.map((m, idx) => {
                          const classDone = isClassStageDone(m);
                          const homeDone = isHomeStageDone(m);
                          const fullyDone = classDone && homeDone;
                          const classDate = fmtShortDate(m.completedClassAt);
                          const homeDate = fmtShortDate(m.completedHomeAt || (!m.completedClassAt ? m.completedAt : undefined));
                          return { m, order: idx + 1, classDone, homeDone, fullyDone, classDate, homeDate };
                        });

                        const currentItem = indexed.find((it) => !it.fullyDone) || null;
                        const upcomingItems = indexed.filter(
                          (it) => !it.fullyDone && (!currentItem || it.m.id !== currentItem.m.id)
                        );
                        const completedItems = indexed.filter((it) => it.fullyDone);

                        const renderLessonRow = (
                          it: (typeof indexed)[number],
                          variant: 'current' | 'upcoming' | 'done'
                        ) => {
                          const { m, order, classDone, homeDone, classDate, homeDate } = it;
                          return (
                            <div
                              key={m.id}
                              className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                                variant === 'current'
                                  ? 'bg-emerald-50/60 border-emerald-300'
                                  : variant === 'done'
                                  ? 'bg-slate-50/70 border-slate-200/80'
                                  : 'bg-white border-slate-200'
                              }`}
                            >
                              <div className="min-w-0 space-y-1">
                                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                                  <span
                                    className={`px-2 py-0.5 rounded-md font-bold ${
                                      variant === 'current'
                                        ? 'bg-emerald-700 text-white'
                                        : variant === 'done'
                                        ? 'bg-slate-200 text-slate-700'
                                        : 'bg-slate-100 text-slate-600'
                                    }`}
                                  >
                                    Aula {order}
                                  </span>
                                  <span className="text-slate-400">·</span>
                                  <span className="text-slate-500">~{m.estimatedMinutes || 6} min</span>
                                  <span className="text-slate-400">·</span>
                                  <span className={classDone ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                                    Sala {classDone ? `✓${classDate ? ` ${classDate}` : ''}` : '○'}
                                  </span>
                                  <span className="text-slate-300">/</span>
                                  <span className={homeDone ? 'text-emerald-700 font-semibold' : 'text-slate-500'}>
                                    Casa {homeDone ? `✓${homeDate ? ` ${homeDate}` : ''}` : '○'}
                                  </span>
                                </div>
                                <p className="text-sm font-semibold text-slate-900 truncate">{m.title}</p>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                                <a
                                  href={`/trilha?token=${selected.share_token}&mission=${encodeURIComponent(m.id)}&mode=aula`}
                                  className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1 ${
                                    variant === 'current'
                                      ? 'bg-emerald-700 hover:bg-emerald-800 text-white'
                                      : 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                                  }`}
                                >
                                  <Play className="w-3 h-3 fill-current" />
                                  {classDone ? 'Rever Sala' : 'Fazer em Sala'}
                                </a>
                                <button
                                  type="button"
                                  onClick={() => sendClassToStudent(m, order)}
                                  className="h-8 px-2.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-900 text-xs font-medium inline-flex items-center gap-1"
                                >
                                  <MessageSquare className="w-3 h-3 text-emerald-700" />
                                  {copiedHomeworkId === `aula-${m.id}` ? 'Copiado!' : 'Enviar Aula'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => sendHomeworkToParents(m, order)}
                                  className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium inline-flex items-center gap-1"
                                >
                                  <Home className="w-3 h-3 text-slate-500" />
                                  {copiedHomeworkId === m.id ? 'Copiado!' : 'Enviar Casa'}
                                </button>
                              </div>
                            </div>
                          );
                        };

                        return (
                          <div className="space-y-5 pt-2">
                            {currentItem && (
                              <div className="space-y-2">
                                <h3 className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                                  🎯 Agora — Próxima aula a passar
                                </h3>
                                {renderLessonRow(currentItem, 'current')}
                              </div>
                            )}

                            {upcomingItems.length > 0 && (
                              <div className="space-y-2">
                                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                                  📋 Próximas na fila ({upcomingItems.length})
                                </h3>
                                <div className="space-y-2">
                                  {upcomingItems.map((it) => renderLessonRow(it, 'upcoming'))}
                                </div>
                              </div>
                            )}

                            {completedItems.length > 0 && (
                              <div className="space-y-2">
                                <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                  ✅ Já concluídas ({completedItems.length})
                                </h3>
                                <div className="space-y-2">
                                  {completedItems.map((it) => renderLessonRow(it, 'done'))}
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })()}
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
                  <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200/80 space-y-2">
                    <p className="text-[11px] font-bold text-amber-950">
                      🏠 Etapa 2 · Exercício-Par Complementar de Casa (opcional — se deixar em branco, geramos automaticamente um par distinto c/ guia para os pais)
                    </p>
                    <input
                      type="text"
                      placeholder="Pergunta distinta para praticar em casa com supervisão dos pais"
                      value={bHomePrompt}
                      onChange={(e) => setBHomePrompt(e.target.value)}
                      className="w-full h-9 px-3 rounded-lg border border-amber-200 bg-white text-xs"
                    />
                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                      <input
                        type="text"
                        placeholder="Alternativa Casa 1"
                        value={bHomeOpt0}
                        onChange={(e) => setBHomeOpt0(e.target.value)}
                        className="h-9 px-3 rounded-lg border border-amber-200 bg-white text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Alternativa Casa 2"
                        value={bHomeOpt1}
                        onChange={(e) => setBHomeOpt1(e.target.value)}
                        className="h-9 px-3 rounded-lg border border-amber-200 bg-white text-xs"
                      />
                      <input
                        type="text"
                        placeholder="Alternativa Casa 3 (opc.)"
                        value={bHomeOpt2}
                        onChange={(e) => setBHomeOpt2(e.target.value)}
                        className="h-9 px-3 rounded-lg border border-amber-200 bg-white text-xs"
                      />
                      <select
                        value={bHomeCorrect}
                        onChange={(e) => setBHomeCorrect(Number(e.target.value))}
                        className="h-9 px-3 rounded-lg border border-amber-200 bg-white text-xs"
                      >
                        <option value={0}>Certa Casa: Alt. 1</option>
                        <option value={1}>Certa Casa: Alt. 2</option>
                        <option value={2}>Certa Casa: Alt. 3</option>
                      </select>
                    </div>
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
