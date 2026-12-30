'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  Lightbulb,
  Pause,
  Play,
  Sparkles,
  Volume2,
} from 'lucide-react';
import {
  CHILD_FEELING_META,
  ChildFeeling,
  EarnedBadge,
  FORMAT_META,
  Mission,
  PARENT_TAG_META,
  ParentTag,
  SpeechRate,
  StepTelemetry,
  TimeOfDay,
} from '@/lib/learning-trails';
import { speakPtBr, stopSpeech } from '@/lib/speech-ptbr';

export function TrilhaRunnerClient({
  token,
  customerId,
  childName,
  companyName,
  schoolWhatsapp,
  primaryColor,
  initialMissions,
  initialReviews,
  initialBadges,
  initialTelemetry = [],
  initialMissionId,
  contextMode = 'casa',
}: {
  token: string;
  customerId?: string;
  childName: string;
  companyName: string;
  schoolWhatsapp?: string;
  primaryColor: string;
  initialMissions: Mission[];
  initialReviews: Mission[];
  initialBadges: EarnedBadge[];
  initialTelemetry?: StepTelemetry[];
  initialMissionId?: string;
  contextMode?: 'aula' | 'casa' | 'crianca';
}) {
  const [missions, setMissions] = useState<Mission[]>(initialMissions);
  const [reviews, setReviews] = useState<Mission[]>(initialReviews);
  const [badges, setBadges] = useState<EarnedBadge[]>(initialBadges);
  const [savedTelemetry, setSavedTelemetry] = useState<StepTelemetry[]>(initialTelemetry);
  const [speechRate, setSpeechRate] = useState<SpeechRate>(1);
  const currentStage: 'aula' | 'casa' = contextMode === 'aula' ? 'aula' : 'casa';

  function getStepsForStage(m: Mission | null) {
    if (!m) return [];
    if (m.isReview) return m.steps || [];
    if (currentStage === 'casa' && Array.isArray(m.homeSteps) && m.homeSteps.length > 0) {
      return m.homeSteps;
    }
    return m.steps || [];
  }

  // Estado da missão ativa (1 foco por tela)
  const [activeMission, setActiveMission] = useState<Mission | null>(null);
  const [phase, setPhase] = useState<'trick' | 'steps' | 'child_checkin' | 'celebration' | 'parent_log'>('trick');
  const [stepIdx, setStepIdx] = useState(0);
  const [focusMode, setFocusMode] = useState(false);
  const [paused, setPaused] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [pendingOpt, setPendingOpt] = useState<number | null>(null);
  const [selectedOpt, setSelectedOpt] = useState<number | null>(null);
  const [readShieldSec, setReadShieldSec] = useState<number>(0);
  const [calmStreak, setCalmStreak] = useState<number>(0);
  const [attempts, setAttempts] = useState(0);
  const [optionChanges, setOptionChanges] = useState(0);
  const [audioReplays, setAudioReplays] = useState(0);
  const [stepSolved, setStepSolved] = useState(false);
  const [gridFoundIds, setGridFoundIds] = useState<string[]>([]);
  const [gridWrongId, setGridWrongId] = useState<string | null>(null);
  const [seqPickedIds, setSeqPickedIds] = useState<string[]>([]);
  const [seqWrong, setSeqWrong] = useState(false);
  const [collectedTelemetry, setCollectedTelemetry] = useState<StepTelemetry[]>([]);

  // Trava de Adulto (separa 100% a tela da criança da avaliação privada de Pais/Professora)
  const [adultGateOpen, setAdultGateOpen] = useState(false);
  const [adultGateChallenge, setAdultGateChallenge] = useState<{ a: number; b: number }>({ a: 7, b: 4 });
  const [adultGateAnswer, setAdultGateAnswer] = useState('');
  const [adultGateError, setAdultGateError] = useState(false);
  const [childSessionSaved, setChildSessionSaved] = useState(false);

  // Fechamento em 2 passos + Guia dos Pais em Casa
  const [childFeeling, setChildFeeling] = useState<ChildFeeling | undefined>(undefined);
  const [parentTags, setParentTags] = useState<ParentTag[]>([]);
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('tarde');
  const [caregiverRole, setCaregiverRole] = useState<'Mãe' | 'Pai' | 'Avós/Família' | 'Outro'>('Mãe');
  const [parentNote, setParentNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [showParentGuide, setShowParentGuide] = useState(false);
  const [showAdultTip, setShowAdultTip] = useState(false);
  const [lastSavedSummary, setLastSavedSummary] = useState<{
    missionTitle: string;
    caregiver: string;
    waHref: string | null;
  } | null>(null);

  // Gamificação saudável: Bônus Real Combinado com os Pais (salvo localmente por trilha)
  const [weeklyReward, setWeeklyReward] = useState('Escolher o filme ou brincadeira especial do fim de semana');
  const [editingReward, setEditingReward] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const saved = window.localStorage.getItem(`trilha_reward_${token}`);
      if (saved && saved.trim()) setWeeklyReward(saved.trim());
    } catch {}
  }, [token]);

  function saveWeeklyReward(next: string) {
    const clean = next.trim() || 'Escolher o filme ou brincadeira especial do fim de semana';
    setWeeklyReward(clean);
    setEditingReward(false);
    try {
      window.localStorage.setItem(`trilha_reward_${token}`, clean);
    } catch {}
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const completedTodayCount = [...missions, ...reviews].filter((m) => {
    const stamps = [m.completedAt, m.completedClassAt, m.completedHomeAt].filter(Boolean) as string[];
    return stamps.some((s) => String(s).slice(0, 10) === todayIso);
  }).length;
  const weekCutoffMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const completedThisWeekCount = [...missions, ...reviews].filter((m) => {
    const stamps = [m.completedAt, m.completedClassAt, m.completedHomeAt].filter(Boolean) as string[];
    return stamps.some((s) => Date.parse(s) >= weekCutoffMs);
  }).length;
  const weeklyGoal = 3;
  const weeklyProgressPct = Math.min(100, Math.round((completedThisWeekCount / weeklyGoal) * 100));

  const classBadgesCount = badges.filter((b) => b.stage === 'aula').length;
  const homeBadgesCount = badges.filter((b) => b.stage !== 'aula').length;
  const classTelCount =
    savedTelemetry.filter((t) => t.stage === 'aula').length +
    (currentStage === 'aula' ? collectedTelemetry.length : 0);
  const homeTelCount =
    savedTelemetry.filter((t) => t.stage !== 'aula').length +
    (currentStage === 'casa' ? collectedTelemetry.length : 0);
  const classStars = classBadgesCount * 3 + classTelCount;
  const homeStars = homeBadgesCount * 3 + homeTelCount;
  const totalCalmStars = classStars + homeStars;

  const stepStartRef = useRef<number>(Date.now());
  const firstActionMsRef = useRef<number | null>(null);

  useEffect(() => {
    return () => stopSpeech();
  }, []);

  // Escudo de Leitura (3s anti-chute) a cada nova etapa
  useEffect(() => {
    if (phase !== 'steps' || paused || stepSolved || readShieldSec <= 0) return;
    const t = setTimeout(() => setReadShieldSec((s) => Math.max(0, s - 1)), 1000);
    return () => clearTimeout(t);
  }, [phase, paused, stepSolved, readShieldSec]);

  // Se a professora clicou em "Fazer Agora na Aula" ou enviou link de uma missão específica, abre direto!
  useEffect(() => {
    if (!initialMissionId) return;
    const found =
      initialMissions.find((m) => m.id === initialMissionId) ||
      initialReviews.find((r) => r.id === initialMissionId);
    if (found) {
      startMission(found);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMissionId]);

  function startMission(m: Mission) {
    stopSpeech();
    setActiveMission(m);
    setPhase('trick');
    setStepIdx(0);
    setShowHint(false);
    setPendingOpt(null);
    setSelectedOpt(null);
    setReadShieldSec(3);
    setCalmStreak(0);
    setAttempts(0);
    setOptionChanges(0);
    setAudioReplays(0);
    setStepSolved(false);
    setGridFoundIds([]);
    setGridWrongId(null);
    setSeqPickedIds([]);
    setSeqWrong(false);
    setCollectedTelemetry([]);
    setChildFeeling(undefined);
    setParentTags([]);
    setParentNote('');
    setAdultGateOpen(false);
    setAdultGateAnswer('');
    setAdultGateError(false);
    setChildSessionSaved(false);
  }

  function beginSteps() {
    stopSpeech();
    setPhase('steps');
    setReadShieldSec(3);
    setPendingOpt(null);
    stepStartRef.current = Date.now();
    firstActionMsRef.current = null;
  }

  function openAdultGate() {
    const a = 6 + Math.floor(Math.random() * 4);
    const b = 3 + Math.floor(Math.random() * 5);
    setAdultGateChallenge({ a, b });
    setAdultGateAnswer('');
    setAdultGateError(false);
    setAdultGateOpen(true);
  }

  function verifyAdultGate() {
    const expected = adultGateChallenge.a * adultGateChallenge.b;
    if (Number(adultGateAnswer.trim()) === expected) {
      setAdultGateOpen(false);
      setAdultGateError(false);
      setPhase('parent_log');
    } else {
      setAdultGateError(true);
    }
  }

  function recordStepSolved(nextAttempts: number) {
    if (!activeMission) return;
    const activeStepsList = getStepsForStage(activeMission);
    const step = activeStepsList[stepIdx];
    if (!step) return;
    const now = Date.now();
    setStepSolved(true);
    const durationMs = now - stepStartRef.current;
    const firstMs = firstActionMsRef.current ?? durationMs;
    const tel: StepTelemetry = {
      id: `tel-${Date.now()}-${stepIdx}`,
      stepId: step.id,
      missionId: activeMission.id,
      missionTitle: activeMission.title,
      format: activeMission.format,
      stage: currentStage,
      isReview: Boolean(activeMission.isReview),
      timestamp: new Date().toISOString(),
      firstAttemptCorrect: nextAttempts === 1,
      attempts: nextAttempts,
      timeToFirstActionMs: firstMs,
      durationMs,
      isFastGuess: firstMs < 1500,
      hintUsed: showHint,
      audioReplays,
      optionChanges,
      parentTags: [],
    };
    setCollectedTelemetry((prev) => [...prev, tel]);
  }

  function handleSelectOption(idx: number) {
    if (!activeMission || stepSolved || paused || readShieldSec > 0) return;
    const step = getStepsForStage(activeMission)[stepIdx];
    if (!step) return;
    const now = Date.now();
    if (firstActionMsRef.current === null) {
      firstActionMsRef.current = now - stepStartRef.current;
    }
    if (selectedOpt !== null && selectedOpt !== idx) {
      setOptionChanges((c) => c + 1);
    }
    setSelectedOpt(idx);
    setPendingOpt(null);
    const nextAttempts = attempts + 1;
    setAttempts(nextAttempts);

    if (idx === step.correctIndex) {
      setCalmStreak((s) => (nextAttempts === 1 ? s + 1 : 0));
      recordStepSolved(nextAttempts);
    } else {
      setCalmStreak(0);
    }
  }

  function handleGridTap(itemId: string, isTarget: boolean) {
    if (!activeMission || stepSolved || paused) return;
    if (gridFoundIds.includes(itemId)) return;
    const step = getStepsForStage(activeMission)[stepIdx];
    if (!step) return;
    const now = Date.now();
    if (firstActionMsRef.current === null) {
      firstActionMsRef.current = now - stepStartRef.current;
    }
    if (isTarget) {
      const nextFound = [...gridFoundIds, itemId];
      setGridFoundIds(nextFound);
      setGridWrongId(null);
      const totalTargets = (step.gridItems || []).filter((g) => g.isTarget).length;
      if (nextFound.length >= totalTargets) {
        recordStepSolved(attempts + 1);
      }
    } else {
      setAttempts((a) => a + 1);
      setGridWrongId(itemId);
    }
  }

  function handleSeqTap(itemId: string) {
    if (!activeMission || stepSolved || paused) return;
    if (seqPickedIds.includes(itemId)) return;
    const step = getStepsForStage(activeMission)[stepIdx];
    if (!step) return;
    const now = Date.now();
    if (firstActionMsRef.current === null) {
      firstActionMsRef.current = now - stepStartRef.current;
    }
    const nextPicked = [...seqPickedIds, itemId];
    setSeqPickedIds(nextPicked);
    setSeqWrong(false);
    const expected = step.correctOrder || [];
    if (nextPicked.length === expected.length) {
      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);
      const allMatch = expected.every((id, i) => nextPicked[i] === id);
      if (allMatch) {
        recordStepSolved(nextAttempts);
      } else {
        setSeqWrong(true);
      }
    }
  }

  function nextStep() {
    if (!activeMission) return;
    stopSpeech();
    const activeStepsList = getStepsForStage(activeMission);
    if (stepIdx + 1 < activeStepsList.length) {
      setStepIdx((i) => i + 1);
      setPendingOpt(null);
      setSelectedOpt(null);
      setReadShieldSec(3);
      setShowHint(false);
      setAttempts(0);
      setOptionChanges(0);
      setAudioReplays(0);
      setStepSolved(false);
      setGridFoundIds([]);
      setGridWrongId(null);
      setSeqPickedIds([]);
      setSeqWrong(false);
      stepStartRef.current = Date.now();
      firstActionMsRef.current = null;
    } else {
      setPhase('child_checkin');
    }
  }

  async function handleFinishAndSave(feelingOverride?: ChildFeeling, stayOnCelebration = false) {
    if (!activeMission) return;
    setSaving(true);
    setSaveError(null);
    const finalFeeling = feelingOverride ?? childFeeling;
    try {
      const formattedNote =
        contextMode === 'aula'
          ? `[EM AULA] ${parentNote.trim() || 'Sessão acompanhada pela profissional.'}`
          : contextMode === 'crianca'
          ? `[CELULAR DA CRIANÇA] Missão concluída de forma autônoma por ${childName}.`
          : `[EM CASA · ${caregiverRole}]${parentNote.trim() ? ` ${parentNote.trim()}` : ' Atividade realizada em casa.'}`;

      const res = await fetch('/api/trilhas', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          missionId: activeMission.id,
          stage: currentStage,
          isReview: Boolean(activeMission.isReview),
          stepTelemetry: collectedTelemetry.map((t) => ({ ...t, stage: currentStage, parentTags })),
          checkIn: {
            id: `ci-${Date.now()}`,
            missionId: activeMission.id,
            missionTitle:
              currentStage === 'casa' && activeMission.homeTitle ? activeMission.homeTitle : activeMission.title,
            format: activeMission.format,
            stage: currentStage,
            isReview: Boolean(activeMission.isReview),
            timestamp: new Date().toISOString(),
            childFeeling: finalFeeling,
            parentTags,
            timeOfDay,
            parentNote: formattedNote,
          },
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.success) {
        setSaveError(json?.error || 'Não foi possível salvar agora. Tente novamente.');
        return;
      }
      setMissions(json.missions || missions);
      setReviews(json.reviews || reviews);
      setBadges(json.badges || badges);
      if (!childSessionSaved) {
        setSavedTelemetry((prev) => [
          ...prev,
          ...collectedTelemetry.map((t) => ({ ...t, stage: currentStage, parentTags })),
        ]);
        setChildSessionSaved(true);
      }

      if (stayOnCelebration) {
        setPhase('celebration');
        return;
      }

      if (contextMode === 'casa') {
        const digits = String(schoolWhatsapp || '').replace(/\D/g, '');
        const fullPhone = digits.length >= 10 ? (digits.startsWith('55') ? digits : `55${digits}`) : '';
        const tagsTxt =
          parentTags.length > 0
            ? parentTags.map((t) => PARENT_TAG_META[t].label).join(', ')
            : 'Concluída com tranquilidade';
        const waText = [
          `Olá! Aqui é ${caregiverRole === 'Pai' ? 'o Pai' : caregiverRole === 'Mãe' ? 'a Mãe' : caregiverRole} de *${childName}*.`,
          `Acabamos de fazer a missão *${activeMission.title}* em casa!`,
          `Como foi: ${tagsTxt}.`,
          parentNote.trim() ? `Observação: ${parentNote.trim()}` : '',
        ]
          .filter(Boolean)
          .join('\n');
        const waHref = fullPhone
          ? `https://wa.me/${fullPhone}?text=${encodeURIComponent(waText)}`
          : `https://wa.me/?text=${encodeURIComponent(waText)}`;
        setLastSavedSummary({
          missionTitle: activeMission.title,
          caregiver: caregiverRole,
          waHref,
        });
      }
      setActiveMission(null);
    } catch {
      setSaveError('Sem conexão ao salvar. Verifique a internet e toque novamente.');
    } finally {
      setSaving(false);
    }
  }

  const pendingReviews = reviews.filter((r) => !r.completedAt);

  // ==================== TELA INICIAL DA CRIANÇA ====================
  if (!activeMission) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] text-slate-900 pb-12">
        {contextMode === 'aula' && (
          <div className="bg-emerald-900 text-white px-4 py-2.5 text-xs flex items-center justify-between gap-2">
            <span className="font-bold">👩‍🏫 Modo Sessão em Aula (com a Professora / Profissional)</span>
            <a
              href={customerId ? `/trilhas?aluno=${customerId}` : '/trilhas'}
              className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 font-semibold"
            >
              ← Voltar ao Painel da Professora
            </a>
          </div>
        )}
        <header className="px-4 py-5 text-white" style={{ backgroundColor: primaryColor }}>
          <div className="max-w-2xl mx-auto">
            <p className="text-[11px] uppercase tracking-wider text-white/80 font-bold">
              {companyName} · Trilha de Aprendizagem
            </p>
            <h1 className="text-2xl font-bold mt-0.5">Olá, {childName}! 🌟</h1>
            <p className="text-xs text-white/90 mt-1">
              🦉 Corujinha diz: faça <strong>1 missão com calma por dia</strong> para ganhar Estrelas de Calma!
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 font-bold">
                ⭐ {totalCalmStars} Estrelas no Total
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 font-semibold">
                👩‍🏫 Sala: {classStars}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 font-semibold">
                🏠 Casa: {homeStars}
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 font-bold">
                🏅 {badges.length} {badges.length === 1 ? 'Selo' : 'Selos'}
              </span>
              {completedTodayCount > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-400/25 border border-emerald-200/40 font-bold">
                  ✅ Meta de hoje batida!
                </span>
              )}
            </div>
          </div>
        </header>

        <main className="max-w-2xl mx-auto px-4 pt-5 space-y-5">
          {/* Meta Diária Saudável (evita sobrecarga / cansaço) */}
          {completedTodayCount > 0 && (
            <section className="bg-amber-50 border-2 border-amber-200 rounded-3xl p-4 flex items-center gap-3 text-xs">
              <div className="text-3xl shrink-0">🦉</div>
              <div>
                <p className="font-bold text-amber-950 text-sm">
                  Meta de hoje batida, {childName}! 🌟
                </p>
                <p className="text-amber-900 mt-0.5">
                  Você já treinou seu cérebro com calma hoje. Não precisa fazer tudo de uma vez — amanhã tem mais!
                </p>
              </div>
            </section>
          )}

          {/* Meta da Semana com Bônus Real Combinado com Mãe/Pai */}
          <section className="bg-white border-2 border-[#E8E2D9] rounded-3xl p-4 space-y-2.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-slate-900 text-sm">
                🎁 Missão da Semana ({Math.min(completedThisWeekCount, weeklyGoal)}/{weeklyGoal})
              </div>
              {contextMode === 'casa' && !editingReward && (
                <button
                  type="button"
                  onClick={() => setEditingReward(true)}
                  className="text-[11px] font-bold text-emerald-800 hover:underline"
                >
                  ✏️ Combinar bônus
                </button>
              )}
            </div>
            <div className="w-full h-3 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${weeklyProgressPct}%`, backgroundColor: primaryColor }}
              />
            </div>
            {editingReward ? (
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <input
                  type="text"
                  defaultValue={weeklyReward}
                  id="weekly-reward-input"
                  className="flex-1 h-9 px-3 rounded-xl border border-slate-300 text-slate-900"
                  placeholder="Ex: Escolher o filme de sexta, fazer bolo juntos..."
                />
                <button
                  type="button"
                  onClick={() => {
                    const el = document.getElementById('weekly-reward-input') as HTMLInputElement | null;
                    saveWeeklyReward(el?.value || weeklyReward);
                  }}
                  className="h-9 px-3.5 rounded-xl bg-slate-900 text-white font-bold"
                >
                  Salvar bônus
                </button>
              </div>
            ) : (
              <p className="text-slate-600">
                {completedThisWeekCount >= weeklyGoal ? (
                  <strong className="text-emerald-800">
                    🎉 Bônus liberado! Prêmio combinado: {weeklyReward}
                  </strong>
                ) : (
                  <>
                    <strong>Bônus combinado com Mãe/Pai:</strong> {weeklyReward}
                  </>
                )}
              </p>
            )}
          </section>
          {/* Confirmação pós-sessão com retorno pronto p/ Professora */}
          {lastSavedSummary && contextMode === 'casa' && (
            <section className="bg-emerald-50 border-2 border-emerald-300 rounded-3xl p-4 space-y-2.5 text-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-bold text-emerald-950 text-sm">
                    🎉 Sessão salva ({lastSavedSummary.caregiver})!
                  </p>
                  <p className="text-emerald-900 mt-0.5">
                    A missão <strong>{lastSavedSummary.missionTitle}</strong> foi registrada no histórico de{' '}
                    <strong>{childName}</strong> e a professora já consegue acompanhar a evolução.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setLastSavedSummary(null)}
                  className="text-emerald-700 font-bold px-2 py-0.5 rounded hover:bg-emerald-100"
                >
                  ✕
                </button>
              </div>
              {lastSavedSummary.waHref && (
                <a
                  href={lastSavedSummary.waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold transition"
                >
                  📲 Avisar a Professora no WhatsApp (opcional)
                </a>
              )}
            </section>
          )}

          {/* Guia Rápido para os Pais (Como conduzir em casa) */}
          {contextMode === 'casa' && (
            <section className="bg-white border border-[#E8E2D9] rounded-3xl p-4 space-y-2.5 text-xs">
              <button
                type="button"
                onClick={() => setShowParentGuide((v) => !v)}
                className="w-full flex items-center justify-between gap-2 text-left"
              >
                <span className="font-bold text-slate-900 text-sm">
                  👨‍👩‍👧 Guia rápido para Mãe / Pai — Como conduzir hoje (10 min)
                </span>
                <span className="text-[11px] font-semibold text-slate-500">
                  {showParentGuide ? 'Ocultar ▲' : 'Ver guia ▼'}
                </span>
              </button>
              {showParentGuide && (
                <div className="space-y-2 pt-2 border-t border-slate-100 text-slate-700 leading-relaxed">
                  <p>
                    <strong>1. Antes de começar:</strong> escolha um cantinho calmo (sem TV) e combine que será
                    rapidinho — <strong>1 missão por dia</strong> já faz muita diferença.
                  </p>
                  <p>
                    <strong>2. Durante a atividade:</strong> deixe {childName} tentar primeiro sem dar a resposta
                    pronta. Usem o botão <strong>🔊 Ouvir</strong> e a <strong>💡 Dica</strong> juntos. Se cansar ou
                    ficar agitada, use a <strong>Pausa da Calma</strong> sem culpa.
                  </p>
                  <p>
                    <strong>3. Elogie o esforço:</strong> em vez de cobrar rapidez, valorize a calma (
                    <em>&ldquo;Gostei de ver você olhando com atenção!&rdquo;</em>).
                  </p>
                  <p>
                    <strong>4. No final (20s):</strong> marque quem acompanhou (<strong>Mãe, Pai ou Família</strong>) e
                    como ela reagiu — assim a professora e as duas casas mantêm a mesma continuidade.
                  </p>
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(
                        `Oi, ${childName}! 🌟 Aqui está o seu link da missão de hoje:\n\n${
                          typeof window !== 'undefined' ? window.location.origin : 'https://www.sfsolution.com.br'
                        }/trilha?token=${token}&mode=crianca`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
                    >
                      📱 Enviar visão só da criança p/ celular dela
                    </a>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Figurinhas conquistadas */}
          <section className="bg-white border border-[#E8E2D9] rounded-3xl p-4 space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Suas Figurinhas ({badges.length})
            </h2>
            {badges.length === 0 ? (
              <p className="text-xs text-slate-500">Complete sua primeira missão para ganhar sua primeira figurinha!</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {badges.map((b) => (
                  <span key={b.id} className="inline-flex items-center gap-1.5 bg-[#FAF8F5] border border-[#E8E2D9] px-3 py-1.5 rounded-full text-xs font-bold">
                    <span>{b.icon}</span> {b.name}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* Revisões D+1 Pendentes */}
          {pendingReviews.length > 0 && (
            <section className="bg-amber-50 border-2 border-amber-200 rounded-3xl p-4 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-amber-900 flex items-center gap-1.5">
                <Sparkles className="w-4 h-4" /> Revisões D+1 Pendentes (Memória Viva)
              </h2>
              <div className="space-y-2">
                {pendingReviews.map((rev) => (
                  <button
                    key={rev.id}
                    type="button"
                    onClick={() => startMission(rev)}
                    className="w-full text-left bg-white border border-amber-200 hover:border-amber-400 rounded-2xl p-3.5 flex items-center justify-between gap-2 transition"
                  >
                    <div>
                      <p className="font-bold text-slate-900 text-sm">{rev.title}</p>
                      <p className="text-xs text-slate-500">{rev.steps.length} perguntas rápidas · ~{rev.estimatedMinutes} min</p>
                    </div>
                    <span className="px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-bold shrink-0">
                      Fazer revisão
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Missões organizadas em Jornada Clara: Próxima Agora -> Próximas -> Concluídas */}
          {(() => {
            const fmtDate = (iso?: string) => {
              if (!iso) return null;
              const d = new Date(iso);
              if (Number.isNaN(d.getTime())) return null;
              return d.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
            };

            const indexed = missions.map((m, idx) => {
              const classDone = Boolean(m.completedClassAt);
              const homeDone = Boolean(m.completedHomeAt || (!m.completedClassAt && m.completedAt));
              const stageDone = currentStage === 'aula' ? classDone : homeDone;
              const doneDate = fmtDate(
                currentStage === 'aula'
                  ? m.completedClassAt
                  : m.completedHomeAt || (!m.completedClassAt ? m.completedAt : undefined)
              );
              const displayTitle = currentStage === 'casa' && m.homeTitle ? m.homeTitle : m.title;
              return { m, order: idx + 1, classDone, homeDone, stageDone, doneDate, displayTitle };
            });

            const nextMission = indexed.find((it) => !it.stageDone) || null;
            const upcomingMissions = indexed.filter(
              (it) => !it.stageDone && (!nextMission || it.m.id !== nextMission.m.id)
            );
            const completedMissions = indexed.filter((it) => it.stageDone);

            return (
              <section className="space-y-6">
                {/* 1. PRÓXIMA MISSÃO EM DESTAQUE */}
                {nextMission && (() => {
                  const meta = FORMAT_META[nextMission.m.format];
                  return (
                    <div className="space-y-2">
                      <h2 className="text-xs font-black uppercase tracking-wider text-emerald-800">
                        🎯 {currentStage === 'aula' ? 'Próxima aula em sala' : 'Sua próxima missão agora'}
                      </h2>
                      <div className="rounded-3xl border-2 border-emerald-500 bg-white p-5 shadow-sm space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-700 text-white text-xs font-black">
                            Missão {nextMission.order}
                          </span>
                          <span className="text-xs font-semibold text-slate-500">
                            {meta.emoji} {meta.label} · ~{nextMission.m.estimatedMinutes || 5} min
                          </span>
                        </div>
                        <h3 className="text-lg font-extrabold text-slate-900">
                          {nextMission.m.badgeIcon} {nextMission.displayTitle}
                        </h3>
                        <p className="text-xs text-slate-600 leading-relaxed">{nextMission.m.description}</p>
                        <button
                          type="button"
                          onClick={() => startMission(nextMission.m)}
                          className={`w-full min-h-[50px] rounded-2xl text-sm font-black transition ${meta.buttonBg}`}
                        >
                          ▶ Começar Missão {nextMission.order} Agora
                        </button>
                      </div>
                    </div>
                  );
                })()}

                {/* 2. PRÓXIMAS NA FILA (LISTA VERTICAL LIMPA E NUMERADA) */}
                {upcomingMissions.length > 0 && (
                  <div className="space-y-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      🗺️ Próximas na jornada ({upcomingMissions.length})
                    </h2>
                    <div className="space-y-2">
                      {upcomingMissions.map((it) => {
                        const meta = FORMAT_META[it.m.format];
                        return (
                          <button
                            key={it.m.id}
                            type="button"
                            onClick={() => startMission(it.m)}
                            className="w-full text-left bg-white border border-slate-200 hover:border-emerald-400 rounded-2xl p-3.5 flex items-center justify-between gap-3 transition"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                                <span className="font-bold text-slate-700">Missão {it.order}</span>
                                <span>·</span>
                                <span>{meta.emoji} ~{it.m.estimatedMinutes || 5} min</span>
                              </div>
                              <p className="text-sm font-bold text-slate-900 truncate">
                                {it.m.badgeIcon} {it.displayTitle}
                              </p>
                            </div>
                            <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold shrink-0">
                              Abrir →
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* 3. MISSÕES CONCLUÍDAS (COM DATA) */}
                {completedMissions.length > 0 && (
                  <div className="space-y-2">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                      🏆 Concluídas ({completedMissions.length})
                    </h2>
                    <div className="space-y-2">
                      {completedMissions.map((it) => (
                        <button
                          key={it.m.id}
                          type="button"
                          onClick={() => startMission(it.m)}
                          className="w-full text-left bg-emerald-50/40 border border-emerald-200/80 hover:border-emerald-400 rounded-2xl p-3.5 flex items-center justify-between gap-3 transition"
                        >
                          <div className="min-w-0 space-y-0.5">
                            <div className="flex items-center gap-2 text-[11px]">
                              <span className="font-bold text-emerald-800">Missão {it.order}</span>
                              <span className="text-emerald-700 font-semibold">
                                ✓ Feita{it.doneDate ? ` em ${it.doneDate}` : ''} · ⭐
                              </span>
                            </div>
                            <p className="text-sm font-semibold text-slate-800 truncate">
                              {it.m.badgeIcon} {it.displayTitle}
                            </p>
                          </div>
                          <span className="text-xs font-semibold text-emerald-700 shrink-0">
                            Refazer
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            );
          })()}
        </main>
      </div>
    );
  }

  const meta = FORMAT_META[activeMission.format];
  const activeSteps = getStepsForStage(activeMission);
  const currentStep = activeSteps[stepIdx];

  // ==================== EXECUÇÃO DA MISSÃO (1 FOCO POR TELA) ====================
  return (
    <div className="min-h-screen bg-[#FAF8F5] text-slate-900">
      {contextMode === 'aula' && !focusMode && (
        <div className="bg-emerald-900 text-white px-4 py-2.5 text-xs flex items-center justify-between gap-2 mb-4">
          <span className="font-bold">👩‍🏫 Modo Sessão em Aula · {activeMission.title}</span>
          <a
            href={customerId ? `/trilhas?aluno=${customerId}` : '/trilhas'}
            className="px-3 py-1 rounded-lg bg-white/15 hover:bg-white/25 font-semibold"
          >
            ← Voltar ao Painel da Professora
          </a>
        </div>
      )}
      {contextMode === 'casa' && !focusMode && (
        <div className="bg-[#EFECE6] border-b border-[#E2DCD2] px-4 py-2 text-xs text-slate-800 mb-3">
          <div className="max-w-2xl mx-auto flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-700">
                🏠 Em casa com {childName} · <strong>{activeMission.title}</strong>
              </span>
              <button
                type="button"
                onClick={() => setShowAdultTip((v) => !v)}
                className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 font-bold text-[11px] text-slate-800 shrink-0"
              >
                {showAdultTip ? 'Fechar dica ▲' : '👨‍👩‍👧 Dica p/ Pais'}
              </button>
            </div>
            {showAdultTip && (
              <div className="bg-white rounded-xl border border-slate-200 p-3 space-y-1.5 text-[11px] text-slate-700 leading-relaxed">
                {activeMission.homeParentGoal && (
                  <p className="bg-amber-50 border border-amber-200 rounded-lg p-2 text-amber-950">
                    <strong>🏠 Supervisão deste Par de Casa:</strong> {activeMission.homeParentGoal}
                  </p>
                )}
                <p>
                  <strong>Função treinada:</strong>{' '}
                  {activeMission.cognitiveDomain || `${meta.trickTitle} (${activeMission.subject})`}
                </p>
                {activeMission.scientificBasis && (
                  <p className="text-[10px] text-slate-500">
                    <strong>Base técnica:</strong> {activeMission.scientificBasis}
                  </p>
                )}
                {activeMission.schoolTransferTip && (
                  <p className="bg-emerald-50 border border-emerald-200 rounded-lg p-2 text-emerald-950">
                    <strong>📚 Como levar para o caderno/escola:</strong> {activeMission.schoolTransferTip}
                  </p>
                )}
                <p>
                  <strong>Se {childName} travar ou chutar rápido:</strong> diga com calma{' '}
                  <em>&ldquo;Vamos ouvir de novo e olhar a regra com calma antes de escolher?&rdquo;</em> e aperte{' '}
                  <strong>🔊 Ouvir</strong> ou <strong>💡 Dica</strong>.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
      <div className="max-w-xl mx-auto space-y-5 px-4 py-6">
        {!focusMode && (
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => {
                stopSpeech();
                setActiveMission(null);
              }}
              className="text-xs font-semibold text-slate-600 inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-4 h-4" /> Voltar
            </button>
            <span className={`text-xs font-bold px-3 py-1 rounded-full ${meta.badgeBg}`}>
              {meta.emoji} {meta.trickTitle}
            </span>
          </div>
        )}

        {/* PASSO 0: Cartão do Truque de Aprendizagem de Hoje */}
        {phase === 'trick' && (
          <div className="bg-white border-2 border-[#E8E2D9] rounded-3xl p-6 space-y-4 text-center">
            <div className="text-4xl">{meta.emoji}</div>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {currentStage === 'aula'
                ? 'Etapa 1 · Prática em Sala com a Professora'
                : 'Etapa 2 · Par Complementar de Casa'}
            </p>
            <h2 className="text-2xl font-bold text-slate-900">
              {currentStage === 'casa' && activeMission.homeTitle ? activeMission.homeTitle : meta.trickTitle}
            </h2>
            <p className="text-base text-slate-700 leading-relaxed">{meta.trickDescription}</p>
            <button
              type="button"
              onClick={beginSteps}
              className={`w-full min-h-[52px] rounded-2xl text-base font-bold transition ${meta.buttonBg}`}
            >
              Começar {currentStage === 'aula' ? 'aula de sala' : 'par de casa'} ({activeSteps.length}{' '}
              {activeSteps.length === 1 ? 'etapa' : 'etapas'})
            </button>
          </div>
        )}

        {/* PASSO 1: Perguntas (1 foco por tela) */}
        {phase === 'steps' && currentStep && (
          <div className="bg-white border-2 border-[#E8E2D9] rounded-3xl p-6 space-y-5">
            {/* Progresso + Apoios */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-500">
                Etapa {stepIdx + 1} de {activeSteps.length}
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setAudioReplays((a) => a + 1);
                    speakPtBr(`${currentStep.contextText || ''} ${currentStep.prompt}`, speechRate);
                  }}
                  className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 font-semibold inline-flex items-center gap-1"
                >
                  <Volume2 className="w-4 h-4" /> Ouvir
                </button>
                <button
                  type="button"
                  onClick={() => setSpeechRate((r) => (r === 1 ? 0.85 : r === 0.85 ? 1.15 : 1))}
                  className="h-9 px-2.5 rounded-xl border border-slate-200 bg-slate-50 font-semibold"
                >
                  {speechRate}x
                </button>
                <button
                  type="button"
                  onClick={() => setFocusMode((f) => !f)}
                  className={`h-9 px-2.5 rounded-xl border font-semibold inline-flex items-center gap-1 ${focusMode ? 'bg-slate-900 text-white' : 'border-slate-200 bg-slate-50'}`}
                >
                  <Eye className="w-3.5 h-3.5" /> Foco
                </button>
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="h-9 px-2.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-900 font-semibold inline-flex items-center gap-1"
                >
                  <Lightbulb className="w-3.5 h-3.5" /> Dica
                </button>
                <button
                  type="button"
                  onClick={() => setPaused((p) => !p)}
                  className={`h-9 px-2.5 rounded-xl border font-semibold inline-flex items-center gap-1 ${paused ? 'bg-sky-600 text-white border-sky-600' : 'border-sky-200 bg-sky-50 text-sky-900'}`}
                  title="Pausa da Calma"
                >
                  {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
                  <span>{paused ? 'Retomar' : 'Calma'}</span>
                </button>
              </div>
            </div>

            {paused ? (
              <div className="p-6 rounded-2xl bg-sky-50 border-2 border-sky-200 text-center space-y-4">
                <div className="text-4xl">🫧</div>
                <h3 className="text-xl font-bold text-sky-950">Pausa da Calma</h3>
                <p className="text-sm text-sky-900 leading-relaxed max-w-sm mx-auto">
                  Não precisa ter pressa. Faça 3 respirações bem calmas antes de voltar:
                </p>
                <div className="grid grid-cols-3 gap-2 max-w-sm mx-auto text-xs font-bold">
                  <div className="bg-white border border-sky-200 rounded-xl p-3 text-sky-900">
                    1. Inspira<br /><span className="text-sky-600">3 seg</span>
                  </div>
                  <div className="bg-white border border-sky-200 rounded-xl p-3 text-sky-900">
                    2. Segura<br /><span className="text-sky-600">2 seg</span>
                  </div>
                  <div className="bg-white border border-sky-200 rounded-xl p-3 text-sky-900">
                    3. Solta<br /><span className="text-sky-600">4 seg</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPaused(false)}
                  className="min-h-[48px] px-6 rounded-2xl bg-sky-700 hover:bg-sky-800 text-white font-bold text-sm"
                >
                  Estou pronta para continuar
                </button>
              </div>
            ) : (
            <>

            {/* Barra de progresso visual */}
            <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.round(((stepIdx + (stepSolved ? 1 : 0)) / Math.max(1, activeSteps.length)) * 100)}%`,
                  backgroundColor: primaryColor,
                }}
              />
            </div>

            {currentStep.contextText && (
              <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D9] text-base text-slate-800 leading-relaxed">
                {currentStep.highlightWord && currentStep.contextText.includes(currentStep.highlightWord) ? (
                  <>
                    {currentStep.contextText.split(currentStep.highlightWord)[0]}
                    <mark className="px-1.5 py-0.5 rounded-lg bg-amber-200 text-amber-950 font-bold">
                      {currentStep.highlightWord}
                    </mark>
                    {currentStep.contextText.split(currentStep.highlightWord).slice(1).join(currentStep.highlightWord)}
                  </>
                ) : (
                  currentStep.contextText
                )}
              </div>
            )}

            {currentStep.visualSchema && (
              <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#E8E2D9] space-y-2">
                {currentStep.visualSchema.title && (
                  <p className="text-xs font-bold text-slate-500">{currentStep.visualSchema.title}</p>
                )}
                <div className="grid grid-cols-3 gap-2">
                  {currentStep.visualSchema.items.map((it, idx) => (
                    <div key={idx} className="bg-white rounded-xl p-3 text-center border border-[#E8E2D9]">
                      <span className="text-2xl block">{it.emoji}</span>
                      <span className="text-xs font-semibold text-slate-800 mt-1 block">{it.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <h3 className="text-xl font-bold text-slate-900 leading-snug">{currentStep.prompt}</h3>

            {/* Escudo de Leitura (3s anti-chute) & Combo Detetive */}
            {!stepSolved && readShieldSec > 0 && (
              <div className="p-3 rounded-2xl bg-sky-50 border border-sky-200 text-xs font-bold text-sky-900 flex items-center justify-between gap-2">
                <span>🔎 Modo Detetive: leia a pergunta com calma antes de escolher...</span>
                <span className="px-2.5 py-0.5 rounded-full bg-sky-700 text-white shrink-0">
                  {readShieldSec}s
                </span>
              </div>
            )}
            {calmStreak >= 2 && !stepSolved && (
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-100 border border-amber-300 text-amber-950 text-xs font-black">
                🔥 Combo Detetive x{calmStreak} · Leitura com calma!
              </div>
            )}

            {showHint && (
              <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-sm text-amber-950">
                💡 <strong>Dica:</strong> {currentStep.hint}
              </div>
            )}

            {/* MECÂNICA 1: Caça-Detalhes Visual (visual_grid) */}
            {currentStep.kind === 'visual_grid' && Array.isArray(currentStep.gridItems) && (
              <div className="space-y-3">
                <p className="text-xs font-bold text-slate-500">
                  Encontrados: {gridFoundIds.length} de {currentStep.gridItems.filter((g) => g.isTarget).length}
                </p>
                <div className="grid grid-cols-3 gap-2.5">
                  {currentStep.gridItems.map((item) => {
                    const isFound = gridFoundIds.includes(item.id);
                    const isWrong = gridWrongId === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={paused || isFound || readShieldSec > 0}
                        onClick={() => handleGridTap(item.id, Boolean(item.isTarget))}
                        className={`min-h-[84px] p-3 rounded-2xl border-2 flex flex-col items-center justify-center gap-1 transition ${
                          isFound
                            ? 'bg-emerald-50 border-emerald-500 text-emerald-950 scale-[0.98]'
                            : isWrong
                            ? 'bg-amber-50 border-amber-400 text-amber-950'
                            : 'bg-white border-slate-200 hover:border-slate-400 text-slate-900'
                        }`}
                      >
                        <span className="text-3xl">{item.emoji}</span>
                        <span className="text-xs font-bold">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
                {gridWrongId && !stepSolved && (
                  <p className="text-sm font-medium text-amber-900 bg-amber-50 rounded-2xl p-3">
                    Olho atento! Esse não era o alvo — procure com calma ou toque em <strong>Dica</strong>.
                  </p>
                )}
              </div>
            )}

            {/* MECÂNICA 2: Organizar em Ordem (sequence) */}
            {currentStep.kind === 'sequence' && Array.isArray(currentStep.sequenceItems) && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-500">
                    Toque na ordem certa ({seqPickedIds.length} de {currentStep.sequenceItems.length})
                  </span>
                  {seqPickedIds.length > 0 && !stepSolved && (
                    <button
                      type="button"
                      onClick={() => {
                        setSeqPickedIds([]);
                        setSeqWrong(false);
                      }}
                      className="text-slate-600 underline font-semibold"
                    >
                      Recomeçar ordem
                    </button>
                  )}
                </div>
                <div className="space-y-2">
                  {currentStep.sequenceItems.map((item) => {
                    const orderPos = seqPickedIds.indexOf(item.id);
                    const isPicked = orderPos !== -1;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        disabled={paused || isPicked || stepSolved || readShieldSec > 0}
                        onClick={() => handleSeqTap(item.id)}
                        className={`w-full min-h-[56px] px-4 py-3 rounded-2xl border-2 flex items-center justify-between gap-3 text-left transition ${
                          isPicked
                            ? stepSolved
                              ? 'bg-emerald-50 border-emerald-500 text-emerald-950'
                              : seqWrong
                              ? 'bg-amber-50 border-amber-400 text-amber-950'
                              : 'bg-sky-50 border-sky-400 text-sky-950'
                            : 'bg-white border-slate-200 hover:border-slate-400 text-slate-900'
                        }`}
                      >
                        <span className="flex items-center gap-3 text-base font-bold">
                          <span className="text-2xl">{item.emoji}</span>
                          {item.label}
                        </span>
                        {isPicked && (
                          <span className="w-7 h-7 rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center shrink-0">
                            {orderPos + 1}º
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
                {seqWrong && !stepSolved && (
                  <p className="text-sm font-medium text-amber-900 bg-amber-50 rounded-2xl p-3">
                    Quase! A ordem ficou um pouquinho trocada. Toque em <strong>Recomeçar ordem</strong> e tente de novo com calma.
                  </p>
                )}
              </div>
            )}

            {/* MECÂNICA 3: Escolha Guiada em 2 Toques (Selecionar -> Conferir) */}
            {(!currentStep.kind || currentStep.kind === 'choice') && Array.isArray(currentStep.options) && (
              <div className="space-y-2.5">
                {currentStep.options.map((opt: any, idx: number) => {
                  const optLabel = typeof opt === 'string' ? opt : opt?.label || String(opt);
                  const isPending = pendingOpt === idx && !stepSolved;
                  const isSelected = selectedOpt === idx;
                  const isCorrect = idx === currentStep.correctIndex;
                  let cls = 'bg-white border-slate-200 hover:border-slate-400 text-slate-900';
                  if (stepSolved && isCorrect) cls = 'bg-emerald-50 border-emerald-500 text-emerald-950';
                  else if (isPending) cls = 'bg-sky-50 border-sky-500 ring-2 ring-sky-200 text-sky-950';
                  else if (isSelected && !isCorrect) cls = 'bg-amber-50 border-amber-400 text-amber-950';
                  return (
                    <button
                      key={idx}
                      type="button"
                      disabled={paused || stepSolved || readShieldSec > 0}
                      onClick={() => setPendingOpt(idx)}
                      className={`w-full min-h-[56px] px-5 py-3 rounded-2xl border-2 text-left text-lg font-bold transition disabled:opacity-60 ${cls}`}
                    >
                      {optLabel}
                    </button>
                  );
                })}
                {pendingOpt !== null && !stepSolved && readShieldSec === 0 && (
                  <button
                    type="button"
                    onClick={() => handleSelectOption(pendingOpt)}
                    className={`w-full min-h-[52px] rounded-2xl text-base font-black shadow-sm transition ${meta.buttonBg}`}
                  >
                    ✓ Tenho certeza! Conferir resposta
                  </button>
                )}
              </div>
            )}

            {selectedOpt !== null && !stepSolved && (
              <div className="text-sm font-medium text-amber-950 bg-amber-50 border border-amber-200 rounded-2xl p-3.5 space-y-2">
                <p>
                  Quase! Respire 3 segundos — <strong>por que será que não bateu?</strong>
                </p>
                <div className="flex flex-wrap gap-1.5 text-xs">
                  <button
                    type="button"
                    onClick={() => setShowHint(true)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 font-bold text-amber-900 hover:bg-amber-100"
                  >
                    ⚡ Li rápido demais
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowHint(true)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 font-bold text-amber-900 hover:bg-amber-100"
                  >
                    🔍 Pulei uma palavra da regra
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowHint(true)}
                    className="px-2.5 py-1 rounded-lg bg-white border border-amber-300 font-bold text-amber-900 hover:bg-amber-100"
                  >
                    💡 Quero ver a dica
                  </button>
                </div>
              </div>
            )}

            {stepSolved && (
              <div className="space-y-3">
                <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-950 font-medium space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-wide px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900">
                    {attempts <= 1
                      ? `⭐⭐⭐ +3 Estrelas Douradas · Leitura com Calma!${calmStreak >= 2 ? ` (Combo x${calmStreak})` : ''}`
                      : '⭐ +1 Estrela de Persistência · Na próxima, leia com calma!'}
                  </div>
                  <p>🦉 {currentStep.explanation}</p>
                </div>
                <button
                  type="button"
                  onClick={nextStep}
                  className={`w-full min-h-[52px] rounded-2xl text-base font-bold ${meta.buttonBg}`}
                >
                  {stepIdx + 1 < activeSteps.length ? 'Próxima etapa →' : 'Concluir e ganhar estrelas 🎉'}
                </button>
              </div>
            )}
            </>
            )}
          </div>
        )}

        {/* FECHAMENTO PASSO 1: Check-in lúdico da criança (salva direto e mostra comemoração, SEM expor avaliação de adultos) */}
        {phase === 'child_checkin' && (
          <div className="bg-white border-2 border-[#E8E2D9] rounded-3xl p-6 space-y-4 text-center">
            <div className="text-4xl">{activeMission.badgeIcon}</div>
            <h2 className="text-xl font-bold text-slate-900">
              Parabéns, {childName}! Como foi aprender usando o {meta.trickTitle}?
            </h2>
            <div className="space-y-2.5">
              {(Object.keys(CHILD_FEELING_META) as ChildFeeling[]).map((k) => {
                const fm = CHILD_FEELING_META[k];
                return (
                  <button
                    key={k}
                    type="button"
                    disabled={saving}
                    onClick={() => {
                      setChildFeeling(k);
                      handleFinishAndSave(k, true);
                    }}
                    className={`w-full min-h-[54px] rounded-2xl border-2 text-base font-bold transition disabled:opacity-60 ${
                      childFeeling === k ? fm.activeClass : 'bg-[#FAF8F5] border-[#E8E2D9] hover:border-slate-400'
                    }`}
                  >
                    {fm.emoji} {fm.label}
                  </button>
                );
              })}
            </div>
            {saving && <p className="text-xs font-semibold text-slate-500">Guardando suas estrelas...</p>}
          </div>
        )}

        {/* TELA DE COMEMORAÇÃO DA CRIANÇA (100% livre de avaliação de adultos; acesso adulto só via Trava 🔒) */}
        {phase === 'celebration' && (
          <div className="bg-white border-2 border-emerald-200 rounded-3xl p-6 space-y-5 text-center">
            <div className="text-5xl">{activeMission.badgeIcon || '🏆'}</div>
            <div className="space-y-1.5">
              <span className="inline-block px-3 py-1 rounded-full bg-amber-100 text-amber-900 text-xs font-black uppercase tracking-wider">
                ⭐⭐⭐ Missão Concluída!
              </span>
              <h2 className="text-2xl font-black text-slate-900">
                Mandou muito bem, {childName}!
              </h2>
              <p className="text-sm text-slate-600">
                Suas estrelas e sua figurinha nova já estão salvas no seu painel!
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveMission(null);
                setPhase('trick');
              }}
              className={`w-full min-h-[52px] rounded-2xl text-base font-bold ${meta.buttonBg}`}
            >
              Ver minhas Estrelas e Missões →
            </button>

            {/* Acesso discreto e protegido por Trava de Adulto (NUNCA aparece no modo criança) */}
            {contextMode !== 'crianca' && (
              <div className="pt-4 border-t border-slate-100">
                {!adultGateOpen ? (
                  <button
                    type="button"
                    onClick={openAdultGate}
                    className="text-[11px] font-semibold text-slate-400 hover:text-slate-600 inline-flex items-center gap-1"
                  >
                    🔒 {contextMode === 'aula' ? 'Área da Professora (Registro Privado)' : 'Área dos Pais (Registro Privado)'}
                  </button>
                ) : (
                  <div className="max-w-xs mx-auto p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2.5 text-left">
                    <p className="text-[11px] font-bold text-slate-700">
                      🔒 Trava de Adulto — resolva para abrir o registro privado:
                    </p>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-black text-slate-900 shrink-0">
                        {adultGateChallenge.a} × {adultGateChallenge.b} =
                      </span>
                      <input
                        type="number"
                        inputMode="numeric"
                        value={adultGateAnswer}
                        onChange={(e) => {
                          setAdultGateAnswer(e.target.value);
                          setAdultGateError(false);
                        }}
                        className="w-20 h-9 px-2.5 rounded-lg border border-slate-300 bg-white text-sm font-bold"
                        placeholder="?"
                      />
                      <button
                        type="button"
                        onClick={verifyAdultGate}
                        className="h-9 px-3 rounded-lg bg-slate-900 text-white text-xs font-bold"
                      >
                        Abrir
                      </button>
                    </div>
                    {adultGateError && (
                      <p className="text-[11px] text-rose-600 font-semibold">Resposta incorreta. Tente novamente.</p>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* FECHAMENTO PASSO 2: Registro privado (adaptado para Em Aula vs Em Casa) */}
        {phase === 'parent_log' && (
          <div className="bg-white border-2 border-[#E8E2D9] rounded-3xl p-6 space-y-4 text-xs">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                {contextMode === 'aula'
                  ? '👩‍🏫 Registro rápido da Professora / Profissional (Sessão em Aula)'
                  : '🏠 Registro rápido e privado dos Pais (Exercício em Casa)'}
              </p>
              <h2 className="text-base font-bold text-slate-900 mt-0.5">
                {contextMode === 'aula'
                  ? `Como ${childName} respondeu durante a aula de hoje?`
                  : `Como você observou ${childName} fazendo o exercício em casa?`}
              </h2>
            </div>

            {contextMode === 'casa' && (
              <div className="space-y-1.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Quem acompanhou {childName} hoje?
                </p>
                <div className="flex flex-wrap gap-2">
                  {(['Mãe', 'Pai', 'Avós/Família', 'Outro'] as const).map((role) => (
                    <button
                      key={role}
                      type="button"
                      onClick={() => setCaregiverRole(role)}
                      className={`h-9 px-3.5 rounded-xl border font-bold transition ${
                        caregiverRole === role
                          ? 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-white border-slate-200 text-slate-700'
                      }`}
                    >
                      {role === 'Mãe' ? '👩 Mãe' : role === 'Pai' ? '👨 Pai' : role === 'Avós/Família' ? '👵 Avós/Família' : '🧑 Outro'}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-wrap gap-2">
              {(Object.keys(PARENT_TAG_META) as ParentTag[]).map((tag) => {
                const active = parentTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      setParentTags((prev) =>
                        prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                      )
                    }
                    className={`h-10 px-3.5 rounded-xl border font-bold transition ${
                      active ? PARENT_TAG_META[tag].activeClass : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    {PARENT_TAG_META[tag].emoji} {PARENT_TAG_META[tag].label}
                  </button>
                );
              })}
            </div>

            <div className="flex gap-2">
              {(['manha', 'tarde', 'noite'] as TimeOfDay[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setTimeOfDay(p)}
                  className={`h-9 px-3 rounded-xl border font-semibold capitalize ${
                    timeOfDay === p ? 'bg-slate-900 text-white border-slate-900' : 'bg-white border-slate-200'
                  }`}
                >
                  {p === 'manha' ? 'Manhã' : p === 'tarde' ? 'Tarde' : 'Noite'}
                </button>
              ))}
            </div>

            <textarea
              rows={2}
              value={parentNote}
              onChange={(e) => setParentNote(e.target.value)}
              placeholder={
                contextMode === 'aula'
                  ? 'Observação pedagógica/clínica desta sessão em aula (fica salva no histórico)...'
                  : 'Observação opcional dos pais para a professora/psicóloga...'
              }
              className="w-full p-3 rounded-xl border border-slate-200"
            />

            {saveError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 font-semibold">
                {saveError}
              </div>
            )}

            <button
              type="button"
              disabled={saving}
              onClick={() => handleFinishAndSave()}
              className="w-full min-h-[48px] rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold disabled:opacity-50"
            >
              {saving ? 'Salvando...' : 'Salvar observação privada'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
