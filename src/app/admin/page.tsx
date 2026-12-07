import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { getAuthenticatedUserContext, createAdminSupabase } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
import { AppShell } from '@/components/layout/AppShell';
import { AdminTabsWrapper } from '@/components/admin/AdminTabsWrapper';
import { BatchManualUploader } from '@/components/admin/BatchManualUploader';
import { PublishedManualsManager } from '@/components/admin/PublishedManualsManager';
import { TeamMemberActions } from '@/components/admin/TeamMemberActions';
import {
  Upload,
  Users,
  AlertTriangle,
  AirVent,
  Wrench,
} from 'lucide-react';

export default async function AdminPage({
  searchParams,
}: {
  searchParams: { msg?: string; err?: string };
}) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) redirect('/login');
  if (ctx.role !== 'owner' && ctx.role !== 'admin') redirect('/dashboard');

  const admin = createAdminSupabase();

  const [
    { data: adminMfg },
    { data: userMfg },
    { data: equipmentTypes },
    { data: documents },
    { data: adminProfiles },
    { data: userProfiles },
    { data: roles },
    { data: procedures },
    authUsersRes,
  ] = await Promise.all([
    admin.from('manufacturers').select('id, name').eq('active', true).order('name'),
    ctx.supabase.from('manufacturers').select('id, name').eq('active', true).order('name'),
    admin.from('equipment_types').select('id, name').order('name'),
    admin
      .from('documents')
      .select('id, name, document_type, file_name, storage_path, manufacturer_id, related_models_text, created_at, manufacturers(id, name)')
      .order('created_at', { ascending: false })
      .limit(500),
    admin.from('profiles').select('*').order('created_at', { ascending: false }),
    ctx.supabase.from('profiles').select('*').order('created_at', { ascending: false }),
    admin.from('user_roles').select('user_id, role'),
    admin
      .from('technical_procedures')
      .select('id, title, category, manufacturers(name)')
      .order('created_at', { ascending: false })
      .limit(20),
    admin.auth.admin.listUsers({ perPage: 200 }),
  ]);

  const phoneByUser = new Map<string, string>(
    (authUsersRes?.data?.users || []).map((u: any) => [
      u.id,
      String(u.user_metadata?.phone || '').replace(/\D/g, ''),
    ])
  );
  const metaRoleByUser = new Map<string, string>(
    (authUsersRes?.data?.users || [])
      .filter((u: any) => u.app_metadata?.role)
      .map((u: any) => [u.id, String(u.app_metadata.role)])
  );
  const profiles =
    adminProfiles && adminProfiles.length > 0
      ? adminProfiles
      : userProfiles && userProfiles.length > 0
      ? userProfiles
      : (authUsersRes?.data?.users || []).map((u: any) => ({
          id: u.id,
          full_name: u.user_metadata?.full_name || u.email,
          email: u.email,
          status: 'active',
        }));

  const manufacturers = (adminMfg && adminMfg.length > 0 ? adminMfg : userMfg) || [];
  const roleMap = new Map((roles || []).map((r) => [r.user_id, r.role]));

  async function createTechnicianAction(formData: FormData) {
    'use server';
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx || (authCtx.role !== 'owner' && authCtx.role !== 'admin')) redirect('/login');

    const fullName = String(formData.get('full_name') || '').trim();
    const email = String(formData.get('email') || '').trim().toLowerCase();
    const phone = String(formData.get('phone') || '').replace(/\D/g, '');
    const password = String(formData.get('password') || '').trim();
    const role = String(formData.get('role') || 'technician') as 'admin' | 'commercial' | 'technician';

    if (!fullName || !email || password.length < 6) {
      redirect('/admin?err=Informe+nome,+e-mail+e+senha+com+no+minimo+6+caracteres.');
    }

    const supaAdmin = createAdminSupabase();
    const { data: created, error: authErr } = await supaAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName, phone },
      app_metadata: { role },
    });

    if (authErr || !created.user) {
      const msg =
        authErr?.message?.toLowerCase().includes('not allowed')
          ? 'Permissão negada no Supabase Auth: verifique se a variável SUPABASE_SERVICE_ROLE_KEY (chave service_role) está configurada neste ambiente.'
          : authErr?.message || 'Erro ao criar usuário.';
      redirect(`/admin?err=${encodeURIComponent(msg)}`);
    }

    const profilePayload = {
      id: created.user.id,
      full_name: fullName,
      email,
      status: 'active',
      ai_daily_limit: 60,
    };
    const { error: profErr } = await supaAdmin.from('profiles').upsert(profilePayload);
    if (profErr) {
      redirect(`/admin?err=${encodeURIComponent('Usuário Auth criado, mas falhou ao gravar perfil: ' + profErr.message)}`);
    }

    // Enum app_role no banco aceita 'admin' | 'technician'; o perfil 'commercial' fica salvo em app_metadata.role e tenant_memberships.role
    const dbRole: 'admin' | 'technician' = role === 'admin' ? 'admin' : 'technician';
    const { error: roleErr } = await supaAdmin.from('user_roles').upsert(
      { user_id: created.user.id, role: dbRole, granted_by: authCtx.user.id },
      { onConflict: 'user_id' }
    );
    if (roleErr) {
      redirect(`/admin?err=${encodeURIComponent('Perfil salvo, mas falhou ao gravar permissão: ' + roleErr.message)}`);
    }

    // Vincula o usuário à empresa (tenant) atual em tenant_memberships para liberar o RLS multi-tenant
    const { error: memberErr } = await supaAdmin.from('tenant_memberships').upsert(
      {
        tenant_id: authCtx.tenantId,
        user_id: created.user.id,
        role,
        status: 'active',
        invited_by: authCtx.user.id,
      },
      { onConflict: 'tenant_id,user_id' }
    );
    if (memberErr) {
      redirect(`/admin?err=${encodeURIComponent('Usuário criado, mas falhou ao vincular à empresa: ' + memberErr.message)}`);
    }

    revalidatePath('/admin');
    revalidatePath('/agenda');
    const label = role === 'admin' ? 'Administrador' : role === 'commercial' ? 'Orçamentista' : 'Técnico';
    redirect(`/admin?msg=${encodeURIComponent(`${label} ${fullName} cadastrado e liberado com sucesso!`)}`);
  }

  async function toggleUserStatusAction(formData: FormData) {
    'use server';
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx || (authCtx.role !== 'owner' && authCtx.role !== 'admin')) redirect('/login');

    const targetId = String(formData.get('user_id') || '');
    const nextStatus = String(formData.get('next_status') || 'active') as 'active' | 'blocked';

    if (targetId && targetId !== authCtx.user.id) {
      const supaAdmin = createAdminSupabase();
      await supaAdmin.from('profiles').update({ status: nextStatus }).eq('id', targetId);
    }

    revalidatePath('/admin');
    redirect('/admin?msg=Status+do+usuario+atualizado.');
  }

  async function resetUserPasswordAction(formData: FormData) {
    'use server';
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx || (authCtx.role !== 'owner' && authCtx.role !== 'admin')) redirect('/login');

    const targetId = String(formData.get('user_id') || '');
    const newPassword = String(formData.get('new_password') || '').trim();

    if (!targetId || newPassword.length < 6) {
      redirect('/admin?err=Informe+uma+nova+senha+com+no+minimo+6+caracteres.');
    }

    const supaAdmin = createAdminSupabase();
    const { error } = await supaAdmin.auth.admin.updateUserById(targetId, {
      password: newPassword,
    });
    if (error) {
      redirect(`/admin?err=${encodeURIComponent(error.message)}`);
    }

    revalidatePath('/admin');
    redirect('/admin?msg=Senha+do+usuario+alterada+com+sucesso!');
  }

  async function deleteUserAction(formData: FormData) {
    'use server';
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx || (authCtx.role !== 'owner' && authCtx.role !== 'admin')) redirect('/login');

    const targetId = String(formData.get('user_id') || '');
    if (!targetId || targetId === authCtx.user.id) {
      redirect('/admin?err=Voce+nao+pode+excluir+seu+proprio+acesso.');
    }

    const supaAdmin = createAdminSupabase();
    await supaAdmin.from('tenant_memberships').delete().eq('user_id', targetId);
    await supaAdmin.from('user_roles').delete().eq('user_id', targetId);
    await supaAdmin.from('profiles').delete().eq('id', targetId);
    const { error } = await supaAdmin.auth.admin.deleteUser(targetId);

    if (error) {
      redirect(`/admin?err=${encodeURIComponent(error.message)}`);
    }

    revalidatePath('/admin');
    revalidatePath('/agenda');
    redirect('/admin?msg=Usuario+excluido+permanentemente+com+sucesso!');
  }

  async function createErrorCodeAction(formData: FormData) {
    'use server';
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx || (authCtx.role !== 'owner' && authCtx.role !== 'admin')) redirect('/login');

    const manufacturerId = String(formData.get('manufacturer_id') || '');
    const compatibleLine = String(formData.get('compatible_line') || '').trim();
    const code = String(formData.get('code') || '').trim().toUpperCase();
    const title = String(formData.get('title') || '').trim();
    const description = String(formData.get('description') || '').trim();
    const diagnosticProcedure = String(formData.get('diagnostic_procedure') || '').trim();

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
      possible_solutions: 'Substituir componente defeituoso conforme manual.',
      document_reference: 'Manual Técnico Oficial',
      created_by: authCtx.user.id,
    });

    if (error) redirect(`/admin?err=${encodeURIComponent(error.message)}`);

    revalidatePath('/admin');
    revalidatePath('/erros');
    redirect('/admin?msg=Codigo+de+erro+cadastrado!');
  }

  async function createEquipmentAction(formData: FormData) {
    'use server';
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx || (authCtx.role !== 'owner' && authCtx.role !== 'admin')) redirect('/login');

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

    if (error) redirect(`/admin?err=${encodeURIComponent(error.message)}`);

    revalidatePath('/admin');
    revalidatePath('/equipamentos');
    revalidatePath('/dashboard');
    redirect('/admin?msg=Equipamento+cadastrado+com+sucesso!');
  }

  async function createProcedureAction(formData: FormData) {
    'use server';
    const authCtx = await getAuthenticatedUserContext();
    if (!authCtx || (authCtx.role !== 'owner' && authCtx.role !== 'admin')) redirect('/login');

    const manufacturerId = String(formData.get('manufacturer_id') || '').trim() || null;
    const category = String(formData.get('category') || 'Manutenção preventiva').trim();
    const title = String(formData.get('title') || '').trim();
    const description = String(formData.get('description') || '').trim();
    const compatibleEquipments =
      String(formData.get('compatible_equipments') || '').trim() || 'Sistemas Split / Inverter';
    const toolsRaw = String(formData.get('required_tools') || '').trim();
    const estimatedMinutes = Number(formData.get('estimated_minutes') || 0) || null;
    const safetyAlerts =
      String(formData.get('safety_alerts') || '').trim() ||
      'Desenergize o disjuntor e utilize os EPIs adequados antes de iniciar o serviço.';
    const stepsRaw = String(formData.get('steps_text') || '').trim();

    if (!title || !description || !stepsRaw) {
      redirect('/admin?err=Preencha+titulo,+resumo+e+pelo+menos+um+passo+do+procedimento.');
    }

    const requiredTools = toolsRaw
      ? toolsRaw
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : ['Multímetro', 'Jogo de chaves'];

    const lines = stepsRaw
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    const supaAdmin = createAdminSupabase();
    const { data: createdProc, error: procErr } = await supaAdmin
      .from('technical_procedures')
      .insert({
        manufacturer_id: manufacturerId,
        title,
        category,
        description,
        compatible_equipments: compatibleEquipments,
        required_tools: requiredTools,
        ppe_required: ['Óculos de segurança', 'Luvas de proteção'],
        difficulty: 'intermediario',
        estimated_minutes: estimatedMinutes,
        safety_alerts: safetyAlerts,
        final_tests: 'Conferir funcionamento pleno, corrente nominal e ausência de vazamentos.',
        technical_references: 'Procedimento Técnico Padrão W.A. Ar-Condicionado',
        is_published: true,
        created_by: authCtx.user.id,
      })
      .select('id')
      .single();

    if (procErr || !createdProc) {
      redirect(`/admin?err=${encodeURIComponent(procErr?.message || 'Erro ao salvar procedimento.')}`);
    }

    const stepsPayload = lines.map((line, index) => {
      const cleanLine = line.replace(/^\d+[\.\-\)]\s*/, '');
      const colonIdx = cleanLine.indexOf(':');
      if (colonIdx > 0 && colonIdx < 60) {
        return {
          procedure_id: createdProc.id,
          step_number: index + 1,
          title: cleanLine.slice(0, colonIdx).trim(),
          instruction: cleanLine.slice(colonIdx + 1).trim() || cleanLine,
        };
      }
      return {
        procedure_id: createdProc.id,
        step_number: index + 1,
        title: `Etapa ${index + 1}`,
        instruction: cleanLine,
      };
    });

    const { error: stepsErr } = await supaAdmin.from('procedure_steps').insert(stepsPayload);
    if (stepsErr) {
      redirect(`/admin?err=${encodeURIComponent(stepsErr.message)}`);
    }

    revalidatePath('/admin');
    revalidatePath('/procedimentos');
    redirect('/admin?msg=Procedimento+e+checklist+cadastrados+com+sucesso!');
  }

  return (
    <AppShell userName={ctx.profile.full_name} role={ctx.role}>
      <div className="space-y-5">
        <div>
          <h1 className="text-xl font-bold text-slate-900 tracking-tight">
            Equipe & Cadastros
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Gerencie acessos da equipe, biblioteca de manuais PDF e cadastros técnicos.
          </p>
        </div>

        {searchParams.msg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-2.5 rounded-xl text-xs font-medium">
            ✓ {searchParams.msg}
          </div>
        )}
        {searchParams.err && (
          <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-2.5 rounded-xl text-xs font-medium">
            ! {searchParams.err}
          </div>
        )}

        <AdminTabsWrapper
          teamCount={profiles?.length || 0}
          manualsCount={documents?.length || 0}
          teamPanel={
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* CADASTRAR TÉCNICO / USUÁRIO */}
              <section className="bg-white rounded-xl border border-slate-200 p-5">
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-4">
                  <Users className="w-4 h-4 text-slate-500" /> Cadastrar Novo Técnico / Usuário
                </h2>
                <form action={createTechnicianAction} className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-medium text-slate-700 block mb-1">Nome Completo *</label>
                      <input name="full_name" required placeholder="Ex: William Andrade" className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500" />
                    </div>
                    <div>
                      <label className="font-medium text-slate-700 block mb-1">WhatsApp (para receber OS)</label>
                      <input type="tel" name="phone" placeholder="Ex: (19) 99999-9999" className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500" />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-medium text-slate-700 block mb-1">E-mail de Acesso *</label>
                      <input type="email" name="email" required placeholder="william@waarcondicionado.com.br" className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500" />
                    </div>
                    <div>
                      <label className="font-medium text-slate-700 block mb-1">Senha Inicial *</label>
                      <input type="text" name="password" required minLength={6} placeholder="Mínimo 6 dígitos" className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:outline-none focus:border-sky-500" />
                    </div>
                  </div>
                  <div>
                    <label className="font-medium text-slate-700 block mb-1">Perfil de Permissão</label>
                    <select name="role" className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-sky-500">
                      <option value="technician">Técnico de Campo (OS, Agenda, Fotos e Manuais)</option>
                      <option value="commercial">Orçamentista / Comercial (Orçamentos, Preços e Agenda)</option>
                      <option value="admin">Administrador (Acesso Total)</option>
                    </select>
                  </div>
                  <button type="submit" className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg transition">
                    Criar Acesso Agora
                  </button>
                </form>
              </section>

              {/* EQUIPE CADASTRADA */}
              <section className="bg-white rounded-xl border border-slate-200 p-5">
                <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                  <Users className="w-4 h-4 text-slate-500" /> Equipe Cadastrada ({profiles?.length || 0})
                </h2>
                <ul className="divide-y divide-slate-100 text-xs">
                  {(profiles || []).map((p: any) => {
                    const phone = phoneByUser.get(p.id);
                    const metaRole = metaRoleByUser.get(p.id);
                    const userRole = metaRole === 'commercial' ? 'commercial' : (roleMap.get(p.id) || 'technician');
                    const roleLabel =
                      userRole === 'admin'
                        ? 'Administrador'
                        : userRole === 'commercial'
                        ? 'Orçamentista'
                        : 'Técnico';
                    const roleBadgeCls =
                      userRole === 'admin'
                        ? 'bg-slate-900 text-white'
                        : userRole === 'commercial'
                        ? 'bg-sky-50 text-sky-800 border border-sky-200'
                        : 'bg-emerald-50 text-emerald-800 border border-emerald-200';
                    const isBlocked = p.status === 'blocked';
                    return (
                      <li
                        key={p.id}
                        className={`py-2.5 px-2 -mx-2 rounded-lg flex items-center justify-between gap-2 ${
                          isBlocked ? 'bg-amber-50/60 border-l-4 border-l-amber-500' : ''
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 truncate">
                            {p.full_name}{' '}
                            <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium ml-1 ${roleBadgeCls}`}>
                              {roleLabel}
                            </span>
                            {isBlocked && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold ml-1">
                                Bloqueado
                              </span>
                            )}
                          </p>
                          <p className="text-slate-500 truncate">
                            {p.email}
                            {phone ? ` • ${phone}` : ''}
                          </p>
                        </div>
                        {p.id !== ctx.user.id && (
                          <TeamMemberActions
                            userId={p.id}
                            userName={p.full_name || p.email}
                            status={p.status || 'active'}
                            toggleStatusAction={toggleUserStatusAction}
                            resetPasswordAction={resetUserPasswordAction}
                            deleteUserAction={deleteUserAction}
                          />
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            </div>
          }
          manualsPanel={
            <div className="space-y-5">
              <section className="bg-white rounded-xl border border-slate-200 p-5">
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-4">
                  <Upload className="w-4 h-4 text-slate-500" /> Enviar Manuais em Lote (1 ou vários PDFs)
                </h2>
                <BatchManualUploader manufacturers={manufacturers} userId={ctx.user.id} />
              </section>

              <section className="bg-white rounded-xl border border-slate-200 p-5">
                <PublishedManualsManager
                  initialDocuments={(documents || []) as any}
                  manufacturers={manufacturers}
                />
              </section>
            </div>
          }
          catalogPanel={
            <div className="space-y-5">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* CADASTRAR CÓDIGO DE ERRO */}
                <section className="bg-white rounded-xl border border-slate-200 p-5">
                  <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-4">
                    <AlertTriangle className="w-4 h-4 text-amber-600" /> Cadastrar Código de Erro
                  </h2>
                  <form action={createErrorCodeAction} className="space-y-3 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div>
                        <label className="font-medium text-slate-700 block mb-1">Marca *</label>
                        <select name="manufacturer_id" required className="w-full px-2.5 py-2 border border-slate-200 rounded-lg bg-white">
                          <option value="">Selecione...</option>
                          {manufacturers.map((m) => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="font-medium text-slate-700 block mb-1">Código *</label>
                        <input name="code" required placeholder="Ex: CH05 / E6" className="w-full px-2.5 py-2 border border-slate-200 rounded-lg" />
                      </div>
                      <div>
                        <label className="font-medium text-slate-700 block mb-1">Linha</label>
                        <input name="compatible_line" placeholder="Ex: Dual Inverter" className="w-full px-2.5 py-2 border border-slate-200 rounded-lg" />
                      </div>
                    </div>
                    <div>
                      <label className="font-medium text-slate-700 block mb-1">Título da Falha *</label>
                      <input name="title" required placeholder="Ex: Erro de comunicação" className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
                    </div>
                    <div>
                      <label className="font-medium text-slate-700 block mb-1">Descrição e Causas *</label>
                      <textarea name="description" required rows={2} className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
                    </div>
                    <div>
                      <label className="font-medium text-slate-700 block mb-1">Testes e Solução Recomendada</label>
                      <textarea name="diagnostic_procedure" rows={2} className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
                    </div>
                    <button type="submit" className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg transition">
                      Salvar Código de Erro
                    </button>
                  </form>
                </section>

                {/* CADASTRAR EQUIPAMENTO */}
                <section className="bg-white rounded-xl border border-slate-200 p-5">
                  <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-4">
                    <AirVent className="w-4 h-4 text-emerald-600" /> Cadastrar Modelo de Equipamento
                  </h2>
                  <form action={createEquipmentAction} className="space-y-3 text-xs">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="font-medium text-slate-700 block mb-1">Fabricante *</label>
                        <select name="manufacturer_id" required className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
                          <option value="">Selecione...</option>
                          {manufacturers.map((m) => (
                            <option key={m.id} value={m.id}>{m.name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="font-medium text-slate-700 block mb-1">Tipo *</label>
                        <select name="equipment_type_id" required className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
                          <option value="">Selecione...</option>
                          {(equipmentTypes || []).map((t) => (
                            <option key={t.id} value={t.id}>{t.name}</option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <div>
                        <label className="font-medium text-slate-700 block mb-1">Modelo *</label>
                        <input name="model_code" required placeholder="Ex: S4-Q12JA31A" className="w-full px-2.5 py-2 border border-slate-200 rounded-lg" />
                      </div>
                      <div>
                        <label className="font-medium text-slate-700 block mb-1">BTUs</label>
                        <input type="number" name="capacity_btu" placeholder="12000" className="w-full px-2.5 py-2 border border-slate-200 rounded-lg" />
                      </div>
                      <div>
                        <label className="font-medium text-slate-700 block mb-1">Gás</label>
                        <input name="refrigerant_type" placeholder="R-32 / R-410A" className="w-full px-2.5 py-2 border border-slate-200 rounded-lg" />
                      </div>
                    </div>
                    <div>
                      <label className="font-medium text-slate-700 block mb-1">Tecnologia</label>
                      <select name="technology" className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
                        <option value="Inverter">Inverter</option>
                        <option value="Convencional On/Off">Convencional On/Off</option>
                        <option value="VRF/VRV">VRF/VRV</option>
                        <option value="Chiller">Chiller</option>
                      </select>
                    </div>
                    <button type="submit" className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold rounded-lg transition">
                      Salvar Equipamento
                    </button>
                  </form>
                </section>
              </div>

              {/* CADASTRAR PROCEDIMENTO / CHECKLIST */}
              <section className="bg-white rounded-xl border border-slate-200 p-5">
                <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2 mb-4">
                  <Wrench className="w-4 h-4 text-slate-500" /> Cadastrar Procedimento Técnico & Checklist Passo a Passo
                </h2>
                <form action={createProcedureAction} className="space-y-3 text-xs">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="font-medium text-slate-700 block mb-1">Fabricante (Opcional)</label>
                      <select name="manufacturer_id" className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
                        <option value="">Geral / Todas as Marcas</option>
                        {manufacturers.map((m) => (
                          <option key={m.id} value={m.id}>{m.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="font-medium text-slate-700 block mb-1">Categoria *</label>
                      <select name="category" className="w-full px-3 py-2 border border-slate-200 rounded-lg bg-white">
                        <option value="Instalação">Instalação</option>
                        <option value="Comissionamento">Comissionamento</option>
                        <option value="Desmontagem">Desmontagem</option>
                        <option value="Higienização">Higienização</option>
                        <option value="Manutenção preventiva">Manutenção preventiva</option>
                        <option value="Manutenção corretiva">Manutenção corretiva</option>
                        <option value="Diagnóstico">Diagnóstico</option>
                        <option value="Testes elétricos">Testes elétricos</option>
                        <option value="Testes frigoríficos">Testes frigoríficos</option>
                        <option value="Substituição de peças">Substituição de peças</option>
                      </select>
                    </div>
                    <div>
                      <label className="font-medium text-slate-700 block mb-1">Tempo Estimado (min)</label>
                      <input type="number" name="estimated_minutes" placeholder="Ex: 45" className="w-full px-3 py-2 border border-slate-200 rounded-lg" />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-medium text-slate-700 block mb-1">Título do Procedimento *</label>
                      <input
                        name="title"
                        required
                        placeholder="Ex: Higienização Completa Cassete 4 Vias"
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="font-medium text-slate-700 block mb-1">Equipamentos Compatíveis</label>
                      <input
                        name="compatible_equipments"
                        placeholder="Ex: Cassete Inverter 18k a 60k BTUs"
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="font-medium text-slate-700 block mb-1">Resumo do Objetivo *</label>
                      <input
                        name="description"
                        required
                        placeholder="Ex: Sequência segura para remoção da grelha, bomba de dreno e limpeza da bandeja."
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                      />
                    </div>
                    <div>
                      <label className="font-medium text-slate-700 block mb-1">Ferramentas (separadas por vírgula)</label>
                      <input
                        name="required_tools"
                        placeholder="Ex: Chave Philips, Bomba lavadora, Saco coletor, Multímetro"
                        className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="font-medium text-slate-700 block mb-1">Alerta de Segurança</label>
                    <input
                      name="safety_alerts"
                      placeholder="Ex: Desligue o disjuntor e proteja a placa eletrônica antes de aplicar água."
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg"
                    />
                  </div>

                  <div>
                    <label className="font-medium text-slate-700 block mb-1">
                      Passos do Checklist (1 passo por linha — use &ldquo;Título: instrução&rdquo; para destacar o título) *
                    </label>
                    <textarea
                      name="steps_text"
                      required
                      rows={5}
                      placeholder={`Desenergização: Desligue o disjuntor e confirme ausência de tensão na borneira.\nRemoção da grelha: Destrave as presilhas laterais e solte o cabo de segurança.\nLimpeza da bomba de dreno: Retire a boia e lave o reservatório com produto neutro.\nMontagem e teste: Remonte a carenagem e teste o acionamento da bomba de dreno.`}
                      className="w-full px-3 py-2 border border-slate-200 rounded-lg font-mono text-[11px]"
                    />
                  </div>

                  <button type="submit" className="w-full sm:w-auto px-5 py-2.5 bg-sky-600 hover:bg-sky-700 text-white font-semibold rounded-lg transition">
                    Publicar Procedimento & Checklist
                  </button>
                </form>
              </section>

              {/* PROCEDIMENTOS ATIVOS */}
              <section className="bg-white rounded-xl border border-slate-200 p-5">
                <h3 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
                  <Wrench className="w-4 h-4 text-slate-500" /> Procedimentos Ativos ({procedures?.length || 0})
                </h3>
                {procedures && procedures.length > 0 ? (
                  <ul className="divide-y divide-slate-100 text-xs max-h-72 overflow-y-auto">
                    {procedures.map((pr: any) => (
                      <li key={pr.id} className="py-2 flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-800 truncate">{pr.title}</span>
                        <span className="text-[11px] text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full shrink-0">
                          {pr.manufacturers?.name || 'Geral'}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-xs text-slate-500">Nenhum procedimento cadastrado.</p>
                )}
              </section>
            </div>
          }
        />
      </div>
    </AppShell>
  );
}
