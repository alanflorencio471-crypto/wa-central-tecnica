import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminOrCommercial } from '@/lib/security';
import { getAgendaConfig } from '@/lib/agenda-config-server';
import {
  AgendaAvailabilityConfig,
  capacityForDatePeriod,
  fromScheduledIso,
  periodFromTime,
  toScheduledIso,
} from '@/lib/agenda';
import { getOrganizationSettings } from '@/lib/organization';

export const dynamic = 'force-dynamic';

function isoMs(val?: string | null): number | null {
  if (!val) return null;
  const ms = Date.parse(val);
  return Number.isNaN(ms) ? null : ms;
}

function checkSlotAvailability(
  cfg: AgendaAvailabilityConfig,
  date: string,
  period: string,
  exactTime: string | undefined,
  existingOnSlot: Array<{ id: string; customer_name: string; technician_id?: string | null }>,
  professionalId: string | null,
  isExactTimeSegment: boolean
): { ok: boolean; reason?: string } {
  const override = cfg.dateOverrides?.[date];
  if (override?.closed) {
    return { ok: false, reason: `O dia ${date} está fechado na disponibilidade.` };
  }
  if (exactTime && override?.blockedTimes?.includes(exactTime)) {
    return { ok: false, reason: `O horário ${exactTime} de ${date} está bloqueado na disponibilidade.` };
  }

  if (isExactTimeSegment && exactTime) {
    const conflict = professionalId
      ? existingOnSlot.find((w) => !w.technician_id || w.technician_id === professionalId)
      : existingOnSlot[0];
    if (conflict) {
      return {
        ok: false,
        reason: `Conflito em ${date} às ${exactTime}: já reservado para ${conflict.customer_name}.`,
      };
    }
    return { ok: true };
  }

  const cap = capacityForDatePeriod(date, period as any, cfg);
  if (cap <= 0) {
    return { ok: false, reason: `Período ${period} sem vagas configuradas em ${date}.` };
  }
  if (existingOnSlot.length >= cap) {
    return {
      ok: false,
      reason: `Capacidade esgotada em ${date} (${period}: ${existingOnSlot.length}/${cap}).`,
    };
  }
  if (professionalId && existingOnSlot.some((w) => w.technician_id === professionalId)) {
    return {
      ok: false,
      reason: `Profissional já possui atendimento em ${date} (${period}).`,
    };
  }
  return { ok: true };
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminOrCommercial(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão para agendar atendimentos.' }, { status: 403 });
  }

  const admin = createAdminSupabase();
  let createdCustomerId: string | null = null;
  const insertedWoIds: string[] = [];

  try {
    const body = await req.json();
    const datesInput: string[] = Array.isArray(body.dates)
      ? body.dates.map((d: any) => String(d || '').trim()).filter(Boolean)
      : body.date
      ? [String(body.date).trim()]
      : [];
    const exactTime = String(body.exactTime || '').trim() || undefined;
    const period = String(body.period || '').trim() || (exactTime ? periodFromTime(exactTime) : 'manha');
    const subject = String(body.subject || '').trim() || 'Aula / Atendimento';
    const notes = String(body.notes || '').trim();
    const professionalId = body.professionalId ? String(body.professionalId).trim() : null;
    const professionalName = body.professionalName ? String(body.professionalName).trim() : null;
    const dryRun = body.dryRun === true;

    if (datesInput.length === 0 || datesInput.some((d) => !/^\d{4}-\d{2}-\d{2}$/.test(d))) {
      return NextResponse.json({ error: 'Informe datas válidas (YYYY-MM-DD).' }, { status: 400 });
    }
    if (exactTime && !/^\d{2}:\d{2}$/.test(exactTime)) {
      return NextResponse.json({ error: 'Horário inválido (use HH:MM).' }, { status: 400 });
    }

    const [agendaConfig, org] = await Promise.all([
      getAgendaConfig(admin, ctx.tenantId),
      getOrganizationSettings(ctx.tenantId),
    ]);
    const isExactTimeSegment =
      org.segment === 'educacao' || org.segment === 'saude_estetica' || Boolean(exactTime);

    const uniqueDates = Array.from(new Set(datesInput));
    const scheduledPairs = uniqueDates.map((d) => ({
      date: d,
      scheduledFor: toScheduledIso(d, period as any, exactTime),
    }));

    // Busca agendamentos ativos nas datas solicitadas
    const { data: existingOrders } = await admin
      .from('work_orders')
      .select('id, customer_name, technician_id, scheduled_for')
      .eq('tenant_id', ctx.tenantId)
      .in(
        'scheduled_for',
        scheduledPairs.map((p) => p.scheduledFor)
      )
      .neq('status', 'cancelada');

    const conflicts: Array<{ date: string; reason: string }> = [];
    for (const pair of scheduledPairs) {
      const targetMs = isoMs(pair.scheduledFor);
      const onSlot = (existingOrders || []).filter((w: any) => isoMs(w.scheduled_for) === targetMs);
      const check = checkSlotAvailability(
        agendaConfig,
        pair.date,
        period,
        exactTime,
        onSlot,
        professionalId,
        isExactTimeSegment
      );
      if (!check.ok && check.reason) {
        conflicts.push({ date: pair.date, reason: check.reason });
      }
    }

    if (dryRun) {
      return NextResponse.json({ ok: conflicts.length === 0, conflicts });
    }

    if (conflicts.length > 0) {
      return NextResponse.json(
        {
          error: conflicts[0].reason,
          conflicts,
        },
        { status: 409 }
      );
    }

    let customerId = body.customerId ? String(body.customerId).trim() : '';
    let customerName = '';
    let customerPhone = '';
    let customerCity = '';
    let customerAddress = '';

    if (customerId) {
      const { data: existingCust, error: cErr } = await admin
        .from('customers')
        .select('id, name, phone, city, address')
        .eq('id', customerId)
        .eq('tenant_id', ctx.tenantId)
        .single();

      if (cErr || !existingCust) {
        return NextResponse.json({ error: 'Cadastro não encontrado nesta empresa.' }, { status: 404 });
      }
      customerName = existingCust.name;
      customerPhone = existingCust.phone || '';
      customerCity = existingCust.city || '';
      customerAddress = existingCust.address || '';
    } else if (body.newCustomer && typeof body.newCustomer === 'object') {
      const ncName = String(body.newCustomer.name || '').trim();
      const ncGuardian = String(body.newCustomer.guardianName || body.newCustomer.guardian || '').trim();
      const ncPhone = String(body.newCustomer.phone || '').trim();
      const ncCpf = String(body.newCustomer.cpf_cnpj || '').trim();

      if (!ncName) {
        return NextResponse.json({ error: 'Informe o nome do aluno ou paciente.' }, { status: 400 });
      }

      const custNotes = ncGuardian ? `Responsável: ${ncGuardian}` : null;
      const { data: createdCust, error: createErr } = await admin
        .from('customers')
        .insert({
          tenant_id: ctx.tenantId,
          name: ncName,
          phone: ncPhone || '',
          cpf_cnpj: ncCpf || null,
          notes: custNotes,
          metadata: ncGuardian ? { guardian_name: ncGuardian } : {},
        })
        .select('id, name, phone, city, address, metadata')
        .single();

      if (createErr || !createdCust) {
        return NextResponse.json(
          { error: createErr?.message || 'Erro ao cadastrar aluno/paciente.' },
          { status: 500 }
        );
      }
      createdCustomerId = createdCust.id;
      customerId = createdCust.id;
      customerName = createdCust.name;
      customerPhone = createdCust.phone || '';
      customerCity = createdCust.city || '';
      customerAddress = createdCust.address || '';
    } else {
      return NextResponse.json({ error: 'Selecione um cadastro ou informe os dados do novo aluno.' }, { status: 400 });
    }

    if (body.simulateFailureAfterCustomer === true) {
      throw new Error('Falha simulada após criação do cadastro para teste de atomicidade.');
    }

    const baseStamp = Date.now().toString().slice(-5);
    const rowsToInsert = scheduledPairs.map((pair, idx) => ({
      tenant_id: ctx.tenantId,
      order_number: scheduledPairs.length > 1 ? `AG-${baseStamp}-${idx + 1}` : `AG-${baseStamp}`,
      customer_name: customerName,
      customer_phone: customerPhone || '',
      customer_city: customerCity || null,
      customer_address: customerAddress || null,
      equipment_brand: subject,
      ...(professionalId ? { technician_id: professionalId } : {}),
      ...(professionalName ? { technician_name: professionalName } : {}),
      scheduled_for: pair.scheduledFor,
      status: 'pendente',
      share_token: crypto.randomBytes(16).toString('hex'),
      technician_notes: notes || null,
    }));

    const { data: insertedRows, error: woErr } = await admin
      .from('work_orders')
      .insert(rowsToInsert)
      .select('*');

    if (woErr || !insertedRows || insertedRows.length === 0) {
      throw new Error(woErr?.message || 'Erro ao salvar agendamento.');
    }
    insertedWoIds.push(...insertedRows.map((r: any) => r.id));

    // Verificação pós-inserção contra corrida (concorrência simultânea)
    for (const pair of scheduledPairs) {
      const { data: afterRows } = await admin
        .from('work_orders')
        .select('id, created_at, technician_id')
        .eq('tenant_id', ctx.tenantId)
        .eq('scheduled_for', pair.scheduledFor)
        .neq('status', 'cancelada')
        .order('created_at', { ascending: true })
        .order('id', { ascending: true });

      const cap = isExactTimeSegment ? 1 : capacityForDatePeriod(pair.date, period as any, agendaConfig);
      const relevant =
        isExactTimeSegment && professionalId
          ? (afterRows || []).filter((r: any) => !r.technician_id || r.technician_id === professionalId)
          : afterRows || [];

      if (relevant.length > cap) {
        const allowedIds = new Set(relevant.slice(0, cap).map((r: any) => r.id));
        const mineOverflowed = insertedWoIds.some((id) => !allowedIds.has(id) && relevant.some((r: any) => r.id === id));
        if (mineOverflowed) {
          await admin.from('work_orders').delete().in('id', insertedWoIds);
          if (createdCustomerId) {
            await admin.from('customers').delete().eq('id', createdCustomerId);
          }
          return NextResponse.json(
            { error: `Vaga em ${pair.date} já foi preenchida simultaneamente por outro usuário.` },
            { status: 409 }
          );
        }
      }
    }

    return NextResponse.json({
      success: true,
      workOrder: insertedRows[0],
      workOrders: insertedRows,
      customerId,
    });
  } catch (e: any) {
    // Rollback atômico em caso de erro após criar cliente ou OS parcial
    if (insertedWoIds.length > 0) {
      await admin.from('work_orders').delete().in('id', insertedWoIds);
    }
    if (createdCustomerId) {
      await admin.from('customers').delete().eq('id', createdCustomerId);
    }
    return NextResponse.json({ error: e?.message || 'Erro ao agendar.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminOrCommercial(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão para remarcar.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const workOrderId = String(body.workOrderId || '').trim();
    const date = String(body.date || '').trim();
    const exactTime = String(body.exactTime || '').trim() || undefined;
    const period = String(body.period || '').trim() || (exactTime ? periodFromTime(exactTime) : 'manha');

    if (!workOrderId || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return NextResponse.json({ error: 'workOrderId e data válida são obrigatórios.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const [{ data: current }, agendaConfig, org] = await Promise.all([
      admin
        .from('work_orders')
        .select('id, technician_id, scheduled_for')
        .eq('id', workOrderId)
        .eq('tenant_id', ctx.tenantId)
        .single(),
      getAgendaConfig(admin, ctx.tenantId),
      getOrganizationSettings(ctx.tenantId),
    ]);

    if (!current) {
      return NextResponse.json({ error: 'Agendamento não encontrado.' }, { status: 404 });
    }

    const isExactTimeSegment =
      org.segment === 'educacao' || org.segment === 'saude_estetica' || Boolean(exactTime);
    const scheduledFor = toScheduledIso(date, period as any, exactTime);

    const { data: onSlot } = await admin
      .from('work_orders')
      .select('id, customer_name, technician_id')
      .eq('tenant_id', ctx.tenantId)
      .eq('scheduled_for', scheduledFor)
      .neq('id', workOrderId)
      .neq('status', 'cancelada');

    const check = checkSlotAvailability(
      agendaConfig,
      date,
      period,
      exactTime,
      onSlot || [],
      current.technician_id || null,
      isExactTimeSegment
    );
    if (!check.ok) {
      return NextResponse.json({ error: check.reason }, { status: 409 });
    }

    const { data: updated, error } = await admin
      .from('work_orders')
      .update({ scheduled_for: scheduledFor, updated_at: new Date().toISOString() })
      .eq('id', workOrderId)
      .eq('tenant_id', ctx.tenantId)
      .select('*')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, workOrder: updated });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao remarcar.' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminOrCommercial(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão para cancelar.' }, { status: 403 });
  }

  const workOrderId = req.nextUrl.searchParams.get('workOrderId');
  if (!workOrderId) return NextResponse.json({ error: 'workOrderId obrigatório.' }, { status: 400 });

  const admin = createAdminSupabase();
  const { data: updated, error } = await admin
    .from('work_orders')
    .update({ status: 'cancelada', updated_at: new Date().toISOString() })
    .eq('id', workOrderId)
    .eq('tenant_id', ctx.tenantId)
    .select('id, status')
    .single();

  if (error || !updated) {
    return NextResponse.json({ error: error?.message || 'Agendamento não encontrado.' }, { status: 404 });
  }
  return NextResponse.json({ success: true, workOrder: updated });
}

export async function PUT(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminOrCommercial(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão para registrar presença.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const workOrderId = String(body.workOrderId || '').trim();
    const summary = String(body.summary || '').trim();
    if (!workOrderId) {
      return NextResponse.json({ error: 'workOrderId é obrigatório.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const [{ data: wo, error: woErr }, org] = await Promise.all([
      admin
        .from('work_orders')
        .select('*')
        .eq('id', workOrderId)
        .eq('tenant_id', ctx.tenantId)
        .single(),
      getOrganizationSettings(ctx.tenantId),
    ]);

    if (woErr || !wo) {
      return NextResponse.json({ error: 'Agendamento não encontrado.' }, { status: 404 });
    }
    if (wo.status === 'concluida') {
      return NextResponse.json({ success: true, alreadyCompleted: true, workOrder: wo });
    }

    const nowIso = new Date().toISOString();
    const { data: updatedWo, error: updErr } = await admin
      .from('work_orders')
      .update({ status: 'concluida', completed_at: nowIso, updated_at: nowIso })
      .eq('id', workOrderId)
      .eq('tenant_id', ctx.tenantId)
      .select('*')
      .single();

    if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });

    // Localiza o aluno/paciente pelo nome no tenant para registrar evolução e abater 1 unidade do pacote
    let updatedPackage: any = null;
    const { data: cust } = await admin
      .from('customers')
      .select('id, name, metadata')
      .eq('tenant_id', ctx.tenantId)
      .eq('name', wo.customer_name)
      .limit(1)
      .maybeSingle();

    if (cust) {
      const slot = fromScheduledIso(wo.scheduled_for);
      const isHealth = org.segment === 'saude_estetica';
      await admin.from('customer_records').insert({
        tenant_id: ctx.tenantId,
        customer_id: cust.id,
        record_date: slot?.date || nowIso.slice(0, 10),
        record_type: isHealth ? 'sessao' : 'aula',
        title: wo.equipment_brand || (isHealth ? 'Sessão realizada' : 'Aula realizada'),
        summary: summary || 'Presença confirmada e registrada pela agenda.',
        status_tag: 'evolucao',
        visible_to_client: !isHealth,
      });

      const pkg = cust.metadata?.active_package;
      if (pkg && typeof pkg.total_sessions === 'number') {
        const nextUsed = Math.min(pkg.total_sessions, (Number(pkg.used_sessions) || 0) + 1);
        updatedPackage = { ...pkg, used_sessions: nextUsed };
        await admin
          .from('customers')
          .update({
            metadata: { ...cust.metadata, active_package: updatedPackage },
            updated_at: nowIso,
          })
          .eq('id', cust.id)
          .eq('tenant_id', ctx.tenantId);
      }
    }

    return NextResponse.json({
      success: true,
      workOrder: updatedWo,
      activePackage: updatedPackage,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao registrar aula.' }, { status: 500 });
  }
}
