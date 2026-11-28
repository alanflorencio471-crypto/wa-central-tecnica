import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getAuthenticatedUserContext, createAdminSupabase } from '@/lib/supabase/server';
import { AppShell } from '@/components/layout/AppShell';
import { Upload, Users, AlertTriangle, AirVent, FileText, ShieldCheck } from 'lucide-react';

export default async function AdminPage({
  searchParams,
}: {
  searchParams: { msg?: string; err?: string };
}) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');
  if (ctx.role !== 'admin') redirect('/dashboard');

  const admin = createAdminSupabase();

  const [
    { data: manufacturers },
    { data: equipmentTypes },
    { data: documents },
    { data: profiles },
    { data: roles },
    { data: errorCodes },
  ] = await Promise.all([
    admin.from('manufacturers').select('id, name').eq('active', true).order('name'),
    admin.from('equipment_types').select('id, name').order('name'),
    admin
      .from('documents')
      .select('id, name, document_type, file_name, created_at, manufacturers(name)')
      .order('created_at', { ascending: false })
      .limit(20),
    admin.from('profiles').select('*').order('created_at', { ascending: false }),
    admin.from('user_roles').select('user_id, role'),
    admin
      .from('error_codes')
      .select('id, code, title, compatible_line, manufacturers(name)')
      .order('created_at', { ascending: false })
      .limit(15),
  ]);

  const roleMap = new Map((roles || []).map((r) => [r.user_id, r.role]));

  async function uploadManualAction(formData: FormData) {
    'use server';
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx || authCtx.role !== 'admin') redirect('/login');

    const name = String(formData.get('name') || '').trim();
    const manufacturerId = String(formData.get('manufacturer_id') || '').trim();
    const documentType = String(formData.get('document_type') || 'Manual de serviço');
    const originSource = String(formData.get('origin_source') || 'Fabricante Oficial').trim();
    const file = formData.get('file') as File | null;

    if (!name || !manufacturerId || !file || file.size === 0) {
      redirect('/admin?err=Preencha+o+nome,+fabricante+e+selecione+o+arquivo+PDF.');
    }

    const supaAdmin = createAdminSupabase();
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const storagePath = `${manufacturerId}/${Date.now()}_${safeName}`;
    const buffer = Buffer.from(await file.arrayBuffer());

    const { error: uploadErr } = await supaAdmin.storage
      .from('technical-manuals')
      .upload(storagePath, buffer, {
        contentType: file.type || 'application/pdf',
        upsert: false,
      });

    if (uploadErr) {
      redirect(`/admin?err=${encodeURIComponent('Erro ao enviar arquivo: ' + uploadErr.message)}`);
    }

    const { error: dbErr } = await supaAdmin.from('documents').insert({
      manufacturer_id: manufacturerId,
      name,
      document_type: documentType,
      origin_source: originSource,
      storage_path: storagePath,
      file_name: file.name,
      file_size_bytes: file.size,
      mime_type: file.type || 'application/pdf',
      processing_status: 'completed',
      is_active: true,
      uploaded_by: authCtx.user.id,
    });

    if (dbErr) {
      redirect(`/admin?err=${encodeURIComponent('Erro ao salvar registro: ' + dbErr.message)}`);
    }

    revalidatePath('/admin');
    revalidatePath('/dashboard');
    redirect('/admin?msg=Manual+enviado+e+publicado+com+sucesso!');
  }

  async function createTechnicianAction(formData: FormData) {
    'use server';
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx || authCtx.role !== 'admin') redirect('/login');

    const fullName = String(formData.get('full_name') || '').trim();
    const email = String(formData.get('email') || '').trim().toLowerCase();
    const password = String(formData.get('password') || '').trim();
    const role = String(formData.get('role') || 'technician') as 'admin' | 'technician';

    if (!fullName || !email || password.length < 6) {
      redirect('/admin?err=Informe+nome,+e-mail+e+senha+com+no+minimo+6+caracteres.');
    }

    const supaAdmin = createAdminSupabase();
    const { data: created, error: authErr } = await supaAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

    if (authErr || !created.user) {
      redirect(`/admin?err=${encodeURIComponent(authErr?.message || 'Erro ao criar usuário.')}`);
    }

    await supaAdmin.from('profiles').upsert({
      id: created.user.id,
      full_name: fullName,
      email,
      status: 'active',
      ai_daily_limit: 60,
    });

    await supaAdmin.from('user_roles').upsert(
      {
        user_id: created.user.id,
        role,
        granted_by: authCtx.user.id,
      },
      { onConflict: 'user_id' }
    );

    revalidatePath('/admin');
    redirect('/admin?msg=Tecnico+cadastrado+e+liberado+com+sucesso!');
  }

  async function toggleUserStatusAction(formData: FormData) {
    'use server';
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx || authCtx.role !== 'admin') redirect('/login');

    const targetId = String(formData.get('user_id') || '');
    const nextStatus = String(formData.get('next_status') || 'active') as 'active' | 'blocked';

    if (targetId && targetId !== authCtx.user.id) {
      const supaAdmin = createAdminSupabase();
      await supaAdmin.from('profiles').update({ status: nextStatus }).eq('id', targetId);
    }

    revalidatePath('/admin');
    redirect('/admin?msg=Status+do+usuario+atualizado.');
  }

  async function createErrorCodeAction(formData: FormData) {
    'use server';
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx || authCtx.role !== 'admin') redirect('/login');

    const manufacturerId = String(formData.get('manufacturer_id') || '');
    const compatibleLine = String(formData.get('compatible_line') || '').trim();
    const code = String(formData.get('code') || '').trim().toUpperCase();
    const title = String(formData.get('title') || '').trim();
    const description = String(formData.get('description') || '').trim();
    const diagnosticProcedure = String(formData.get('diagnostic_procedure') || '').trim();
    const possibleSolutions = String(formData.get('possible_solutions') || '').trim();
    const documentReference = String(formData.get('document_reference') || 'Manual Técnico Oficial').trim();

    if (!manufacturerId || !code || !title || !description) {
      redirect('/admin?err=Preencha+fabricante,+codigo,+titulo+e+descricao+do+erro.');
    }

    const supaAdmin = createAdminSupabase();
    const { error } = await supaAdmin.from('error_codes').insert({
      manufacturer_id: manufacturerId,
      compatible_line: compatibleLine || 'Linha Geral',
      code,
      title,
      description,
      diagnostic_procedure: diagnosticProcedure || 'Verificar sensores, alimentação e comunicação.',
      recommended_tests: diagnosticProcedure || 'Teste de continuidade e tensão.',
      possible_solutions: possibleSolutions || 'Substituir componente defeituoso conforme manual.',
      document_reference: documentReference,
      created_by: authCtx.user.id,
    });

    if (error) {
      redirect(`/admin?err=${encodeURIComponent(error.message)}`);
    }

    revalidatePath('/admin');
    redirect('/admin?msg=Codigo+de+erro+cadastrado!');
  }

  async function createEquipmentAction(formData: FormData) {
    'use server';
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx || authCtx.role !== 'admin') redirect('/login');

    const manufacturerId = String(formData.get('manufacturer_id') || '');
    const equipmentTypeId = String(formData.get('equipment_type_id') || '');
    const modelCode = String(formData.get('model_code') || '').trim().toUpperCase();
    const capacityBtu = Number(formData.get('capacity_btu') || 0) || null;
    const technology = String(formData.get('technology') || 'Inverter');
    const refrigerantType = String(formData.get('refrigerant_type') || '').trim() || null;

    if (!manufacturerId || !equipmentTypeId || !modelCode) {
      redirect('/admin?err=Preencha+fabricante,+tipo+e+codigo+do+modelo.');
    }

    const supaAdmin = createAdminSupabase();
    const { error } = await supaAdmin.from('equipment_models').insert({
      manufacturer_id: manufacturerId,
      equipment_type_id: equipmentTypeId,
      model_code: modelCode,
      capacity_btu: capacityBtu,
      technology,
      refrigerant_type: refrigerantType,
      source_reference: 'Cadastro Administrativo W.A.',
      created_by: authCtx.user.id,
    });

    if (error) {
      redirect(`/admin?err=${encodeURIComponent(error.message)}`);
    }

    revalidatePath('/admin');
    revalidatePath('/dashboard');
    redirect('/admin?msg=Equipamento+cadastrado+com+sucesso!');
  }

  return (
    <AppShell userName={ctx.profile.full_name} role={ctx.role}>
      <div className="space-y-6">
        <div className="bg-[#091E3A] text-white rounded-2xl p-6 shadow-md">
          <div className="flex items-center gap-2 text-sky-300 text-xs font-bold uppercase tracking-wider mb-1">
            <ShieldCheck className="w-4 h-4" /> Administração Central
          </div>
          <h1 className="text-2xl font-bold">Painel do Administrador</h1>
          <p className="text-xs text-sky-100/80 mt-1">
            Envie manuais em PDF, cadastre códigos de erro, modelos e gerencie o acesso dos técnicos.
          </p>
        </div>

        {searchParams.msg && (
          <div className="bg-emerald-50 border border-emerald-300 text-emerald-800 px-4 py-3 rounded-xl text-xs font-semibold">
            ✓ {searchParams.msg}
          </div>
        )}
        {searchParams.err && (
          <div className="bg-red-50 border border-red-300 text-red-800 px-4 py-3 rounded-xl text-xs font-semibold">
            ! {searchParams.err}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* 1. ENVIAR MANUAL PDF */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
              <Upload className="w-4 h-4 text-sky-600" /> 1. Enviar Manual ou Diagrama (PDF / Imagem)
            </h2>
            <form action={uploadManualAction} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Título do Documento *</label>
                <input
                  name="name"
                  required
                  placeholder="Ex: Manual de Serviço LG Dual Inverter Voice 9k-24k"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Fabricante *</label>
                  <select name="manufacturer_id" required className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                    <option value="">Selecione...</option>
                    {(manufacturers || []).map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Tipo de Documento</label>
                  <select name="document_type" className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                    <option value="Manual de serviço">Manual de serviço</option>
                    <option value="Manual de instalação">Manual de instalação</option>
                    <option value="Diagrama elétrico">Diagrama elétrico</option>
                    <option value="Diagrama explodido">Diagrama explodido</option>
                    <option value="Catálogo técnico">Catálogo técnico</option>
                    <option value="Boletim técnico">Boletim técnico</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Arquivo (PDF, PNG ou JPG até 50MB) *</label>
                <input
                  type="file"
                  name="file"
                  accept=".pdf,image/*"
                  required
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-slate-50"
                />
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-bold rounded-xl transition"
              >
                Enviar e Publicar Manual
              </button>
            </form>
          </section>

          {/* 2. CADASTRAR TÉCNICO */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
              <Users className="w-4 h-4 text-sky-600" /> 2. Cadastrar Novo Técnico / Usuário
            </h2>
            <form action={createTechnicianAction} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Nome Completo *</label>
                <input
                  name="full_name"
                  required
                  placeholder="Ex: William Andrade"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">E-mail de Acesso *</label>
                  <input
                    type="email"
                    name="email"
                    required
                    placeholder="william@waarcondicionado.com.br"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Senha Inicial *</label>
                  <input
                    type="text"
                    name="password"
                    required
                    minLength={6}
                    placeholder="Mínimo 6 dígitos"
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Perfil de Permissão</label>
                <select name="role" className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                  <option value="technician">Técnico de Campo (Consulta)</option>
                  <option value="admin">Administrador (Acesso Total)</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-2.5 bg-[#091E3A] hover:bg-[#102F59] text-white font-bold rounded-xl transition"
              >
                Criar Acesso Agora
              </button>
            </form>
          </section>

          {/* 3. CADASTRAR CÓDIGO DE ERRO */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
              <AlertTriangle className="w-4 h-4 text-amber-600" /> 3. Cadastrar Código de Erro
            </h2>
            <form action={createErrorCodeAction} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Marca *</label>
                  <select name="manufacturer_id" required className="w-full px-2.5 py-2 border border-slate-300 rounded-lg bg-white">
                    <option value="">Selecione...</option>
                    {(manufacturers || []).map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Código *</label>
                  <input name="code" required placeholder="Ex: CH05 / E6" className="w-full px-2.5 py-2 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Linha</label>
                  <input name="compatible_line" placeholder="Ex: Dual Inverter" className="w-full px-2.5 py-2 border border-slate-300 rounded-lg" />
                </div>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Título da Falha *</label>
                <input name="title" required placeholder="Ex: Erro de comunicação entre evaporadora e condensadora" className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Descrição e Causas *</label>
                <textarea name="description" required rows={2} placeholder="Explique o que causa o erro..." className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Testes e Solução Recomendada</label>
                <textarea name="diagnostic_procedure" rows={2} placeholder="Passo a passo de medição (cabo sinal, tensão DC, placa)..." className="w-full px-3 py-2 border border-slate-300 rounded-lg" />
              </div>
              <button type="submit" className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl transition">
                Salvar Código de Erro
              </button>
            </form>
          </section>

          {/* 4. CADASTRAR EQUIPAMENTO */}
          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2 mb-4">
              <AirVent className="w-4 h-4 text-emerald-600" /> 4. Cadastrar Modelo de Equipamento
            </h2>
            <form action={createEquipmentAction} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Fabricante *</label>
                  <select name="manufacturer_id" required className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                    <option value="">Selecione...</option>
                    {(manufacturers || []).map((m) => (
                      <option key={m.id} value={m.id}>{m.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Tipo *</label>
                  <select name="equipment_type_id" required className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                    <option value="">Selecione...</option>
                    {(equipmentTypes || []).map((t) => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Modelo *</label>
                  <input name="model_code" required placeholder="Ex: S4-Q12JA31A" className="w-full px-2.5 py-2 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">BTUs</label>
                  <input type="number" name="capacity_btu" placeholder="12000" className="w-full px-2.5 py-2 border border-slate-300 rounded-lg" />
                </div>
                <div>
                  <label className="font-semibold text-slate-700 block mb-1">Gás</label>
                  <input name="refrigerant_type" placeholder="R-32 / R-410A" className="w-full px-2.5 py-2 border border-slate-300 rounded-lg" />
                </div>
              </div>
              <div>
                <label className="font-semibold text-slate-700 block mb-1">Tecnologia</label>
                <select name="technology" className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white">
                  <option value="Inverter">Inverter</option>
                  <option value="Convencional On/Off">Convencional On/Off</option>
                  <option value="VRF/VRV">VRF/VRV</option>
                  <option value="Chiller">Chiller</option>
                </select>
              </div>
              <button type="submit" className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl transition">
                Salvar Equipamento
              </button>
            </form>
          </section>
        </div>

        {/* LISTAS DE CONTROLE */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
              <Users className="w-4 h-4 text-sky-600" /> Equipe Cadastrada ({profiles?.length || 0})
            </h2>
            <ul className="divide-y divide-slate-100 text-xs">
              {(profiles || []).map((p) => (
                <li key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-slate-800">
                      {p.full_name} <span className="text-sky-600 font-normal">({roleMap.get(p.id) || 'technician'})</span>
                    </p>
                    <p className="text-slate-500">{p.email}</p>
                  </div>
                  {p.id !== ctx.user.id && (
                    <form action={toggleUserStatusAction}>
                      <input type="hidden" name="user_id" value={p.id} />
                      <input type="hidden" name="next_status" value={p.status === 'active' ? 'blocked' : 'active'} />
                      <button
                        type="submit"
                        className={`px-2.5 py-1 rounded-lg font-semibold ${
                          p.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}
                      >
                        {p.status === 'active' ? 'Ativo (Bloquear)' : 'Bloqueado (Ativar)'}
                      </button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          </section>

          <section className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <h2 className="text-sm font-bold text-slate-800 mb-3 flex items-center gap-2">
              <FileText className="w-4 h-4 text-sky-600" /> Manuais Publicados ({documents?.length || 0})
            </h2>
            {documents && documents.length > 0 ? (
              <ul className="divide-y divide-slate-100 text-xs">
                {documents.map((d: any) => (
                  <li key={d.id} className="py-2.5">
                    <p className="font-bold text-slate-800">{d.name}</p>
                    <p className="text-slate-500">{d.manufacturers?.name} • {d.document_type} • {d.file_name}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-xs text-slate-500 py-4">Nenhum manual enviado ainda.</p>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
}
