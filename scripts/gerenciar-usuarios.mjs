import { createClient } from '@supabase/supabase-js';
import fs from 'node:fs';
import path from 'node:path';

// Carrega .env.local
const envPath = path.resolve(process.cwd(), '.env.local');
if (fs.existsSync(envPath)) {
  const envContent = fs.readFileSync(envPath, 'utf-8');
  for (const line of envContent.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx !== -1) {
      const key = trimmed.slice(0, eqIdx).trim();
      const val = trimmed.slice(eqIdx + 1).trim();
      if (!process.env[key]) process.env[key] = val;
    }
  }
}

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('❌ SUPABASE_URL ou SUPABASE_SERVICE_ROLE_KEY não configurados.');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

// Argumentos da linha de comando: node scripts/gerenciar-usuarios.mjs <email> <nova_senha>
const [,, targetEmail, newPassword] = process.argv;

async function run() {
  if (!targetEmail) {
    console.log('\n📋 LISTA DE USUÁRIOS ATUAIS NO SUPABASE AUTH:');
    const { data: { users }, error } = await supabase.auth.admin.listUsers();
    if (error) {
      console.error('Erro ao listar:', error.message);
      return;
    }
    users.forEach((u, i) => {
      console.log(`${i + 1}. E-mail: ${u.email} | Nome: ${u.user_metadata?.full_name || 'N/I'} | ID: ${u.id}`);
    });
    console.log('\n💡 Para alterar a senha de alguém:');
    console.log('   node scripts/gerenciar-usuarios.mjs <email> <nova_senha>\n');
    return;
  }

  if (!newPassword || newPassword.length < 6) {
    console.error('❌ A senha precisa ter pelo menos 6 caracteres.');
    return;
  }

  const { data: { users } } = await supabase.auth.admin.listUsers();
  const found = users.find(u => u.email?.toLowerCase() === targetEmail.toLowerCase());

  if (found) {
    const { error: updateErr } = await supabase.auth.admin.updateUserById(found.id, {
      password: newPassword,
    });
    if (updateErr) {
      console.error('❌ Erro ao atualizar senha:', updateErr.message);
    } else {
      console.log(`✅ Senha do usuário [${found.email}] atualizada com sucesso!`);
    }
  } else {
    // Cria novo usuário se não existir
    const { data: newUser, error: createErr } = await supabase.auth.admin.createUser({
      email: targetEmail,
      password: newPassword,
      email_confirm: true,
      user_metadata: { full_name: targetEmail.split('@')[0] },
    });
    if (createErr) {
      console.error('❌ Erro ao criar usuário:', createErr.message);
    } else {
      console.log(`✅ Novo usuário [${newUser.user.email}] criado e confirmado com sucesso!`);
    }
  }
}

run();
