'use client';

import React, { useState } from 'react';
import { 
  Package, 
  AlertTriangle, 
  Truck, 
  Warehouse, 
  ArrowRightLeft, 
  Plus, 
  Search, 
  CheckCircle2, 
  TrendingDown,
  DollarSign
} from 'lucide-react';
import { InventoryItem } from '@/modules/inventory/types';

interface EstoqueManagerProps {
  initialItems: InventoryItem[];
}

export default function EstoqueManager({ initialItems }: EstoqueManagerProps) {
  const [items, setItems] = useState<InventoryItem[]>(initialItems);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedItem, setSelectedItem] = useState<InventoryItem | null>(null);
  const [modalType, setModalType] = useState<'transfer' | 'purchase' | null>(null);
  const [quantity, setQuantity] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Filtros
  const filteredItems = items.filter((item) => {
    const matchesSearch = 
      item.name.toLowerCase().includes(search.toLowerCase()) ||
      item.code.toLowerCase().includes(search.toLowerCase());
    
    if (selectedCategory === 'all') return matchesSearch;
    if (selectedCategory === 'low') {
      return matchesSearch && (item.stockCentral + item.stockVehicle <= item.minStockAlert);
    }
    return matchesSearch && item.category === selectedCategory;
  });

  const lowStockCount = items.filter((i) => i.stockCentral + i.stockVehicle <= i.minStockAlert).length;
  const totalCentral = items.reduce((acc, i) => acc + i.stockCentral, 0);
  const totalVehicle = items.reduce((acc, i) => acc + i.stockVehicle, 0);

  const categoryLabels: Record<string, string> = {
    pipe: 'Tubulação & Cobre',
    gas: 'Gás Refrigerante',
    bracket: 'Suportes',
    electrical: 'Elétrica & Capacitores',
    chemical: 'Químicos & Higienização',
    part: 'Peças de Reposição',
    tool: 'Ferramentas',
  };

  async function handleTransfer() {
    if (!selectedItem || quantity <= 0) return;
    setIsSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'movement',
          itemId: selectedItem.id,
          movementType: 'transfer_to_vehicle',
          quantity,
          fromLocation: 'central',
          toLocation: 'vehicle',
          reason: `Transferência de ${quantity} ${selectedItem.unit} do galpão para a van do técnico`,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao transferir insumo');

      // Atualiza localmente
      setItems((prev) =>
        prev.map((i) =>
          i.id === selectedItem.id
            ? {
                ...i,
                stockCentral: Math.max(0, i.stockCentral - quantity),
                stockVehicle: i.stockVehicle + quantity,
              }
            : i
        )
      );

      setFeedback({ type: 'success', message: `${quantity} ${selectedItem.unit} transferidos para a van do técnico com sucesso!` });
      setModalType(null);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handlePurchase() {
    if (!selectedItem || quantity <= 0) return;
    setIsSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'movement',
          itemId: selectedItem.id,
          movementType: 'in_purchase',
          quantity,
          fromLocation: 'supplier',
          toLocation: 'central',
          reason: `Entrada de compra de ${quantity} ${selectedItem.unit}`,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao registrar entrada');

      // Atualiza localmente
      setItems((prev) =>
        prev.map((i) =>
          i.id === selectedItem.id
            ? { ...i, stockCentral: i.stockCentral + quantity }
            : i
        )
      );

      setFeedback({ type: 'success', message: `Entrada de ${quantity} ${selectedItem.unit} adicionada ao estoque central com sucesso!` });
      setModalType(null);
    } catch (err: any) {
      setFeedback({ type: 'error', message: err.message });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Alerta de Feedback */}
      {feedback && (
        <div
          className={`p-4 rounded-xl text-sm font-medium flex items-center justify-between shadow-sm ${
            feedback.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          <span>{feedback.message}</span>
          <button onClick={() => setFeedback(null)} className="text-xs font-bold underline ml-4">
            Fechar
          </button>
        </div>
      )}

      {/* Cards de Métricas */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Catálogo</span>
            <span className="text-2xl font-bold text-slate-900 mt-1 block">{items.length} itens</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-sky-50 flex items-center justify-center text-sky-600">
            <Package className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Estoque Galpão</span>
            <span className="text-2xl font-bold text-slate-900 mt-1 block">{totalCentral.toFixed(0)} un/m</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center text-blue-600">
            <Warehouse className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block">Na Van do Técnico</span>
            <span className="text-2xl font-bold text-slate-900 mt-1 block">{totalVehicle.toFixed(0)} un/m</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
            <Truck className="w-6 h-6" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-amber-600 uppercase tracking-wider block">Reposição Urgente</span>
            <span className="text-2xl font-bold text-amber-700 mt-1 block">{lowStockCount} alertas</span>
          </div>
          <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center text-amber-600">
            <AlertTriangle className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* Barra de Filtros e Busca */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:w-96">
            <Search className="w-4 h-4 absolute left-3.5 top-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por nome ou código (ex: cobre, r410a, suporte)..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-1 sm:pb-0">
            {[
              { id: 'all', label: 'Todos' },
              { id: 'low', label: `Abaixo do Mínimo (${lowStockCount})` },
              { id: 'pipe', label: 'Cobre / Isolamento' },
              { id: 'gas', label: 'Gases' },
              { id: 'bracket', label: 'Suportes' },
              { id: 'chemical', label: 'Química/Anvisa' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedCategory(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                  selectedCategory === tab.id
                    ? 'bg-sky-600 text-white shadow-sm'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Tabela de Insumos */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-700">
            <thead className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wider border-y border-slate-200">
              <tr>
                <th className="py-3 px-4">Item / Código</th>
                <th className="py-3 px-4">Categoria</th>
                <th className="py-3 px-4 text-center">Galpão Central</th>
                <th className="py-3 px-4 text-center">Van Técnico</th>
                <th className="py-3 px-4 text-center">Estoque Total</th>
                <th className="py-3 px-4">Preço Custo / Venda</th>
                <th className="py-3 px-4 text-right">Ações Rápidas</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-8 text-slate-400">
                    Nenhum material encontrado com os filtros selecionados.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const total = item.stockCentral + item.stockVehicle;
                  const isLow = total <= item.minStockAlert;

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{item.name}</div>
                        <div className="text-xs text-slate-400 font-mono mt-0.5">{item.code}</div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-medium text-slate-600">
                        {categoryLabels[item.category] || item.category}
                      </td>
                      <td className="py-3.5 px-4 text-center font-semibold text-slate-800">
                        {item.stockCentral} <span className="text-xs text-slate-400 font-normal">{item.unit}</span>
                      </td>
                      <td className="py-3.5 px-4 text-center font-semibold text-indigo-700">
                        {item.stockVehicle} <span className="text-xs text-indigo-400 font-normal">{item.unit}</span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                            isLow
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {isLow && <TrendingDown className="w-3.5 h-3.5" />}
                          {total} {item.unit}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-xs">
                        <div className="text-slate-500">Custo: R$ {item.costPrice.toFixed(2)}</div>
                        <div className="font-semibold text-slate-900">Venda: R$ {item.salePrice.toFixed(2)}</div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedItem(item);
                              setQuantity(5);
                              setModalType('transfer');
                            }}
                            title="Transferir material para a Van do Técnico"
                            className="p-1.5 rounded-lg bg-sky-50 text-sky-700 hover:bg-sky-100 text-xs font-medium flex items-center gap-1"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Para Van</span>
                          </button>
                          <button
                            onClick={() => {
                              setSelectedItem(item);
                              setQuantity(10);
                              setModalType('purchase');
                            }}
                            title="Registrar entrada de compra no estoque"
                            className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-xs font-medium flex items-center gap-1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Entrada</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal de Movimentação (Transferência ou Entrada de Compra) */}
      {modalType && selectedItem && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-900 text-lg flex items-center gap-2">
                {modalType === 'transfer' ? (
                  <>
                    <ArrowRightLeft className="w-5 h-5 text-sky-600" />
                    Carregar Van do Técnico
                  </>
                ) : (
                  <>
                    <Plus className="w-5 h-5 text-emerald-600" />
                    Entrada de Compra (Galpão)
                  </>
                )}
              </h3>
              <button
                onClick={() => setModalType(null)}
                className="text-slate-400 hover:text-slate-600 font-bold"
              >
                ✕
              </button>
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-900">{selectedItem.name}</p>
              <p className="text-xs text-slate-500 font-mono mt-0.5">{selectedItem.code}</p>
              <div className="mt-3 p-3 bg-slate-50 rounded-xl text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Saldo atual no galpão:</span>
                  <span className="font-bold text-slate-800">{selectedItem.stockCentral} {selectedItem.unit}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Saldo atual na van:</span>
                  <span className="font-bold text-indigo-700">{selectedItem.stockVehicle} {selectedItem.unit}</span>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Quantidade ({selectedItem.unit}):
              </label>
              <input
                type="number"
                min="0.1"
                step="0.5"
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full px-3 py-2 border border-slate-200 rounded-xl text-lg font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setModalType(null)}
                className="px-4 py-2 rounded-xl text-sm font-semibold text-slate-600 hover:bg-slate-100"
              >
                Cancelar
              </button>
              <button
                disabled={isSubmitting || quantity <= 0}
                onClick={modalType === 'transfer' ? handleTransfer : handlePurchase}
                className="px-5 py-2 rounded-xl text-sm font-bold text-white bg-sky-600 hover:bg-sky-700 shadow-sm transition disabled:opacity-50"
              >
                {isSubmitting ? 'Salvando...' : 'Confirmar Movimentação'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
