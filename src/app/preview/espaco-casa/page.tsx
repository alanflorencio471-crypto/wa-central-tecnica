'use client';

import { useMemo, useState } from 'react';
import {
  Calendar,
  Camera,
  CheckCircle2,
  ChevronLeft,
  Clock,
  Copy,
  FileText,
  Home,
  MessageSquare,
  Printer,
  Search,
  Sparkles,
  UserPlus,
  Users,
  Wallet,
  X,
} from 'lucide-react';

type TabId = 'hoje' | 'agenda' | 'alunos' | 'vagas' | 'financeiro';

interface ClassSession {
  id: string;
  studentId: string;
  studentName: string;
  guardianName: string;
  subject: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  status: 'agendada' | 'concluida';
  seriesLabel?: string;
  pedagogicalNote?: string;
}

interface StudentProfile {
  id: string;
  name: string;
  grade: string;
  guardianName: string;
  guardianPhone: string;
  packageName: string;
  totalSessions: number;
  usedSessions: number;
  hasOpenPayment?: boolean;
  recentNotes: Array<{ date: string; text: string; photoUrl?: string; sharedWithParents?: boolean }>;
}

interface FamilyPayment {
  id: string;
  receiptNumber: string;
  payerName: string;
  payerCpf: string;
  beneficiaries: Array<{ name: string; shareCents: number }>;
  installmentLabel: string;
  amountCents: number;
  status: 'pago' | 'em_aberto';
  paidAt?: string;
  dueDate: string;
  method: string;
}

interface WaitlistRequest {
  id: string;
  studentName: string;
  guardianName: string;
  phone: string;
  preferredSlot: string;
  agreedNote: string;
  returnWhen: string;
  ownerName: string;
  whatsappOpened?: boolean;
  status: 'aguardando' | 'agendado';
}

const WEEK_DAYS = [
  { date: '2026-12-15', short: 'Ter', day: '15', label: 'Terça, 15 dez' },
  { date: '2026-12-16', short: 'Qua', day: '16', label: 'Quarta, 16 dez' },
  { date: '2026-12-17', short: 'Qui', day: '17', label: 'Quinta, 17 dez' },
  { date: '2026-12-18', short: 'Sex', day: '18', label: 'Sexta, 18 dez' },
  { date: '2026-12-22', short: 'Ter', day: '22', label: 'Terça, 22 dez' },
];

const FREE_TIMES = ['09:00', '10:00', '11:00', '14:00', '15:00', '16:00', '17:00'];

const INITIAL_STUDENTS: StudentProfile[] = [
  {
    id: 'st-lucas',
    name: 'Lucas Mendes',
    grade: '5º ano · Matemática e Português',
    guardianName: 'Cláudia Mendes',
    guardianPhone: '(19) 99777-2211',
    packageName: 'Pacote Mensal 8 Aulas',
    totalSessions: 8,
    usedSessions: 0,
    recentNotes: [
      { date: '10/12', text: 'Boa evolução em frações; revisar problemas com duas etapas na próxima aula.' },
    ],
  },
  {
    id: 'st-sofia',
    name: 'Sofia Mendes',
    grade: '3º ano · Alfabetização e Leitura',
    guardianName: 'Cláudia Mendes',
    guardianPhone: '(19) 99777-2211',
    packageName: 'Pacote Mensal 8 Aulas',
    totalSessions: 8,
    usedSessions: 3,
    recentNotes: [
      { date: '11/12', text: 'Leitura em voz alta mais fluida; trabalhou interpretação de texto curto.' },
    ],
  },
];

const INITIAL_CLASSES: ClassSession[] = [
  {
    id: 'cls-lucas-1',
    studentId: 'st-lucas',
    studentName: 'Lucas Mendes',
    guardianName: 'Cláudia Mendes',
    subject: 'Reforço de Matemática (Frações)',
    date: '2026-12-15',
    time: '14:00',
    status: 'agendada',
    seriesLabel: 'Série Ter/Qui · 1 de 8',
  },
  {
    id: 'cls-sofia-1',
    studentId: 'st-sofia',
    studentName: 'Sofia Mendes',
    guardianName: 'Cláudia Mendes',
    subject: 'Leitura e Interpretação',
    date: '2026-12-15',
    time: '16:00',
    status: 'agendada',
    seriesLabel: 'Série Ter/Qui',
  },
  {
    id: 'cls-lucas-2',
    studentId: 'st-lucas',
    studentName: 'Lucas Mendes',
    guardianName: 'Cláudia Mendes',
    subject: 'Reforço de Matemática',
    date: '2026-12-17',
    time: '14:00',
    status: 'agendada',
    seriesLabel: 'Série Ter/Qui · 2 de 8',
  },
  {
    id: 'cls-lucas-3',
    studentId: 'st-lucas',
    studentName: 'Lucas Mendes',
    guardianName: 'Cláudia Mendes',
    subject: 'Reforço de Matemática',
    date: '2026-12-22',
    time: '14:00',
    status: 'agendada',
    seriesLabel: 'Série Ter/Qui · 3 de 8',
  },
];

const INITIAL_PAYMENTS: FamilyPayment[] = [
  {
    id: 'pay-1',
    receiptNumber: 'REC-2026-0412',
    payerName: 'Cláudia Mendes',
    payerCpf: '312.***.***-40',
    beneficiaries: [
      { name: 'Lucas Mendes (Pacote 8 aulas)', shareCents: 24000 },
      { name: 'Sofia Mendes (Pacote 8 aulas)', shareCents: 16000 },
    ],
    installmentLabel: 'Parcela 1 de 2',
    amountCents: 40000,
    status: 'pago',
    paidAt: '05/12/2026',
    dueDate: '05/12/2026',
    method: 'PIX',
  },
  {
    id: 'pay-2',
    receiptNumber: 'REC-2026-PEND',
    payerName: 'Cláudia Mendes',
    payerCpf: '312.***.***-40',
    beneficiaries: [
      { name: 'Lucas Mendes (Pacote 8 aulas)', shareCents: 24000 },
      { name: 'Sofia Mendes (Pacote 8 aulas)', shareCents: 16000 },
    ],
    installmentLabel: 'Parcela 2 de 2',
    amountCents: 40000,
    status: 'em_aberto',
    dueDate: '05/01/2027',
    method: 'PIX',
  },
];

const INITIAL_WAITLIST: WaitlistRequest[] = [
  {
    id: 'wl-1',
    studentName: 'Pedro Henrique',
    guardianName: 'Juliana Rocha',
    phone: '(19) 99811-4433',
    preferredSlot: 'Quarta às 15:00',
    agreedNote: 'Avisar até sexta se abrir vaga de Matemática (6º ano).',
    returnWhen: 'Hoje, 17:30',
    ownerName: 'Prof. Marina',
    status: 'aguardando',
  },
];

function brl(cents: number) {
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function dayLabel(iso: string) {
  return WEEK_DAYS.find((d) => d.date === iso)?.label || iso;
}

export default function EspacoCasaPreviewPage() {
  const [tab, setTab] = useState<TabId>('hoje');
  const [viewRole, setViewRole] = useState<'professora' | 'pais'>('professora');
  const [closedDays, setClosedDays] = useState<string[]>(['2026-12-18']);
  const [selectedDate, setSelectedDate] = useState('2026-12-15');
  const [studentSearch, setStudentSearch] = useState('');
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  const [students, setStudents] = useState<StudentProfile[]>(INITIAL_STUDENTS);
  const [classes, setClasses] = useState<ClassSession[]>(INITIAL_CLASSES);
  const [payments, setPayments] = useState<FamilyPayment[]>(INITIAL_PAYMENTS);
  const [waitlist, setWaitlist] = useState<WaitlistRequest[]>(INITIAL_WAITLIST);
  const [finFilter, setFinFilter] = useState<'todos' | 'em_aberto' | 'pago'>('todos');
  const [receiveTarget, setReceiveTarget] = useState<FamilyPayment | null>(null);
  const [receiveMethod, setReceiveMethod] = useState<'PIX' | 'Dinheiro' | 'Cartão'>('PIX');

  // Modais / gavetas de ação
  const [rescheduleTarget, setRescheduleTarget] = useState<ClassSession | null>(null);
  const [reschedDate, setReschedDate] = useState('2026-12-16');
  const [reschedTime, setReschedTime] = useState('16:00');

  const [registerTarget, setRegisterTarget] = useState<ClassSession | null>(null);
  const [registerNote, setRegisterNote] = useState('');
  const [registerPhoto, setRegisterPhoto] = useState<string | null>(null);
  const [shareWithParents, setShareWithParents] = useState(true);
  const [studentFilter, setStudentFilter] = useState<'todos' | 'renovacao' | 'aberto'>('todos');
  const PIX_KEY_PREVIEW = 'espacocasa@pix.com.br';

  const [receiptModal, setReceiptModal] = useState<FamilyPayment | null>(null);

  const [bookWaitlistTarget, setBookWaitlistTarget] = useState<WaitlistRequest | null>(null);
  const [wlDate, setWlDate] = useState('2026-12-16');
  const [wlTime, setWlTime] = useState('15:00');

  const [toast, setToast] = useState<string | null>(null);
  function showToast(msg: string) {
    setToast(msg);
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3800);
  }

  const pendingWaitlist = useMemo(
    () => waitlist.filter((w) => w.status === 'aguardando'),
    [waitlist]
  );

  const openPayments = useMemo(
    () => payments.filter((p) => p.status === 'em_aberto'),
    [payments]
  );

  const receivedCents = useMemo(
    () => payments.filter((p) => p.status === 'pago').reduce((s, p) => s + p.amountCents, 0),
    [payments]
  );

  const pendingCents = useMemo(
    () => openPayments.reduce((s, p) => s + p.amountCents, 0),
    [openPayments]
  );

  const filteredPayments = useMemo(
    () => (finFilter === 'todos' ? payments : payments.filter((p) => p.status === finFilter)),
    [payments, finFilter]
  );

  function handleConfirmReceive() {
    if (!receiveTarget) return;
    const newReceipt = `REC-2026-${String(Math.floor(1000 + Math.random() * 9000))}`;
    setPayments((prev) =>
      prev.map((p) =>
        p.id === receiveTarget.id
          ? {
              ...p,
              status: 'pago',
              paidAt: '15/12/2026',
              method: receiveMethod,
              receiptNumber: newReceipt,
            }
          : p
      )
    );
    showToast(
      `Recebimento de ${brl(receiveTarget.amountCents)} (${receiveMethod}) registrado! Recibo ${newReceipt} liberado.`
    );
    setReceiveTarget(null);
  }

  const todayClasses = useMemo(
    () =>
      classes
        .filter((c) => c.date === '2026-12-15')
        .sort((a, b) => a.time.localeCompare(b.time)),
    [classes]
  );

  const nextClass = useMemo(
    () =>
      classes
        .filter((c) => c.status === 'agendada')
        .sort((a, b) => `${a.date}T${a.time}`.localeCompare(`${b.date}T${b.time}`))[0] || null,
    [classes]
  );

  const agendaDayClasses = useMemo(
    () =>
      classes
        .filter((c) => c.date === selectedDate)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [classes, selectedDate]
  );

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return students.filter((s) => {
      const rem = Math.max(0, s.totalSessions - s.usedSessions);
      if (studentFilter === 'renovacao' && rem > 2) return false;
      if (studentFilter === 'aberto' && !openPayments.some((p) => p.payerName === s.guardianName)) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.guardianName.toLowerCase().includes(q) ||
        s.grade.toLowerCase().includes(q)
      );
    });
  }, [students, studentSearch, studentFilter, openPayments]);

  const activeStudent = useMemo(
    () => students.find((s) => s.id === selectedStudentId) || null,
    [students, selectedStudentId]
  );

  function getStudentRemaining(studentId: string) {
    const st = students.find((s) => s.id === studentId);
    if (!st) return null;
    return {
      remaining: Math.max(0, st.totalSessions - st.usedSessions),
      total: st.totalSessions,
    };
  }

  function handleConfirmReschedule() {
    if (!rescheduleTarget) return;
    setClasses((prev) =>
      prev.map((c) =>
        c.id === rescheduleTarget.id
          ? { ...c, date: reschedDate, time: reschedTime }
          : c
      )
    );
    setSelectedDate(reschedDate);
    showToast(
      `Só esta aula de ${rescheduleTarget.studentName} foi remarcada para ${dayLabel(reschedDate)} às ${reschedTime}. Saldo do pacote mantido.`
    );
    setRescheduleTarget(null);
  }

  function handleConfirmRegister() {
    if (!registerTarget) return;
    const noteText =
      registerNote.trim() || 'Aula concluída com boa participação e atividades finalizadas.';

    setClasses((prev) =>
      prev.map((c) =>
        c.id === registerTarget.id
          ? { ...c, status: 'concluida', pedagogicalNote: noteText }
          : c
      )
    );
    setStudents((prev) =>
      prev.map((s) =>
        s.id === registerTarget.studentId
          ? {
              ...s,
              usedSessions: Math.min(s.totalSessions, s.usedSessions + 1),
              recentNotes: [
                {
                  date: 'Hoje',
                  text: noteText,
                  photoUrl: registerPhoto || undefined,
                  sharedWithParents: shareWithParents,
                },
                ...s.recentNotes,
              ],
            }
          : s
      )
    );

    const st = students.find((s) => s.id === registerTarget.studentId);
    const nextRem = st ? Math.max(0, st.totalSessions - (st.usedSessions + 1)) : 0;
    showToast(
      `Aula de ${registerTarget.studentName} registrada!${registerPhoto ? ' Foto das anotações anexada.' : ''} Restam ${nextRem} de ${st?.totalSessions || 8} aulas.`
    );
    setRegisterTarget(null);
    setRegisterNote('');
    setRegisterPhoto(null);
  }

  function handleConfirmWaitlistBook() {
    if (!bookWaitlistTarget) return;
    const newId = `st-${Date.now()}`;
    const newStudent: StudentProfile = {
      id: newId,
      name: bookWaitlistTarget.studentName,
      grade: 'Novo aluno · 1ª aula agendada',
      guardianName: bookWaitlistTarget.guardianName,
      guardianPhone: bookWaitlistTarget.phone,
      packageName: 'Aula Experimental / Início',
      totalSessions: 1,
      usedSessions: 0,
      recentNotes: [],
    };
    const newClass: ClassSession = {
      id: `cls-wl-${Date.now()}`,
      studentId: newId,
      studentName: bookWaitlistTarget.studentName,
      guardianName: bookWaitlistTarget.guardianName,
      subject: '1ª Aula — Avaliação e Reforço',
      date: wlDate,
      time: wlTime,
      status: 'agendada',
    };

    setStudents((prev) => [...prev, newStudent]);
    setClasses((prev) => [...prev, newClass]);
    setWaitlist((prev) =>
      prev.map((w) => (w.id === bookWaitlistTarget.id ? { ...w, status: 'agendado' } : w))
    );
    setSelectedDate(wlDate);
    setBookWaitlistTarget(null);
    setTab('agenda');
    showToast(
      `1ª aula de ${bookWaitlistTarget.studentName} marcada para ${dayLabel(wlDate)} às ${wlTime}. Pedido saiu das pendências.`
    );
  }

  function getFreeSlotsForDay(date: string) {
    if (closedDays.includes(date)) return [];
    const busy = new Set(classes.filter((c) => c.date === date).map((c) => c.time));
    return FREE_TIMES.filter((t) => !busy.has(t));
  }

  function toggleClosedDay(date: string) {
    setClosedDays((prev) =>
      prev.includes(date) ? prev.filter((d) => d !== date) : [...prev, date]
    );
    showToast(
      closedDays.includes(date)
        ? `${dayLabel(date)} reaberto para aulas e remarcações.`
        : `${dayLabel(date)} fechado (folga). Pais não verão este dia para remarcar.`
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-slate-800 pb-24 md:pb-8">
      {/* Faixa discreta de prévia isolada + alternador Professora / Visão dos Pais */}
      <div className="bg-[#2F6F5E] text-white/95 text-[11px] px-3 py-2 flex flex-wrap items-center justify-center gap-2 font-medium">
        <span>Prévia Espaço Casa · Dados simulados</span>
        <div className="inline-flex bg-white/15 rounded-full p-0.5">
          <button
            type="button"
            onClick={() => setViewRole('professora')}
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition ${
              viewRole === 'professora' ? 'bg-white text-[#2F6F5E]' : 'text-white/90'
            }`}
          >
            Visão Professora
          </button>
          <button
            type="button"
            onClick={() => setViewRole('pais')}
            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold transition ${
              viewRole === 'pais' ? 'bg-white text-[#2F6F5E]' : 'text-white/90'
            }`}
          >
            Portal da Mãe (Cláudia)
          </button>
        </div>
      </div>

      {/* ==================== VISÃO DOS PAIS (CLÁUDIA) ==================== */}
      {viewRole === 'pais' ? (
        <div className="max-w-lg mx-auto px-4 pt-5 space-y-4">
          {toast && (
            <div className="bg-[#2F6F5E] text-white rounded-2xl px-4 py-3 text-xs font-medium flex items-start justify-between gap-3">
              <span>{toast}</span>
              <button type="button" onClick={() => setToast(null)}>
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <div className="bg-white border border-[#E8E2D9] rounded-3xl p-5 space-y-1">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#2F6F5E]">
              Portal da Família · Espaço Casa
            </span>
            <h1 className="text-xl font-bold text-slate-900">Olá, Cláudia Mendes</h1>
            <p className="text-xs text-slate-500">
              Acompanhe as aulas, anotações, remarcações disponíveis e recibos de Lucas e Sofia.
            </p>
          </div>

          {/* Próximas aulas dos filhos com remarcação só nos horários livres */}
          <section className="bg-white border border-[#E8E2D9] rounded-2xl p-4 space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Próximas aulas (Lucas & Sofia)
            </h2>
            <div className="divide-y divide-[#F0EBE3]">
              {classes
                .filter((c) => c.guardianName === 'Cláudia Mendes' && c.status === 'agendada')
                .map((cls) => (
                  <div key={cls.id} className="py-3 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">{cls.studentName}</p>
                      <p className="text-xs text-slate-600">
                        {dayLabel(cls.date)} às <strong>{cls.time}</strong> · {cls.subject}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const firstOpenDay = WEEK_DAYS.find((d) => getFreeSlotsForDay(d.date).length > 0)?.date || '2026-12-16';
                        setRescheduleTarget(cls);
                        setReschedDate(firstOpenDay);
                        setReschedTime(getFreeSlotsForDay(firstOpenDay)[0] || '16:00');
                      }}
                      className="min-h-[36px] px-3 rounded-xl border border-[#2F6F5E]/30 bg-[#E9F3EF] text-[#2F6F5E] text-xs font-bold shrink-0"
                    >
                      Remarcar
                    </button>
                  </div>
                ))}
            </div>
          </section>

          {/* Acompanhamento pedagógico (resumos + fotos liberadas) */}
          <section className="bg-white border border-[#E8E2D9] rounded-2xl p-4 space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Acompanhamento das aulas (Lucas)
            </h2>
            {students
              .find((s) => s.id === 'st-lucas')
              ?.recentNotes.map((n, i) => (
                <div key={i} className="bg-[#FAF8F5] rounded-xl p-3 text-xs text-slate-700 space-y-2">
                  <p>
                    <strong className="text-[#2F6F5E]">{n.date}:</strong> {n.text}
                  </p>
                  {n.photoUrl && (
                    <img
                      src={n.photoUrl}
                      alt="Anotações da aula"
                      className="w-full max-h-48 object-cover rounded-xl border border-[#E8E2D9]"
                    />
                  )}
                </div>
              ))}
          </section>

          {/* Pagamentos e Recibos da Mãe */}
          <section className="bg-white border border-[#E8E2D9] rounded-2xl p-4 space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Pagamentos & 2ª Via de Recibo
            </h2>
            {payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 py-2 border-b last:border-0 border-[#F0EBE3] text-xs">
                <div>
                  <p className="font-bold text-slate-900">
                    {p.installmentLabel} · {brl(p.amountCents)}
                  </p>
                  <p className="text-slate-500">
                    {p.status === 'pago' ? `Pago em ${p.paidAt}` : `Vencimento ${p.dueDate}`}
                  </p>
                </div>
                {p.status === 'pago' ? (
                  <button
                    type="button"
                    onClick={() => setReceiptModal(p)}
                    className="min-h-[36px] px-3 rounded-xl bg-[#2F6F5E] text-white font-bold"
                  >
                    Ver recibo
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(PIX_KEY_PREVIEW).catch(() => {});
                      showToast(`Chave PIX (${PIX_KEY_PREVIEW}) copiada para pagar ${brl(p.amountCents)}!`);
                    }}
                    className="min-h-[36px] px-3 rounded-xl bg-[#FDF0EA] text-[#C96F4B] font-bold"
                  >
                    Copiar PIX
                  </button>
                )}
              </div>
            ))}
          </section>
        </div>
      ) : (
      <div className="max-w-5xl mx-auto md:grid md:grid-cols-[220px_1fr] md:gap-6 md:px-6 md:pt-6">
        {/* Navegação lateral (Desktop) */}
        <aside className="hidden md:flex md:flex-col gap-4">
          <div className="bg-white border border-[#E8E2D9] rounded-2xl p-4 space-y-1">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E9F3EF] text-[#2F6F5E] flex items-center justify-center font-bold text-sm">
                EC
              </div>
              <div>
                <p className="font-bold text-slate-900 text-sm leading-tight">Espaço Casa</p>
                <p className="text-[11px] text-slate-500">Prof. Marina</p>
              </div>
            </div>
          </div>

          <nav className="bg-white border border-[#E8E2D9] rounded-2xl p-2 space-y-1">
            {([
              { id: 'hoje', label: 'Hoje', icon: Home },
              { id: 'agenda', label: 'Agenda', icon: Calendar },
              { id: 'alunos', label: 'Alunos', icon: Users },
              { id: 'vagas', label: 'Vagas', icon: UserPlus, badge: pendingWaitlist.length },
              { id: 'financeiro', label: 'Financeiro', icon: Wallet, badge: openPayments.length },
            ] as const).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition ${
                    active
                      ? 'bg-[#2F6F5E] text-white'
                      : 'text-slate-600 hover:bg-[#FAF8F5] hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {'badge' in item && item.badge > 0 && (
                    <span
                      className={`text-[11px] px-2 py-0.5 rounded-full font-bold ${
                        active ? 'bg-white/20 text-white' : 'bg-[#FDF0EA] text-[#C96F4B]'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Conteúdo Principal */}
        <main className="px-4 pt-4 md:px-0 md:pt-0 space-y-4">
          {/* Cabeçalho Mobile */}
          <header className="flex items-center justify-between md:hidden">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#E9F3EF] text-[#2F6F5E] flex items-center justify-center font-bold text-sm">
                EC
              </div>
              <div>
                <p className="font-bold text-slate-900 text-sm leading-tight">Espaço Casa</p>
                <p className="text-[11px] text-slate-500">Terça, 15 de dezembro</p>
              </div>
            </div>
            <span className="text-[11px] font-semibold text-[#2F6F5E] bg-[#E9F3EF] px-2.5 py-1 rounded-full">
              Prof. Marina
            </span>
          </header>

          {/* Toast de feedback */}
          {toast && (
            <div className="bg-[#2F6F5E] text-white rounded-2xl px-4 py-3 text-xs font-medium shadow-sm flex items-start justify-between gap-3">
              <span>{toast}</span>
              <button type="button" onClick={() => setToast(null)} className="shrink-0 opacity-80 hover:opacity-100">
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* ==================== ABA 1: HOJE ==================== */}
          {tab === 'hoje' && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold text-slate-900">Bom dia, Marina</h1>
                <p className="text-xs text-slate-500">
                  {todayClasses.filter((c) => c.status === 'agendada').length} aulas previstas hoje ·{' '}
                  {pendingWaitlist.length} pedido de vaga aguardando retorno
                </p>
              </div>

              {/* Hero: Próxima aula agora */}
              {nextClass ? (
                <section className="bg-white border-2 border-[#2F6F5E]/25 rounded-3xl p-5 shadow-sm space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#2F6F5E] bg-[#E9F3EF] px-2.5 py-1 rounded-full">
                      <Sparkles className="w-3.5 h-3.5" /> Próxima aula
                    </span>
                    <span className="text-sm font-bold text-slate-900">
                      {dayLabel(nextClass.date)} · {nextClass.time}
                    </span>
                  </div>

                  <div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedStudentId(nextClass.studentId);
                        setTab('alunos');
                      }}
                      className="text-left group"
                    >
                      <h2 className="text-lg font-bold text-slate-900 group-hover:text-[#2F6F5E] transition">
                        {nextClass.studentName}
                      </h2>
                    </button>
                    <p className="text-xs text-slate-600 mt-0.5">{nextClass.subject}</p>
                    <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px] text-slate-500">
                      <span>Resp.: {nextClass.guardianName}</span>
                      {(() => {
                        const bal = getStudentRemaining(nextClass.studentId);
                        return bal ? (
                          <span className="font-semibold text-[#2F6F5E] bg-[#E9F3EF] px-2 py-0.5 rounded-full">
                            Restam {bal.remaining} de {bal.total} aulas
                          </span>
                        ) : null;
                      })()}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setRegisterTarget(nextClass);
                        setRegisterNote('');
                      }}
                      className="min-h-[44px] rounded-xl bg-[#2F6F5E] hover:bg-[#25594B] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition"
                    >
                      <CheckCircle2 className="w-4 h-4" /> Registrar aula
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRescheduleTarget(nextClass);
                        setReschedDate('2026-12-16');
                        setReschedTime('16:00');
                      }}
                      className="min-h-[44px] rounded-xl border border-[#E8E2D9] bg-[#FAF8F5] hover:bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition"
                    >
                      <Clock className="w-4 h-4" /> Remarcar só hoje
                    </button>
                  </div>
                </section>
              ) : (
                <div className="bg-white border border-[#E8E2D9] rounded-3xl p-5 text-center text-xs text-slate-500">
                  Todas as aulas previstas já foram registradas!
                </div>
              )}

              {/* Restante do dia */}
              <section className="bg-white border border-[#E8E2D9] rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Agenda de hoje (15 dez)
                  </h3>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDate('2026-12-15');
                      setTab('agenda');
                    }}
                    className="text-xs font-semibold text-[#2F6F5E]"
                  >
                    Ver semana
                  </button>
                </div>

                {todayClasses.length === 0 ? (
                  <p className="text-xs text-slate-500 py-2">Nenhuma aula restante para hoje.</p>
                ) : (
                  <div className="divide-y divide-[#F0EBE3]">
                    {todayClasses.map((cls) => {
                      const bal = getStudentRemaining(cls.studentId);
                      return (
                        <div key={cls.id} className="py-3 flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-[#2F6F5E] tabular-nums">{cls.time}</span>
                              <span className="text-sm font-semibold text-slate-900 truncate">
                                {cls.studentName}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              {cls.subject}
                              {bal ? ` · ${bal.remaining}/${bal.total} aulas` : ''}
                            </p>
                          </div>
                          {cls.status === 'concluida' ? (
                            <span className="text-[11px] font-semibold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full shrink-0">
                              Registrada
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setRegisterTarget(cls);
                                setRegisterNote('');
                              }}
                              className="min-h-[36px] px-3 rounded-lg border border-[#E8E2D9] bg-[#FAF8F5] text-xs font-semibold text-slate-800 shrink-0"
                            >
                              Registrar
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {/* Card calmo de Vagas aguardando retorno */}
              {pendingWaitlist.length > 0 && (
                <section className="bg-[#FDF0EA] border border-[#F3D4C5] rounded-2xl p-4 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#8E4326]">
                      {pendingWaitlist.length} família aguardando vaga
                    </p>
                    <p className="text-[11px] text-[#8E4326]/85 truncate mt-0.5">
                      {pendingWaitlist[0].studentName} (Resp. {pendingWaitlist[0].guardianName}) ·{' '}
                      {pendingWaitlist[0].returnWhen}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('vagas')}
                    className="min-h-[40px] px-3.5 rounded-xl bg-[#C96F4B] hover:bg-[#B25C3A] text-white text-xs font-bold shrink-0"
                  >
                    Ver combinado
                  </button>
                </section>
              )}
            </div>
          )}

          {/* ==================== ABA 2: AGENDA ==================== */}
          {tab === 'agenda' && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold text-slate-900">Agenda</h1>
                <p className="text-xs text-slate-500">
                  Remarcar uma aula muda só aquela data e mantém o saldo do pacote.
                </p>
              </div>

              {/* Seletor de dias com vagas livres / dia fechado */}
              <div className="flex gap-2 overflow-x-auto pb-1">
                {WEEK_DAYS.map((d) => {
                  const active = selectedDate === d.date;
                  const isClosed = closedDays.includes(d.date);
                  const count = classes.filter((c) => c.date === d.date).length;
                  const freeCount = getFreeSlotsForDay(d.date).length;
                  return (
                    <button
                      key={d.date}
                      type="button"
                      onClick={() => setSelectedDate(d.date)}
                      className={`min-w-[82px] py-2.5 px-2.5 rounded-2xl border text-center transition shrink-0 ${
                        active
                          ? 'bg-[#2F6F5E] border-[#2F6F5E] text-white shadow-sm'
                          : isClosed
                            ? 'bg-rose-50/70 border-rose-200 text-rose-800'
                            : 'bg-white border-[#E8E2D9] text-slate-700'
                      }`}
                    >
                      <span className="block text-[10px] uppercase font-semibold opacity-80">{d.short}</span>
                      <span className="block text-base font-bold leading-tight mt-0.5">{d.day}</span>
                      <span className="block text-[10px] mt-0.5 font-medium">
                        {isClosed ? 'Folga' : `${count} aulas · ${freeCount} livres`}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Cabeçalho do dia com botão Fechar/Abrir dia e chips de vagas livres */}
              <div className="bg-white border border-[#E8E2D9] rounded-2xl p-3.5 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      {dayLabel(selectedDate)}
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      {closedDays.includes(selectedDate)
                        ? 'Dia fechado (não aparece para os pais remarcarem).'
                        : `${getFreeSlotsForDay(selectedDate).length} horários livres disponíveis para alunos e pais.`}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => toggleClosedDay(selectedDate)}
                    className={`min-h-[34px] px-3 rounded-xl text-[11px] font-bold border ${
                      closedDays.includes(selectedDate)
                        ? 'bg-[#E9F3EF] border-[#2F6F5E]/30 text-[#2F6F5E]'
                        : 'bg-rose-50 border-rose-200 text-rose-700'
                    }`}
                  >
                    {closedDays.includes(selectedDate) ? 'Reabrir dia' : 'Fechar dia / Folga'}
                  </button>
                </div>

                {!closedDays.includes(selectedDate) && (
                  <div className="flex flex-wrap gap-1.5">
                    {getFreeSlotsForDay(selectedDate).map((slot) => (
                      <span
                        key={slot}
                        className="text-[11px] font-semibold bg-[#E9F3EF] text-[#2F6F5E] px-2.5 py-1 rounded-lg"
                      >
                        {slot} livre
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Lista de aulas do dia selecionado */}
              <div className="space-y-2.5">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  {dayLabel(selectedDate)}
                </h2>

                {agendaDayClasses.length === 0 ? (
                  <div className="bg-white border border-[#E8E2D9] rounded-2xl p-5 text-center text-xs text-slate-500">
                    Nenhuma aula marcada neste dia.
                  </div>
                ) : (
                  agendaDayClasses.map((cls) => {
                    const bal = getStudentRemaining(cls.studentId);
                    return (
                      <div
                        key={cls.id}
                        className="bg-white border border-[#E8E2D9] rounded-2xl p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-[#2F6F5E] tabular-nums">{cls.time}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedStudentId(cls.studentId);
                                  setTab('alunos');
                                }}
                                className="text-sm font-bold text-slate-900 hover:text-[#2F6F5E]"
                              >
                                {cls.studentName}
                              </button>
                            </div>
                            <p className="text-xs text-slate-600 mt-0.5">{cls.subject}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              Resp.: {cls.guardianName}
                              {cls.seriesLabel ? ` · ${cls.seriesLabel}` : ''}
                            </p>
                          </div>
                          {bal && (
                            <span className="text-[11px] font-semibold text-[#2F6F5E] bg-[#E9F3EF] px-2.5 py-1 rounded-full shrink-0">
                              {bal.remaining}/{bal.total} aulas
                            </span>
                          )}
                        </div>

                        {cls.status === 'concluida' ? (
                          <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 text-xs text-emerald-900">
                            <strong>Aula registrada:</strong> {cls.pedagogicalNote}
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                setRegisterTarget(cls);
                                setRegisterNote('');
                              }}
                              className="min-h-[40px] rounded-xl bg-[#2F6F5E] text-white text-xs font-bold"
                            >
                              Registrar aula
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRescheduleTarget(cls);
                                setReschedDate(cls.date === '2026-12-15' ? '2026-12-16' : '2026-12-18');
                                setReschedTime('16:00');
                              }}
                              className="min-h-[40px] rounded-xl border border-[#E8E2D9] bg-[#FAF8F5] text-slate-800 text-xs font-semibold"
                            >
                              Remarcar só esta
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* ==================== ABA 3: ALUNOS & RECIBOS ==================== */}
          {tab === 'alunos' && (
            <div className="space-y-4">
              {!activeStudent ? (
                <>
                  <div>
                    <h1 className="text-xl font-bold text-slate-900">Alunos & Famílias</h1>
                    <p className="text-xs text-slate-500">
                      Busque pelo nome do aluno ou da mãe/responsável para ver saldo e recibos.
                    </p>
                  </div>

                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Buscar Cláudia, Lucas ou Sofia..."
                      className="w-full h-11 pl-10 pr-4 rounded-2xl border border-[#E8E2D9] bg-white text-sm focus:outline-none focus:border-[#2F6F5E]"
                    />
                  </div>

                  {/* Filtros rápidos de portfólio (ideal para 15-20 alunos/semana) */}
                  <div className="flex flex-wrap gap-2">
                    {([
                      { id: 'todos', label: `Todos (${students.length})` },
                      { id: 'renovacao', label: 'Pacote acabando (≤2)' },
                      { id: 'aberto', label: `A receber (${openPayments.length})` },
                    ] as const).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setStudentFilter(f.id)}
                        className={`h-8 px-3 rounded-xl text-xs font-semibold border transition ${
                          studentFilter === f.id
                            ? 'bg-[#2F6F5E] border-[#2F6F5E] text-white'
                            : 'bg-white border-[#E8E2D9] text-slate-600'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-2.5">
                    {filteredStudents.map((st) => {
                      const rem = Math.max(0, st.totalSessions - st.usedSessions);
                      return (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setSelectedStudentId(st.id)}
                          className="w-full text-left bg-white border border-[#E8E2D9] hover:border-[#2F6F5E]/40 rounded-2xl p-4 flex items-center justify-between gap-3 transition"
                        >
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900 text-sm">{st.name}</p>
                            <p className="text-xs text-slate-500 mt-0.5">
                              Resp.: {st.guardianName} · {st.grade}
                            </p>
                          </div>
                          <span className="text-[11px] font-bold text-[#2F6F5E] bg-[#E9F3EF] px-2.5 py-1 rounded-full shrink-0">
                            {rem}/{st.totalSessions} aulas
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </>
              ) : (
                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setSelectedStudentId(null)}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#2F6F5E]"
                  >
                    <ChevronLeft className="w-4 h-4" /> Voltar para lista de alunos
                  </button>

                  {/* Cabeçalho do aluno */}
                  <div className="bg-white border border-[#E8E2D9] rounded-3xl p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h1 className="text-lg font-bold text-slate-900">{activeStudent.name}</h1>
                        <p className="text-xs text-slate-500">{activeStudent.grade}</p>
                        <p className="text-xs text-slate-600 mt-1">
                          Responsável: <strong>{activeStudent.guardianName}</strong> · {activeStudent.guardianPhone}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-[#2F6F5E] bg-[#E9F3EF] px-3 py-1.5 rounded-full shrink-0">
                        Restam {Math.max(0, activeStudent.totalSessions - activeStudent.usedSessions)} de{' '}
                        {activeStudent.totalSessions}
                      </span>
                    </div>
                  </div>

                  {/* Pagamentos e 2ª via de recibo da família */}
                  <section className="bg-white border border-[#E8E2D9] rounded-2xl p-4 space-y-3">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Pagamentos & Recibos ({activeStudent.guardianName})
                    </h2>
                    <div className="divide-y divide-[#F0EBE3]">
                      {payments.map((p) => (
                        <div key={p.id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold text-slate-900">
                              {p.installmentLabel} · {brl(p.amountCents)}
                            </p>
                            <p className="text-[11px] text-slate-500">
                              {p.status === 'pago'
                                ? `Pago em ${p.paidAt} via ${p.method} · ${p.receiptNumber}`
                                : `Vencimento ${p.dueDate} · Em aberto`}
                            </p>
                          </div>
                          {p.status === 'pago' ? (
                            <button
                              type="button"
                              onClick={() => setReceiptModal(p)}
                              className="min-h-[38px] px-3 rounded-xl bg-[#2F6F5E] text-white text-xs font-bold inline-flex items-center gap-1.5"
                            >
                              <FileText className="w-3.5 h-3.5" /> 2ª via do recibo
                            </button>
                          ) : (
                            <span className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full">
                              A vencer
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Próximas aulas e anotações */}
                  <section className="bg-white border border-[#E8E2D9] rounded-2xl p-4 space-y-2.5">
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Últimas anotações pedagógicas
                    </h2>
                    {activeStudent.recentNotes.length === 0 ? (
                      <p className="text-xs text-slate-500">Nenhuma aula registrada ainda.</p>
                    ) : (
                      activeStudent.recentNotes.map((n, i) => (
                        <div key={i} className="bg-[#FAF8F5] rounded-xl p-3 text-xs text-slate-700 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-bold text-[#2F6F5E]">{n.date}</span>
                            {n.sharedWithParents && (
                              <span className="text-[10px] font-semibold bg-[#E9F3EF] text-[#2F6F5E] px-2 py-0.5 rounded-full">
                                Visível aos pais
                              </span>
                            )}
                          </div>
                          <p>{n.text}</p>
                          {n.photoUrl && (
                            <img
                              src={n.photoUrl}
                              alt="Foto das anotações da aula"
                              className="w-full max-h-48 object-cover rounded-xl border border-[#E8E2D9]"
                            />
                          )}
                        </div>
                      ))
                    )}
                  </section>
                </div>
              )}
            </div>
          )}

          {/* ==================== ABA 4: VAGAS ==================== */}
          {tab === 'vagas' && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold text-slate-900">Pedidos de Vaga</h1>
                <p className="text-xs text-slate-500">
                  Combine o retorno com a família antes de reservar horário na agenda.
                </p>
              </div>

              {pendingWaitlist.length === 0 ? (
                <div className="bg-white border border-[#E8E2D9] rounded-2xl p-6 text-center text-xs text-slate-500">
                  Nenhum pedido de vaga pendente! Os pedidos convertidos já estão na Agenda.
                </div>
              ) : (
                pendingWaitlist.map((w) => (
                  <div key={w.id} className="bg-white border border-[#E8E2D9] rounded-2xl p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{w.studentName}</p>
                        <p className="text-xs text-slate-500">
                          Resp.: {w.guardianName} · {w.phone}
                        </p>
                      </div>
                      <span className="text-[11px] font-semibold text-[#C96F4B] bg-[#FDF0EA] px-2.5 py-1 rounded-full shrink-0">
                        Retorno: {w.returnWhen}
                      </span>
                    </div>

                    <div className="bg-[#FAF8F5] rounded-xl p-3 text-xs space-y-1">
                      <p className="text-slate-800">
                        <strong>Combinado:</strong> {w.agreedNote}
                      </p>
                      <p className="text-slate-500">
                        Preferência: {w.preferredSlot} · Responsável: {w.ownerName}
                      </p>
                      {w.whatsappOpened && (
                        <p className="text-[#2F6F5E] font-medium">
                          WhatsApp aberto (pedido segue pendente até marcar a 1ª aula).
                        </p>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setWaitlist((prev) =>
                            prev.map((item) =>
                              item.id === w.id ? { ...item, whatsappOpened: true } : item
                            )
                          );
                          showToast('WhatsApp simulado aberto. O pedido continua pendente até você marcar a 1ª aula.');
                        }}
                        className="min-h-[42px] rounded-xl border border-[#E8E2D9] bg-[#FAF8F5] text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                      >
                        <MessageSquare className="w-4 h-4 text-emerald-600" /> WhatsApp
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setBookWaitlistTarget(w);
                          setWlDate('2026-12-16');
                          setWlTime('15:00');
                        }}
                        className="min-h-[42px] rounded-xl bg-[#2F6F5E] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <Calendar className="w-4 h-4" /> Marcar 1ª aula
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
          {/* ==================== ABA 5: FINANCEIRO ==================== */}
          {tab === 'financeiro' && (
            <div className="space-y-4">
              <div>
                <h1 className="text-xl font-bold text-slate-900">Financeiro</h1>
                <p className="text-xs text-slate-500">
                  Cobranças das famílias, controle de recebimentos e 2ª via de recibos.
                </p>
              </div>

              {/* Resumo limpo + Chave PIX rápida */}
              <div className="grid grid-cols-2 gap-2.5">
                <div className="bg-white border border-[#E8E2D9] rounded-2xl p-4">
                  <span className="text-[11px] font-semibold text-slate-500 block">Recebido no mês</span>
                  <strong className="text-lg font-bold text-[#2F6F5E] tabular-nums block mt-0.5">
                    {brl(receivedCents)}
                  </strong>
                </div>
                <div className="bg-white border border-[#E8E2D9] rounded-2xl p-4">
                  <span className="text-[11px] font-semibold text-slate-500 block">A receber</span>
                  <strong className="text-lg font-bold text-[#C96F4B] tabular-nums block mt-0.5">
                    {brl(pendingCents)}
                  </strong>
                </div>
              </div>

              <div className="bg-[#E9F3EF] border border-[#2F6F5E]/20 rounded-2xl p-3.5 flex items-center justify-between gap-2 text-xs">
                <div className="min-w-0">
                  <span className="text-[10px] font-bold uppercase text-[#2F6F5E] block">Chave PIX do Espaço Casa</span>
                  <span className="font-mono font-semibold text-slate-900 truncate block">{PIX_KEY_PREVIEW}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(PIX_KEY_PREVIEW).catch(() => {});
                    showToast(`Chave PIX (${PIX_KEY_PREVIEW}) copiada!`);
                  }}
                  className="min-h-[36px] px-3 rounded-xl bg-white border border-[#2F6F5E]/25 text-[#2F6F5E] font-bold inline-flex items-center gap-1.5 shrink-0"
                >
                  <Copy className="w-3.5 h-3.5" /> Copiar PIX
                </button>
              </div>

              {/* Filtros */}
              <div className="flex gap-2">
                {([
                  { id: 'todos', label: `Todos (${payments.length})` },
                  { id: 'em_aberto', label: `A receber (${openPayments.length})` },
                  { id: 'pago', label: `Recebidos (${payments.length - openPayments.length})` },
                ] as const).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setFinFilter(f.id)}
                    className={`h-9 px-3 rounded-xl text-xs font-semibold border transition ${
                      finFilter === f.id
                        ? 'bg-[#2F6F5E] border-[#2F6F5E] text-white'
                        : 'bg-white border-[#E8E2D9] text-slate-600'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Lista de cobranças */}
              <div className="space-y-2.5">
                {filteredPayments.map((p) => (
                  <div key={p.id} className="bg-white border border-[#E8E2D9] rounded-2xl p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-slate-900">{p.payerName}</p>
                        <p className="text-xs text-slate-500">
                          {p.installmentLabel} · {p.beneficiaries.map((b) => b.name.split(' (')[0]).join(' + ')}
                        </p>
                        <p className="text-[11px] text-slate-500 mt-0.5">
                          {p.status === 'pago'
                            ? `Recebido em ${p.paidAt} via ${p.method} · ${p.receiptNumber}`
                            : `Vencimento ${p.dueDate} · Forma prevista: ${p.method}`}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <strong className="text-sm font-bold text-slate-900 tabular-nums block">
                          {brl(p.amountCents)}
                        </strong>
                        <span
                          className={`inline-block mt-1 text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            p.status === 'pago'
                              ? 'bg-[#E9F3EF] text-[#2F6F5E]'
                              : 'bg-[#FDF0EA] text-[#C96F4B]'
                          }`}
                        >
                          {p.status === 'pago' ? 'Recebido' : 'A receber'}
                        </span>
                      </div>
                    </div>

                    {p.status === 'em_aberto' ? (
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            showToast(
                              `Lembrete amigável de ${brl(p.amountCents)} enviado no WhatsApp para ${p.payerName} (simulado).`
                            )
                          }
                          className="min-h-[40px] rounded-xl border border-[#E8E2D9] bg-[#FAF8F5] text-slate-800 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-emerald-600" /> Cobrar WhatsApp
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setReceiveTarget(p);
                            setReceiveMethod('PIX');
                          }}
                          className="min-h-[40px] rounded-xl bg-[#2F6F5E] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Registrar recebimento
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setReceiptModal(p)}
                        className="w-full min-h-[40px] rounded-xl border border-[#E8E2D9] bg-[#FAF8F5] text-[#2F6F5E] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                      >
                        <FileText className="w-3.5 h-3.5" /> Abrir 2ª via do recibo ({p.receiptNumber})
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
      )}

      {/* Barra inferior fixa (Mobile) — 5 destinos claros (apenas na visão Professora) */}
      {viewRole === 'professora' && (
      <nav className="fixed bottom-0 inset-x-0 bg-white border-t border-[#E8E2D9] px-1.5 py-1.5 grid grid-cols-5 gap-1 md:hidden z-30">
        {([
          { id: 'hoje', label: 'Hoje', icon: Home },
          { id: 'agenda', label: 'Agenda', icon: Calendar },
          { id: 'alunos', label: 'Alunos', icon: Users },
          { id: 'vagas', label: 'Vagas', icon: UserPlus, badge: pendingWaitlist.length },
          { id: 'financeiro', label: 'Financeiro', icon: Wallet, badge: openPayments.length },
        ] as const).map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`relative min-h-[48px] rounded-xl flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition ${
                active ? 'text-[#2F6F5E] bg-[#E9F3EF]/70' : 'text-slate-500'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
              {'badge' in item && item.badge > 0 && (
                <span className="absolute top-1 right-4 w-4 h-4 rounded-full bg-[#C96F4B] text-white text-[10px] font-bold flex items-center justify-center">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>
      )}

      {/* MODAL: Remarcar só esta aula */}
      {rescheduleTarget && (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Remarcar só esta aula</h3>
                <p className="text-xs text-slate-500">
                  {rescheduleTarget.studentName} · As demais datas da série não serão alteradas.
                </p>
              </div>
              <button type="button" onClick={() => setRescheduleTarget(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nova data</label>
                <select
                  value={reschedDate}
                  onChange={(e) => {
                    setReschedDate(e.target.value);
                    const slots = getFreeSlotsForDay(e.target.value);
                    if (slots[0]) setReschedTime(slots[0]);
                  }}
                  className="w-full h-11 px-3 rounded-xl border border-[#E8E2D9] bg-white"
                >
                  {WEEK_DAYS.filter((d) => !closedDays.includes(d.date)).map((d) => (
                    <option key={d.date} value={d.date}>
                      {d.label} ({getFreeSlotsForDay(d.date).length} horários livres)
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Novo horário livre</label>
                <div className="grid grid-cols-4 gap-2">
                  {getFreeSlotsForDay(reschedDate).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setReschedTime(t)}
                      className={`h-10 rounded-xl border font-semibold ${
                        reschedTime === t
                          ? 'bg-[#2F6F5E] border-[#2F6F5E] text-white'
                          : 'bg-[#FAF8F5] border-[#E8E2D9] text-slate-700'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleConfirmReschedule}
              className="w-full min-h-[46px] rounded-xl bg-[#2F6F5E] text-white text-sm font-bold"
            >
              Confirmar novo horário
            </button>
          </div>
        </div>
      )}

      {/* MODAL: Registrar aula concluída */}
      {registerTarget && (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Registrar aula concluída</h3>
                <p className="text-xs text-slate-500">
                  {registerTarget.studentName} · Desconta 1 aula do pacote ao confirmar.
                </p>
              </div>
              <button type="button" onClick={() => setRegisterTarget(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <textarea
              rows={3}
              value={registerNote}
              onChange={(e) => setRegisterNote(e.target.value)}
              placeholder="O que foi trabalhado nesta aula? (opcional)"
              className="w-full p-3 rounded-xl border border-[#E8E2D9] text-xs"
            />

            {/* Foto das anotações no papel + liberar para os pais */}
            <div className="space-y-2.5 text-xs">
              <label className="w-full min-h-[44px] px-3 rounded-xl border border-dashed border-[#2F6F5E]/40 bg-[#FAF8F5] text-[#2F6F5E] font-semibold flex items-center justify-center gap-2 cursor-pointer">
                <Camera className="w-4 h-4" />
                <span>{registerPhoto ? 'Trocar foto das anotações' : 'Tirar foto das anotações (papel/caderno)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (!f) return;
                    const reader = new FileReader();
                    reader.onload = () => setRegisterPhoto(String(reader.result || ''));
                    reader.readAsDataURL(f);
                  }}
                />
              </label>

              {registerPhoto && (
                <div className="relative">
                  <img
                    src={registerPhoto}
                    alt="Prévia das anotações"
                    className="w-full max-h-40 object-cover rounded-xl border border-[#E8E2D9]"
                  />
                  <button
                    type="button"
                    onClick={() => setRegisterPhoto(null)}
                    className="absolute top-2 right-2 w-7 h-7 rounded-full bg-slate-900/70 text-white flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <label className="flex items-center gap-2 text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={shareWithParents}
                  onChange={(e) => setShareWithParents(e.target.checked)}
                  className="rounded border-slate-300 text-[#2F6F5E]"
                />
                <span>Liberar resumo e foto para os pais acompanharem</span>
              </label>
            </div>

            <button
              type="button"
              onClick={handleConfirmRegister}
              className="w-full min-h-[46px] rounded-xl bg-[#2F6F5E] text-white text-sm font-bold"
            >
              Confirmar presença e abater 1 aula
            </button>
          </div>
        </div>
      )}

      {/* MODAL: 2ª Via do Recibo */}
      {receiptModal && (
        <div className="fixed inset-0 bg-slate-900/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-md rounded-3xl p-6 space-y-4 border border-[#E8E2D9]">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#2F6F5E]">
                  2ª Via · Recibo Simples
                </p>
                <h3 className="text-lg font-bold text-slate-900">{receiptModal.receiptNumber}</h3>
              </div>
              <button type="button" onClick={() => setReceiptModal(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="bg-[#FAF8F5] rounded-2xl p-4 text-xs space-y-2 border border-[#E8E2D9]">
              <p><strong>Prestador:</strong> Espaço Casa Reforço Escolar</p>
              <p><strong>Pagadora:</strong> {receiptModal.payerName} (CPF {receiptModal.payerCpf})</p>
              <p><strong>Data do recebimento:</strong> {receiptModal.paidAt} · <strong>Forma:</strong> {receiptModal.method}</p>
              <p><strong>Referência:</strong> {receiptModal.installmentLabel}</p>
              <div className="border-t border-[#E8E2D9] pt-2 space-y-1">
                <p className="font-semibold text-slate-700">Beneficiários (rateio):</p>
                {receiptModal.beneficiaries.map((b, idx) => (
                  <p key={idx} className="flex justify-between">
                    <span>• {b.name}</span>
                    <strong>{brl(b.shareCents)}</strong>
                  </p>
                ))}
              </div>
              <div className="border-t border-[#E8E2D9] pt-2 flex justify-between text-sm font-bold text-[#2F6F5E]">
                <span>Valor efetivamente recebido</span>
                <span>{brl(receiptModal.amountCents)}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="min-h-[42px] rounded-xl border border-[#E8E2D9] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4 h-4" /> Imprimir / PDF
              </button>
              <button
                type="button"
                onClick={() => setReceiptModal(null)}
                className="min-h-[42px] rounded-xl bg-[#2F6F5E] text-white text-xs font-bold"
              >
                Fechar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: Registrar recebimento */}
      {receiveTarget && (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Registrar recebimento</h3>
                <p className="text-xs text-slate-500">
                  {receiveTarget.payerName} · {receiveTarget.installmentLabel} ({brl(receiveTarget.amountCents)})
                </p>
              </div>
              <button type="button" onClick={() => setReceiveTarget(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <label className="block font-semibold text-slate-700">Forma de pagamento</label>
              <div className="grid grid-cols-3 gap-2">
                {(['PIX', 'Dinheiro', 'Cartão'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setReceiveMethod(m)}
                    className={`h-10 rounded-xl border font-semibold ${
                      receiveMethod === m
                        ? 'bg-[#2F6F5E] border-[#2F6F5E] text-white'
                        : 'bg-[#FAF8F5] border-[#E8E2D9] text-slate-700'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleConfirmReceive}
              className="w-full min-h-[46px] rounded-xl bg-[#2F6F5E] text-white text-sm font-bold"
            >
              Confirmar recebimento e gerar recibo
            </button>
          </div>
        </div>
      )}

      {/* MODAL: Marcar 1ª aula a partir do pedido de vaga */}
      {bookWaitlistTarget && (
        <div className="fixed inset-0 bg-slate-900/40 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-3xl p-5 space-y-4">
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900">Marcar 1ª aula</h3>
                <p className="text-xs text-slate-500">
                  {bookWaitlistTarget.studentName} · Resp.: {bookWaitlistTarget.guardianName} (dados preenchidos)
                </p>
              </div>
              <button type="button" onClick={() => setBookWaitlistTarget(null)}>
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Data</label>
                <select
                  value={wlDate}
                  onChange={(e) => setWlDate(e.target.value)}
                  className="w-full h-11 px-3 rounded-xl border border-[#E8E2D9] bg-white"
                >
                  {WEEK_DAYS.map((d) => (
                    <option key={d.date} value={d.date}>
                      {d.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Horário livre</label>
                <div className="grid grid-cols-4 gap-2">
                  {FREE_TIMES.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setWlTime(t)}
                      className={`h-10 rounded-xl border font-semibold ${
                        wlTime === t
                          ? 'bg-[#2F6F5E] border-[#2F6F5E] text-white'
                          : 'bg-[#FAF8F5] border-[#E8E2D9] text-slate-700'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleConfirmWaitlistBook}
              className="w-full min-h-[46px] rounded-xl bg-[#2F6F5E] text-white text-sm font-bold"
            >
              Confirmar 1ª aula
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
