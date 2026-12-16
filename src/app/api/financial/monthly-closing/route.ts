import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { isAdminRole } from '@/lib/security';
import { getOrganizationSettings } from '@/lib/organization';

export const dynamic = 'force-dynamic';

function pad2(n: number) {
  return String(n).padStart(2, '0');
}

/**
 * Calcula o N-ésimo dia útil (5º ou 10º dia útil) do mês SEGUINTE ao mês de referência (YYYY-MM).
 */
function nthBusinessDayOfNextMonth(monthStr: string, nth: number): string {
  const [y, m] = monthStr.split('-').map(Number);
  const nextYear = m === 12 ? y + 1 : y;
  const nextMonth = m === 12 ? 1 : m + 1;
  let businessCount = 0;
  let day = 1;
  while (day <= 28) {
    const d = new Date(Date.UTC(nextYear, nextMonth - 1, day, 12));
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) {
      businessCount++;
      if (businessCount === nth) {
        return `${nextYear}-${pad2(nextMonth)}-${pad2(day)}`;
      }
    }
    day++;
  }
  return `${nextYear}-${pad2(nextMonth)}-10`;
}

function extractProofUrl(notes?: string | null): string | null {
  const m = String(notes || '').match(/\[COMPROVANTE:(https?:\/\/[^\]]+)\]/);
  return m ? m[1] : null;
}

function extractCustomerTag(notes?: string | null): string | null {
  const m = String(notes || '').match(/\[ALUNO_ID:([a-f0-9-]+)\]/i);
  return m ? m[1] : null;
}

export async function GET(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminRole(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  const now = new Date();
  const month =
    req.nextUrl.searchParams.get('month')?.trim() ||
    `${now.getFullYear()}-${pad2(now.getMonth() + 1)}`;
  const [year, mNum] = month.split('-').map(Number);
  const daysInMonth = new Date(Date.UTC(year, mNum, 0, 12)).getUTCDate();
  const startDate = `${month}-01`;
  const endDate = `${month}-${pad2(daysInMonth)}`;

  const admin = createAdminSupabase();
  const [org, { data: customers }, { data: workOrders }, { data: records }, { data: entries }] =
    await Promise.all([
      getOrganizationSettings(ctx.tenantId),
      admin
        .from('customers')
        .select('id, name, phone, cpf_cnpj, email, share_token, metadata')
        .eq('tenant_id', ctx.tenantId)
        .order('name', { ascending: true }),
      admin
        .from('work_orders')
        .select('id, customer_name, customer_phone, status, scheduled_for, total_service')
        .eq('tenant_id', ctx.tenantId)
        .neq('status', 'cancelada')
        .gte('scheduled_for', `${startDate}T00:00:00-03:00`)
        .lte('scheduled_for', `${endDate}T23:59:59-03:00`),
      admin
        .from('customer_records')
        .select('id, customer_id, record_date, record_type, title, visible_to_client')
        .eq('tenant_id', ctx.tenantId)
        .gte('record_date', startDate)
        .lte('record_date', endDate)
        .order('record_date', { ascending: true }),
      admin
        .from('financial_entries')
        .select('*')
        .eq('tenant_id', ctx.tenantId)
        .eq('entry_type', 'receita'),
    ]);

  const monthEntries = (entries || []).filter((e: any) => {
    const ref = e.reference_month || String(e.due_date || '').slice(0, 7);
    return ref === month || String(e.notes || '').includes(`[FECHAMENTO:${month}]`);
  });

  const rows = (customers || []).map((c: any) => {
    const meta = c.metadata || {};
    const lowerName = String(c.name || '').trim().toLowerCase();
    const cleanPhone = String(c.phone || '').replace(/\D/g, '');

    const custWOs = (workOrders || []).filter((w: any) => {
      const wName = String(w.customer_name || '').trim().toLowerCase();
      const wPhone = String(w.customer_phone || '').replace(/\D/g, '');
      return (lowerName && wName === lowerName) || (cleanPhone && wPhone === cleanPhone);
    });

    const custRecs = (records || []).filter((r: any) => r.customer_id === c.id);

    const completedDatesSet = new Set<string>();
    const scheduledDatesSet = new Set<string>();

    for (const w of custWOs) {
      const d = String(w.scheduled_for || '').slice(0, 10);
      if (!d) continue;
      if (w.status === 'concluida') completedDatesSet.add(d);
      else scheduledDatesSet.add(d);
    }
    for (const r of custRecs) {
      if (r.record_date) completedDatesSet.add(String(r.record_date).slice(0, 10));
    }

    const completedDates = Array.from(completedDatesSet).sort();
    const scheduledDates = Array.from(scheduledDatesSet)
      .filter((d) => !completedDatesSet.has(d))
      .sort();

    const dueBusinessDay: 5 | 10 = meta.due_business_day === 10 ? 10 : 5;
    const computedDueDate = nthBusinessDayOfNextMonth(month, dueBusinessDay);
    const lessonPrice =
      typeof meta.lesson_price === 'number' && meta.lesson_price > 0 ? meta.lesson_price : 80;

    const existingEntry =
      monthEntries.find((e: any) => extractCustomerTag(e.notes) === c.id) ||
      monthEntries.find(
        (e: any) =>
          String(e.counterparty || '').toLowerCase() === lowerName ||
          String(e.description || '').toLowerCase().includes(lowerName)
      ) ||
      null;

    return {
      customerId: c.id,
      name: c.name,
      guardianName: meta.guardian_name || '',
      phone: c.phone || '',
      shareToken: c.share_token || null,
      modality: meta.service_modality || (org.segment === 'saude_estetica' ? 'Psicoterapia' : 'Reforço Escolar'),
      billingMode: meta.billing_mode || 'fechamento_mensal',
      lessonPrice,
      dueBusinessDay,
      computedDueDate,
      completedDates,
      scheduledDates,
      pedagogicalHighlights: custRecs.map((r: any) => ({
        date: r.record_date,
        title: r.title,
        type: r.record_type,
      })),
      entry: existingEntry
        ? {
            ...existingEntry,
            proofUrl: extractProofUrl(existingEntry.notes),
          }
        : null,
    };
  });

  return NextResponse.json({
    month,
    company: {
      name: org.company_name,
      pixKey: org.pix_key || '',
      pixReceiver: org.pix_receiver || org.company_name || '',
      pixKeyType: org.pix_key_type || 'PIX',
    },
    rows,
  });
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });
  if (!isAdminRole(ctx.role)) {
    return NextResponse.json({ error: 'Sem permissão.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const admin = createAdminSupabase();
    const month = String(body.month || '').trim();
    const customerId = String(body.customerId || '').trim();
    if (!month || !customerId) {
      return NextResponse.json({ error: 'Informe mês e aluno.' }, { status: 400 });
    }

    const { data: cust } = await admin
      .from('customers')
      .select('id, name, cpf_cnpj, metadata')
      .eq('id', customerId)
      .eq('tenant_id', ctx.tenantId)
      .single();
    if (!cust) return NextResponse.json({ error: 'Aluno não encontrado.' }, { status: 404 });

    const meta = cust.metadata || {};
    const lessonCount = Math.max(0, Number(body.lessonCount) || 0);
    const lessonPrice = Math.max(0, Number(body.lessonPrice) || Number(meta.lesson_price) || 80);
    const totalAmount = Number((lessonCount * lessonPrice).toFixed(2));
    const dueDate =
      String(body.dueDate || '').trim() ||
      nthBusinessDayOfNextMonth(month, meta.due_business_day === 10 ? 10 : 5);
    const datesLabel = Array.isArray(body.dates) && body.dates.length > 0 ? ` (${body.dates.join(', ')})` : '';
    const modality = String(body.modality || meta.service_modality || 'Aulas');
    const description = `Fechamento ${month} — ${cust.name} · ${lessonCount} aula(s) de ${modality}${datesLabel}`;
    const counterparty = meta.guardian_name ? `${meta.guardian_name} (${cust.name})` : cust.name;

    // Atualiza valor padrão da aula no cadastro do aluno se mudou
    if (lessonPrice > 0 && lessonPrice !== meta.lesson_price) {
      await admin
        .from('customers')
        .update({ metadata: { ...meta, lesson_price: lessonPrice } })
        .eq('id', cust.id);
    }

    // Procura lançamento existente deste aluno neste mês
    const { data: existingList } = await admin
      .from('financial_entries')
      .select('*')
      .eq('tenant_id', ctx.tenantId)
      .eq('entry_type', 'receita')
      .ilike('notes', `%[ALUNO_ID:${cust.id}]%`);

    const existing = (existingList || []).find((e: any) =>
      String(e.notes || '').includes(`[FECHAMENTO:${month}]`)
    );

    const proofUrl = typeof body.proofUrl === 'string' && body.proofUrl.startsWith('http') ? body.proofUrl : null;
    const markPaid = body.action === 'confirm_payment';
    const todayStr = new Date().toISOString().slice(0, 10);

    const baseTags = `[ALUNO_ID:${cust.id}] [FECHAMENTO:${month}]`;
    const prevProof = extractProofUrl(existing?.notes);
    const finalProof = proofUrl || prevProof;
    const notes = `${baseTags}${finalProof ? ` [COMPROVANTE:${finalProof}]` : ''}`;

    let savedEntry: any;
    if (existing) {
      const { data: upd, error: uErr } = await admin
        .from('financial_entries')
        .update({
          category: modality,
          description,
          counterparty,
          amount: totalAmount > 0 ? totalAmount : existing.amount,
          due_date: dueDate,
          reference_month: month,
          payment_method: String(body.paymentMethod || existing.payment_method || 'PIX'),
          status: markPaid ? 'pago' : existing.status,
          paid_at: markPaid ? todayStr : existing.paid_at,
          notes,
        })
        .eq('id', existing.id)
        .select('*')
        .single();
      if (uErr) return NextResponse.json({ error: uErr.message }, { status: 500 });
      savedEntry = upd;
    } else {
      const { data: ins, error: iErr } = await admin
        .from('financial_entries')
        .insert({
          tenant_id: ctx.tenantId,
          entry_type: 'receita',
          category: modality,
          description,
          counterparty,
          amount: totalAmount,
          due_date: dueDate,
          reference_month: month,
          payment_method: String(body.paymentMethod || 'PIX'),
          status: markPaid ? 'pago' : 'pendente',
          paid_at: markPaid ? todayStr : null,
          notes,
        })
        .select('*')
        .single();
      if (iErr) return NextResponse.json({ error: iErr.message }, { status: 500 });
      savedEntry = ins;
    }

    return NextResponse.json({
      success: true,
      entry: {
        ...savedEntry,
        proofUrl: finalProof,
      },
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro no fechamento mensal.' }, { status: 500 });
  }
}
