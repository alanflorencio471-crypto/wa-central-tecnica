'use client';

import { useEffect, useState } from 'react';
import {
  X,
  Plus,
  Loader2,
  BookOpen,
  MessageSquare,
  ExternalLink,
  Trash2,
  Eye,
  EyeOff,
  Sparkles,
  Package,
  AlertTriangle,
  Stethoscope,
  ShieldCheck,
  Camera,
  ImagePlus,
} from 'lucide-react';
import { waLinkToCustomer } from '@/lib/agenda';
import { encodeSummaryWithPhotos, parseSummaryAndPhotos } from '@/lib/record-photos';

export interface ActivePackage {
  name: string;
  total_sessions: number;
  used_sessions: number;
  price: number;
  status: 'ativo' | 'concluido';
  created_at?: string;
}

interface CustomerRecord {
  id: string;
  record_date: string;
  record_type: string;
  title: string;
  summary?: string | null;
  next_steps?: string | null;
  status_tag: 'excelente' | 'evolucao' | 'atencao';
  visible_to_client: boolean;
}

interface Props {
  customer: {
    id: string;
    name: string;
    phone?: string;
    city?: string;
    cpf_cnpj?: string;
    notes?: string;
    share_token?: string | null;
    assigned_professional_id?: string | null;
    metadata?: Record<string, any>;
  };
  segment?: string;
  currentUserId?: string;
  userRole?: string;
  professionals?: Array<{ id: string; full_name: string; role: string }>;
  onClose: () => void;
  onPackageUpdated?: (pkg: ActivePackage) => void;
  onProfessionalAssigned?: (professionalId: string) => void;
}

const STATUS_BADGE = {
  excelente: { label: 'Excelente', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  evolucao: { label: 'Em Evolução', cls: 'bg-sky-50 text-sky-700 border-sky-200' },
  atencao: { label: 'Ponto de Atenção', cls: 'bg-amber-50 text-amber-800 border-amber-200' },
};

export function CustomerDossierDrawer({
  customer,
  segment,
  currentUserId,
  userRole,
  professionals = [],
  onClose,
  onPackageUpdated,
  onProfessionalAssigned,
}: Props) {
  const isEdu = segment === 'educacao';
  const isHealth = segment === 'saude_estetica';
  const isWellness = segment === 'beleza_bem_estar';
  const supportsPackages = isEdu || isHealth || isWellness || Boolean(customer.metadata?.active_package);
  const unitLabel = isEdu ? 'aulas' : 'sessões';

  const initialAssignedProf =
    customer.assigned_professional_id ||
    (typeof customer.metadata?.assigned_professional_id === 'string'
      ? customer.metadata.assigned_professional_id
      : '');
  const [assignedProfId, setAssignedProfId] = useState<string>(initialAssignedProf);
  const [pickProfId, setPickProfId] = useState<string>(professionals[0]?.id || currentUserId || '');
  const [assigningProf, setAssigningProf] = useState(false);
  const [assignProfMsg, setAssignProfMsg] = useState<string | null>(null);

  const canAccessClinical = !isHealth || (Boolean(assignedProfId) && assignedProfId === currentUserId);
  const canAssignProf = !assignedProfId || userRole === 'owner' || userRole === 'admin';
  const assignedProfName =
    professionals.find((p) => p.id === assignedProfId)?.full_name ||
    (assignedProfId === currentUserId ? 'Você' : 'Profissional vinculado');

  const [patientPayments, setPatientPayments] = useState<any[]>([]);
  const [showPayForm, setShowPayForm] = useState(false);
  const [payForm, setPayForm] = useState({ description: 'Sessão / Consulta', amount: '150', paymentMethod: 'PIX' });
  const [savingPay, setSavingPay] = useState(false);

  const [activePackage, setActivePackage] = useState<ActivePackage | null>(
    (customer.metadata?.active_package as ActivePackage) || null
  );
  const [showPkgForm, setShowPkgForm] = useState(false);
  const [savingPkg, setSavingPkg] = useState(false);
  const [pkgFeedback, setPkgFeedback] = useState<string | null>(null);
  const [pkgForm, setPkgForm] = useState({
    name: isEdu ? 'Pacote Mensal — 8 Aulas' : isHealth ? 'Pacote 4 Sessões' : 'Pacote 5 Sessões',
    total_sessions: isEdu ? '8' : '4',
    price: isEdu ? '640' : '600',
    create_financial_entry: true,
  });

  const typeOptions = isEdu
    ? [
        'Alfabetização',
        'Inglês',
        'Reforço Escolar',
        'Psicopedagogia',
        'Neuropsicopedagogia',
        'Preparação para Prova',
        'Avaliação Diagnóstica',
      ]
    : isHealth
    ? ['Sessão Presencial', 'Sessão Online', 'Avaliação Inicial', 'Devolutiva / Laudo']
    : ['Atendimento / Visita', 'Manutenção / Revisão', 'Laudo / Parecer', 'Entrega'];

  const [records, setRecords] = useState<CustomerRecord[]>([]);
  const [resolvedShareToken, setResolvedShareToken] = useState<string>(customer.share_token || '');
  const [lessonPhotos, setLessonPhotos] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [loading, setLoading] = useState(true);
  const [migrationPending, setMigrationPending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [form, setForm] = useState({
    record_date: new Date().toISOString().slice(0, 10),
    record_type: typeOptions[0],
    title: '',
    summary: '',
    next_steps: '',
    status_tag: 'evolucao' as 'excelente' | 'evolucao' | 'atencao',
    // Opcional por padrão (professora escolhe quando quer liberar para os pais; em clínica nasce em sigilo)
    visible_to_client: false,
  });

  const savedAnamnesis = (customer.metadata?.anamnesis as Record<string, any>) || null;
  const [showAnamnesis, setShowAnamnesis] = useState(false);
  const [savingAnamnesis, setSavingAnamnesis] = useState(false);
  const [anamnesisFeedback, setAnamnesisFeedback] = useState<string | null>(null);
  const [anamnesisForm, setAnamnesisForm] = useState({
    main_complaint: String(savedAnamnesis?.main_complaint || ''),
    medications: String(savedAnamnesis?.medications || ''),
    allergies: String(savedAnamnesis?.allergies || ''),
    emergency_contact: String(savedAnamnesis?.emergency_contact || ''),
  });

  useEffect(() => {
    let active = true;
    if (!canAccessClinical) {
      setLoading(false);
      setRecords([]);
      return;
    }
    setLoading(true);
    fetch(`/api/customers/records?customerId=${encodeURIComponent(customer.id)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        setRecords(d.records || []);
        setMigrationPending(Boolean(d.migrationPending));
        if (d.shareToken) setResolvedShareToken(d.shareToken);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [customer.id, canAccessClinical]);

  useEffect(() => {
    if (!isHealth) return;
    let active = true;
    fetch(`/api/financial/patient-payments?customerId=${encodeURIComponent(customer.id)}`)
      .then((r) => (r.ok ? r.json() : { payments: [] }))
      .then((d) => {
        if (active && Array.isArray(d?.payments)) setPatientPayments(d.payments);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [customer.id, isHealth]);

  async function handleAssignProfessional() {
    if (!pickProfId) return;
    setAssigningProf(true);
    setAssignProfMsg(null);
    try {
      const res = await fetch('/api/customers/assign-professional', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId: customer.id, professionalId: pickProfId }),
      });
      const json = await res.json();
      if (!res.ok) {
        setAssignProfMsg(json?.error || 'Erro ao vincular profissional.');
      } else {
        setAssignedProfId(pickProfId);
        onProfessionalAssigned?.(pickProfId);
        setAssignProfMsg('Profissional responsável vinculado.');
      }
    } catch {
      setAssignProfMsg('Erro de conexão ao vincular profissional.');
    } finally {
      setAssigningProf(false);
    }
  }

  async function handleSavePatientPayment(e: React.FormEvent) {
    e.preventDefault();
    setSavingPay(true);
    try {
      const res = await fetch('/api/financial/patient-payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: customer.id,
          description: payForm.description,
          amount: Number(payForm.amount),
          paymentMethod: payForm.paymentMethod,
          markPaid: true,
        }),
      });
      const json = await res.json();
      if (res.ok && json?.payment) {
        setPatientPayments((prev) => [json.payment, ...prev]);
        setShowPayForm(false);
      }
    } finally {
      setSavingPay(false);
    }
  }

  async function handleTranscribePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setTranscribing(true);
    setError(null);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      const res = await fetch('/api/ai/transcribe-notes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: base64,
          mimeType: file.type || 'image/jpeg',
          segment: segment || 'educacao',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Não foi possível ler a foto da anotação.');
      } else {
        setForm((prev) => ({
          ...prev,
          title: data.title || prev.title,
          summary: data.summary ? (prev.summary ? `${prev.summary}\n\n${data.summary}` : data.summary) : prev.summary,
          next_steps: data.next_steps || prev.next_steps,
        }));
      }
    } catch {
      setError('Erro ao processar a foto da anotação.');
    } finally {
      setTranscribing(false);
    }
  }

  async function handleUploadLessonPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;
    setUploadingPhoto(true);
    setError(null);
    try {
      for (const file of files) {
        const fd = new FormData();
        fd.append('file', file);
        const res = await fetch('/api/customers/records/upload', {
          method: 'POST',
          body: fd,
        });
        const json = await res.json();
        if (!res.ok) {
          setError(json?.error || 'Erro ao anexar foto.');
        } else if (json.photoUrl) {
          setLessonPhotos((prev) => [...prev, json.photoUrl]);
        }
      }
    } catch {
      setError('Erro de conexão ao anexar foto da aula.');
    } finally {
      setUploadingPhoto(false);
    }
  }

  async function handleToggleVisibility(rec: CustomerRecord) {
    const res = await fetch('/api/customers/records', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: rec.id, visible_to_client: !rec.visible_to_client }),
    });
    const json = await res.json();
    if (res.ok && json.record) {
      setRecords((prev) => prev.map((r) => (r.id === rec.id ? json.record : r)));
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const encodedSummary = encodeSummaryWithPhotos(form.summary, lessonPhotos);
      const res = await fetch('/api/customers/records', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId: customer.id, ...form, summary: encodedSummary }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Erro ao salvar registro.');
      } else if (data.record) {
        setRecords((prev) => [data.record, ...prev]);
        // Atualiza o saldo do pacote localmente para refletir o desconto automático do backend
        if (activePackage && activePackage.status !== 'concluido') {
          const nextUsed = Math.min(activePackage.total_sessions, (activePackage.used_sessions || 0) + 1);
          const updatedPkg: ActivePackage = {
            ...activePackage,
            used_sessions: nextUsed,
            status: nextUsed >= activePackage.total_sessions ? 'concluido' : 'ativo',
          };
          setActivePackage(updatedPkg);
          onPackageUpdated?.(updatedPkg);
        }
        setForm({
          record_date: new Date().toISOString().slice(0, 10),
          record_type: typeOptions[0],
          title: '',
          summary: '',
          next_steps: '',
          status_tag: 'evolucao',
          visible_to_client: false,
        });
        setLessonPhotos([]);
        setShowForm(false);
      }
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveAnamnesis(e: React.FormEvent) {
    e.preventDefault();
    setSavingAnamnesis(true);
    setAnamnesisFeedback(null);
    try {
      const res = await fetch('/api/customers/anamnesis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId: customer.id, ...anamnesisForm }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAnamnesisFeedback(data?.error || 'Erro ao salvar ficha clínica.');
      } else {
        setShowAnamnesis(false);
        setAnamnesisFeedback('Ficha clínica atualizada com sigilo!');
      }
    } finally {
      setSavingAnamnesis(false);
    }
  }

  async function handleSavePackage(e: React.FormEvent) {
    e.preventDefault();
    setSavingPkg(true);
    setPkgFeedback(null);
    try {
      const res = await fetch('/api/customers/package', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerId: customer.id,
          name: pkgForm.name,
          total_sessions: Number(pkgForm.total_sessions) || 4,
          price: Number(pkgForm.price) || 0,
          create_financial_entry: pkgForm.create_financial_entry,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPkgFeedback(data?.error || 'Erro ao salvar pacote.');
      } else if (data.package) {
        setActivePackage(data.package);
        onPackageUpdated?.(data.package);
        setShowPkgForm(false);
        setPkgFeedback(
          data.financialEntryCreated
            ? 'Pacote ativado e receita lançada no Financeiro!'
            : 'Pacote ativado com sucesso!'
        );
      }
    } finally {
      setSavingPkg(false);
    }
  }

  async function handleDelete(id: string) {
    if (!window.confirm('Excluir este registro do dossiê?')) return;
    const res = await fetch(`/api/customers/records?id=${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setRecords((prev) => prev.filter((r) => r.id !== id));
    }
  }

  const effectiveToken = resolvedShareToken || customer.share_token;
  const publicUrl = effectiveToken
    ? `${typeof window !== 'undefined' ? window.location.origin : 'https://www.sfsolution.com.br'}/evolucao?token=${effectiveToken}`
    : null;

  const waShareUrl =
    publicUrl && customer.phone
      ? waLinkToCustomer(
          customer.phone,
          isEdu
            ? `Olá! Segue o link atualizado com o relatório de aulas, lições aprendidas e evolução de ${customer.name}:\n\n${publicUrl}`
            : `Olá ${customer.name}! Segue o link do seu histórico de atendimentos e relatórios atualizados:\n\n${publicUrl}`
        )
      : publicUrl
      ? `https://api.whatsapp.com/send?text=${encodeURIComponent(
          `Segue o relatório atualizado de ${customer.name}:\n\n${publicUrl}`
        )}`
      : null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex justify-end"
      onClick={onClose}
    >
      <div
        className="bg-white w-full max-w-xl h-full overflow-y-auto shadow-2xl border-l border-slate-200 flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-3 sticky top-0 bg-white z-10">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-sky-600 shrink-0" />
              <h3 className="text-sm font-bold text-slate-900 truncate">{customer.name}</h3>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5 truncate">
              {isEdu
                ? 'Dossiê Pedagógico · Aulas, Lições Aprendidas & Evolução'
                : isHealth
                ? 'Prontuário & Histórico de Sessões'
                : 'Dossiê de Atendimentos, Laudos & Histórico'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs flex-1">
          {customer.notes && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-slate-700">
              <strong className="block text-[10px] uppercase tracking-wider text-slate-400 mb-0.5">
                Perfil / Observações
              </strong>
              {customer.notes}
            </div>
          )}

          {/* Controle de Sigilo & Vínculo do Profissional Responsável (Clínicas) */}
          {isHealth && !canAccessClinical && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 space-y-2.5">
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-xs font-bold text-amber-950">
                    {!assignedProfId
                      ? 'Prontuário sem profissional responsável vinculado'
                      : `Prontuário sob responsabilidade de ${assignedProfName}`}
                  </p>
                  <p className="text-[11px] text-amber-900">
                    {!assignedProfId
                      ? 'Vincule o profissional responsável abaixo. As anotações clínicas e a anamnese permanecem ocultas até a vinculação e são legíveis apenas pelo profissional atribuído.'
                      : 'Por sigilo ético/clínico, somente o profissional responsável pode abrir a anamnese e as evoluções privadas deste paciente.'}
                  </p>
                </div>
              </div>
              {assignProfMsg && (
                <p className="text-[11px] font-medium text-amber-900 bg-white/80 rounded px-2 py-1">{assignProfMsg}</p>
              )}
              {canAssignProf && professionals.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <select
                    value={pickProfId}
                    onChange={(e) => setPickProfId(e.target.value)}
                    aria-label="Selecionar profissional responsável"
                    className="flex-1 min-w-[180px] h-8 px-2.5 text-xs rounded-lg border border-amber-300 bg-white text-slate-800"
                  >
                    {professionals.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.full_name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={assigningProf || !pickProfId}
                    onClick={handleAssignProfessional}
                    className="h-8 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[11px] font-semibold disabled:opacity-50"
                  >
                    {assigningProf ? 'Vinculando...' : 'Vincular Profissional'}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Pagamentos do Paciente (Recepção & Profissional sem expor caixa global) */}
          {isHealth && (
            <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900">Pagamentos do Paciente</span>
                <button
                  type="button"
                  onClick={() => setShowPayForm((v) => !v)}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700"
                >
                  {showPayForm ? 'Fechar' : '+ Registrar Pagamento'}
                </button>
              </div>
              {showPayForm && (
                <form onSubmit={handleSavePatientPayment} className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                  <input
                    type="text"
                    required
                    value={payForm.description}
                    onChange={(e) => setPayForm({ ...payForm, description: e.target.value })}
                    placeholder="Descrição"
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={payForm.amount}
                    onChange={(e) => setPayForm({ ...payForm, amount: e.target.value })}
                    placeholder="Valor R$"
                    className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg"
                  />
                  <div className="flex gap-1.5">
                    <select
                      value={payForm.paymentMethod}
                      onChange={(e) => setPayForm({ ...payForm, paymentMethod: e.target.value })}
                      className="flex-1 px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      <option value="PIX">PIX</option>
                      <option value="Dinheiro">Dinheiro</option>
                      <option value="Cartão de Crédito">Cartão</option>
                    </select>
                    <button
                      type="submit"
                      disabled={savingPay}
                      className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                    >
                      {savingPay ? '...' : 'Salvar'}
                    </button>
                  </div>
                </form>
              )}
              {patientPayments.length === 0 ? (
                <p className="text-[11px] text-slate-500">Nenhum pagamento registrado para este paciente.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {patientPayments.slice(0, 4).map((p) => (
                    <div key={p.id} className="py-1.5 flex items-center justify-between text-[11px]">
                      <span className="text-slate-700 truncate">{p.description} · {p.payment_method || 'PIX'}</span>
                      <span className="font-bold text-emerald-700 shrink-0">
                        R$ {Number(p.amount || 0).toFixed(2).replace('.', ',')}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Ficha Clínica / Anamnese (Clínicas, Psicologia & Saúde — Sigilo Interno) */}
          {isHealth && canAccessClinical && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-emerald-950 font-semibold">
                  <Stethoscope className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Ficha Clínica & Anamnese</span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                    <ShieldCheck className="w-3 h-3" /> Sigiloso
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowAnamnesis((v) => !v);
                    setAnamnesisFeedback(null);
                  }}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                >
                  {showAnamnesis ? 'Fechar' : 'Editar Ficha'}
                </button>
              </div>

              {anamnesisFeedback && (
                <div className="rounded-lg bg-emerald-100/70 border border-emerald-200 px-2.5 py-1.5 text-[11px] text-emerald-900 font-medium">
                  {anamnesisFeedback}
                </div>
              )}

              {!showAnamnesis ? (
                anamnesisForm.main_complaint ||
                anamnesisForm.medications ||
                anamnesisForm.allergies ||
                anamnesisForm.emergency_contact ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-700">
                    {anamnesisForm.main_complaint && (
                      <div className="sm:col-span-2 bg-white rounded-lg border border-emerald-100 p-2">
                        <strong className="text-slate-500 block text-[10px] uppercase">Queixa / Motivo</strong>
                        {anamnesisForm.main_complaint}
                      </div>
                    )}
                    {anamnesisForm.medications && (
                      <div className="bg-white rounded-lg border border-emerald-100 p-2">
                        <strong className="text-slate-500 block text-[10px] uppercase">Medicações</strong>
                        {anamnesisForm.medications}
                      </div>
                    )}
                    {anamnesisForm.allergies && (
                      <div className="bg-white rounded-lg border border-emerald-100 p-2">
                        <strong className="text-slate-500 block text-[10px] uppercase">Alergias / Alertas</strong>
                        {anamnesisForm.allergies}
                      </div>
                    )}
                    {anamnesisForm.emergency_contact && (
                      <div className="sm:col-span-2 bg-white rounded-lg border border-emerald-100 p-2">
                        <strong className="text-slate-500 block text-[10px] uppercase">Contato de Emergência</strong>
                        {anamnesisForm.emergency_contact}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    Nenhuma anamnese preenchida. Registre queixa principal, medicações em uso, alergias e contato de emergência (visível apenas para a clínica).
                  </p>
                )
              ) : (
                <form onSubmit={handleSaveAnamnesis} className="rounded-lg bg-white border border-emerald-200 p-3 space-y-2">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Queixa Principal / Motivo</label>
                    <textarea
                      rows={2}
                      value={anamnesisForm.main_complaint}
                      onChange={(e) => setAnamnesisForm({ ...anamnesisForm, main_complaint: e.target.value })}
                      placeholder="Ex: Ansiedade generalizada, encaminhamento médico..."
                      className="w-full p-2 rounded-lg border border-slate-200 bg-white"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Medicações em uso</label>
                      <input
                        value={anamnesisForm.medications}
                        onChange={(e) => setAnamnesisForm({ ...anamnesisForm, medications: e.target.value })}
                        placeholder="Ex: Nenhuma / Sertralina 50mg"
                        className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Alergias / Alertas</label>
                      <input
                        value={anamnesisForm.allergies}
                        onChange={(e) => setAnamnesisForm({ ...anamnesisForm, allergies: e.target.value })}
                        placeholder="Ex: Nenhuma conhecida"
                        className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Contato de Emergência</label>
                    <input
                      value={anamnesisForm.emergency_contact}
                      onChange={(e) => setAnamnesisForm({ ...anamnesisForm, emergency_contact: e.target.value })}
                      placeholder="Ex: Maria (Mãe) — (19) 99999-9999"
                      className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                    />
                  </div>
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowAnamnesis(false)}
                      className="h-8 px-3 rounded-lg border border-slate-200 text-slate-600 font-medium"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={savingAnamnesis}
                      className="h-8 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {savingAnamnesis && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Salvar Ficha
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Controle de Pacotes de Aulas / Sessões (Educação, Clínicas, Bem-Estar) */}
          {supportsPackages && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-indigo-950 font-semibold">
                  <Package className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span>{isEdu ? 'Pacote de Aulas' : 'Pacote de Sessões'}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setShowPkgForm((v) => !v);
                    setPkgFeedback(null);
                  }}
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-indigo-700 hover:bg-indigo-50"
                >
                  {activePackage ? 'Renovar / Novo Pacote' : '+ Vender Pacote'}
                </button>
              </div>

              {pkgFeedback && (
                <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-[11px] text-emerald-800 font-medium">
                  {pkgFeedback}
                </div>
              )}

              {activePackage ? (() => {
                const total = Math.max(1, Number(activePackage.total_sessions) || 1);
                const used = Math.min(total, Math.max(0, Number(activePackage.used_sessions) || 0));
                const remaining = Math.max(0, total - used);
                const pct = Math.min(100, Math.round((used / total) * 100));
                const isLow = remaining <= 1;
                const renewWaUrl = customer.phone
                  ? waLinkToCustomer(
                      customer.phone,
                      `Olá! Passando para avisar que o *${activePackage.name}* de ${customer.name} está ${
                        remaining === 0 ? 'concluído' : `na última ${isEdu ? 'aula' : 'sessão'}`
                      } (${used}/${total} ${unitLabel}). Podemos renovar o pacote para o próximo ciclo?`
                    )
                  : null;

                return (
                  <div className="space-y-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="font-semibold text-slate-900">{activePackage.name}</span>
                      <span className="text-[11px] font-bold text-indigo-700">
                        {used} / {total} {unitLabel}
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-indigo-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all ${
                          remaining === 0 ? 'bg-amber-500' : isLow ? 'bg-amber-400' : 'bg-indigo-600'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-600">
                      <span>
                        {remaining === 0
                          ? `Pacote encerrado`
                          : `Restam ${remaining} ${remaining === 1 ? (isEdu ? 'aula' : 'sessão') : unitLabel}`}
                      </span>
                      {Number(activePackage.price) > 0 && (
                        <span className="font-medium text-slate-700">
                          {Number(activePackage.price).toLocaleString('pt-BR', {
                            style: 'currency',
                            currency: 'BRL',
                          })}
                        </span>
                      )}
                    </div>

                    {isLow && (
                      <div className="rounded-lg bg-amber-50 border border-amber-200 p-2.5 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 text-amber-900 text-[11px] font-medium">
                          <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                          <span>
                            {remaining === 0 ? 'Pacote finalizado!' : 'Última unidade do pacote!'}
                          </span>
                        </div>
                        {renewWaUrl && (
                          <a
                            href={renewWaUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-semibold shrink-0"
                          >
                            Renovar no WhatsApp
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                );
              })() : (
                !showPkgForm && (
                  <p className="text-[11px] text-slate-500">
                    Nenhum pacote ativo. Ao vender um pacote, cada registro de {isEdu ? 'aula' : 'sessão'} desconta automaticamente do saldo.
                  </p>
                )
              )}

              {showPkgForm && (
                <form
                  onSubmit={handleSavePackage}
                  className="rounded-lg bg-white border border-indigo-200 p-3 space-y-2.5 mt-2"
                >
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Nome do Pacote</label>
                    <input
                      required
                      value={pkgForm.name}
                      onChange={(e) => setPkgForm({ ...pkgForm, name: e.target.value })}
                      placeholder={isEdu ? 'Ex: Pacote Mensal 8 Aulas' : 'Ex: Pacote 4 Sessões'}
                      className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">
                        Qtd. de {unitLabel}
                      </label>
                      <input
                        type="number"
                        min={1}
                        max={200}
                        required
                        value={pkgForm.total_sessions}
                        onChange={(e) => setPkgForm({ ...pkgForm, total_sessions: e.target.value })}
                        className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">Valor (R$)</label>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        required
                        value={pkgForm.price}
                        onChange={(e) => setPkgForm({ ...pkgForm, price: e.target.value })}
                        className="w-full h-8 px-2.5 rounded-lg border border-slate-200 bg-white"
                      />
                    </div>
                  </div>
                  <label className="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={pkgForm.create_financial_entry}
                      onChange={(e) =>
                        setPkgForm({ ...pkgForm, create_financial_entry: e.target.checked })
                      }
                      className="rounded border-slate-300"
                    />
                    Lançar receita automaticamente no Financeiro
                  </label>
                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowPkgForm(false)}
                      className="h-8 px-3 rounded-lg border border-slate-200 text-slate-600 font-medium"
                    >
                      Cancelar
                    </button>
                    <button
                      type="submit"
                      disabled={savingPkg}
                      className="h-8 px-3.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                    >
                      {savingPkg && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                      Salvar Pacote
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* Barra de ações: Novo Registro + Compartilhar com Pais/Cliente */}
          <div className="flex flex-wrap gap-2">
            {canAccessClinical && (
              <button
                type="button"
                onClick={() => setShowForm((v) => !v)}
                className="h-9 px-3.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold inline-flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" />
                {isEdu ? 'Registrar Aula / Evolução' : isHealth ? 'Registrar Sessão' : 'Novo Registro / Laudo'}
              </button>
            )}

            {waShareUrl && (
              <a
                href={waShareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                {isEdu ? 'Enviar Relatório aos Pais (WhatsApp)' : 'Compartilhar no WhatsApp'}
              </a>
            )}

            {publicUrl && (
              <a
                href={publicUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium inline-flex items-center gap-1"
                title="Visualizar página pública de transparência"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Ver link
              </a>
            )}
          </div>

          {migrationPending && (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-amber-900">
              Rode a migration <code className="font-mono">20261208_03_customer_dossier_records.sql</code> no Supabase para ativar o histórico de aulas e relatórios.
            </div>
          )}

          {/* Formulário Novo Registro */}
          {showForm && (
            <form onSubmit={handleSave} className="rounded-xl border border-sky-200 bg-sky-50/40 p-4 space-y-3">
              {isHealth ? (
                <div className="flex items-center gap-2 pb-2 border-b border-emerald-200/70 text-[11px] text-emerald-900 bg-emerald-50/70 rounded-lg px-2.5 py-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                  <span>
                    <strong>Sigilo clínico:</strong> a transcrição automática por IA está desativada por padrão para prontuários de saúde.
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-sky-200/70">
                  <span className="text-[11px] font-semibold text-sky-900">
                    Escreveu no papel? Tire foto que a IA transcreve aqui:
                  </span>
                  <label className="h-8 px-3 rounded-lg bg-white border border-sky-300 hover:bg-sky-50 text-sky-800 text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                    {transcribing ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Lendo caderno...
                      </>
                    ) : (
                      <>
                        <Camera className="w-3.5 h-3.5" /> Foto da Anotação (IA)
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      disabled={transcribing}
                      onChange={handleTranscribePhoto}
                      className="hidden"
                    />
                  </label>
                </div>
              )}
              {error && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-rose-800">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Data</label>
                  <input
                    type="date"
                    value={form.record_date}
                    onChange={(e) => setForm({ ...form, record_date: e.target.value })}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    {isEdu ? 'Tipo da Aula' : isHealth ? 'Tipo da Sessão' : 'Tipo do Registro'}
                  </label>
                  <select
                    value={form.record_type}
                    onChange={(e) => setForm({ ...form, record_type: e.target.value })}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
                  >
                    {typeOptions.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  {isEdu ? 'Tema / Matéria trabalhada *' : 'Título do registro *'}
                </label>
                <input
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder={
                    isEdu
                      ? 'Ex: Frações e Equações de 1º Grau — Preparação para prova'
                      : 'Ex: Sessão #4 — Manejo de ansiedade'
                  }
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  {isEdu ? 'Lições aprendidas & Evolução do aluno' : 'Resumo / Evolução / Laudo'}
                </label>
                <textarea
                  rows={3}
                  value={form.summary}
                  onChange={(e) => setForm({ ...form, summary: e.target.value })}
                  placeholder={
                    isEdu
                      ? 'O que o aluno dominou hoje, onde teve facilidade e o que precisa reforçar...'
                      : 'Resumo do atendimento e evolução observada...'
                  }
                  className="w-full p-2.5 rounded-lg border border-slate-200 bg-white"
                />
              </div>

              {/* Upload de Fotos / Imagens da Aula (caderno, atividade, material) */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-slate-700">
                    {isEdu ? 'Fotos da aula / atividades (opcional)' : 'Imagens / anexos visuais (opcional)'}
                  </span>
                  <label className="h-8 px-3 rounded-lg bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-[11px] font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                    {uploadingPhoto ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Enviando foto...
                      </>
                    ) : (
                      <>
                        <ImagePlus className="w-3.5 h-3.5 text-emerald-700" /> Anexar Fotos
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploadingPhoto}
                      onChange={handleUploadLessonPhoto}
                      className="hidden"
                    />
                  </label>
                </div>
                {lessonPhotos.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {lessonPhotos.map((url, idx) => (
                      <div key={url} className="relative w-16 h-16 rounded-lg overflow-hidden border border-slate-200 bg-white">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={url} alt={`Foto ${idx + 1}`} className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setLessonPhotos((prev) => prev.filter((u) => u !== url))}
                          className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-slate-900/80 text-white text-[10px] flex items-center justify-center"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  {isEdu ? 'Tarefa de casa / Próxima aula' : 'Próximos passos / Recomendações'}
                </label>
                <input
                  value={form.next_steps}
                  onChange={(e) => setForm({ ...form, next_steps: e.target.value })}
                  placeholder={isEdu ? 'Ex: Lista de 5 exercícios da pág. 42' : 'Ex: Retorno na próxima terça'}
                  className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5 items-center">
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Desempenho / Status</label>
                  <select
                    value={form.status_tag}
                    onChange={(e) => setForm({ ...form, status_tag: e.target.value as any })}
                    className="w-full h-9 px-2.5 rounded-lg border border-slate-200 bg-white"
                  >
                    <option value="excelente">Excelente</option>
                    <option value="evolucao">Em Evolução</option>
                    <option value="atencao">Ponto de Atenção</option>
                  </select>
                </div>
                <label className="flex items-center gap-2 pt-4 cursor-pointer text-slate-700 font-medium">
                  <input
                    type="checkbox"
                    checked={form.visible_to_client}
                    onChange={(e) => setForm({ ...form, visible_to_client: e.target.checked })}
                    className="rounded border-slate-300"
                  />
                  {isEdu
                    ? 'Compartilhar com os Pais (opcional)'
                    : isHealth
                    ? 'Liberar no link do paciente (desmarcado = sigilo)'
                    : 'Visível no link público'}
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="h-8 px-3 rounded-lg border border-slate-200 bg-white text-slate-600"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="h-8 px-4 rounded-lg bg-slate-900 text-white font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Salvar Registro
                </button>
              </div>
            </form>
          )}

          {/* Lista de Registros */}
          {!canAccessClinical ? null : loading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-slate-400">
              <Loader2 className="w-4 h-4 animate-spin" /> Carregando histórico...
            </div>
          ) : records.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center space-y-1.5">
              <Sparkles className="w-6 h-6 text-slate-300 mx-auto" />
              <p className="font-semibold text-slate-700">Nenhum registro ainda</p>
              <p className="text-slate-500">
                Clique no botão acima para registrar a primeira aula/sessão e gerar o relatório de transparência.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {records.map((rec) => {
                const badge = STATUS_BADGE[rec.status_tag] || STATUS_BADGE.evolucao;
                const parsedRec = parseSummaryAndPhotos(rec.summary);
                const activeToken = resolvedShareToken || customer.share_token;
                const recShareUrl =
                  activeToken && typeof window !== 'undefined'
                    ? `${window.location.origin}/evolucao?token=${activeToken}`
                    : activeToken
                    ? `/evolucao?token=${activeToken}`
                    : '';
                const recWaHref =
                  rec.visible_to_client && recShareUrl
                    ? waLinkToCustomer(
                        customer.phone,
                        `Olá! Registrei o resumo da aula de hoje (${rec.record_date}) de ${customer.name} — "${rec.title}". Você pode acompanhar o que trabalhamos${parsedRec.photos.length > 0 ? ' e ver as fotos' : ''} aqui:\n${recShareUrl}`
                      )
                    : null;

                return (
                  <div key={rec.id} className="rounded-xl border border-slate-200 bg-white p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10px] text-slate-500">{rec.record_date}</span>
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[10px] font-semibold">
                            {rec.record_type}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${badge.cls}`}>
                            {badge.label}
                          </span>
                        </div>
                        <h4 className="font-bold text-slate-900 text-xs mt-1">{rec.title}</h4>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleToggleVisibility(rec)}
                          title={
                            rec.visible_to_client
                              ? 'Liberado para os pais — clique para tornar privado'
                              : 'Privado (só você vê) — clique se quiser liberar para os pais'
                          }
                          className={`h-7 px-2 rounded-lg border text-[10px] font-semibold inline-flex items-center gap-1 ${
                            rec.visible_to_client
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                              : 'bg-slate-50 border-slate-200 text-slate-600'
                          }`}
                        >
                          {rec.visible_to_client ? (
                            <>
                              <Eye className="w-3 h-3 text-emerald-600" /> Liberado p/ Pais
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3 h-3" /> Só Professora
                            </>
                          )}
                        </button>
                        {recWaHref && (
                          <a
                            href={recWaHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-7 px-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[10px] font-semibold inline-flex items-center gap-1"
                          >
                            <MessageSquare className="w-3 h-3" /> WhatsApp
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(rec.id)}
                          className="p-1 text-slate-400 hover:text-rose-600"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {parsedRec.text && (
                      <p className="text-slate-700 leading-relaxed whitespace-pre-line">{parsedRec.text}</p>
                    )}

                    {parsedRec.photos.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {parsedRec.photos.map((url, idx) => (
                          <a
                            key={url}
                            href={url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block w-20 h-20 rounded-xl overflow-hidden border border-slate-200 hover:opacity-90"
                          >
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={url} alt={`Atividade ${idx + 1}`} className="w-full h-full object-cover" />
                          </a>
                        ))}
                      </div>
                    )}

                    {rec.next_steps && (
                      <div className="rounded-lg bg-slate-50 border border-slate-100 px-3 py-2 text-[11px] text-slate-600">
                        <strong>{isEdu ? 'Tarefa / Próxima aula:' : 'Próximos passos:'}</strong> {rec.next_steps}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
