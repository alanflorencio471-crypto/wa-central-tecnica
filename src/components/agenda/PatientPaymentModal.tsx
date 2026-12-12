'use client';

import { useEffect, useState } from 'react';
import { DollarSign, Loader2 } from 'lucide-react';
import { ModalShell } from '@/components/ui/ModalShell';

export function PatientPaymentModal({
  customerName,
  onClose,
}: {
  customerName: string | null;
  onClose: () => void;
}) {
  const [payments, setPayments] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [desc, setDesc] = useState('Sessão / Atendimento');
  const [amount, setAmount] = useState('150');
  const [method, setMethod] = useState('PIX');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!customerName) return;
    let active = true;
    setLoading(true);
    fetch(`/api/financial/patient-payments?customerName=${encodeURIComponent(customerName)}`)
      .then((r) => (r.ok ? r.json() : { payments: [] }))
      .then((d) => {
        if (active) setPayments(Array.isArray(d?.payments) ? d.payments : []);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [customerName]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!customerName) return;
    setSaving(true);
    try {
      const res = await fetch('/api/financial/patient-payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName,
          description: desc,
          amount: Number(amount),
          paymentMethod: method,
          markPaid: true,
        }),
      });
      const json = await res.json();
      if (res.ok && json?.payment) {
        setPayments((prev) => [json.payment, ...prev]);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalShell
      open={Boolean(customerName)}
      onClose={onClose}
      title={`Pagamentos · ${customerName || ''}`}
      subtitle="Registro e consulta de pagamentos sem expor dados clínicos ou o caixa global."
      maxWidth="md"
    >
      <div className="space-y-4">
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200">
          <input
            type="text"
            required
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Descrição"
            className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          />
          <input
            type="number"
            step="0.01"
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Valor R$"
            className="px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
          />
          <div className="flex gap-1.5">
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              className="flex-1 px-2 py-2 text-xs border border-slate-300 rounded-lg bg-white"
            >
              <option value="PIX">PIX</option>
              <option value="Dinheiro">Dinheiro</option>
              <option value="Cartão de Crédito">Cartão</option>
            </select>
            <button
              type="submit"
              disabled={saving}
              className="px-3 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              {saving ? <Loader2 className="w-3 h-3 animate-spin" /> : <DollarSign className="w-3 h-3" />}
              Registrar
            </button>
          </div>
        </form>

        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
            Histórico do Paciente/Aluno
          </p>
          {loading ? (
            <p className="text-xs text-slate-500">Carregando...</p>
          ) : payments.length === 0 ? (
            <p className="text-xs text-slate-500">Nenhum pagamento registrado ainda.</p>
          ) : (
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-xl overflow-hidden">
              {payments.map((p) => (
                <div key={p.id} className="px-3 py-2 flex items-center justify-between text-xs bg-white">
                  <div>
                    <p className="font-semibold text-slate-800">{p.description}</p>
                    <p className="text-[11px] text-slate-500">
                      {p.paid_at || p.due_date} · {p.payment_method || 'PIX'} · {p.status}
                    </p>
                  </div>
                  <span className="font-bold text-emerald-700">
                    R$ {Number(p.amount || 0).toFixed(2).replace('.', ',')}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ModalShell>
  );
}
