// =============================================================================
// VALIDAÇÃO AUTOMÁTICA DE VARIÁVEIS DE AMBIENTE (.ENV)
// Emite avisos em português claro caso falte alguma configuração fundamental.
// =============================================================================

export interface EnvConfig {
  supabaseUrl: string;
  supabaseAnonKey: string;
  supabaseServiceRoleKey: string;
  geminiApiKey?: string;
  appUrl: string;
}

export function validateEnv(): EnvConfig {
  const missing: string[] = [];

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const geminiApiKey = process.env.GEMINI_API_KEY;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://waarcondicionado.com.br';

  if (!supabaseUrl) missing.push('NEXT_PUBLIC_SUPABASE_URL (URL do seu projeto Supabase)');
  if (!supabaseAnonKey) missing.push('NEXT_PUBLIC_SUPABASE_ANON_KEY (Chave pública do Supabase)');
  if (!supabaseServiceRoleKey) missing.push('SUPABASE_SERVICE_ROLE_KEY (Chave mestra do Supabase)');

  if (missing.length > 0) {
    const msg = [
      '================================================================================',
      '❌ ERRO DE CONFIGURAÇÃO DO SISTEMA W.A. CENTRAL TÉCNICA',
      '--------------------------------------------------------------------------------',
      'Faltam variáveis obrigatórias no seu arquivo .env.local:',
      ...missing.map((m) => `  - ${m}`),
      '',
      '👉 COMO RESOLVER:',
      '1. Abra o arquivo .env.local na raiz do projeto (c:\\Projetos\\wa-central-tecnica\\.env.local).',
      '2. Consulte o arquivo .env.example para ver os nomes corretos.',
      '3. Preencha as chaves do seu painel Supabase e reinicie o servidor.',
      '================================================================================',
    ].join('\n');

    // Em produção no servidor, loga o erro claro sem expor segredos
    console.error(msg);
  }

  if (!geminiApiKey && typeof window === 'undefined') {
    console.warn('⚠️ AVISO: GEMINI_API_KEY não foi configurada. As funções de IA operarão no modo de regras.');
  }

  return {
    supabaseUrl: supabaseUrl || '',
    supabaseAnonKey: supabaseAnonKey || '',
    supabaseServiceRoleKey: supabaseServiceRoleKey || '',
    geminiApiKey,
    appUrl,
  };
}

export const env = validateEnv();
