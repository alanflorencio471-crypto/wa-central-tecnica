'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { 
  ShieldCheck, 
  PlusCircle, 
  Search, 
  Building2, 
  Calendar, 
  DollarSign, 
  AirVent, 
  FileText, 
  Wrench, 
  MessageSquare, 
  ExternalLink, 
  ChevronDown, 
  ChevronUp, 
  CheckCircle2, 
  Clock, 
  AlertTriangle,
  X,
  Loader2,
  Trash2,
  Sparkles,
  Pencil
} from 'lucide-react';
import { PmocContract, PmocEquipment } from '@/lib/pmoc';
import type { LinkedContractWorkOrder } from '@/lib/contract-work-order';
import { publicOriginForTenant } from '@/lib/agenda';
import { useTenant } from '@/components/tenant/TenantProvider';

interface Props {
  initialContracts: PmocContract[];
  initialWorkOrdersByContract?: Record<string, LinkedContractWorkOrder[]>;
}

export function PmocManager({ initialContracts, initialWorkOrdersByContract = {} }: Props) {
  const router = useRouter();
  const { tenant } = useTenant();
  const [contracts, setContracts] = useState<PmocContract[]>(initialContracts);
  const [workOrdersByContract, setWorkOrdersByContract] =
    useState<Record<string, LinkedContractWorkOrder[]>>(initialWorkOrdersByContract);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('todos');
  const [expandedContractId, setExpandedContractId] = useState<string | null>(null);

  // Modal Novo Contrato
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [generatingOsId, setGeneratingOsId] = useState<string | null>(null);

  // Form State
  const [customerName, setCustomerName] = useState('');
  const [customerDocument, setCustomerDocument] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [customerCity, setCustomerCity] = useState('Indaiatuba');
  const [responsibleName, setResponsibleName] = useState('William Andrade Mata');
  const [technicalRegistry, setTechnicalRegistry] = useState('CFT/CRT SP 54075847');
  const [frequency, setFrequency] = useState<'mensal' | 'bimestral' | 'trimestral' | 'semestral'>('mensal');
  const [contractStatus, setContractStatus] = useState<'ativo' | 'pausado'>('ativo');
  const [nextVisitDate, setNextVisitDate] = useState<string>(
    new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]
  );
  const [monthlyAmount, setMonthlyAmount] = useState('850');
  const [equipments, setEquipments] = useState<PmocEquipment[]>([
    { tag: 'AC-01', environment: 'Salão Principal', brand: 'Elgin', capacity_btu: '60.000 BTUs', gas_type: 'R-410A' },
  ]);

  // Métricas
  const activeContracts = contracts.filter((c) => c.status === 'ativo');
  const totalMrr = activeContracts.reduce((acc, c) => acc + (Number(c.monthly_amount) || 0), 0);
  const totalEquipments = activeContracts.reduce((acc, c) => acc + (c.equipment_list?.length || 0), 0);

  const filteredContracts = contracts.filter((c) => {
    const matchesStatus = statusFilter === 'todos' || c.status === statusFilter;
    const term = search.toLowerCase();
    const matchesSearch =
      !term ||
      c.customer_name.toLowerCase().includes(term) ||
      c.contract_number.toLowerCase().includes(term) ||
      (c.customer_city && c.customer_city.toLowerCase().includes(term)) ||
      (c.customer_document && c.customer_document.includes(term));
    return matchesStatus && matchesSearch;
  });

  function formatBRL(val: number) {
    return (val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  function handleAddEquipment() {
    const nextIdx = equipments.length + 1;
    const tag = `AC-${nextIdx < 10 ? '0' + nextIdx : nextIdx}`;
    setEquipments([
      ...equipments,
      { tag, environment: 'Ambiente', brand: 'Daikin', capacity_btu: '18.000 BTUs', gas_type: 'R-410A' },
    ]);
  }

  function handleRemoveEquipment(idx: number) {
    setEquipments(equipments.filter((_, i) => i !== idx));
  }

  function handleEquipmentChange(idx: number, field: keyof PmocEquipment, val: string) {
    setEquipments(
      equipments.map((eq, i) => (i === idx ? { ...eq, [field]: val } : eq))
    );
  }

  function openNewModal() {
    setEditingId(null);
    setCustomerName('');
    setCustomerDocument('');
    setCustomerPhone('');
    setCustomerAddress('');
    setCustomerCity('Indaiatuba');
    setResponsibleName('William Andrade Mata');
    setTechnicalRegistry('CFT/CRT SP 54075847');
    setFrequency('mensal');
    setContractStatus('ativo');
    setNextVisitDate(new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]);
    setMonthlyAmount('850');
    setEquipments([
      { tag: 'AC-01', environment: 'Salão Principal', brand: 'Elgin', capacity_btu: '60.000 BTUs', gas_type: 'R-410A' },
    ]);
    setIsModalOpen(true);
  }

  function openEditModal(c: PmocContract) {
    setEditingId(c.id);
    setCustomerName(c.customer_name || '');
    setCustomerDocument(c.customer_document || '');
    setCustomerPhone(c.customer_phone || '');
    setCustomerAddress(c.customer_address || '');
    setCustomerCity(c.customer_city || 'Indaiatuba');
    setResponsibleName(c.responsible_name || 'William Andrade Mata');
    setTechnicalRegistry(c.technical_registry || 'CFT/CRT SP 54075847');
    setFrequency((c.frequency as any) || 'mensal');
    setContractStatus((c.status as any) === 'pausado' ? 'pausado' : 'ativo');
    setNextVisitDate(c.next_visit_date || new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0]);
    setMonthlyAmount(String(c.monthly_amount ?? 0));
    setEquipments(Array.isArray(c.equipment_list) && c.equipment_list.length > 0 ? c.equipment_list : []);
    setIsModalOpen(true);
  }

  async function handleSalvarContrato(e: React.FormEvent) {
    e.preventDefault();
    if (!customerName.trim()) {
      alert('Por favor, informe o nome ou razão social do cliente.');
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch('/api/pmoc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: editingId ? 'update' : 'create',
          id: editingId || undefined,
          customer_name: customerName.trim(),
          customer_document: customerDocument.trim(),
          customer_phone: customerPhone.trim(),
          customer_address: customerAddress.trim(),
          customer_city: customerCity.trim(),
          responsible_name: responsibleName.trim(),
          technical_registry: technicalRegistry.trim(),
          frequency,
          status: contractStatus,
          next_visit_date: nextVisitDate || undefined,
          monthly_amount: Number(monthlyAmount) || 0,
          equipment_list: equipments,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.contract) {
          if (editingId) {
            setContracts((prev) => prev.map((c) => (c.id === editingId ? data.contract : c)));
          } else {
            setContracts([data.contract, ...contracts]);
          }
          if (data.workOrder) {
            setWorkOrdersByContract((prev) => ({
              ...prev,
              [data.contract.id]: [data.workOrder, ...(prev[data.contract.id] || [])],
            }));
          }
        }
        alert(
          data.workOrder
            ? `✅ Contrato salvo e Ordem de Serviço ${data.workOrder.order_number} gerada automaticamente!`
            : editingId
            ? '✅ Contrato PMOC atualizado com sucesso!'
            : '✅ Contrato PMOC cadastrado com sucesso!'
        );
        setIsModalOpen(false);
        setEditingId(null);
        router.refresh();
      } else {
        const err = await res.json();
        alert(`Erro ao cadastrar contrato: ${err.error || 'Falha ao salvar'}`);
      }
    } catch (err) {
      console.error(err);
      alert('Erro de conexão ao salvar contrato.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleGerarOs(contract: PmocContract) {
    if (!confirm(`Deseja gerar a Ordem de Serviço da visita periódica para ${contract.customer_name}?`)) {
      return;
    }

    setGeneratingOsId(contract.id);
    try {
      const res = await fetch('/api/pmoc', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'gerar_os',
          contractId: contract.id,
          contractNumber: contract.contract_number,
          customerName: contract.customer_name,
          customerPhone: contract.customer_phone,
          customerAddress: contract.customer_address,
          customerCity: contract.customer_city,
          monthlyAmount: contract.monthly_amount,
          equipmentCount: contract.equipment_list?.length || 0,
        }),
      });

      if (res.ok) {
        const data = await res.json();
        if (data.workOrder) {
          setWorkOrdersByContract((prev) => ({
            ...prev,
            [contract.id]: [data.workOrder, ...(prev[contract.id] || [])],
          }));
        }
        alert(`✅ OS criada com sucesso: ${data.workOrder.order_number}! Ela já está disponível em Agenda e Ordens de Serviço.`);
        router.refresh();
      } else {
        const err = await res.json();
        alert(`Erro ao gerar OS: ${err.error || 'Falha no processamento'}`);
      }
    } catch (err) {
      console.error(err);
      alert('Erro de conexão ao gerar OS periódica.');
    } finally {
      setGeneratingOsId(null);
    }
  }

  return (
    <div className="space-y-5">
      {/* Cabeçalho limpo padronizado */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">
            Contratos PMOC
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Conformidade Lei 13.589/2018 & Anvisa — visitas periódicas, inventário TAG e certificados.
          </p>
        </div>
        <button
          type="button"
          onClick={openNewModal}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition shrink-0"
        >
          <PlusCircle className="w-3.5 h-3.5" /> Novo Contrato PMOC
        </button>
      </div>

      {/* Métricas enxutas com destaque semântico */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white rounded-xl p-4 border border-slate-200 border-l-4 border-l-emerald-500">
          <span className="text-xs font-medium text-slate-600 block">Receita Recorrente (MRR)</span>
          <div className="text-2xl font-bold text-emerald-700 tabular-nums mt-1">{formatBRL(totalMrr)}</div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200 border-l-4 border-l-sky-500">
          <span className="text-xs font-medium text-slate-600 block">Contratos Ativos</span>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {activeContracts.length}{' '}
            <span className="text-xs font-normal text-slate-400">de {contracts.length}</span>
          </div>
        </div>

        <div className="bg-white rounded-xl p-4 border border-slate-200 border-l-4 border-l-slate-900">
          <span className="text-xs font-medium text-slate-600 block">Máquinas em PMOC</span>
          <div className="text-2xl font-bold text-slate-900 mt-1">{totalEquipments} aparelhos</div>
        </div>
      </div>

      {/* Barra de Busca e Filtros */}
      <div className="bg-white rounded-xl border border-slate-200 p-3.5 flex flex-col sm:flex-row items-center justify-between gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por cliente, CNPJ ou contrato..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 pl-9 pr-3 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
          />
        </div>

        <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto">
          {['todos', 'ativo', 'pausado'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition ${
                statusFilter === st
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {/* Listagem de Contratos */}
      {filteredContracts.length === 0 ? (
        <div className="bg-white rounded-xl p-10 text-center border border-slate-200 space-y-2">
          <ShieldCheck className="w-8 h-8 text-slate-300 mx-auto" />
          <h3 className="text-sm font-semibold text-slate-800">Nenhum contrato PMOC localizado</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Cadastre contratos recorrentes para acompanhar clientes corporativos e emitir certificados.
          </p>
        </div>
      ) : (
        <div className="space-y-3.5">
          {filteredContracts.map((contract) => {
            const isExpanded = expandedContractId === contract.id;
            const certPath = `/pmoc/certificado?token=${contract.share_token}`;
            const certFullUrl = certPath;
            const whatsUrl = contract.customer_phone
              ? `https://wa.me/${contract.customer_phone.replace(/\D/g, '')}?text=${encodeURIComponent(
                  `Olá, equipe ${contract.customer_name}! Segue o link do Certificado e Livro de Registros do PMOC atualizado da sua empresa:\n\n${publicOriginForTenant(tenant)}${certFullUrl}`
                )}`
              : null;

            return (
              <div
                key={contract.id}
                className={`bg-white rounded-xl p-4 sm:p-5 border space-y-3.5 transition ${
                  contract.status === 'ativo'
                    ? 'border-slate-200 border-l-4 border-l-emerald-500 hover:border-slate-300'
                    : 'border-amber-300 border-l-4 border-l-amber-500 bg-amber-50/25'
                }`}
              >
                {/* Cabeçalho do Card */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-black text-slate-900 bg-slate-100 px-2.5 py-0.5 rounded-lg">
                        {contract.contract_number}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                          contract.status === 'ativo'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {contract.status.toUpperCase()}
                      </span>
                      <span className="text-xs font-semibold text-slate-500 capitalize">
                        • Frequência: {contract.frequency}
                      </span>
                    </div>

                    <h2 className="text-base sm:text-lg font-black text-slate-900">
                      {contract.customer_name}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {contract.customer_document ? `CNPJ: ${contract.customer_document} • ` : ''}
                      {contract.customer_address ? `${contract.customer_address} - ` : ''}
                      {contract.customer_city || 'Indaiatuba'}
                    </p>
                  </div>

                  <div className="text-left sm:text-right bg-slate-50 p-3 rounded-2xl border border-slate-100">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                      Mensalidade Recorrente
                    </span>
                    <span className="text-lg sm:text-xl font-black text-slate-900 font-mono">
                      {formatBRL(contract.monthly_amount)}
                    </span>
                  </div>
                </div>

                {/* Datas e Máquinas */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-100 text-xs">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Aparelhos</span>
                    <span className="font-bold text-slate-800 flex items-center gap-1 mt-0.5">
                      <AirVent className="w-3.5 h-3.5 text-sky-600" />
                      {contract.equipment_list?.length || 0} máquinas
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Próxima Visita</span>
                    <span className="font-bold text-emerald-700 flex items-center gap-1 mt-0.5">
                      <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                      {contract.next_visit_date || 'A programar'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Última Inspeção</span>
                    <span className="text-slate-600 mt-0.5 block">
                      {contract.last_visit_date || 'Início de contrato'}
                    </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase block">Resp. Técnico</span>
                    <span className="text-slate-700 font-medium truncate block mt-0.5">
                      {contract.responsible_name}
                    </span>
                  </div>
                </div>

                {/* Acordeão de Máquinas */}
                {isExpanded && (
                  <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 space-y-3 animate-in fade-in duration-200">
                    <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                      Inventário de Equipamentos em Manutenção:
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                      {contract.equipment_list?.map((eq, i) => (
                        <div
                          key={i}
                          className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2"
                        >
                          <div>
                            <span className="font-mono font-black text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded text-[11px] mr-1.5">
                              {eq.tag}
                            </span>
                            <span className="font-bold text-slate-800">{eq.environment}</span>
                            <div className="text-[11px] text-slate-500">
                              {eq.brand} {eq.model ? `• ${eq.model}` : ''} ({eq.capacity_btu})
                            </div>
                          </div>
                          {eq.gas_type && (
                            <span className="text-[10px] font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded-full shrink-0">
                              {eq.gas_type}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Ordens de Serviço vinculadas ao PMOC */}
                {(workOrdersByContract[contract.id] || []).length > 0 && (
                  <div className="px-3 py-2 rounded-xl bg-emerald-50/70 border border-emerald-200/80 flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-emerald-950">OS Geradas:</span>
                    {(workOrdersByContract[contract.id] || []).slice(0, 3).map((wo) => (
                      <span
                        key={wo.id}
                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-white border border-emerald-200"
                      >
                        <strong className="font-mono text-slate-900">{wo.order_number}</strong>
                        {wo.share_token && (
                          <Link
                            href={`/ordem-servico?token=${wo.share_token}`}
                            target="_blank"
                            className="text-emerald-800 font-bold hover:underline"
                          >
                            OS Cliente (PDF)
                          </Link>
                        )}
                        <Link
                          href={`/ordens-servico?os=${encodeURIComponent(wo.order_number)}`}
                          className="text-sky-700 font-bold hover:underline"
                        >
                          Painel OS
                        </Link>
                      </span>
                    ))}
                  </div>
                )}

                {/* Ações Técnicas e Comerciais */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setExpandedContractId(isExpanded ? null : contract.id)}
                    className="text-xs font-bold text-slate-600 hover:text-slate-900 flex items-center gap-1 transition"
                  >
                    {isExpanded ? (
                      <>
                        <ChevronUp className="w-3.5 h-3.5" /> Ocultar Máquinas
                      </>
                    ) : (
                      <>
                        <ChevronDown className="w-3.5 h-3.5" /> Ver Máquinas ({contract.equipment_list?.length || 0})
                      </>
                    )}
                  </button>

                  <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                    {/* Botão Editar Contrato */}
                    <button
                      type="button"
                      onClick={() => openEditModal(contract)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-950 font-bold text-xs border border-amber-200 transition"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      <span>Editar</span>
                    </button>

                    {/* Botão Gerar OS */}
                    <button
                      type="button"
                      disabled={generatingOsId === contract.id}
                      onClick={() => handleGerarOs(contract)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-800 font-bold text-xs border border-sky-200 transition"
                      title="Gerar Ordem de Serviço da visita no painel de campo"
                    >
                      {generatingOsId === contract.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Wrench className="w-3.5 h-3.5 text-sky-600" />
                      )}
                      <span>Gerar OS da Visita</span>
                    </button>

                    {/* Botão Certificado PDF */}
                    <Link
                      href={certPath}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0B2545] hover:bg-[#102F59] text-white font-bold text-xs shadow-sm transition"
                    >
                      <FileText className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Certificado PMOC (PDF)</span>
                    </Link>

                    {/* WhatsApp */}
                    {whatsUrl && (
                      <a
                        href={whatsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-1.5 rounded-xl text-slate-500 hover:text-emerald-600 hover:bg-emerald-50 border border-slate-200 transition"
                        title="Enviar link do certificado no WhatsApp do cliente"
                      >
                        <MessageSquare className="w-4 h-4" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* MODAL NOVO CONTRATO PMOC */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-slate-200 space-y-5 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-black text-slate-900">
                    {editingId ? 'Editar Contrato PMOC' : 'Novo Contrato PMOC'}
                  </h3>
                  <span className="text-xs text-slate-500">Plano de Manutenção, Operação e Controle</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-2 rounded-full hover:bg-slate-100 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSalvarContrato} className="space-y-4 text-xs">
              {/* Dados do Cliente */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 uppercase mb-1">Razão Social / Nome do Cliente *</label>
                  <input
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Ex: Supermercado Central Ltda"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                    required
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">CNPJ ou CPF</label>
                  <input
                    type="text"
                    value={customerDocument}
                    onChange={(e) => setCustomerDocument(e.target.value)}
                    placeholder="00.000.000/0001-00"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium font-mono"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Telefone / WhatsApp</label>
                  <input
                    type="text"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="(19) 99999-8888"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 uppercase mb-1">Endereço da Instalação</label>
                  <input
                    type="text"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Av. Presidente Vargas, 1000 - Centro"
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Cidade Sede</label>
                  <input
                    type="text"
                    value={customerCity}
                    onChange={(e) => setCustomerCity(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Valor Mensal (R$)</label>
                  <input
                    type="number"
                    value={monthlyAmount}
                    onChange={(e) => setMonthlyAmount(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500 font-bold"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Periodicidade</label>
                  <select
                    value={frequency}
                    onChange={(e) => setFrequency(e.target.value as any)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    <option value="mensal">Mensal</option>
                    <option value="bimestral">Bimestral</option>
                    <option value="trimestral">Trimestral</option>
                    <option value="semestral">Semestral</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 uppercase mb-1">Status (Ativo = Gera OS)</label>
                  <select
                    value={contractStatus}
                    onChange={(e) => setContractStatus(e.target.value as any)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-semibold"
                  >
                    <option value="ativo">Ativo (Fechado · Gera OS)</option>
                    <option value="pausado">Pausado / Em Negociação</option>
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 uppercase mb-1">Data da Próxima Visita</label>
                  <input
                    type="date"
                    value={nextVisitDate}
                    onChange={(e) => setNextVisitDate(e.target.value)}
                    className="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 bg-white font-medium"
                  />
                </div>
              </div>

              {/* Inventário de Equipamentos */}
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-700 uppercase">
                    Aparelhos Monitorados ({equipments.length})
                  </span>
                  <button
                    type="button"
                    onClick={handleAddEquipment}
                    className="text-emerald-700 hover:text-emerald-800 font-bold text-xs flex items-center gap-1"
                  >
                    <PlusCircle className="w-3.5 h-3.5" /> Adicionar Aparelho
                  </button>
                </div>

                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {equipments.map((eq, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 bg-slate-50 border border-slate-200 rounded-xl grid grid-cols-12 gap-2 items-center"
                    >
                      <input
                        type="text"
                        value={eq.tag}
                        onChange={(e) => handleEquipmentChange(idx, 'tag', e.target.value)}
                        placeholder="Tag"
                        className="col-span-2 font-mono font-bold text-xs p-1.5 border border-slate-200 rounded-lg bg-white"
                      />
                      <input
                        type="text"
                        value={eq.environment}
                        onChange={(e) => handleEquipmentChange(idx, 'environment', e.target.value)}
                        placeholder="Ambiente / Sala"
                        className="col-span-4 text-xs p-1.5 border border-slate-200 rounded-lg bg-white"
                      />
                      <input
                        type="text"
                        value={eq.brand}
                        onChange={(e) => handleEquipmentChange(idx, 'brand', e.target.value)}
                        placeholder="Marca"
                        className="col-span-3 text-xs p-1.5 border border-slate-200 rounded-lg bg-white"
                      />
                      <input
                        type="text"
                        value={eq.capacity_btu}
                        onChange={(e) => handleEquipmentChange(idx, 'capacity_btu', e.target.value)}
                        placeholder="BTUs"
                        className="col-span-2 text-xs p-1.5 border border-slate-200 rounded-lg bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveEquipment(idx)}
                        className="col-span-1 text-slate-400 hover:text-rose-600 flex justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Botões do Modal */}
              <div className="flex gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-2.5 px-4 rounded-xl font-bold text-xs text-slate-600 bg-slate-100 hover:bg-slate-200 transition"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 py-2.5 px-4 rounded-xl font-bold text-xs text-white bg-emerald-600 hover:bg-emerald-700 transition flex items-center justify-center gap-2 shadow-md shadow-emerald-600/30"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Salvar Contrato PMOC'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
