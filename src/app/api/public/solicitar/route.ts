import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { createAdminSupabase } from '@/lib/supabase/server';
import { getOrganizationSettings } from '@/lib/organization';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const tenantSlug =
      typeof body?.tenantSlug === 'string' && body.tenantSlug.trim()
        ? body.tenantSlug.trim().toLowerCase()
        : 'wa-climatizacao';

    const customerName = typeof body?.nome === 'string' ? body.nome.trim() : '';
    const customerPhone = typeof body?.telefone === 'string' ? body.telefone.trim() : '';
    const customerCity = typeof body?.cidade === 'string' ? body.cidade.trim() : '';
    const serviceType = typeof body?.servico === 'string' ? body.servico.trim() : 'manutencao';
    const equipmentBrand = typeof body?.marca === 'string' ? body.marca.trim() : '';
    const equipmentBtus = typeof body?.btus === 'string' ? body.btus.trim() : '';
    const quantity = Math.max(1, Math.min(99, Number(body?.quantidade) || 1));
    const details = typeof body?.detalhes === 'string' ? body.detalhes.trim() : '';
    const localType = typeof body?.tipoLocal === 'string' ? body.tipoLocal.trim() : 'Residencial';

    if (customerName.length < 2) {
      return NextResponse.json(
        { error: 'Informe seu nome ou o nome da empresa.' },
        { status: 400 }
      );
    }
    const cleanPhone = customerPhone.replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      return NextResponse.json(
        { error: 'Informe um WhatsApp válido com DDD.' },
        { status: 400 }
      );
    }

    const admin = createAdminSupabase();

    // 1. Resolve o tenant de forma segura pelo slug (somente tenants ativos/trial)
    const { data: tenantRow } = await admin
      .from('tenants')
      .select('id, slug, company_name, whatsapp, city, status')
      .eq('slug', tenantSlug)
      .in('status', ['trialing', 'active', 'past_due'])
      .maybeSingle();

    if (!tenantRow?.id) {
      return NextResponse.json(
        { error: 'Empresa não encontrada ou temporariamente indisponível.' },
        { status: 404 }
      );
    }

    const org = await getOrganizationSettings(tenantRow.id);

    // 2. Gera número de protocolo único para o pedido web
    const rand = String(Math.floor(100000 + Math.random() * 900000));
    const quoteNumber = `WEB-${rand}`;
    const shareToken = crypto.randomBytes(16).toString('hex');

    const tracking =
      body?.tracking && typeof body.tracking === 'object' ? body.tracking : undefined;

    const notesPayload = {
      fonte: tracking?.gclid
        ? 'google_ads'
        : tracking?.fbclid
        ? 'meta_ads'
        : tracking?.utm_source || 'link_publico_solicitar',
      tipoLocal: localType,
      tracking,
      cliente: {
        nome: customerName,
        telefone: customerPhone,
        cidade: customerCity || org.city || '',
      },
      obs_comercial: details || undefined,
    };

    const { data: created, error } = await admin
      .from('quotes')
      .insert({
        tenant_id: tenantRow.id,
        quote_number: quoteNumber,
        share_token: shareToken,
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_city: customerCity || org.city || '',
        service_type: serviceType,
        equipment_brand: equipmentBrand || null,
        equipment_btus: equipmentBtus || null,
        quantity,
        items: [
          {
            desc: `${serviceType}${equipmentBrand ? ` · ${equipmentBrand}` : ''}${equipmentBtus ? ` (${equipmentBtus} BTUs)` : ''}`,
            qtd: quantity,
            unit_price: 0,
            total: 0,
          },
        ],
        subtotal: 0,
        total: 0,
        total_pix: 0,
        pix_discount_pct: 5,
        status: 'Pendente',
        operator_name: 'Link Público (Bio / WhatsApp)',
        notes: JSON.stringify(notesPayload),
      })
      .select('id, quote_number, share_token')
      .single();

    if (error) {
      return NextResponse.json(
        { error: 'Não foi possível registrar seu pedido. Tente novamente.' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        quoteNumber: created.quote_number,
        companyName: org.company_name,
        companyWhatsapp: (org.whatsapp || org.phone || '').replace(/\D/g, ''),
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: 'Erro ao enviar solicitação. Tente novamente.' },
      { status: 500 }
    );
  }
}
