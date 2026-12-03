'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';
import { AppShell } from '@/components/layout/AppShell';
import { useActiveEquipment } from '@/lib/active-equipment';
import {
  Bot,
  Send,
  Copy,
  Check,
  FileText,
  Plus,
  Loader2,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react';

interface ChatMsg {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: { document_id: string; document_name: string; page_number?: number }[];
}

function renderFormattedMessage(text: string) {
  const lines = text.split('\n');
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <div key={idx} className="h-1.5" />;
    }

    if (trimmed.startsWith('### ')) {
      const cleanHeader = trimmed.replace(/^###\s+/, '').replace(/^\*\*|\*\*$/g, '').trim();
      return (
        <h3 key={idx} className="font-bold text-slate-900 text-xs sm:text-sm mt-2.5 mb-1">
          {cleanHeader}
        </h3>
      );
    }

    if (trimmed.startsWith('## ')) {
      const cleanHeader = trimmed.replace(/^##\s+/, '').replace(/^\*\*|\*\*$/g, '').trim();
      return (
        <h2 key={idx} className="font-bold text-slate-900 text-sm sm:text-base mt-3 mb-1">
          {cleanHeader}
        </h2>
      );
    }

    if (trimmed.startsWith('---')) {
      return <hr key={idx} className="my-2 border-slate-200" />;
    }

    // Processa **negrito** inline
    const parts = line.split(/(\*\*[^*]+\*\*)/g);
    const renderedLine = parts.map((part, pIdx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={pIdx} className="font-bold text-slate-900">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return part;
    });

    const isBullet = trimmed.startsWith('- ') || trimmed.startsWith('* ');
    return (
      <div
        key={idx}
        className={isBullet ? 'pl-3 relative before:content-["•"] before:absolute before:left-0 before:text-sky-600' : ''}
      >
        {isBullet
          ? renderedLine.map((r, i) =>
              typeof r === 'string' && i === 0 ? r.replace(/^[-*]\s+/, '') : r
            )
          : renderedLine}
      </div>
    );
  });
}

function AssistenteContent() {
  const searchParams = useSearchParams();
  const initialQ = searchParams.get('q') || '';
  const initialMfg = searchParams.get('mfg') || '';

  const [userName, setUserName] = useState('Técnico');
  const [role, setRole] = useState<'admin' | 'technician'>('technician');
  const [manufacturers, setManufacturers] = useState<{ id: string; name: string }[]>([]);
  const [selectedMfg, setSelectedMfg] = useState(initialMfg);
  const [modelHint, setModelHint] = useState('');

  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState(initialQ);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { activeEquipment } = useActiveEquipment();
  const lastSyncedEquipmentRef = useState<{ code?: string }>({})[0];

  useEffect(() => {
    if (activeEquipment && activeEquipment.model_code !== lastSyncedEquipmentRef.code) {
      lastSyncedEquipmentRef.code = activeEquipment.model_code;
      if (activeEquipment.model_code) {
        setModelHint(activeEquipment.model_code);
      }
      if (manufacturers.length > 0 && activeEquipment.brand) {
        const found = manufacturers.find(
          (m) => m.name.toLowerCase() === activeEquipment.brand.toLowerCase()
        );
        if (found) setSelectedMfg(found.id);
      }
    }
  }, [activeEquipment, manufacturers, lastSyncedEquipmentRef]);

  useEffect(() => {
    async function initChat() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;

      const [{ data: prof }, { data: r }, { data: mfgs }] = await Promise.all([
        supabase.from('profiles').select('full_name').eq('id', user.id).single(),
        supabase.from('user_roles').select('role').eq('user_id', user.id).single(),
        supabase.from('manufacturers').select('id, name').eq('active', true).order('name'),
      ]);

      if (prof?.full_name) setUserName(prof.full_name);
      if (r?.role === 'admin' || r?.role === 'technician') setRole(r.role);
      setManufacturers(mfgs || []);
    }
    initChat();
  }, []);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || sending) return;

    const questionText = input.trim();
    const historyToSend = messages.slice(-8).map((m) => ({
      role: m.role,
      content: m.content,
    }));

    setInput('');
    setErrorMsg(null);
    setSending(true);

    setMessages((prev) => [
      ...prev,
      { id: `user-${Date.now()}`, role: 'user', content: questionText },
    ]);

    try {
      const res = await fetch('/manual/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: questionText,
          manufacturerId: selectedMfg || null,
          modelHint: modelHint.trim() || null,
          history: historyToSend,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Falha ao consultar a IA Técnica.');
        return;
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `ans-${Date.now()}`,
          role: 'assistant',
          content: data.answer || data.reply || 'Sem resposta no momento.',
          citations: data.citations || [],
        },
      ]);
    } catch {
      setErrorMsg('Erro de conexão com o servidor.');
    } finally {
      setSending(false);
    }
  }

  function copyAnswer(id: string, text: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  }

  return (
    <AppShell userName={userName} role={role}>
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm flex flex-col min-h-[75vh]">
        <div className="p-4 sm:p-5 border-b border-slate-200 bg-slate-50/70 rounded-t-2xl flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-600 text-white flex items-center justify-center shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-slate-900">
                IA Técnica W.A. — Diagnóstico em Campo
              </h1>
              <p className="text-[11px] text-slate-500">
                Confirma o modelo antes de passar especificações críticas.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:flex sm:flex-wrap items-center gap-2 w-full lg:w-auto">
            <select
              value={selectedMfg}
              onChange={(e) => setSelectedMfg(e.target.value)}
              className="w-full sm:w-auto px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
            >
              <option value="">Todos os Fabricantes</option>
              {manufacturers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>

            <input
              type="text"
              value={modelHint}
              onChange={(e) => setModelHint(e.target.value)}
              placeholder="Modelo exato (ex: S4-Q09WA51A)"
              className="w-full sm:w-52 px-3 py-2 text-xs border border-slate-300 rounded-xl bg-white"
            />

            <button
              type="button"
              onClick={() => {
                setMessages([]);
                setErrorMsg(null);
              }}
              className="w-full sm:w-auto px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg inline-flex items-center justify-center gap-1 shrink-0 transition"
            >
              <Plus className="w-3.5 h-3.5" /> Nova Consulta
            </button>
          </div>
        </div>

        <div className="flex-1 p-4 sm:p-5 space-y-4 overflow-y-auto max-h-[60vh]">
          {messages.length === 0 && (
            <div className="text-center py-10 max-w-md mx-auto space-y-3">
              <Bot className="w-8 h-8 text-slate-400 mx-auto" />
              <h2 className="text-sm font-semibold text-slate-800">Como posso apoiar o atendimento hoje?</h2>
              <p className="text-xs text-slate-500">
                Selecione o fabricante ou informe o código da etiqueta acima para consultar manuais e diagnósticos.
              </p>
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-2.5 flex items-center gap-2 text-[11px] text-amber-900 text-left">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  Desenergize o equipamento e aguarde a descarga dos capacitores antes de intervir em placas inverter.
                </span>
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-full sm:max-w-2xl rounded-xl px-4 py-3 text-xs sm:text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-slate-900 text-white whitespace-pre-line'
                    : 'bg-slate-50 border border-slate-200 text-slate-800'
                }`}
              >
                {msg.role === 'user' ? msg.content : renderFormattedMessage(msg.content)}
              </div>

              {msg.role === 'assistant' && (
                <div className="mt-1.5 flex flex-wrap items-center gap-2">
                  {Array.isArray(msg.citations) &&
                    msg.citations.map((cit, idx) => (
                      <Link
                        key={idx}
                        href={`/manuais?doc=${cit.document_id}${cit.page_number ? `&page=${cit.page_number}` : ''}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 border border-sky-200 text-[11px] font-semibold text-sky-800"
                      >
                        <FileText className="w-3 h-3 text-sky-600" />
                        <span>
                          {cit.document_name}
                          {cit.page_number ? ` — Pág. ${cit.page_number}` : ''}
                        </span>
                      </Link>
                    ))}

                  <button
                    type="button"
                    onClick={() => copyAnswer(msg.id, msg.content)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    {copiedId === msg.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" /> Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> Copiar
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          ))}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-sky-700 bg-sky-50 border border-sky-200 rounded-xl px-4 py-3 w-fit">
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Consultando manuais técnicos e elaborando resposta...</span>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-center gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-xl px-4 py-3">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}
        </div>

        <form onSubmit={handleSend} className="p-3 sm:p-4 border-t border-slate-200 flex items-end gap-2">
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                if (!sending && input.trim()) handleSend(e as any);
              }
            }}
            placeholder="Digite sua dúvida técnica... (Enter envia, Shift+Enter quebra linha)"
            className="flex-1 px-3.5 py-2 text-xs sm:text-sm border border-slate-200 rounded-lg resize-none focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            className="h-9 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-medium text-xs rounded-lg inline-flex items-center gap-1.5 transition shrink-0"
          >
            <Send className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Enviar</span>
          </button>
        </form>
      </div>
    </AppShell>
  );
}

export default function AssistentePage() {
  return (
    <Suspense fallback={<div className="p-8 text-xs text-slate-500">Carregando IA Técnica...</div>}>
      <AssistenteContent />
    </Suspense>
  );
}
