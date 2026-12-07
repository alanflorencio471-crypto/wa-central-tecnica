'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CreditCard,
  FileText,
  Copy,
  Check,
  ExternalLink,
  Loader2,
  RefreshCw,
  MessageSquare,
  X,
  QrCode,
} from 'lucide-react';
import { FinancialEntry, getEntryPaidAmount } from '@/lib/financial';
import { generatePixBrCode } from '@/lib/pix-brcode';

interface Props {
  entry: FinancialEntry;
  initialMode: 'charge' | 'nfse';
  onClose: () => void;
  onUpdated: (updated: FinancialEntry) => void;
}

function brl(v: number) {
  return (v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

export function ChargeAndNfseModal({ entry, initialMode, onClose, onUpdated }: Props) {
  const [tab, setTab] = useState<'pix_direto' | 'charge' | 'nfse'>(
    initialMode === 'nfse' ? 'nfse' : entry.payment_url ? 'charge' : 'pix_direto'
  );
  const [orgPix, setOrgPix] = useState<{
    pix_key?: string;
    pix_receiver?: string;
    pix_bank?: string;
    company_name?: string;
    city?: string;
  } | null>(null);
  const [billingType, setBillingType] = useState<'PIX' | 'BOLETO' | 'CREDIT_CARD' | 'UNDEFINED'>('PIX');
  const [cpfCnpj, setCpfCnpj] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [serviceDesc, setServiceDesc] = useState(entry.description || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [current, setCurrent] = useState<FinancialEntry>(entry);

  const remaining = Math.max(0, Number(current.amount || 0) - getEntryPaidAmount(current));
  const chargeAmount = remaining > 0 ? remaining : Number(current.amount || 0);

  useEffect(() => {
    let active = true;
    fetch('/manual/api/organization')
      .then((r) => r.json())
      .then((d) => {
        if (active && d?.organization) setOrgPix(d.organization);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const directBrCode = useMemo(() => {
    if (!orgPix?.pix_key) return '';
    return generatePixBrCode({
      pixKey: orgPix.pix_key,
      merchantName: orgPix.pix_receiver || orgPix.company_name || 'EMPRESA',
      merchantCity: orgPix.city || 'INDAIATUBA',
      amount: chargeAmount,
      txid: current.id.replace(/-/g, '').slice(0, 20),
      description: current.description,
    });
  }, [orgPix, chargeAmount, current.id, current.description]);

  const directWaUrl = directBrCode
    ? `https://api.whatsapp.com/send?text=${encodeURIComponent(
        `Olá${current.counterparty ? `, ${current.counterparty}` : ''}! Segue o PIX referente a *${current.description}* (${brl(
          chargeAmount
        )}):\n\n*Favorecido:* ${orgPix?.pix_receiver || orgPix?.company_name || ''}${
          orgPix?.pix_bank ? ` (${orgPix.pix_bank})` : ''
        }\n*Chave PIX:* ${orgPix?.pix_key}\n\n*PIX Copia e Cola (já com o valor):*\n${directBrCode}`
      )}`
    : null;

  async function handleGenerateCharge(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOkMsg(null);
    try {
      const res = await fetch('/manual/api/payments/charge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entryId: current.id,
          billingType,
          customerCpfCnpj: cpfCnpj,
          customerEmail: email,
          customerPhone: phone,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Erro ao gerar cobrança.');
      } else {
        setCurrent(data.entry);
        onUpdated(data.entry);
        setOkMsg('Cobrança gerada no Asaas! Envie o link ou PIX Copia e Cola ao cliente.');
      }
    } catch {
      setError('Erro de conexão ao gerar cobrança.');
    } finally {
      setBusy(false);
    }
  }

  async function handleIssueNfse(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOkMsg(null);
    try {
      const res = await fetch('/manual/api/payments/nfse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          entryId: current.id,
          customerCpfCnpj: cpfCnpj,
          customerEmail: email,
          serviceDescription: serviceDesc,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Erro ao emitir NFS-e.');
      } else {
        setCurrent(data.entry);
        onUpdated(data.entry);
        setOkMsg('NFS-e enviada para autorização na prefeitura!');
      }
    } catch {
      setError('Erro de conexão ao emitir NFS-e.');
    } finally {
      setBusy(false);
    }
  }

  async function handleRefreshNfse() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/manual/api/payments/nfse?entryId=${encodeURIComponent(current.id)}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Erro ao atualizar status da NFS-e.');
      } else {
        setCurrent(data.entry);
        onUpdated(data.entry);
        setOkMsg(`Status da NFS-e atualizado: ${data.entry?.nfse_status || 'agendada'}.`);
      }
    } finally {
      setBusy(false);
    }
  }

  async function copy(label: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      setTimeout(() => setCopied(null), 2000);
    } catch {}
  }

  const waShareUrl = current.payment_url
    ? `https://api.whatsapp.com/send?text=${encodeURIComponent(
        `Olá${current.counterparty ? `, ${current.counterparty}` : ''}! Segue o link de pagamento referente a *${current.description}* (${brl(
          remaining > 0 ? remaining : Number(current.amount || 0)
        )}):\n\n${current.payment_url}${
          current.pix_copy_paste ? `\n\nPIX Copia e Cola:\n${current.pix_copy_paste}` : ''
        }`
      )}`
    : null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900 truncate">{current.description}</h3>
            <p className="text-[11px] text-slate-500">
              {current.counterparty || 'Cliente'} · Valor: <strong>{brl(Number(current.amount || 0))}</strong>
            </p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 pt-3 grid grid-cols-3 gap-1.5 border-b border-slate-100 pb-3">
          <button
            type="button"
            onClick={() => {
              setTab('pix_direto');
              setError(null);
              setOkMsg(null);
            }}
            className={`py-2 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition ${
              tab === 'pix_direto' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <QrCode className="w-3.5 h-3.5" /> PIX Taxa Zero
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('charge');
              setError(null);
              setOkMsg(null);
            }}
            className={`py-2 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition ${
              tab === 'charge' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <CreditCard className="w-3.5 h-3.5" /> Gateway Asaas
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('nfse');
              setError(null);
              setOkMsg(null);
            }}
            className={`py-2 px-2 rounded-lg text-[11px] font-semibold inline-flex items-center justify-center gap-1 transition ${
              tab === 'nfse' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <FileText className="w-3.5 h-3.5" /> Nota Fiscal
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {error && (
            <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-rose-800 font-medium">
              {error}
            </div>
          )}
          {okMsg && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-emerald-800 font-medium">
              {okMsg}
            </div>
          )}

          {tab === 'pix_direto' && (
            <div className="space-y-3">
              {directBrCode ? (
                <>
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-emerald-900">
                        PIX Direto no seu banco ({orgPix?.pix_bank || 'Taxa R$ 0,00'})
                      </span>
                      <span className="text-[11px] font-bold text-emerald-800">{brl(chargeAmount)}</span>
                    </div>
                    <p className="text-[11px] text-emerald-800">
                      Cai direto na chave <strong>{orgPix?.pix_key}</strong> ({orgPix?.pix_receiver || orgPix?.company_name}) sem intermediador e sem taxa.
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        readOnly
                        value={directBrCode}
                        className="flex-1 h-8 px-2.5 rounded border border-emerald-200 bg-white font-mono text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => copy('direct_pix', directBrCode)}
                        className="h-8 px-2.5 rounded bg-white border border-emerald-200 text-emerald-800 font-semibold inline-flex items-center gap-1 shrink-0"
                      >
                        {copied === 'direct_pix' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copied === 'direct_pix' ? 'Copiado' : 'Copiar PIX'}
                      </button>
                    </div>
                  </div>

                  {directWaUrl && (
                    <a
                      href={directWaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center justify-center gap-1.5"
                    >
                      <MessageSquare className="w-3.5 h-3.5" /> Enviar PIX no WhatsApp do Cliente
                    </a>
                  )}
                </>
              ) : (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 text-amber-900">
                  Cadastre a <strong>Chave PIX oficial</strong> em <strong>Gestão → Minha Empresa</strong> para gerar PIX Copia e Cola direto no seu banco com taxa zero.
                </div>
              )}
            </div>
          )}

          {tab === 'charge' && (
            <>
              {current.payment_url ? (
                <div className="space-y-3">
                  <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3.5 space-y-2">
                    <p className="font-semibold text-emerald-900">Link de pagamento ativo</p>
                    <div className="flex items-center gap-2">
                      <input
                        readOnly
                        value={current.payment_url}
                        className="flex-1 h-8 px-2.5 rounded border border-emerald-200 bg-white font-mono text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => copy('link', current.payment_url!)}
                        className="h-8 px-2.5 rounded bg-white border border-emerald-200 text-emerald-800 inline-flex items-center gap-1"
                      >
                        {copied === 'link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        Copiar
                      </button>
                    </div>
                    {current.pix_copy_paste && (
                      <div className="pt-1 space-y-1">
                        <p className="text-[11px] font-medium text-emerald-800">PIX Copia e Cola:</p>
                        <div className="flex items-center gap-2">
                          <input
                            readOnly
                            value={current.pix_copy_paste}
                            className="flex-1 h-8 px-2.5 rounded border border-emerald-200 bg-white font-mono text-[11px]"
                          />
                          <button
                            type="button"
                            onClick={() => copy('pix', current.pix_copy_paste!)}
                            className="h-8 px-2.5 rounded bg-white border border-emerald-200 text-emerald-800 inline-flex items-center gap-1"
                          >
                            {copied === 'pix' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                            PIX
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {waShareUrl && (
                      <a
                        href={waShareUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 h-9 px-3 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-semibold inline-flex items-center justify-center gap-1.5"
                      >
                        <MessageSquare className="w-3.5 h-3.5" /> Enviar no WhatsApp
                      </a>
                    )}
                    <a
                      href={current.payment_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium inline-flex items-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Abrir fatura
                    </a>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleGenerateCharge} className="space-y-3">
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Forma de pagamento</label>
                    <select
                      value={billingType}
                      onChange={(e) => setBillingType(e.target.value as any)}
                      className="w-full h-9 px-3 rounded-lg border border-slate-200 bg-white"
                    >
                      <option value="PIX">PIX (QR Code + Copia e Cola)</option>
                      <option value="UNDEFINED">Cliente escolhe (PIX, Boleto ou Cartão)</option>
                      <option value="BOLETO">Boleto Bancário</option>
                      <option value="CREDIT_CARD">Cartão de Crédito</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">CPF / CNPJ do cliente</label>
                      <input
                        type="text"
                        value={cpfCnpj}
                        onChange={(e) => setCpfCnpj(e.target.value)}
                        placeholder="Somente números"
                        className="w-full h-9 px-3 rounded-lg border border-slate-200"
                      />
                    </div>
                    <div>
                      <label className="block font-medium text-slate-700 mb-1">WhatsApp / Celular (opcional)</label>
                      <input
                        type="text"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="(19) 99999-9999"
                        className="w-full h-9 px-3 rounded-lg border border-slate-200"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full h-9 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CreditCard className="w-3.5 h-3.5" />}
                    {busy ? 'Gerando no Asaas...' : `Gerar Cobrança (${brl(remaining > 0 ? remaining : Number(current.amount || 0))})`}
                  </button>
                </form>
              )}
            </>
          )}

          {tab === 'nfse' && (
            <>
              {current.nfse_id ? (
                <div className="space-y-3">
                  <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-800">Status da NFS-e</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase ${
                          current.nfse_status === 'emitida'
                            ? 'bg-emerald-100 text-emerald-800'
                            : current.nfse_status === 'erro'
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-sky-100 text-sky-800'
                        }`}
                      >
                        {current.nfse_status || 'agendada'}
                      </span>
                    </div>
                    {current.nfse_number && (
                      <p className="text-slate-600">
                        Número da Nota: <strong className="font-mono text-slate-900">{current.nfse_number}</strong>
                      </p>
                    )}
                    {current.nfse_error && (
                      <p className="text-rose-700 bg-rose-50 border border-rose-200 rounded p-2">{current.nfse_error}</p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={handleRefreshNfse}
                      disabled={busy}
                      className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${busy ? 'animate-spin' : ''}`} /> Atualizar status
                    </button>
                    {current.nfse_pdf_url && (
                      <a
                        href={current.nfse_pdf_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-3 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold inline-flex items-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Baixar PDF da Nota
                      </a>
                    )}
                    {current.nfse_xml_url && (
                      <a
                        href={current.nfse_xml_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-9 px-3 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium inline-flex items-center gap-1.5"
                      >
                        XML
                      </a>
                    )}
                  </div>
                </div>
              ) : (
                <form onSubmit={handleIssueNfse} className="space-y-3">
                  {!current.asaas_payment_id && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">
                          CPF / CNPJ do tomador <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="text"
                          required
                          value={cpfCnpj}
                          onChange={(e) => setCpfCnpj(e.target.value)}
                          placeholder="Obrigatório para NFS-e"
                          className="w-full h-9 px-3 rounded-lg border border-slate-200"
                        />
                      </div>
                      <div>
                        <label className="block font-medium text-slate-700 mb-1">E-mail p/ envio da NF</label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="financeiro@cliente.com.br"
                          className="w-full h-9 px-3 rounded-lg border border-slate-200"
                        />
                      </div>
                    </div>
                  )}
                  <div>
                    <label className="block font-medium text-slate-700 mb-1">Discriminação do serviço na Nota</label>
                    <textarea
                      rows={3}
                      value={serviceDesc}
                      onChange={(e) => setServiceDesc(e.target.value)}
                      className="w-full p-2.5 rounded-lg border border-slate-200"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full h-9 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <FileText className="w-3.5 h-3.5" />}
                    {busy ? 'Emitindo NFS-e...' : `Emitir NFS-e via API (${brl(Number(current.amount || 0))})`}
                  </button>

                  {/* Atalho rápido para MEI sem Certificado Digital A1 */}
                  <div className="pt-3 border-t border-slate-100 space-y-2">
                    <p className="text-[11px] text-slate-500">
                      <strong>É MEI e ainda não tem Certificado A1?</strong> Copie os dados prontos e emita grátis no Portal Nacional:
                    </p>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          copy(
                            'mei_data',
                            [
                              `Tomador: ${current.counterparty || 'Cliente'}`,
                              cpfCnpj ? `CPF/CNPJ: ${cpfCnpj}` : '',
                              email ? `E-mail: ${email}` : '',
                              `Valor: ${brl(Number(current.amount || 0))}`,
                              `Discriminação: ${serviceDesc || current.description}`,
                            ]
                              .filter(Boolean)
                              .join('\n')
                          )
                        }
                        className="flex-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium inline-flex items-center justify-center gap-1.5"
                      >
                        {copied === 'mei_data' ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                        {copied === 'mei_data' ? 'Dados copiados!' : 'Copiar dados da NF'}
                      </button>
                      <a
                        href="https://www.nfse.gov.br/EmissorNacional"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex-1 h-8 px-2.5 rounded-lg border border-sky-200 bg-sky-50 hover:bg-sky-100 text-sky-800 font-semibold inline-flex items-center justify-center gap-1.5"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Abrir Emissor Nacional
                      </a>
                    </div>
                  </div>
                </form>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
