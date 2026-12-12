import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminOrCommercial } from '@/lib/security';
import { getOrganizationSettings } from '@/lib/organization';
import {
  CrmFollowupData,
  extractFollowup,
  mergeFollowupIntoNotes,
} from '@/lib/crm-followup';

export const dynamic = 'force-dynamic';

export async function GET() {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminOrCommercial(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  const admin = createAdminSupabase();
  const [{ data: quotes }, { data: memberships }] = await Promise.all([
    admin
      .from('quotes')
      .select('id, quote_number, customer_id, customer_name, customer_phone, customer_city, service_type, status, total, notes, created_at')
      .eq('tenant_id', ctx.tenantId)
      .order('created_at', { ascending: false })
      .limit(150),
    admin
      .from('tenant_memberships')
      .select('user_id, role')
      .eq('tenant_id', ctx.tenantId)
      .eq('status', 'active'),
  ]);

  const userIds = (memberships || []).map((m: any) => m.user_id).filter(Boolean);
  const { data: profiles } = userIds.length
    ? await admin.from('profiles').select('id, full_name').in('id', userIds)
    : { data: [] };
  const nameMap = new Map<string, string>((profiles || []).map((p: any) => [p.id, p.full_name || 'Equipe']));
  const team = (memberships || []).map((m: any) => ({
    id: m.user_id,
    full_name: nameMap.get(m.user_id) || 'Equipe',
    role: m.role,
  }));

  const items = (quotes || [])
    .map((q: any) => {
      const followup = extractFollowup(q.notes);
      if (!followup) return null;
      return {
        id: q.id,
        quote_number: q.quote_number,
        customer_id: q.customer_id,
        customer_name: q.customer_name,
        customer_phone: q.customer_phone,
        service_type: q.service_type,
        quote_status: q.status,
        total: q.total,
        created_at: q.created_at,
        followup,
      };
    })
    .filter(Boolean) as any[];

  const pending = items
    .filter((i) => i.followup.status === 'aguardando_retorno')
    .sort((a, b) => {
      const ta = a.followup.next_return_at ? Date.parse(a.followup.next_return_at) : Number.MAX_SAFE_INTEGER;
      const tb = b.followup.next_return_at ? Date.parse(b.followup.next_return_at) : Number.MAX_SAFE_INTEGER;
      return ta - tb;
    });

  return NextResponse.json({
    pending,
    completedCount: items.length - pending.length,
    team,
    currentUserId: ctx.user.id,
    currentUserName: ctx.profile.full_name,
  });
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminOrCommercial(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const customerName = String(body.customerName || '').trim();
    const customerPhone = String(body.customerPhone || '').trim();
    const guardianName = String(body.guardianName || '').trim() || null;
    const preferredSchedule = String(body.preferredSchedule || '').trim() || null;
    const agreedNote = String(body.agreedNote || '').trim();
    const nextReturnAt = String(body.nextReturnAt || '').trim() || null;
    const ownerId = String(body.ownerId || ctx.user.id).trim();
    const ownerName = String(body.ownerName || ctx.profile.full_name || 'Equipe').trim();

    if (customerName.length < 2) {
      return NextResponse.json({ error: 'Informe o nome.' }, { status: 400 });
    }
    if (!agreedNote) {
      return NextResponse.json({ error: 'Registre o que foi combinado.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const org = await getOrganizationSettings(ctx.tenantId);
    const cleanPhone = customerPhone.replace(/\D/g, '');

    // Vincula cliente/família existente pelo telefone NO TENANT sem duplicar nem sobrescrever nome!
    let customerId: string | null = null;
    if (cleanPhone.length >= 10) {
      const { data: existing } = await admin
        .from('customers')
        .select('id')
        .eq('tenant_id', ctx.tenantId)
        .eq('phone', cleanPhone)
        .limit(1)
        .maybeSingle();
      if (existing?.id) {
        customerId = existing.id;
      }
    }

    const nowIso = new Date().toISOString();
    const followup: CrmFollowupData = {
      status: 'aguardando_retorno',
      owner_id: ownerId,
      owner_name: ownerName,
      next_return_at: nextReturnAt,
      agreed_note: agreedNote,
      preferred_schedule: preferredSchedule,
      guardian_name: guardianName,
      whatsapp_opened_at: null,
      history: [
        {
          at: nowIso,
          by_id: ctx.user.id,
          by_name: ctx.profile.full_name || 'Equipe',
          action: 'criado',
          note: agreedNote,
          next_return_at: nextReturnAt,
          owner_name: ownerName,
        },
      ],
    };

    const prefix = org.segment === 'educacao' ? 'VAGA' : org.segment === 'saude_estetica' ? 'CONS' : 'RET';
    const quoteNumber = `${prefix}-${Date.now().toString().slice(-6)}`;
    const serviceType =
      org.segment === 'educacao'
        ? 'Pedido de vaga'
        : org.segment === 'saude_estetica'
          ? 'Primeira consulta'
          : 'Retorno comercial';

    const { data: created, error } = await admin
      .from('quotes')
      .insert({
        tenant_id: ctx.tenantId,
        quote_number: quoteNumber,
        share_token: crypto.randomBytes(16).toString('hex'),
        customer_id: customerId,
        customer_name: customerName,
        customer_phone: cleanPhone || customerPhone || 'Não informado',
        customer_city: org.city || '',
        service_type: serviceType,
        status: 'Pendente',
        total: 0,
        total_pix: 0,
        operator_name: ctx.profile.full_name || 'Equipe',
        notes: mergeFollowupIntoNotes(null, followup),
      })
      .select('id, quote_number, customer_id, customer_name, customer_phone, service_type, status, total, notes, created_at')
      .single();

    if (error || !created) {
      return NextResponse.json({ error: error?.message || 'Erro ao registrar retorno.' }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      item: {
        ...created,
        quote_status: created.status,
        followup,
      },
    }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao criar retorno.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminOrCommercial(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const quoteId = String(body.quoteId || '').trim();
    const action = String(body.action || '').trim();
    const note = String(body.note || '').trim();
    const nextReturnAt = body.nextReturnAt !== undefined ? String(body.nextReturnAt || '').trim() || null : undefined;
    const targetOwnerId = String(body.ownerId || '').trim();
    const targetOwnerName = String(body.ownerName || '').trim();

    if (!quoteId || !['assume', 'reschedule', 'transfer', 'complete', 'convert', 'whatsapp_opened'].includes(action)) {
      return NextResponse.json({ error: 'quoteId e ação válida são obrigatórios.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const { data: quote, error: qErr } = await admin
      .from('quotes')
      .select('id, notes, status')
      .eq('id', quoteId)
      .eq('tenant_id', ctx.tenantId)
      .maybeSingle();

    if (qErr || !quote) {
      return NextResponse.json({ error: 'Registro não encontrado.' }, { status: 404 });
    }

    const current = extractFollowup(quote.notes) || {
      status: 'aguardando_retorno' as const,
      owner_id: null,
      owner_name: null,
      next_return_at: null,
      agreed_note: '',
      history: [],
    };

    const nowIso = new Date().toISOString();
    const actorName = ctx.profile.full_name || 'Equipe';
    const updated: CrmFollowupData = {
      ...current,
      history: [...current.history],
    };

    if (action === 'assume') {
      updated.owner_id = ctx.user.id;
      updated.owner_name = actorName;
      updated.history.push({
        at: nowIso,
        by_id: ctx.user.id,
        by_name: actorName,
        action: 'assumido',
        note: note || `Assumiu o retorno (combinado anterior preservado).`,
        owner_name: actorName,
      });
    } else if (action === 'reschedule') {
      if (nextReturnAt !== undefined) updated.next_return_at = nextReturnAt;
      if (note) {
        updated.agreed_note = current.agreed_note ? `${current.agreed_note}\n• ${note}` : note;
      }
      updated.history.push({
        at: nowIso,
        by_id: ctx.user.id,
        by_name: actorName,
        action: 'remarcado',
        note: note || 'Data de retorno remarcada.',
        next_return_at: updated.next_return_at,
      });
    } else if (action === 'transfer') {
      if (!targetOwnerId) {
        return NextResponse.json({ error: 'Selecione o colega para transferir.' }, { status: 400 });
      }
      updated.owner_id = targetOwnerId;
      updated.owner_name = targetOwnerName || 'Colega';
      updated.history.push({
        at: nowIso,
        by_id: ctx.user.id,
        by_name: actorName,
        action: 'transferido',
        note: note || `Transferido para ${updated.owner_name}.`,
        owner_name: updated.owner_name,
      });
    } else if (action === 'whatsapp_opened') {
      // Abrir WhatsApp NÃO conclui a tarefa!
      updated.whatsapp_opened_at = nowIso;
      updated.history.push({
        at: nowIso,
        by_id: ctx.user.id,
        by_name: actorName,
        action: 'whatsapp_aberto',
        note: 'WhatsApp aberto (tarefa segue pendente até conclusão explícita).',
      });
    } else if (action === 'complete') {
      updated.status = 'encerrado';
      updated.history.push({
        at: nowIso,
        by_id: ctx.user.id,
        by_name: actorName,
        action: 'concluido',
        note: note || 'Retorno concluído.',
      });
    } else if (action === 'convert') {
      updated.status = 'convertido';
      updated.history.push({
        at: nowIso,
        by_id: ctx.user.id,
        by_name: actorName,
        action: 'convertido',
        note: note || 'Convertido em agendamento/operação.',
      });
    }

    const nextNotes = mergeFollowupIntoNotes(quote.notes, updated);
    const { error: updErr } = await admin
      .from('quotes')
      .update({ notes: nextNotes, updated_at: nowIso })
      .eq('id', quote.id)
      .eq('tenant_id', ctx.tenantId);

    if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });

    return NextResponse.json({ success: true, followup: updated });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao atualizar retorno.' }, { status: 500 });
  }
}
