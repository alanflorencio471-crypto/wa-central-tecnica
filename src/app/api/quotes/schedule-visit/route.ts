import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminOrCommercial } from '@/lib/security';
import { getAgendaConfig } from '@/lib/agenda-config-server';
import { capacityForDatePeriod, toScheduledIso, periodFromTime } from '@/lib/agenda';
import { getOrganizationSettings } from '@/lib/organization';
import { extractFollowup, mergeFollowupIntoNotes } from '@/lib/crm-followup';

function extractQuoteAddress(quote: any): string {
  if (quote?.customer_address && String(quote.customer_address).trim()) {
    return String(quote.customer_address).trim();
  }
  if (typeof quote?.notes === 'string') {
    try {
      const parsed = JSON.parse(quote.notes);
      if (parsed?.endereco_instalacao) return String(parsed.endereco_instalacao).trim();
      if (parsed?.cliente?.endereco) return String(parsed.cliente.endereco).trim();
    } catch {
      // ignore non-JSON notes
    }
  }
  return '';
}

function buildApprovedScopeSnapshot(quote: any, accessNotes?: string): string {
  const items = Array.isArray(quote?.items) ? quote.items : [];
  const itemsLines = items
    .map((it: any) => {
      const desc = it.desc || it.description || 'Serviço';
      const qtd = Number(it.qtd || it.quantity || 1);
      const total = Number(it.total || (qtd * Number(it.unit_price || 0)) || 0);
      return `- ${qtd}x ${desc}${total > 0 ? ` (R$ ${total.toFixed(2).replace('.', ',')})` : ''}`;
    })
    .join('\n');

  const totalNum = Number(quote?.total) || 0;
  const pixNum = Number(quote?.total_pix) || totalNum;
  const parts = [
    `[ESCOPO ORIGINAL APROVADO — ${quote.quote_number}]`,
    itemsLines || `- ${quote.service_type || 'Serviço'}${quote.equipment_brand ? ` · ${quote.equipment_brand}` : ''}${quote.equipment_btus ? ` (${quote.equipment_btus} BTUs)` : ''}`,
    totalNum > 0
      ? `Total aprovado: R$ ${totalNum.toFixed(2).replace('.', ',')} (PIX: R$ ${pixNum.toFixed(2).replace('.', ',')} · Condição: 20% sinal + 80% na entrega)`
      : '',
    accessNotes ? `Instruções de acesso: ${accessNotes}` : '',
  ].filter(Boolean);

  return parts.join('\n');
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminOrCommercial(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão para agendar visitas.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const quoteId = String(body.quoteId || '').trim();
    const date = String(body.date || '').trim();
    const exactTime = String(body.exactTime || '').trim() || undefined;
    const period = String(body.period || '').trim() || (exactTime ? periodFromTime(exactTime) : 'tarde');
    const technicianId = body.technicianId ? String(body.technicianId).trim() : null;
    const installationAddress = String(body.installationAddress || '').trim();
    const accessNotes = String(body.accessNotes || '').trim();
    const createFinancialEntry = body.createFinancialEntry !== false;

    if (!quoteId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json({ error: 'quoteId e data válida (YYYY-MM-DD) são obrigatórios.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const [{ data: quote, error: qErr }, agendaConfig, org] = await Promise.all([
      admin
        .from('quotes')
        .select('*')
        .eq('id', quoteId)
        .eq('tenant_id', ctx.tenantId)
        .maybeSingle(),
      getAgendaConfig(admin, ctx.tenantId),
      getOrganizationSettings(ctx.tenantId),
    ]);

    if (qErr || !quote) {
      return NextResponse.json({ error: 'Proposta não encontrada nesta empresa.' }, { status: 404 });
    }

    const isExactTimeSegment = org.segment === 'educacao' || org.segment === 'saude_estetica' || Boolean(exactTime);
    const scheduledFor = toScheduledIso(date, period as any, exactTime);

    // Verifica se já existe OS vinculada a esta proposta (idempotência)
    const { data: existingWo } = await admin
      .from('work_orders')
      .select('*')
      .eq('tenant_id', ctx.tenantId)
      .eq('quote_id', quote.id)
      .maybeSingle();

    // Valida disponibilidade na agenda (excluindo a própria OS se já existir)
    const { data: sameSlotWos } = await admin
      .from('work_orders')
      .select('id, customer_name, technician_id, scheduled_for')
      .eq('tenant_id', ctx.tenantId)
      .neq('status', 'cancelada');

    const targetMs = Date.parse(scheduledFor);
    const onSlot = (sameSlotWos || []).filter((w: any) => {
      if (existingWo && w.id === existingWo.id) return false;
      if (!w.scheduled_for) return false;
      return Date.parse(w.scheduled_for) === targetMs;
    });

    const cap = capacityForDatePeriod(date, period as any, agendaConfig);
    if (cap <= 0) {
      return NextResponse.json({ error: 'Dia ou período fechado na configuração de agenda.' }, { status: 409 });
    }
    if (onSlot.length >= cap) {
      return NextResponse.json({ error: `Capacidade do período esgotada (${onSlot.length}/${cap}).` }, { status: 409 });
    }
    if (technicianId && onSlot.some((w: any) => w.technician_id === technicianId)) {
      return NextResponse.json({ error: 'Técnico já está alocado neste mesmo período.' }, { status: 409 });
    }

    // Garante status Aprovado na proposta e encerra eventual follow-up pendente preservando histórico
    const existingFollowup = extractFollowup(quote.notes);
    const quoteUpd: any = { status: 'Aprovado', updated_at: new Date().toISOString() };
    if (existingFollowup && existingFollowup.status === 'aguardando_retorno') {
      quoteUpd.notes = mergeFollowupIntoNotes(quote.notes, {
        ...existingFollowup,
        status: 'convertido',
        history: [
          ...existingFollowup.history,
          {
            at: new Date().toISOString(),
            by_id: ctx.user.id,
            by_name: ctx.profile.full_name || 'Equipe',
            action: 'convertido',
            note: `Convertido em agendamento (${date} · ${period}).`,
          },
        ],
      });
    }
    if (quote.status !== 'Aprovado' || quoteUpd.notes) {
      await admin
        .from('quotes')
        .update(quoteUpd)
        .eq('id', quote.id)
        .eq('tenant_id', ctx.tenantId);
    }

    // Resolve customer_id sem sobrescrever cadastro existente (ex.: 2ª instalação em outro endereço)
    let customerId: string | null = quote.customer_id || null;
    const cleanPhone = String(quote.customer_phone || '').replace(/\D/g, '');
    if (!customerId && cleanPhone.length >= 10) {
      const { data: foundCust } = await admin
        .from('customers')
        .select('id')
        .eq('tenant_id', ctx.tenantId)
        .eq('phone', cleanPhone)
        .limit(1)
        .maybeSingle();
      if (foundCust?.id) customerId = foundCust.id;
    }

    const finalAddress =
      installationAddress ||
      existingWo?.customer_address ||
      extractQuoteAddress(quote) ||
      null;

    const approvedSnapshot = buildApprovedScopeSnapshot(quote, accessNotes);
    const nowIso = new Date().toISOString();

    let workOrder: any = null;
    let created = false;

    if (!existingWo) {
      created = true;
      const orderNumber = `OS-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`;
      const shareToken = crypto.randomBytes(16).toString('hex');

      const { data: newWo, error: insErr } = await admin
        .from('work_orders')
        .insert({
          tenant_id: ctx.tenantId,
          order_number: orderNumber,
          share_token: shareToken,
          quote_id: quote.id,
          customer_id: customerId,
          customer_name: quote.customer_name,
          customer_phone: quote.customer_phone || '',
          customer_address: finalAddress,
          customer_city: quote.customer_city || org.city || '',
          equipment_brand: quote.equipment_brand || null,
          equipment_model: quote.equipment_model || null,
          service_type: quote.service_type || 'instalacao',
          status: 'pendente',
          total_service: Number(quote.total) || 0,
          technician_id: technicianId,
          scheduled_for: scheduledFor,
          technician_notes: approvedSnapshot,
        })
        .select('*')
        .single();

      if (insErr || !newWo) {
        return NextResponse.json({ error: insErr?.message || 'Erro ao criar Ordem de Serviço.' }, { status: 500 });
      }
      // Guarda de concorrência: se duas sessões criaram OS simultâneas para a mesma proposta, mantém a primeira
      const { data: allWosForQuote } = await admin
        .from('work_orders')
        .select('*')
        .eq('tenant_id', ctx.tenantId)
        .eq('quote_id', quote.id)
        .order('created_at', { ascending: true })
        .order('id', { ascending: true });
      if (allWosForQuote && allWosForQuote.length > 1 && allWosForQuote[0].id !== newWo.id) {
        await admin.from('work_orders').delete().eq('id', newWo.id);
        workOrder = allWosForQuote[0];
        created = false;
      } else {
        workOrder = newWo;
      }
    } else {
      // Preserva escopo original aprovado já gravado; apenas atualiza data, técnico, endereço (se informado) e acesso
      const existingNotes = String(existingWo.technician_notes || '');
      const hasSnapshot = existingNotes.includes('[ESCOPO ORIGINAL APROVADO');
      const nextNotes = hasSnapshot
        ? accessNotes
          ? `${existingNotes}\nInstruções de acesso atualizadas: ${accessNotes}`.trim()
          : existingNotes
        : [approvedSnapshot, existingNotes].filter(Boolean).join('\n\n');

      const updatePayload: any = {
        scheduled_for: scheduledFor,
        technician_id: technicianId,
        technician_notes: nextNotes,
        updated_at: nowIso,
      };
      if (finalAddress) updatePayload.customer_address = finalAddress;
      if (!existingWo.share_token) {
        updatePayload.share_token = crypto.randomBytes(16).toString('hex');
      }

      const { data: updWo, error: updErr } = await admin
        .from('work_orders')
        .update(updatePayload)
        .eq('id', existingWo.id)
        .eq('tenant_id', ctx.tenantId)
        .select('*')
        .single();

      if (updErr || !updWo) {
        return NextResponse.json({ error: updErr?.message || 'Erro ao atualizar agendamento da OS.' }, { status: 500 });
      }
      workOrder = updWo;
    }

    // Lançamento financeiro idempotente (nunca duplica para a mesma proposta/OS)
    let financialCreated = false;
    const totalVal = Number(quote.total) || 0;
    if (createFinancialEntry && totalVal > 0) {
      const refTag = `[PROPOSTA:${quote.quote_number}]`;
      const { data: existingFin } = await admin
        .from('financial_entries')
        .select('id')
        .eq('tenant_id', ctx.tenantId)
        .ilike('description', `%${quote.quote_number}%`)
        .limit(1)
        .maybeSingle();

      if (!existingFin) {
        const { data: newFin, error: finErr } = await admin
          .from('financial_entries')
          .insert({
            tenant_id: ctx.tenantId,
            customer_id: customerId,
            entry_type: 'receita',
            category: 'Serviços',
            counterparty: quote.customer_name,
            description: `${quote.customer_name} — ${quote.service_type || 'Serviço'} ${refTag}`,
            amount: totalVal,
            status: 'pendente',
            due_date: date,
            payment_method: 'PIX',
            source_type: 'manual',
            reference_month: date.slice(0, 7),
          })
          .select('id')
          .single();
        if (!finErr && newFin) {
          const { data: allFins } = await admin
            .from('financial_entries')
            .select('id')
            .eq('tenant_id', ctx.tenantId)
            .ilike('description', `%${quote.quote_number}%`)
            .order('created_at', { ascending: true })
            .order('id', { ascending: true });
          if (allFins && allFins.length > 1 && allFins[0].id !== newFin.id) {
            await admin.from('financial_entries').delete().eq('id', newFin.id);
          } else {
            financialCreated = true;
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      created,
      financialCreated,
      workOrder,
      campoUrl: workOrder.share_token ? `/campo?token=${workOrder.share_token}` : null,
      agendaUrl: `/agenda?os=${encodeURIComponent(workOrder.order_number)}`,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao agendar visita.' }, { status: 500 });
  }
}
