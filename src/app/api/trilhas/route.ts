import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createAdminSupabase, getAuthenticatedUserContext } from '@/lib/supabase/server';
import { getOrganizationSettings } from '@/lib/organization';
import {
  buildD1ReviewMission,
  EarnedBadge,
  Mission,
  SEED_MISSIONS,
  SessionCheckIn,
  StepTelemetry,
  TrailStage,
} from '@/lib/learning-trails';
import {
  buildNeuroTrailByProfile,
  NEURO_EXECUTIVE_MISSIONS,
  type NeuroAgeBand,
  type NeuroFocusProfile,
} from '@/lib/neuro-missions';
import { enrichMissionsWithHomePairs } from '@/lib/home-companion-pairs';
import {
  analyzeReportTextLocally,
  getGradePack,
  getPoolProfile,
  TRAIL_PROFILES_POOL,
} from '@/lib/learning-trails-pool';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get('token')?.trim();
  const admin = createAdminSupabase();

  // Acesso público da família/criança via token dedicado (NUNCA expõe notas privadas dos pais ou prontuário)
  if (token) {
    const { data: trail, error } = await admin
      .from('learning_trails')
      .select('id, tenant_id, child_name, age_group, missions, reviews, badges, speech_rate, share_token')
      .eq('share_token', token)
      .maybeSingle();

    if (error || !trail) {
      return NextResponse.json({ error: 'Trilha não encontrada.' }, { status: 404 });
    }
    const org = await getOrganizationSettings(trail.tenant_id);
    return NextResponse.json({
      trail: {
        ...trail,
        missions: enrichMissionsWithHomePairs(Array.isArray(trail.missions) ? trail.missions : []),
      },
      company: {
        name: org.company_name,
        primaryColor: org.primary_color || '#2F6F5E',
      },
    });
  }

  // Acesso autenticado da profissional (escola ou psicóloga)
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });

  const org = await getOrganizationSettings(ctx.tenantId);
  if (org.segment === 'climatizacao') {
    return NextResponse.json({ error: 'Módulo não habilitado para este segmento.' }, { status: 403 });
  }

  const [{ data: trails }, { data: customers }] = await Promise.all([
    admin
      .from('learning_trails')
      .select('*')
      .eq('tenant_id', ctx.tenantId)
      .order('updated_at', { ascending: false }),
    admin
      .from('customers')
      .select('id, name, phone, assigned_professional_id, metadata')
      .eq('tenant_id', ctx.tenantId)
      .order('name', { ascending: true }),
  ]);

  const custMap = new Map<string, any>((customers || []).map((c: any) => [c.id, c]));
  const visibleTrails = (trails || [])
    .filter((t: any) => {
      if (org.segment !== 'saude_estetica') return true;
      const c = custMap.get(t.customer_id);
      if (!c) return false;
      const assignedProfId = c.assigned_professional_id || c.metadata?.assigned_professional_id || null;
      return Boolean(assignedProfId && assignedProfId === ctx.user.id);
    })
    .map((t: any) => ({
      ...t,
      missions: enrichMissionsWithHomePairs(Array.isArray(t.missions) ? t.missions : []),
    }));

  return NextResponse.json({ trails: visibleTrails, customers: customers || [] });
}

export async function POST(req: NextRequest) {
  const ctx = await getAuthenticatedUserContext();
  if (!ctx) return NextResponse.json({ error: 'Não autenticado.' }, { status: 401 });

  const org = await getOrganizationSettings(ctx.tenantId);
  if (org.segment === 'climatizacao') {
    return NextResponse.json({ error: 'Módulo não habilitado para este segmento.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const admin = createAdminSupabase();

    // Ação 0: aplicar Matriz Bibliográfica (Faixa Etária × Perfil Cognitivo)
    if (body.action === 'apply_neuro_matrix' && body.trailId) {
      const ageBand = (['6-7', '8-9', '10-12'].includes(body.ageBand) ? body.ageBand : '8-9') as NeuroAgeBand;
      const focusProfile = (
        ['geral', 'impulsividade', 'desatencao', 'rigidez', 'interpretacao'].includes(body.focusProfile)
          ? body.focusProfile
          : 'geral'
      ) as NeuroFocusProfile;

      const { data: trail } = await admin
        .from('learning_trails')
        .select('*')
        .eq('id', body.trailId)
        .eq('tenant_id', ctx.tenantId)
        .single();
      if (!trail) return NextResponse.json({ error: 'Trilha não encontrada.' }, { status: 404 });

      const nextMissions = buildNeuroTrailByProfile(ageBand, focusProfile);
      const { data: updated, error } = await admin
        .from('learning_trails')
        .update({
          missions: nextMissions,
          age_group: `${ageBand} anos`,
          updated_at: new Date().toISOString(),
        })
        .eq('id', trail.id)
        .select('*')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ success: true, trail: updated });
    }

    // Ação 0B: aplicar em lote uma sequência filtrada do Catálogo (mantendo aulas já concluídas se append=true)
    if (body.action === 'apply_mission_batch' && body.trailId && Array.isArray(body.missions)) {
      const incoming = (body.missions as Mission[]).filter(
        (m) => m && m.title && m.format && Array.isArray(m.steps) && m.steps.length > 0
      );
      if (incoming.length === 0) {
        return NextResponse.json({ error: 'Nenhuma aula válida selecionada.' }, { status: 400 });
      }
      const { data: trail } = await admin
        .from('learning_trails')
        .select('*')
        .eq('id', body.trailId)
        .eq('tenant_id', ctx.tenantId)
        .single();
      if (!trail) return NextResponse.json({ error: 'Trilha não encontrada.' }, { status: 404 });

      const existingMissions: Mission[] = Array.isArray(trail.missions) ? trail.missions : [];
      let nextMissions: Mission[];
      if (body.replace === true) {
        const completedById = new Map(
          existingMissions.filter((m) => Boolean(m.completedAt)).map((m) => [m.id, m.completedAt])
        );
        nextMissions = incoming.map((m) =>
          completedById.has(m.id) ? { ...m, completedAt: completedById.get(m.id) } : m
        );
      } else {
        const existingIds = new Set(existingMissions.map((m) => m.id));
        const toAdd = incoming.filter((m) => !existingIds.has(m.id));
        nextMissions = [...existingMissions, ...toAdd];
      }

      const { data: updated, error } = await admin
        .from('learning_trails')
        .update({ missions: nextMissions, updated_at: new Date().toISOString() })
        .eq('id', trail.id)
        .select('*')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ success: true, trail: updated, count: nextMissions.length });
    }

    // Ação 1: importar missão JSON (IA) em uma trilha existente
    if (body.action === 'add_mission' && body.trailId && body.mission) {
      const m = body.mission as Mission;
      if (!m.title || !m.format || !Array.isArray(m.steps) || m.steps.length === 0) {
        return NextResponse.json({ error: 'JSON de missão inválido: informe title, format e steps.' }, { status: 400 });
      }
      const { data: trail } = await admin
        .from('learning_trails')
        .select('*')
        .eq('id', body.trailId)
        .eq('tenant_id', ctx.tenantId)
        .single();
      if (!trail) return NextResponse.json({ error: 'Trilha não encontrada.' }, { status: 404 });

      const nextMission: Mission = {
        ...m,
        id: m.id || `custom-${Date.now()}`,
        badgeIcon: m.badgeIcon || '🌟',
        badgeName: m.badgeName || m.title,
        estimatedMinutes: Number(m.estimatedMinutes) || 6,
      };
      const nextMissions = [...(Array.isArray(trail.missions) ? trail.missions : []), nextMission];
      const { data: updated, error } = await admin
        .from('learning_trails')
        .update({ missions: nextMissions, updated_at: new Date().toISOString() })
        .eq('id', trail.id)
        .select('*')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ success: true, trail: updated });
    }

    // Ação 1B: atualizar nível (N1-N5) ou tendência (evolução/estável/involução) de uma habilidade longitudinal
    if (body.action === 'update_skill_level' && body.customerId && body.skillKey) {
      const { data: cust } = await admin
        .from('customers')
        .select('id, assigned_professional_id, metadata')
        .eq('id', body.customerId)
        .eq('tenant_id', ctx.tenantId)
        .single();
      if (!cust) return NextResponse.json({ error: 'Cadastro não encontrado.' }, { status: 404 });
      if (org.segment === 'saude_estetica') {
        const assignedProfId = cust.assigned_professional_id || cust.metadata?.assigned_professional_id || null;
        if (!assignedProfId || assignedProfId !== ctx.user.id) {
          return NextResponse.json({ error: 'Acesso restrito ao profissional responsável.' }, { status: 403 });
        }
      }

      const prevMeta = (cust.metadata && typeof cust.metadata === 'object' ? cust.metadata : {}) as Record<string, any>;
      const prevLong = prevMeta.learning_longitudinal || { skills: [], milestones: [] };
      const skills: any[] = Array.isArray(prevLong.skills) ? [...prevLong.skills] : [];
      const milestones: any[] = Array.isArray(prevLong.milestones) ? [...prevLong.milestones] : [];

      const now = new Date();
      const cycle = `${now.getFullYear()} · T${Math.floor(now.getMonth() / 3) + 1}`;
      const dateStr = now.toISOString().slice(0, 10);
      const nextLevel = Math.min(5, Math.max(1, Number(body.level) || 1));
      const nextTrend = ['evolucao', 'estavel', 'involucao'].includes(body.trend) ? body.trend : 'estavel';
      const label = String(body.label || body.skillKey);

      const idx = skills.findIndex((s) => s.skillKey === body.skillKey);
      const oldLevel = idx >= 0 ? Number(skills[idx].level || 1) : 1;
      const oldTrend = idx >= 0 ? skills[idx].trend : 'estavel';

      const updatedSkill = {
        skillKey: String(body.skillKey),
        label,
        level: nextLevel,
        trend: nextTrend,
        note: typeof body.note === 'string' ? body.note.trim() : skills[idx]?.note || '',
        updatedAt: now.toISOString(),
      };
      if (idx >= 0) skills[idx] = updatedSkill;
      else skills.push(updatedSkill);

      // Registra automaticamente marco na linha do tempo quando muda de nível ou entra em alerta de involução
      if (nextLevel > oldLevel) {
        milestones.unshift({
          id: `ms-${Date.now()}`,
          date: dateStr,
          cycle,
          kind: 'subiu_nivel',
          title: `${label}: subiu para N${nextLevel}`,
          note: updatedSkill.note || `Progressão de N${oldLevel} → N${nextLevel}.`,
          author: ctx.profile?.full_name || 'Profissional',
        });
      } else if (nextLevel < oldLevel || (nextTrend === 'involucao' && oldTrend !== 'involucao')) {
        milestones.unshift({
          id: `ms-${Date.now()}`,
          date: dateStr,
          cycle,
          kind: 'alerta_involucao',
          title:
            nextLevel < oldLevel
              ? `${label}: revisão de nível (N${oldLevel} → N${nextLevel})`
              : `${label}: alerta de involução/regressão`,
          note: updatedSkill.note || 'Sinalizado para reforço e ajuste de estratégia.',
          author: ctx.profile?.full_name || 'Profissional',
        });
      }

      const nextLongitudinal = { skills, milestones };
      const { error: uErr } = await admin
        .from('customers')
        .update({ metadata: { ...prevMeta, learning_longitudinal: nextLongitudinal } })
        .eq('id', cust.id);
      if (uErr) return NextResponse.json({ error: uErr.message }, { status: 500 });
      return NextResponse.json({ success: true, longitudinal: nextLongitudinal });
    }

    // Ação 1C: registrar marco/devolutiva manual na linha do tempo (1 a 3+ anos)
    if (body.action === 'add_milestone' && body.customerId && body.title) {
      const { data: cust } = await admin
        .from('customers')
        .select('id, assigned_professional_id, metadata')
        .eq('id', body.customerId)
        .eq('tenant_id', ctx.tenantId)
        .single();
      if (!cust) return NextResponse.json({ error: 'Cadastro não encontrado.' }, { status: 404 });
      if (org.segment === 'saude_estetica') {
        const assignedProfId = cust.assigned_professional_id || cust.metadata?.assigned_professional_id || null;
        if (!assignedProfId || assignedProfId !== ctx.user.id) {
          return NextResponse.json({ error: 'Acesso restrito ao profissional responsável.' }, { status: 403 });
        }
      }

      const prevMeta = (cust.metadata && typeof cust.metadata === 'object' ? cust.metadata : {}) as Record<string, any>;
      const prevLong = prevMeta.learning_longitudinal || { skills: [], milestones: [] };
      const now = new Date();
      const dateStr = String(body.date || now.toISOString().slice(0, 10));
      const dObj = new Date(`${dateStr}T12:00:00`);
      const cycle = `${dObj.getFullYear()} · T${Math.floor(dObj.getMonth() / 3) + 1}`;
      const newMs = {
        id: `ms-${Date.now()}`,
        date: dateStr,
        cycle,
        kind: ['marco', 'subiu_nivel', 'alerta_involucao', 'laudo_devolutiva'].includes(body.kind)
          ? body.kind
          : 'marco',
        title: String(body.title).trim(),
        note: typeof body.note === 'string' ? body.note.trim() : '',
        author: ctx.profile?.full_name || 'Profissional',
      };
      const milestones = [newMs, ...(Array.isArray(prevLong.milestones) ? prevLong.milestones : [])];
      const nextLongitudinal = {
        skills: Array.isArray(prevLong.skills) ? prevLong.skills : [],
        milestones,
      };
      const { error: uErr } = await admin
        .from('customers')
        .update({ metadata: { ...prevMeta, learning_longitudinal: nextLongitudinal } })
        .eq('id', cust.id);
      if (uErr) return NextResponse.json({ error: uErr.message }, { status: 500 });
      return NextResponse.json({ success: true, longitudinal: nextLongitudinal });
    }

    // Ação 1D: aplicar um perfil pronto do Pool de Trilhas (5 perfis) em uma trilha existente
    if (body.action === 'apply_pool_profile' && body.trailId && body.profileKey) {
      const preset = getPoolProfile(String(body.profileKey));
      const { data: trail } = await admin
        .from('learning_trails')
        .select('*')
        .eq('id', body.trailId)
        .eq('tenant_id', ctx.tenantId)
        .single();
      if (!trail) return NextResponse.json({ error: 'Trilha não encontrada.' }, { status: 404 });

      const existingMissions: Mission[] = Array.isArray(trail.missions) ? trail.missions : [];
      const existingIds = new Set(existingMissions.map((m) => m.id));
      const toAppend = preset.missions.filter((m) => !existingIds.has(m.id));
      const nextMissions = body.replaceMissions ? preset.missions : [...existingMissions, ...toAppend];

      const { data: updatedTrail, error: tErr } = await admin
        .from('learning_trails')
        .update({
          missions: nextMissions,
          speech_rate: preset.defaultSpeechRate,
          updated_at: new Date().toISOString(),
        })
        .eq('id', trail.id)
        .select('*')
        .single();
      if (tErr) return NextResponse.json({ error: tErr.message }, { status: 500 });

      // Atualiza o Perfil Pedagógico do aluno se ainda não houver um personalizado ou se solicitado
      const { data: cust } = await admin
        .from('customers')
        .select('id, metadata')
        .eq('id', trail.customer_id)
        .eq('tenant_id', ctx.tenantId)
        .maybeSingle();
      if (cust) {
        const prevMeta = (cust.metadata && typeof cust.metadata === 'object' ? cust.metadata : {}) as Record<string, any>;
        if (!prevMeta.learning_profile || body.overwriteProfile) {
          await admin
            .from('customers')
            .update({ metadata: { ...prevMeta, learning_profile: preset.learningProfile } })
            .eq('id', cust.id);
        }
      }

      return NextResponse.json({
        success: true,
        trail: updatedTrail,
        profile: preset.learningProfile,
        addedCount: body.replaceMissions ? preset.missions.length : toAppend.length,
      });
    }

    // Ação 1D-2: carregar todas as aulas/missões de uma série (1º ao 5º Ano) na trilha do aluno
    if (body.action === 'apply_grade_pack' && body.trailId && body.gradeKey) {
      const pack = getGradePack(String(body.gradeKey));
      const { data: trail } = await admin
        .from('learning_trails')
        .select('*')
        .eq('id', body.trailId)
        .eq('tenant_id', ctx.tenantId)
        .single();
      if (!trail) return NextResponse.json({ error: 'Trilha não encontrada.' }, { status: 404 });

      const existingMissions: Mission[] = Array.isArray(trail.missions) ? trail.missions : [];
      const existingIds = new Set(existingMissions.map((m) => m.id));
      const toAppend = pack.missions.filter((m) => !existingIds.has(m.id));
      const nextMissions = [...existingMissions, ...toAppend];

      const { data: updatedTrail, error: tErr } = await admin
        .from('learning_trails')
        .update({
          missions: nextMissions,
          age_group: pack.gradeLabel,
          updated_at: new Date().toISOString(),
        })
        .eq('id', trail.id)
        .select('*')
        .single();
      if (tErr) return NextResponse.json({ error: tErr.message }, { status: 500 });

      return NextResponse.json({
        success: true,
        trail: updatedTrail,
        gradeLabel: pack.gradeLabel,
        addedCount: toAppend.length,
      });
    }

    // Ação 1E: analisar laudo/relato pedagógico (com consentimento explícito) e gerar proposta para revisão da professora
    if (body.action === 'analyze_report') {
      if (!body.consentConfirmed) {
        return NextResponse.json(
          { error: 'Confirme a autorização da família antes de analisar o documento.' },
          { status: 400 }
        );
      }
      const reportText = String(body.reportText || '').trim();
      if (reportText.length < 20) {
        return NextResponse.json(
          { error: 'Envie ou cole pelo menos um trecho descritivo do laudo ou observação pedagógica.' },
          { status: 400 }
        );
      }

      const local = analyzeReportTextLocally(reportText);
      let proposal = {
        ...local,
        usedAi: false,
        suggestedMissions: getPoolProfile(local.recommendedProfileKey).missions,
      };

      // Se GEMINI_API_KEY estiver configurada, enriquece o perfil pedagógico mantendo formato estruturado seguro
      const geminiKey = process.env.GEMINI_API_KEY;
      if (geminiKey) {
        try {
          const prompt = `Você é um especialista em neuropsicopedagogia. Analise o relato/laudo abaixo e devolva APENAS JSON válido (sem markdown) no formato:
{"recommendedProfileKey":"base_escolar|tdah_atencao|leitura_dislexia|matematica_discalculia|ansiedade_regulacao","learningProfile":{"summary":"string curta sem nomes nem dados pessoais","strengths":["string","string"],"focus_areas":["string","string"],"accommodations":["string","string"]},"detectedSignals":["string"]}
NUNCA inclua nome, CPF, telefone ou diagnóstico médico definitivo — use linguagem pedagógica e acolhedora.
TEXTO:
${reportText.slice(0, 6000)}`;

          const gRes = await fetch(
            `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${geminiKey}`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                contents: [{ parts: [{ text: prompt }] }],
                generationConfig: { temperature: 0.2 },
              }),
            }
          );
          if (gRes.ok) {
            const gJson = await gRes.json();
            const raw = gJson?.candidates?.[0]?.content?.parts?.[0]?.text || '';
            const clean = raw.replace(/```json|```/g, '').trim();
            const parsed = JSON.parse(clean);
            const validKeys = TRAIL_PROFILES_POOL.map((p) => p.key);
            const pKey = validKeys.includes(parsed.recommendedProfileKey)
              ? parsed.recommendedProfileKey
              : local.recommendedProfileKey;
            proposal = {
              recommendedProfileKey: pKey,
              learningProfile: parsed.learningProfile || local.learningProfile,
              suggestedSkills: local.suggestedSkills,
              detectedSignals: Array.isArray(parsed.detectedSignals) ? parsed.detectedSignals : local.detectedSignals,
              usedAi: true,
              suggestedMissions: getPoolProfile(pKey).missions,
            };
          }
        } catch {
          // Mantém análise determinística local sem quebrar o fluxo
        }
      }

      return NextResponse.json({ success: true, proposal });
    }

    // Ação 1F: aprovar e aplicar o plano gerado a partir do laudo/relato
    if (body.action === 'apply_report_plan' && body.trailId && body.customerId && body.proposal) {
      const { data: trail } = await admin
        .from('learning_trails')
        .select('*')
        .eq('id', body.trailId)
        .eq('tenant_id', ctx.tenantId)
        .single();
      if (!trail) return NextResponse.json({ error: 'Trilha não encontrada.' }, { status: 404 });

      const { data: cust } = await admin
        .from('customers')
        .select('id, metadata')
        .eq('id', body.customerId)
        .eq('tenant_id', ctx.tenantId)
        .single();
      if (!cust) return NextResponse.json({ error: 'Cadastro não encontrado.' }, { status: 404 });

      const prop = body.proposal;
      const preset = getPoolProfile(prop.recommendedProfileKey || 'base_escolar');
      const existingMissions: Mission[] = Array.isArray(trail.missions) ? trail.missions : [];
      const existingIds = new Set(existingMissions.map((m) => m.id));
      const newMissions = (Array.isArray(prop.suggestedMissions) ? prop.suggestedMissions : preset.missions).filter(
        (m: Mission) => !existingIds.has(m.id)
      );

      const { data: updatedTrail, error: tErr } = await admin
        .from('learning_trails')
        .update({
          missions: [...existingMissions, ...newMissions],
          speech_rate: preset.defaultSpeechRate,
          updated_at: new Date().toISOString(),
        })
        .eq('id', trail.id)
        .select('*')
        .single();
      if (tErr) return NextResponse.json({ error: tErr.message }, { status: 500 });

      const prevMeta = (cust.metadata && typeof cust.metadata === 'object' ? cust.metadata : {}) as Record<string, any>;
      const prevLong = prevMeta.learning_longitudinal || { skills: [], milestones: [] };
      const now = new Date();
      const dateStr = now.toISOString().slice(0, 10);
      const cycle = `${now.getFullYear()} · T${Math.floor(now.getMonth() / 3) + 1}`;
      const nextLongitudinal = {
        skills:
          Array.isArray(prevLong.skills) && prevLong.skills.length > 0
            ? prevLong.skills
            : prop.suggestedSkills || [],
        milestones: [
          {
            id: `ms-report-${Date.now()}`,
            date: dateStr,
            cycle,
            kind: 'laudo_devolutiva',
            title: `Trilha personalizada carregada (${preset.title})`,
            note: prop.learningProfile?.summary || 'Plano gerado e aprovado pela profissional.',
            author: ctx.profile?.full_name || 'Profissional',
          },
          ...(Array.isArray(prevLong.milestones) ? prevLong.milestones : []),
        ],
      };

      await admin
        .from('customers')
        .update({
          metadata: {
            ...prevMeta,
            learning_profile: prop.learningProfile || preset.learningProfile,
            learning_longitudinal: nextLongitudinal,
          },
        })
        .eq('id', cust.id);

      return NextResponse.json({
        success: true,
        trail: updatedTrail,
        learningProfile: prop.learningProfile || preset.learningProfile,
        longitudinal: nextLongitudinal,
      });
    }

    // Ação 2: criar/ativar trilha para um aluno/paciente (com as 4 missões iniciais validadas)
    const customerId = String(body.customerId || '').trim();
    const ageGroup = String(body.ageGroup || '8-10').trim();
    if (!customerId) {
      return NextResponse.json({ error: 'Selecione o aluno ou paciente.' }, { status: 400 });
    }

    const { data: cust } = await admin
      .from('customers')
      .select('id, name')
      .eq('id', customerId)
      .eq('tenant_id', ctx.tenantId)
      .single();
    if (!cust) return NextResponse.json({ error: 'Cadastro não encontrado.' }, { status: 404 });

    const { data: existing } = await admin
      .from('learning_trails')
      .select('*')
      .eq('tenant_id', ctx.tenantId)
      .eq('customer_id', cust.id)
      .maybeSingle();

    if (existing) {
      return NextResponse.json({ success: true, trail: existing, alreadyExists: true });
    }

    const shareToken = crypto.randomBytes(16).toString('hex');
    const { data: created, error } = await admin
      .from('learning_trails')
      .insert({
        tenant_id: ctx.tenantId,
        customer_id: cust.id,
        share_token: shareToken,
        child_name: cust.name,
        age_group: ageGroup,
        missions: NEURO_EXECUTIVE_MISSIONS,
        reviews: [],
        telemetry: [],
        check_ins: [],
        badges: [],
        speech_rate: 1,
      })
      .select('*')
      .single();

    if (error || !created) {
      return NextResponse.json({ error: error?.message || 'Erro ao criar trilha.' }, { status: 500 });
    }
    return NextResponse.json({ success: true, trail: created }, { status: 201 });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao processar trilha.' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const token = String(body.token || '').trim();
    const missionId = String(body.missionId || '').trim();
    const isReview = Boolean(body.isReview);
    const stage: TrailStage = body.stage === 'aula' ? 'aula' : 'casa';
    const rawTelemetry: StepTelemetry[] = Array.isArray(body.stepTelemetry) ? body.stepTelemetry : [];
    const stepTelemetry: StepTelemetry[] = rawTelemetry.map((t) => ({ ...t, stage: t.stage || stage }));
    const checkIn: SessionCheckIn | null = body.checkIn ? { ...body.checkIn, stage: body.checkIn.stage || stage } : null;

    if (!token || !missionId) {
      return NextResponse.json({ error: 'token e missionId são obrigatórios.' }, { status: 400 });
    }

    const admin = createAdminSupabase();
    const { data: trail } = await admin
      .from('learning_trails')
      .select('*')
      .eq('share_token', token)
      .maybeSingle();

    if (!trail) return NextResponse.json({ error: 'Trilha não encontrada.' }, { status: 404 });

    const nowIso = new Date().toISOString();
    const missions: Mission[] = Array.isArray(trail.missions) ? [...trail.missions] : [];
    const reviews: Mission[] = Array.isArray(trail.reviews) ? [...trail.reviews] : [];
    const telemetry: StepTelemetry[] = Array.isArray(trail.telemetry) ? [...trail.telemetry, ...stepTelemetry] : [...stepTelemetry];
    const checkIns: SessionCheckIn[] = Array.isArray(trail.check_ins) ? [...trail.check_ins] : [];
    const badges: EarnedBadge[] = Array.isArray(trail.badges) ? [...trail.badges] : [];

    if (checkIn) checkIns.push(checkIn);

    let completedMission: Mission | undefined;
    if (isReview) {
      const idx = reviews.findIndex((r) => r.id === missionId);
      if (idx !== -1) {
        reviews[idx] = { ...reviews[idx], completedAt: nowIso };
        completedMission = reviews[idx];
      }
    } else {
      const idx = missions.findIndex((m) => m.id === missionId);
      if (idx !== -1) {
        const prev = missions[idx];
        const nextClassAt = stage === 'aula' ? nowIso : prev.completedClassAt;
        const nextHomeAt = stage === 'casa' ? nowIso : prev.completedHomeAt;
        const bothDone = Boolean(nextClassAt && nextHomeAt);
        missions[idx] = {
          ...prev,
          ...(nextClassAt ? { completedClassAt: nextClassAt } : {}),
          ...(nextHomeAt ? { completedHomeAt: nextHomeAt } : {}),
          ...(bothDone ? { completedAt: prev.completedAt || nowIso } : {}),
        };
        completedMission = missions[idx];

        // Gera Revisão D+1 quando conclui o Par Complementar de Casa (consolidação do ciclo)
        if (stage === 'casa') {
          const alreadyHasReview = reviews.some((r) => r.sourceMissionId === missionId && !r.completedAt);
          if (!alreadyHasReview) {
            reviews.push(buildD1ReviewMission(missions[idx]));
          }
        }
      }
    }

    if (completedMission) {
      if (isReview) {
        if (!badges.some((b) => b.missionId === completedMission!.id)) {
          badges.push({
            id: `badge-rev-${Date.now()}`,
            missionId: completedMission.id,
            stage,
            name: completedMission.badgeName,
            icon: completedMission.badgeIcon,
            format: completedMission.format,
            earnedAt: nowIso,
          });
        }
      } else {
        const alreadyEarnedForStage = badges.some(
          (b) => b.missionId === completedMission!.id && (b.stage || 'casa') === stage
        );
        if (!alreadyEarnedForStage) {
          badges.push({
            id: `badge-${stage}-${Date.now()}`,
            missionId: completedMission.id,
            stage,
            name: `${completedMission.badgeName} (${stage === 'aula' ? 'Sala' : 'Casa'})`,
            icon: stage === 'aula' ? completedMission.badgeIcon : '🏡',
            format: completedMission.format,
            earnedAt: nowIso,
          });
        }
      }
    }

    const { error: updErr } = await admin
      .from('learning_trails')
      .update({
        missions,
        reviews,
        telemetry,
        check_ins: checkIns,
        badges,
        updated_at: nowIso,
      })
      .eq('id', trail.id);

    if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });

    return NextResponse.json({
      success: true,
      missions,
      reviews,
      badges,
    });
  } catch (e: any) {
    return NextResponse.json({ error: e?.message || 'Erro ao salvar sessão.' }, { status: 500 });
  }
}
