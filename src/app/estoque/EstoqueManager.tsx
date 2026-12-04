'use client';

import React, { useMemo, useState } from 'react';
import { ArrowRightLeft, Plus, Search, Loader2, Package } from 'lucide-react';
import { InventoryItem } from '@/modules/inventory/types';
import { UserRole } from '@/modules/iam/types';
import { InlineAlert } from '@/components/ui/InlineAlert';
import { EmptyState } from '@/components/ui/EmptyState';
import { ModalShell } from '@/components/ui/ModalShell';
import { StatusBadge } from '@/components/ui/StatusBadge';

interface EstoqueManagerProps {
  initialItems: InventoryItem[];
  userRole: UserRole;
  isDemoMode?: boolean;
}

const CATEGORY_LABELS: Record<string, string> = {
  pipe: 'Tubulação & Cobre',
  gas: 'Gás Refrigerante',
  bracket: 'Suportes',
  electrical: 'Elétrica',
  chemical: 'Químicos / Anvisa',
  part: 'Peças',
  tool: 'Ferramentas',
};

export default function EstoqueManager({
  initialItems,
  userRole,
  isDemoMode = false,
}: EstoqueManagerProps) {
  const [items, setItems] = useState<InventoryItem[]>(initialItems);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [modalType, setModalType] = useState<'transfer' | 'purchase' | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const isAdmin = userRole === 'owner' || userRole === 'admin';

  const availableCategories = useMemo(() => {
    const present = Array.from(new Set(items.map((i) => i.category).filter(Boolean)));
    return present.filter((cat) => CATEGORY_LABELS[cat]);
  }, [items]);

  const filteredItems = items.filter((item) => {
    const matchesSearch =
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.code.toLowerCase().includes(search.toLowerCase());

    if (selectedCategory === 'all') return matchesSearch;
    if (selectedCategory === 'low') {
      return matchesSearch && item.stockCentral + item.stockVehicle <= item.minStockAlert;
    }
    return matchesSearch && item.category === selectedCategory;
  });

  const lowStockCount = items.filter((i) => i.stockCentral + i.stockVehicle <= i.minStockAlert).length;
  const inVehicleCount = items.filter((i) => i.stockVehicle > 0).length;
  const totalStockValue = items.reduce(
    (acc, i) => acc + (i.stockCentral + i.stockVehicle) * (i.costPrice || 0),
    0
  );

  async function handleSubmitMovement() {
    if (!selectedItem || quantity <= 0) return;
    if (modalType === 'transfer' && quantity > selectedItem.stockCentral) {
      setFeedback({
        type: 'error',
        message: `Saldo insuficiente no galpão (disponível: ${selectedItem.stockCentral} ${selectedItem.unit}).`,
      });
      return;
    }

    setIsSubmitting(true);
    setFeedback(null);

    const isTransfer = modalType === 'transfer';

    try {
      const res = await fetch('/manual/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'movement',
          itemId: selectedItem.id,
          movementType: isTransfer ? 'transfer_to_vehicle' : 'in_purchase',
          quantity,
          fromLocation: isTransfer ? 'central' : 'supplier',
          toLocation: isTransfer ? 'vehicle' : 'central',
          reason: isTransfer
            ? `Transferência de ${quantity} ${selectedItem.unit} do galpão para a van`
            : `Entrada de compra de ${quantity} ${selectedItem.unit}`,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao registrar movimentação.');

      setItems((prev) =>
        prev.map((i) => {
          if (i.id !== selectedItem.id) return i;
          return isTransfer
            ? {
                ...i,
                stockCentral: Math.max(0, i.stockCentral - quantity),
                stockVehicle: i.stockVehicle + quantity,
              }
            : {
                ...i,
                stockCentral: i.stockCentral + quantity,
              };
        })
      );

      setFeedback({
        type: 'success',
        message: isTransfer
          ? `${quantity} ${selectedItem.unit} de ${selectedItem.name} transferidos para a van.`
          : `Entrada de ${quantity} ${selectedItem.unit} de ${selectedItem.name} registrada no galpão.`,
      });
      setModalType(null);
      setSelectedItem(null);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message || 'Erro ao movimentar estoque.' });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-4">
      {isDemoMode && (
        <InlineAlert variant="warning" title="Modo de visualização inicial">
          Nenhum item encontrado no banco de dados ainda — exibindo catálogo modelo de climatização.
        </InlineAlert>
      )}

      {feedback && (
        <InlineAlert variant={feedback.type} onDismiss={() => setFeedback(null)}>
          {feedback.message}
        </InlineAlert>
      )}

      {/* Alerta chamativo quando há itens abaixo do mínimo */}
      {lowStockCount > 0 && selectedCategory !== 'low' && (
        <div className="bg-amber-50 border border-amber-300 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs text-amber-950">
          <div className="font-medium">
            <strong className="font-semibold">Atenção:</strong> {lowStockCount}{' '}
            {lowStockCount === 1 ? 'item está' : 'itens estão'} abaixo do estoque mínimo e precisam de reposição.
          </div>
          <button
            type="button"
            onClick={() => setSelectedCategory('low')}
            className="h-8 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-semibold transition"
          >
            Ver itens para repor
          </button>
        </div>
      )}

      {/* Métricas enxutas com destaque semântico */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white rounded-xl p-3.5 border border-slate-200 border-l-4 border-l-slate-900">
          <span className="text-[11px] font-medium text-slate-500 block">Itens no catálogo</span>
          <span className="text-xl font-bold text-slate-900 mt-0.5 block">{items.length}</span>
        </div>
        <div className="bg-white rounded-xl p-3.5 border border-slate-200 border-l-4 border-l-sky-500">
          <span className="text-[11px] font-medium text-slate-500 block">Disponíveis na van</span>
          <span className="text-xl font-bold text-slate-900 mt-0.5 block">{inVehicleCount} itens</span>
        </div>
        <button
          type="button"
          onClick={() => setSelectedCategory(selectedCategory === 'low' ? 'all' : 'low')}
          className={`text-left rounded-xl p-3.5 border transition ${
            lowStockCount > 0
              ? 'bg-amber-50/70 border-amber-300 border-l-4 border-l-amber-500 hover:border-amber-400'
              : 'bg-white border-slate-200'
          }`}
        >
          <span className="text-[11px] font-medium text-slate-600 block">Reposição urgente</span>
          <span className={`text-xl font-bold mt-0.5 block ${lowStockCount > 0 ? 'text-amber-800' : 'text-slate-900'}`}>
            {lowStockCount}
          </span>
        </button>
        {isAdmin && (
          <div className="bg-white rounded-xl p-3.5 border border-slate-200 border-l-4 border-l-emerald-500">
            <span className="text-[11px] font-medium text-slate-500 block">Valor em estoque (custo)</span>
            <span className="text-xl font-bold text-emerald-700 mt-0.5 block tabular-nums">
              {totalStockValue.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}
            </span>
          </div>
        )}
      </div>

      {/* Busca e Filtros */}
      <div className="bg-white rounded-xl p-3.5 border border-slate-200 space-y-3">
        <div className="relative max-w-md">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nome ou código (ex: cobre, r410a, suporte)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full h-9 pl-9 pr-3 text-xs rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {[
            { id: 'all', label: 'Todos' },
            { id: 'low', label: `Abaixo do mínimo (${lowStockCount})` },
            ...availableCategories.map((cat) => ({ id: cat, label: CATEGORY_LABELS[cat] })),
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setSelectedCategory(tab.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                selectedCategory === tab.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Lista Responsiva */}
      {filteredItems.length === 0 ? (
        <EmptyState
          icon={<Package className="w-5 h-5" />}
          title="Nenhum insumo encontrado"
          description="Ajuste o termo de busca ou selecione outra categoria."
        />
      ) : (
        <>
          {/* Mobile: Cards limpos */}
          <div className="md:hidden space-y-2.5">
            {filteredItems.map((item) => {
              const total = item.stockCentral + item.stockVehicle;
              const isLow = total <= item.minStockAlert;
              return (
                <div key={item.id} className="bg-white rounded-xl border border-slate-200 p-3.5 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-900">{item.name}</p>
                      <p className="text-[11px] text-slate-500 font-mono mt-0.5">
                        {item.code} • {CATEGORY_LABELS[item.category] || item.category}
                      </p>
                    </div>
                    {isLow && <StatusBadge label="Repor" tone="warning" />}
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs bg-slate-50 rounded-lg p-2">
                    <div>
                      <span className="text-[10px] text-slate-500 block">Galpão</span>
                      <strong className="text-slate-900">
                        {item.stockCentral} {item.unit}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Na Van</span>
                      <strong className="text-sky-700">
                        {item.stockVehicle} {item.unit}
                      </strong>
                    </div>
                    <div>
                      <span className="text-[10px] text-slate-500 block">Total</span>
                      <strong className={isLow ? 'text-amber-700' : 'text-slate-900'}>
                        {total} {item.unit}
                      </strong>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedItem(item);
                        setQuantity(1);
                        setModalType('transfer');
                      }}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium transition"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" /> Abastecer Van
                    </button>
                    {isAdmin && (
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedItem(item);
                          setQuantity(5);
                          setModalType('purchase');
                        }}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition"
                      >
                        <Plus className="w-3.5 h-3.5" /> Entrada
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop: Tabela limpa */}
          <div className="hidden md:block bg-white rounded-xl border border-slate-200 overflow-hidden">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 text-slate-500 text-[11px] uppercase tracking-wider border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-4 font-semibold">Item / Código</th>
                  <th className="py-2.5 px-4 font-semibold">Categoria</th>
                  <th className="py-2.5 px-4 font-semibold text-center">Galpão</th>
                  <th className="py-2.5 px-4 font-semibold text-center">Van</th>
                  <th className="py-2.5 px-4 font-semibold text-center">Total</th>
                  {isAdmin && <th className="py-2.5 px-4 font-semibold">Custo / Venda</th>}
                  <th className="py-2.5 px-4 font-semibold text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredItems.map((item) => {
                  const total = item.stockCentral + item.stockVehicle;
                  const isLow = total <= item.minStockAlert;
                  return (
                    <tr
                      key={item.id}
                      className={`transition ${
                        isLow
                          ? 'bg-amber-50/45 hover:bg-amber-50/75'
                          : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="py-3 px-4">
                        <p className="font-semibold text-slate-900">{item.name}</p>
                        <span className="text-[11px] font-mono text-slate-400">{item.code}</span>
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {CATEGORY_LABELS[item.category] || item.category}
                      </td>
                      <td className="py-3 px-4 text-center font-medium text-slate-800">
                        {item.stockCentral} {item.unit}
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-sky-700">
                        {item.stockVehicle} {item.unit}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <StatusBadge
                          label={`${total} ${item.unit}`}
                          tone={isLow ? 'warning' : 'success'}
                        />
                      </td>
                      {isAdmin && (
                        <td className="py-3 px-4 whitespace-nowrap text-slate-600">
                          R$ {item.costPrice.toFixed(2)} /{' '}
                          <strong className="text-slate-900">R$ {item.salePrice.toFixed(2)}</strong>
                        </td>
                      )}
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedItem(item);
                              setQuantity(1);
                              setModalType('transfer');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-medium transition"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" /> P/ Van
                          </button>
                          {isAdmin && (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedItem(item);
                                setQuantity(5);
                                setModalType('purchase');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-medium transition"
                            >
                              <Plus className="w-3.5 h-3.5" /> Entrada
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Modal de Movimentação */}
      <ModalShell
        open={Boolean(modalType && selectedItem)}
        onClose={() => {
          if (!isSubmitting) {
            setModalType(null);
            setSelectedItem(null);
          }
        }}
        title={
          modalType === 'transfer' ? 'Abastecer Van do Técnico' : 'Registrar Entrada de Compra'
        }
        subtitle={selectedItem ? `${selectedItem.name} (${selectedItem.code})` : undefined}
        maxWidth="sm"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                setModalType(null);
                setSelectedItem(null);
              }}
              disabled={isSubmitting}
              className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={handleSubmitMovement}
              disabled={isSubmitting || quantity <= 0}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              {isSubmitting ? 'Registrando...' : 'Confirmar'}
            </button>
          </>
        }
      >
        {selectedItem && (
          <div className="space-y-3 text-xs">
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 flex items-center justify-between">
              <span className="text-slate-600">Saldo atual no Galpão:</span>
              <strong className="text-slate-900">
                {selectedItem.stockCentral} {selectedItem.unit}
              </strong>
            </div>

            <div>
              <label htmlFor="mov-qty" className="block font-medium text-slate-700 mb-1">
                Quantidade ({selectedItem.unit}) <span className="text-rose-500">*</span>
              </label>
              <input
                id="mov-qty"
                type="number"
                min={1}
                max={modalType === 'transfer' ? selectedItem.stockCentral : undefined}
                value={quantity}
                onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 1))}
                className="w-full h-9 px-3 rounded-lg border border-slate-200 text-sm font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/20 focus:border-sky-500"
              />
            </div>
          </div>
        )}
      </ModalShell>
    </div>
  );
}
