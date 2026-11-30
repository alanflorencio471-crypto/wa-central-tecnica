import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_KEY) {
  console.error('❌ Variáveis de ambiente Supabase ausentes.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_KEY);

async function seedJornadaReal() {
  console.log('🚀 Criando dados reais da jornada do cliente no banco...');

  // 1. Obter Tenant W.A. Climatização
  let { data: org } = await supabase
    .from('organizations')
    .select('id, name')
    .ilike('name', '%W.A.%')
    .maybeSingle();

  const tenantId = org?.id || '631cc317-1b0e-4ab7-b222-cd61a51cce8c';
  console.log(`   Tenant identificado: ${tenantId}`);

  // 2. Obter perfil do Técnico Carlos Silva
  const { data: techProfile } = await supabase
    .from('profiles')
    .select('id, full_name')
    .ilike('full_name', '%Tecnico%')
    .maybeSingle();

  const technicianId = techProfile?.id || null;
  const technicianName = techProfile?.full_name || 'Carlos Silva (Van 02)';

  // 3. Criar ou Obter Cliente
  let { data: customer } = await supabase
    .from('customers')
    .select('id')
    .ilike('name', '%Dra. Camila%')
    .maybeSingle();

  if (!customer) {
    const { data: newCust, error: cErr } = await supabase
      .from('customers')
      .insert({
        name: 'Dra. Camila - Clínica Odonto Sorriso',
        phone: '(19) 99710-1131',
        email: 'camila@odontosorriso.com.br',
        document: '38.921.442/0001-80',
        address: 'Rua Joaquim Floriano, 450 - Itaim Bibi',
        city: 'São Paulo',
        state: 'SP',
        notes: 'Cliente vinda do formulário do site e WhatsApp.',
      })
      .select('id')
      .single();
    if (cErr) console.log('   (Erro ao criar cliente)', cErr.message);
    customer = newCust;
  }
  const customerId = customer?.id;
  console.log(`   Cliente: Dra. Camila (${customerId})`);

  // 4. Criar Orçamento Comercial (ORC-2026-042)
  const items = [
    {
      description: 'Instalação Split Daikin Inverter 12.000 BTUs (Mão de Obra Especializada)',
      quantity: 1,
      unit_price: 650.0,
      total: 650.0,
    },
    {
      description: 'Higienização Química Antibacteriana Fujitsu (Produto Homologado ANVISA)',
      quantity: 1,
      unit_price: 220.0,
      total: 220.0,
    },
    {
      description: 'Kit Instalação (3m Tubo Cobre 1/4 e 3/8, Suporte e Fluido R410A)',
      quantity: 1,
      unit_price: 180.0,
      total: 180.0,
    },
  ];

  let { data: quote } = await supabase
    .from('quotes')
    .select('id')
    .eq('quote_number', 'ORC-2026-042')
    .maybeSingle();

  if (!quote) {
    const { data: newQ, error: qErr } = await supabase
      .from('quotes')
      .insert({
        quote_number: 'ORC-2026-042',
        customer_id: customerId,
        customer_name: 'Dra. Camila - Clínica Odonto Sorriso',
        customer_phone: '(19) 99710-1131',
        customer_email: 'camila@odontosorriso.com.br',
        customer_city: 'São Paulo',
        customer_address: 'Rua Joaquim Floriano, 450 - Itaim Bibi',
        service_type: 'Instalação e Higienização',
        equipment_brand: 'Daikin',
        equipment_model: 'Inverter 12.000 BTUs',
        equipment_btus: '12000',
        quantity: 1,
        items: items,
        subtotal: 1050.0,
        discount: 52.5,
        total: 997.5,
        total_pix: 997.5,
        status: 'Aprovado',
        share_token: 'proposta-dra-camila-2026',
      })
      .select('id')
      .single();
    if (qErr) console.log('   (Erro ao criar quote)', qErr.message);
    quote = newQ;
  }
  const quoteId = quote?.id;
  console.log(`   Orçamento ORC-2026-042: ${quoteId}`);

  // 5. Criar Ordem de Serviço (OS-2026-089)
  let { data: wo } = await supabase
    .from('work_orders')
    .select('id')
    .eq('order_number', 'OS-2026-089')
    .maybeSingle();

  if (!wo) {
    const { data: newWo, error: woErr } = await supabase
      .from('work_orders')
      .insert({
        order_number: 'OS-2026-089',
        customer_id: customerId,
        quote_id: quoteId,
        customer_name: 'Dra. Camila - Clínica Odonto Sorriso',
        customer_phone: '(19) 99710-1131',
        customer_address: 'Rua Joaquim Floriano, 450 - Itaim Bibi',
        customer_city: 'São Paulo',
        technician_id: technicianId,
        technician_name: technicianName,
        service_type: 'Instalação Padrão Fabricante + Higienização',
        equipment_brand: 'Daikin',
        equipment_model: 'Inverter 12.000 BTUs',
        status: 'em_andamento',
        share_token: 'rastreio-dra-camila-2026',
        scheduled_for: new Date().toISOString(),
      })
      .select('id')
      .single();
    if (woErr) console.log('   (Erro ao criar OS)', woErr.message);
    wo = newWo;
  }
  const woId = wo?.id;
  console.log(`   Ordem de Serviço OS-2026-089: ${woId}`);

  // 6. Adicionar eventos de rastreio (deslocamento e check-in)
  if (woId) {
    await supabase.from('work_order_events').delete().eq('work_order_id', woId);
    await supabase.from('work_order_events').insert([
      {
        work_order_id: woId,
        event_type: 'displacement_started',
        notes: 'Técnico Carlos Silva iniciou deslocamento com a Van 02 rumo ao Itaim Bibi.',
        created_at: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
      },
      {
        work_order_id: woId,
        event_type: 'check_in',
        notes: 'Check-in confirmado no local via GPS (Lat: -23.5832, Long: -46.6781, Precisão: 8m).',
        created_at: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
      },
      {
        work_order_id: woId,
        event_type: 'execution_started',
        notes: 'Início do procedimento técnico: vácuo na linha (380 microns) e higienização química.',
        created_at: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
      },
    ]);
    console.log('   Eventos de GPS e Check-in registrados na OS.');
  }

  console.log('🎉 Dados reais prontos para a jornada completa!');
}

seedJornadaReal().catch(console.error);
