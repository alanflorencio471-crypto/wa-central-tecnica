import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const PRODUCTION_REF = 'bluqoskbzwylkaogijoq';
const envPath = path.join(process.cwd(), '.env.homolog');
if (!fs.existsSync(envPath)) {
  console.error('ERRO: .env.homolog não encontrado.');
  process.exit(1);
}

const homologEnv = {};
for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
  const idx = line.indexOf('=');
  if (idx > 0 && !line.trim().startsWith('#')) {
    homologEnv[line.slice(0, idx).trim()] = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
  }
}

const host = new URL(homologEnv.NEXT_PUBLIC_SUPABASE_URL).hostname;
if (host.startsWith(PRODUCTION_REF)) {
  console.error(`TRAVA DE PRODUÇÃO: abortado (${host}).`);
  process.exit(2);
}

console.log(`Subindo Next.js em HOMOLOGAÇÃO (${host}) na porta 3001...`);
const mergedEnv = {
  ...process.env,
  ...homologEnv,
  NEXT_PUBLIC_APP_URL: 'http://localhost:3001',
};

const child = spawn(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['next', 'dev', '-p', '3001'],
  { env: mergedEnv, stdio: 'inherit', shell: process.platform === 'win32' }
);

child.on('exit', (code) => process.exit(code ?? 0));
