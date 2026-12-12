/**
 * Script de validação para ambiente de HOMOLOGAÇÃO.
 * Carrega .env.homolog (ou .env.local) e ABORTA imediatamente se o destino for produção (bluqoskbzwylkaogijoq).
 */
import fs from 'node:fs';
import path from 'node:path';

const PRODUCTION_REF = 'bluqoskbzwylkaogijoq';
const envFile = fs.existsSync(path.join(process.cwd(), '.env.homolog'))
  ? path.join(process.cwd(), '.env.homolog')
  : path.join(process.cwd(), '.env.local');

const env = {};
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const idx = line.indexOf('=');
    if (idx > 0) env[line.slice(0, idx).trim()] = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
  }
}

const targetUrl = process.env.TEST_SUPABASE_URL || env.TEST_SUPABASE_URL || env.NEXT_PUBLIC_SUPABASE_URL || '';
if (!targetUrl) {
  console.error('ERRO: Nenhuma URL Supabase configurada. Configure .env.homolog ou TEST_SUPABASE_URL.');
  process.exit(1);
}

const hostname = new URL(targetUrl).hostname;
if (hostname.startsWith(PRODUCTION_REF)) {
  console.error(`TRAVA DE PRODUÇÃO ACIONADA: destino ${hostname} pertence à produção (${PRODUCTION_REF}). Gravações abortadas.`);
  process.exit(2);
}

console.log(`Destino de homologação confirmado: ${hostname} (arquivo: ${path.basename(envFile)}).`);
