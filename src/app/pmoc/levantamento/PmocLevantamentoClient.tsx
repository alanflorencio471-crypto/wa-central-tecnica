'use client';

import { useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  FileSpreadsheet,
  Loader2,
  QrCode,
  ShieldCheck,
  Upload,
} from 'lucide-react';

interface Props {
  token: string;
  contractNumber: string;
  clientName: string;
  companyName: string;
  logoUrl?: string | null;
  phone?: string | null;
  initialContactName?: string;
  initialContactPhone?: string;
  alreadySubmittedAt?: string | null;
}

export function PmocLevantamentoClient({
  token,
  contractNumber,
  clientName,
  companyName,
  logoUrl,
  phone,
  initialContactName = '',
  initialContactPhone = '',
  alreadySubmittedAt,
}: Props) {
  const [contactName, setContactName] = useState(initialContactName);
  const [contactPhone, setContactPhone] = useState(initialContactPhone);
  const [contactEmail, setContactEmail] = useState('');
  const [hiWall, setHiWall] = useState('');
  const [cassete, setCassete] = useState('');
  const [pisoTeto, setPisoTeto] = useState('');
  const [vrf, setVrf] = useState('');
  const [selfChiller, setSelfChiller] = useState('');
  const [outros, setOutros] = useState('');
  const [scope, setScope] = useState('preventiva_pmoc');
  const [frequency, setFrequency] = useState('mensal');
  const [requirements, setRequirements] = useState<string[]>([
    'ART / TRT de Engenheiro Mecânico',
  ]);
  const [visitDate, setVisitDate] = useState('');
  const [notes, setNotes] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const reqOptions = [
    'ART / TRT de Engenheiro Mecânico',
    'Análise da Qualidade do Ar (NBR 17037 / RE 09)',
    'Áreas críticas / hospitalares (NBR 7256)',
    'Atendimento após 18h ou fins de semana',
    'Documentação SST (NR-01, NR-10, NR-35)',
  ];

  function toggleReq(item: string) {
    setRequirements((prev) =>
      prev.includes(item) ? prev.filter((x) => x !== item) : [...prev, item]
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSending(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append('token', token);
      fd.append(
        'data',
        JSON.stringify({
          contactName,
          contactPhone,
          contactEmail,
          inventoryMix: {
            hiWall: Number(hiWall) || 0,
            cassete: Number(cassete) || 0,
            pisoTeto: Number(pisoTeto) || 0,
            vrf: Number(vrf) || 0,
            selfChiller: Number(selfChiller) || 0,
            outros: Number(outros) || 0,
          },
          scope,
          frequency,
          requirements,
          preferredVisitDate: visitDate,
          notes,
        })
      );
      for (const f of files) fd.append('files', f);

      const res = await fetch('/api/public/pmoc-intake', { method: 'POST', body: fd });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erro ao enviar levantamento.');
      setDone(true);
    } catch (err: any) {
      setError(err?.message || 'Erro de conexão. Tente novamente.');
    } finally {
      setSending(false);
    }
  }

  if (done) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="max-w-lg w-full bg-white border border-slate-200 rounded-3xl p-8 text-center space-y-4 shadow-sm">
          <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
          <h1 className="text-xl font-black text-slate-900">
            Levantamento Recebido com Sucesso!
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            Obrigado por enviar os dados do parque da <strong>{clientName}</strong>.
            Nossa equipe técnica da <strong>{companyName}</strong> já vinculou as informações ao rascunho{' '}
            <strong>{contractNumber}</strong> (36 meses) e retornará em breve para alinhar a vistoria e a proposta definitiva.
          </p>
          {phone && (
            <p className="text-xs text-slate-500">
              Dúvidas ou urgência: <strong>{phone}</strong>
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 py-6 sm:py-10 px-4">
      <div className="max-w-3xl mx-auto space-y-5">
        {/* Cabeçalho Oficial */}
        <div className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
            <div className="flex items-center gap-3.5">
              {logoUrl && (
                <div className="h-14 w-14 rounded-2xl border border-slate-200 bg-white flex items-center justify-center p-1.5 shrink-0">
                  <img src={logoUrl} alt={companyName} className="max-h-full max-w-full object-contain" />
                </div>
              )}
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-sky-700">
                  Portal Digital PMOC · {contractNumber}
                </p>
                <h1 className="text-lg sm:text-xl font-black text-slate-900">
                  Levantamento Técnico — {clientName}
                </h1>
                <p className="text-xs text-slate-500">
                  Contrato estimado: <strong>36 meses</strong> · Parque de <strong>~450 equipamentos</strong>
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-700">
              <QrCode className="w-4 h-4 text-sky-600 shrink-0" />
              <span>QR Code por máquina</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-700">
              <ClipboardCheck className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Checklist &amp; fotos digitais</span>
            </div>
            <div className="flex items-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-100 text-slate-700">
              <ShieldCheck className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>Relatório mensal PMOC online</span>
            </div>
          </div>

          <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5 text-[11px] text-slate-600 leading-relaxed">
            <strong className="text-slate-900 block mb-0.5">
              Como trabalhamos (padrão técnico e legal para 36 meses):
            </strong>
            Execução orientada pela <strong>Lei 13.589/2018</strong>, <strong>Portaria GM/MS 3.523/98</strong> e normas{' '}
            <strong>ABNT NBR 16401</strong> (conforto/ensino), <strong>NBR 7256</strong> (áreas hospitalares/críticas),{' '}
            <strong>NBR 17037</strong> (qualidade do ar) e <strong>NBR 13971</strong> — com prontuário digital rastreável,{' '}
            inventário dinâmico (ajuste proporcional em caso de novas máquinas) e plano de contingência para setores críticos.
          </div>

          {alreadySubmittedAt && (
            <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 font-medium">
              Já recebemos um envio anterior em {new Date(alreadySubmittedAt).toLocaleDateString('pt-BR')}. Você pode enviar novamente abaixo para atualizar os dados.
            </div>
          )}
        </div>

        {/* Formulário Simples */}
        <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-3xl p-6 sm:p-8 shadow-sm space-y-6 text-xs">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
              {error}
            </div>
          )}

          {/* 1. Contato */}
          <div className="space-y-2.5">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              1. Responsável pelo envio
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                type="text"
                placeholder="Nome completo"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="h-10 px-3 rounded-xl border border-slate-200 bg-white"
              />
              <input
                type="tel"
                placeholder="WhatsApp / Telefone"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="h-10 px-3 rounded-xl border border-slate-200 bg-white"
              />
              <input
                type="email"
                placeholder="E-mail"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                className="h-10 px-3 rounded-xl border border-slate-200 bg-white"
              />
            </div>
          </div>

          {/* 2. Inventário / Upload */}
          <div className="space-y-3">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                2. Inventário dos equipamentos (escolha a forma mais fácil para você)
              </h2>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Se você já tem a planilha ou PDF, basta anexar na <strong>Opção A</strong> — não precisa preencher os campos numéricos abaixo.
              </p>
            </div>

            <label className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl border-2 border-dashed border-sky-200 bg-sky-50/50 hover:bg-sky-50 cursor-pointer transition">
              <div className="flex items-center gap-3">
                <FileSpreadsheet className="w-6 h-6 text-sky-600 shrink-0" />
                <div>
                  <p className="font-bold text-slate-800">
                    {files.length > 0
                      ? `✓ ${files.length} ${files.length === 1 ? 'arquivo anexado' : 'arquivos anexados'}`
                      : 'Opção A · Anexar planilhas Excel, CSV, PDFs ou fotos'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {files.length > 0
                      ? 'Você pode adicionar mais arquivos ou enviar direto — os campos abaixo são opcionais.'
                      : 'Pode selecionar vários arquivos (.xlsx, .xls, .csv, .pdf ou imagem · até 4 MB cada)'}
                  </p>
                </div>
              </div>
              <span className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-sky-200 text-sky-800 font-semibold shrink-0">
                <Upload className="w-3.5 h-3.5" /> {files.length > 0 ? 'Adicionar mais' : 'Escolher arquivos'}
              </span>
              <input
                type="file"
                multiple
                accept=".xlsx,.xls,.csv,.pdf,image/*"
                className="hidden"
                onChange={(e) => {
                  const picked = Array.from(e.target.files || []);
                  if (picked.length > 0) {
                    setFiles((prev) => [...prev, ...picked].slice(0, 10));
                  }
                  e.target.value = '';
                }}
              />
            </label>

            {files.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {files.map((f, idx) => (
                  <span
                    key={`${f.name}-${idx}`}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-[11px] font-semibold text-emerald-900"
                  >
                    <span className="truncate max-w-[200px]">{f.name}</span>
                    <button
                      type="button"
                      onClick={() => setFiles((prev) => prev.filter((_, i) => i !== idx))}
                      className="text-emerald-700 hover:text-rose-600 font-bold"
                      aria-label={`Remover ${f.name}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}

            <div className={`space-y-2 pt-1 transition ${files.length > 0 ? 'opacity-60' : ''}`}>
              <p className="text-[11px] font-semibold text-slate-500">
                {files.length > 0
                  ? 'Opção B · Estimativa manual (opcional — você já anexou os arquivos acima):'
                  : 'Opção B · Ou informe uma estimativa rápida por tipo (se não tiver os arquivos agora):'}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {[
                  { label: 'Split Hi-Wall', val: hiWall, set: setHiWall },
                  { label: 'Cassete', val: cassete, set: setCassete },
                  { label: 'Piso-Teto', val: pisoTeto, set: setPisoTeto },
                  { label: 'VRF / Multi-Split', val: vrf, set: setVrf },
                  { label: 'Self / Chiller / Fan-coil', val: selfChiller, set: setSelfChiller },
                  { label: 'Outros', val: outros, set: setOutros },
                ].map((f) => (
                  <label key={f.label} className="space-y-1">
                    <span className="text-[11px] font-semibold text-slate-600 block">{f.label}</span>
                    <input
                      type="number"
                      min="0"
                      placeholder="Qtd aprox."
                      value={f.val}
                      onChange={(e) => f.set(e.target.value)}
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white"
                    />
                  </label>
                ))}
              </div>
            </div>
          </div>

          {/* 3. Escopo & Periodicidade */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                3. Escopo desejado
              </span>
              <select
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white font-semibold"
              >
                <option value="preventiva_pmoc">Somente Preventiva (PMOC)</option>
                <option value="preventiva_corretiva">Preventiva + Corretiva (sem peças)</option>
                <option value="completo_sla">Completo c/ Plantão / SLA emergencial</option>
              </select>
            </label>

            <label className="space-y-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 block">
                4. Periodicidade desejada
              </span>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white font-semibold"
              >
                <option value="mensal">Mensal</option>
                <option value="bimestral">Bimestral</option>
                <option value="trimestral">Trimestral</option>
                <option value="misto">A definir após vistoria</option>
              </select>
            </label>
          </div>

          {/* 4. Requisitos */}
          <div className="space-y-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              5. Exigências e condições do local
            </h2>
            <div className="flex flex-wrap gap-2">
              {reqOptions.map((item) => {
                const active = requirements.includes(item);
                return (
                  <button
                    key={item}
                    type="button"
                    onClick={() => toggleReq(item)}
                    className={`px-3 py-1.5 rounded-xl border font-semibold transition ${
                      active
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {active ? '✓ ' : ''}{item}
                  </button>
                );
              })}
            </div>
          </div>

          {/* 5. Data sugerida para vistoria + observações */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="space-y-1">
              <span className="text-[11px] font-semibold text-slate-600 block">
                Sugestão de data para vistoria
              </span>
              <input
                type="date"
                value={visitDate}
                onChange={(e) => setVisitDate(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white"
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-[11px] font-semibold text-slate-600 block">
                Observações / prédios / horários especiais
              </span>
              <input
                type="text"
                placeholder="Ex.: prédios, restrições de acesso, dúvidas..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white"
              />
            </label>
          </div>

          <button
            type="submit"
            disabled={sending}
            className="w-full h-12 rounded-2xl bg-[#0B2545] hover:bg-slate-800 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition disabled:opacity-60"
          >
            {sending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Enviando levantamento...
              </>
            ) : (
              'Enviar Informações & Alinhar Vistoria Técnica'
            )}
          </button>
        </form>

        <p className="text-center text-[11px] text-slate-400">
          {companyName} · Portal Digital de Gestão PMOC
        </p>
      </div>
    </div>
  );
}
