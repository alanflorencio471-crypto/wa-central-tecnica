'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Snowflake, 
  CheckCircle2, 
  Clock, 
  Wrench, 
  Truck, 
  AlertTriangle, 
  Camera, 
  MessageSquare, 
  Loader2, 
  MapPin, 
  AirVent,
  Radio,
  Image as ImageIcon,
  Check,
  Award,
  FileText,
  ShieldCheck,
  Printer
} from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { OrganizationSettings } from '@/lib/organization';

interface WorkOrder {
  id: string;
  order_number: string;
  customer_name: string;
  customer_phone?: string;
  customer_city?: string;
  equipment_brand?: string;
  equipment_model?: string;
  service_type: string;
  status: string;
  total_service: number;
  total_additionals: number;
  share_token?: string;
  technician_name?: string;
  technician_notes?: string;
}

interface OrderEvent {
  id: string;
  work_order_id: string;
  event_type: string;
  title: string;
  description?: string;
  media_urls?: string[];
  additional_amount: number;
  status: string;
  created_at: string;
}

interface Props {
  initialWorkOrder: WorkOrder;
  initialEvents: OrderEvent[];
  org?: OrganizationSettings;
}

export default function AcompanharLiveClient({
  initialWorkOrder,
  initialEvents,
  org,
}: Props) {
  const [order, setOrder] = useState<WorkOrder>(initialWorkOrder);
  const [events, setEvents] = useState<OrderEvent[]>(initialEvents);
  const [approvingId, setApprovingId] = useState<string | null>(null);

  // Conexão Realtime com Supabase para atualizar a tela sem recarregar!
  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`wo-${order.id}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'work_orders', filter: `id=eq.${order.id}` },
        (payload: any) => {
          if (payload.new) setOrder((prev) => ({ ...prev, ...payload.new }));
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'work_order_events', filter: `work_order_id=eq.${order.id}` },
        (payload: any) => {
          if (payload.new) setEvents((prev) => [...prev, payload.new]);
        }
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'work_order_events', filter: `work_order_id=eq.${order.id}` },
        (payload: any) => {
          if (payload.new) {
            setEvents((prev) =>
              prev.map((ev) => (ev.id === payload.new.id ? payload.new : ev))
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [order.id]);

  async function handleAprovarAdicional(eventId: string) {
    setApprovingId(eventId);
    try {
      const res = await fetch('/manual/api/public/events/approve', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventId, shareToken: order.share_token, approved: true }),
      });

      if (res.ok) {
        const data = await res.json();
        setEvents((prev) =>
          prev.map((ev) => (ev.id === eventId ? { ...ev, status: 'aprovado' } : ev))
        );
      } else {
        alert('Não foi possível processar. Por favor, confirme com o técnico no local.');
      }
    } catch (e) {
      console.error(e);
      alert('Erro de conexão ao aprovar adicional.');
    } finally {
      setApprovingId(null);
    }
  }

  function formatBRL(val: number) {
    return (val || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  // Identifica a etapa atual do atendimento
  const statusStageMap: Record<string, number> = {
    pendente: 1,
    em_deslocamento: 2,
    em_andamento: 3,
    aguardando_aprovacao: 3,
    concluida: 4,
  };
  const currentStage = statusStageMap[order.status] || 1;

  // Filtra imprevistos pendentes para aprovação do cliente
  const pendingUpsells = events.filter(
    (ev) => ev.event_type === 'imprevisto_adicional' && ev.status === 'pendente'
  );

  // Fotos de antes e depois
  const beforePhotos = events.filter((ev) => ev.event_type === 'foto_antes');
  const afterPhotos = events.filter((ev) => ev.event_type === 'foto_depois');

  const isHvac = (org as any)?.segment === 'climatizacao' || !(org as any)?.segment;
  const orgWa = (() => {
    const d = String(org?.whatsapp || org?.phone || '').replace(/\D/g, '');
    if (!d) return '';
    return d.startsWith('55') ? d : `55${d}`;
  })();
  const waHref = (text: string) =>
    orgWa
      ? `https://wa.me/${orgWa}?text=${encodeURIComponent(text)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;

  const whatsUrl = waHref(
    `Olá! Estou acompanhando meu atendimento ${order.order_number}${org?.company_name ? ` pela ${org.company_name}` : ''} e gostaria de tirar uma dúvida.`
  );

  return (
    <div className="space-y-4">
      {/* Card de Status Principal */}
      <div className="bg-white rounded-3xl p-6 sm:p-8 shadow-sm border border-slate-200/80">
        
        {/* Marca da Empresa Prestadora */}
        {org && (
          <div className="flex items-center gap-3 pb-4 mb-4 border-b border-slate-100">
            <div
              style={{ backgroundColor: org.primary_color || '#0B2545' }}
              className="w-10 h-10 rounded-xl text-white flex items-center justify-center p-2 shrink-0 shadow-sm"
            >
              {org.logo_url ? (
                <img src={org.logo_url} alt={org.company_name} className="h-6 w-auto object-contain" />
              ) : (
                <Radio className="w-5 h-5 text-white" />
              )}
            </div>
            <div>
              <span className="font-bold text-slate-900 text-sm block leading-tight">{org.company_name}</span>
              <span className="text-[11px] text-slate-500 block">
                {[isHvac ? 'Equipe Técnica Especializada' : 'Acompanhamento do atendimento', org.city]
                  .filter(Boolean)
                  .join(' • ')}
              </span>
            </div>
          </div>
        )}

        {/* Topo com Indicador AO VIVO */}
        <div className="flex items-center justify-between pb-5 border-b border-slate-100">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </span>
            <span className="text-xs font-black uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
              Atendimento ao Vivo
            </span>
          </div>

          <span className="text-xs font-bold text-slate-400">
            OS: <strong className="text-slate-800">{order.order_number}</strong>
          </span>
        </div>

        {/* Cliente & Equipamento */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-100">
          <div>
            <span className="text-slate-400 font-semibold block">Cliente / Local</span>
            <span className="font-bold text-slate-800 text-sm">{order.customer_name}</span>
            <span className="text-slate-500 block mt-0.5 flex items-center gap-1">
              <MapPin className="w-3 h-3 text-slate-400" />
              {order.customer_city || '—'}
            </span>
          </div>
          {isHvac && (
            <div>
              <span className="text-slate-400 font-semibold block">Equipamento</span>
              <span className="font-bold text-slate-800 text-sm flex items-center gap-1">
                <AirVent className="w-3.5 h-3.5 text-sky-600" />
                {order.equipment_brand || 'Ar-Condicionado'}
              </span>
              <span className="text-slate-500 block mt-0.5">
                {order.equipment_model ? `Modelo: ${order.equipment_model}` : 'Modelo padrão'}
              </span>
            </div>
          )}
        </div>

        {/* Barra Visual de Progresso (4 Etapas adaptadas ao segmento) */}
        {(() => {
          const slug = String((org as any)?.slug || '');
          const seg = String((org as any)?.segment || '');
          const isDelivery = slug.includes('adega') || slug.includes('delivery');
          const isAuto = slug.includes('estetica-automotiva') || slug.includes('auto');
          const isEduSeg = seg === 'educacao';
          const stageLabels: [string, string, string, string] = isDelivery
            ? ['1. Recebido', '2. Saiu p/ Entrega', '3. Chegando', '4. Entregue']
            : isAuto
            ? ['1. Check-in', '2. Preparação', '3. Em Execução', '4. Pronto']
            : isEduSeg
            ? ['1. Agendada', '2. Confirmada', '3. Em Aula', '4. Concluída']
            : ['1. Agendado', '2. A Caminho', '3. Em Execução', '4. Concluído'];

          return (
            <div className="mt-6 pt-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-4">
                {isDelivery ? 'Status do Pedido' : isAuto ? 'Status do Veículo' : 'Status do Atendimento'}
              </span>

              <div className="grid grid-cols-4 gap-2 text-center text-[11px] sm:text-xs">
                <div className="space-y-2">
                  <div
                    className={`w-10 h-10 mx-auto rounded-full flex items-center justify-center transition ${
                      currentStage >= 1 ? 'bg-sky-600 text-white shadow-md shadow-sky-600/30' : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    <Clock className="w-5 h-5" />
                  </div>
                  <span className={`font-bold block ${currentStage >= 1 ? 'text-slate-900' : 'text-slate-400'}`}>
                    {stageLabels[0]}
                  </span>
                </div>

                <div className="space-y-2">
                  <div
                    className={`w-10 h-10 mx-auto rounded-full flex items-center justify-center transition ${
                      currentStage >= 2 ? 'bg-sky-600 text-white shadow-md shadow-sky-600/30' : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    <Truck className="w-5 h-5" />
                  </div>
                  <span className={`font-bold block ${currentStage >= 2 ? 'text-slate-900' : 'text-slate-400'}`}>
                    {stageLabels[1]}
                  </span>
                </div>

                <div className="space-y-2">
                  <div
                    className={`w-10 h-10 mx-auto rounded-full flex items-center justify-center transition ${
                      currentStage >= 3 ? 'bg-amber-500 text-white shadow-md shadow-amber-500/30' : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    <Wrench className="w-5 h-5" />
                  </div>
                  <span className={`font-bold block ${currentStage >= 3 ? 'text-slate-900' : 'text-slate-400'}`}>
                    {stageLabels[2]}
                  </span>
                </div>

                <div className="space-y-2">
                  <div
                    className={`w-10 h-10 mx-auto rounded-full flex items-center justify-center transition ${
                      currentStage >= 4 ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30' : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <span className={`font-bold block ${currentStage >= 4 ? 'text-slate-900' : 'text-slate-400'}`}>
                    {stageLabels[3]}
                  </span>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Resumo Financeiro ao Vivo */}
        <div className="mt-6 bg-[#0B2545] text-white rounded-2xl p-5 flex items-center justify-between">
          <div>
            <span className="text-xs text-sky-300 block">Total do Atendimento</span>
            <span className="text-xl sm:text-2xl font-black">
              {formatBRL((order.total_service || 0) + (order.total_additionals || 0))}
            </span>
          </div>
          <span className="text-xs bg-white/10 px-3 py-1 rounded-full text-slate-200">
            Pagamento após testes
          </span>
        </div>
      </div>

      {/* CARD DE CONCLUSÃO & LAUDO TÉCNICO OFICIAL */}
      {(currentStage >= 4 || order.status === 'concluida') && (
        <div className="bg-emerald-50 border border-emerald-200 text-slate-900 rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider block">
                Atendimento Concluído
              </span>
              <h3 className="text-base font-bold text-slate-900">
                {isHvac ? 'Laudo Fotográfico & Termo de Garantia' : 'Relatório do Atendimento'}
              </h3>
            </div>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            {isHvac
              ? 'Seu equipamento foi revisado e testado conforme boas práticas técnicas. O laudo fotográfico e o termo de garantia já estão disponíveis.'
              : 'Seu atendimento foi concluído. O relatório com os registros já está disponível.'}
          </p>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <a
              href={`/manual/laudo?token=${order.share_token}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-2.5 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 font-medium text-xs text-white text-center transition flex items-center justify-center gap-2"
            >
              <FileText className="w-4 h-4" /> {isHvac ? 'Visualizar Laudo Fotográfico (PDF)' : 'Visualizar Relatório (PDF)'}
            </a>
            <a
              href={waHref(
                `Olá, acabei de ver a conclusão do meu atendimento ${order.order_number}${
                  org?.company_name ? ` no portal da ${org.company_name}` : ''
                }!`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="py-2.5 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 font-medium text-xs text-slate-700 text-center transition flex items-center justify-center gap-2"
            >
              <MessageSquare className="w-4 h-4 text-emerald-600" /> Suporte WhatsApp
            </a>
          </div>
        </div>
      )}

      {/* ALERTA DE SERVIÇO ADICIONAL / IMPREVISTO (Upsell Transparente) */}
      {pendingUpsells.map((up) => (
        <div
          key={up.id}
          className="bg-amber-50 border-2 border-amber-300 rounded-3xl p-6 sm:p-7 shadow-lg shadow-amber-200/50 space-y-4 animate-in fade-in slide-in-from-top duration-300"
        >
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <span className="text-[11px] font-bold text-amber-800 uppercase tracking-wider block">
                Necessidade Adicional Identificada no Local
              </span>
              <h3 className="text-base sm:text-lg font-black text-slate-900 mt-0.5">
                {up.title}
              </h3>
              {up.description && (
                <p className="text-xs sm:text-sm text-slate-700 mt-1 leading-relaxed">
                  {up.description}
                </p>
              )}
            </div>
          </div>

          {/* Fotos Comprobatórias do Técnico */}
          {up.media_urls && up.media_urls.length > 0 && (
            <div className="pt-2">
              <span className="text-xs font-bold text-slate-700 block mb-2">
                Foto do Diagnóstico Técnico (Evidência):
              </span>
              <div className="grid grid-cols-2 gap-2">
                {up.media_urls.map((url, i) => (
                  <a
                    key={i}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="aspect-video bg-slate-200 rounded-xl overflow-hidden block border border-amber-200 relative group"
                  >
                    <img src={url} alt="Evidência técnica" className="w-full h-full object-cover" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {/* Valor Transparente */}
          <div className="bg-white rounded-2xl p-4 border border-amber-200 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-600">Valor Deste Reparo Adicional:</span>
            <span className="text-lg font-black text-amber-700">
              +{formatBRL(up.additional_amount)}
            </span>
          </div>

          {/* Botões de Ação para o Cliente */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => handleAprovarAdicional(up.id)}
              disabled={approvingId === up.id}
              className="py-3.5 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 active:scale-[0.99] text-white font-bold text-sm shadow-md shadow-emerald-700/20 transition flex items-center justify-center gap-2 cursor-pointer"
            >
              {approvingId === up.id ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Registrando...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Aprovar Este Adicional</span>
                </>
              )}
            </button>

            <a
              href={waHref(
                `Olá, vi o alerta sobre '${up.title}' no atendimento ${order.order_number}. Gostaria de entender melhor antes de aprovar.`
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3.5 px-4 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-semibold text-xs sm:text-sm transition flex items-center justify-center gap-2 border border-slate-200"
            >
              <MessageSquare className="w-4 h-4 text-emerald-600" />
              <span>Dúvidas no WhatsApp</span>
            </a>
          </div>
        </div>
      ))}

      {/* GALERIA ANTES & DEPOIS */}
      {(beforePhotos.length > 0 || afterPhotos.length > 0) && (
        <div className="bg-white rounded-3xl p-6 sm:p-7 shadow-sm border border-slate-200/80 space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-900 text-sm">
            <Camera className="w-4 h-4 text-sky-600" />
            <span>Registro Fotográfico do Serviço</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Antes */}
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-2">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
                Antes do Atendimento
              </span>
              {beforePhotos.length === 0 ? (
                <div className="h-32 flex items-center justify-center text-slate-400 text-xs text-center border border-dashed border-slate-200 rounded-xl">
                  Registro em andamento
                </div>
              ) : (
                beforePhotos.map((bf) => (
                  <div key={bf.id} className="space-y-1">
                    <span className="text-xs text-slate-700 font-medium block">{bf.title}</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {bf.media_urls?.map((url, i) => (
                        <img key={i} src={url} alt="Antes" className="w-full h-24 object-cover rounded-lg" />
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Depois */}
            <div className="bg-emerald-50/50 rounded-2xl p-4 border border-emerald-100 space-y-2">
              <span className="text-xs font-bold text-emerald-800 uppercase tracking-wider block">
                Depois (Concluído & Higienizado)
              </span>
              {afterPhotos.length === 0 ? (
                <div className="h-32 flex items-center justify-center text-slate-400 text-xs text-center border border-dashed border-emerald-200 rounded-xl">
                  Disponível após finalização
                </div>
              ) : (
                afterPhotos.map((af) => (
                  <div key={af.id} className="space-y-1">
                    <span className="text-xs text-emerald-950 font-medium block">{af.title}</span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {af.media_urls?.map((url, i) => (
                        <img key={i} src={url} alt="Depois" className="w-full h-24 object-cover rounded-lg" />
                      ))}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Contato Direto com o Técnico */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 shadow-sm border border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
        <div>
          <span className="text-xs text-slate-400 font-medium block">Dúvidas durante o atendimento?</span>
          <span className="font-bold text-slate-800 text-sm">Fale diretamente com nossa equipe técnica</span>
        </div>
        <a
          href={whatsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs sm:text-sm shadow-sm transition shrink-0"
        >
          <MessageSquare className="w-4 h-4" />
          <span>WhatsApp da Central</span>
        </a>
      </div>
    </div>
  );
}
