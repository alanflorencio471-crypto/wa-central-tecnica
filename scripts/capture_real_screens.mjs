import { chromium } from 'playwright';
import path from 'path';
import fs from 'fs';

const OUT_DIR_NEXT = 'c:\\Projetos\\wa-central-tecnica\\public\\screenshots';
const OUT_DIR_STATIC = 'C:\\Projetos\\WAArcondicionado\\screenshots';

async function capture() {
  console.log('📸 Iniciando captura em alta resolução das telas reais...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 750 },
    deviceScaleFactor: 1.5,
  });
  const page = await context.newPage();

  // 1. Site do Cliente (Formulário Preenchido)
  console.log('1. Capturando Site Público do Cliente...');
  await page.goto('http://localhost:5000/index.html', { waitUntil: 'networkidle' });
  await page.evaluate(() => {
    const nome = document.getElementById('nome');
    const tel = document.getElementById('telefone');
    const local = document.getElementById('tipoLocal');
    const serv = document.getElementById('servico');
    const cid = document.getElementById('cidade');
    if (nome) nome.value = 'Dra. Camila - Clínica Odonto Sorriso';
    if (tel) tel.value = '(19) 99710-1131';
    if (local) local.value = 'Empresa / Comércio / Clínica / Escritório';
    if (serv) serv.value = 'Instalação / Desinstalação Padrão Fabricante';
    if (cid) cid.value = 'Indaiatuba';
    const formCard = document.querySelector('.form-card');
    if (formCard) formCard.scrollIntoView({ behavior: 'instant', block: 'center' });
  });
  await page.waitForTimeout(1000);
  const p1Next = path.join(OUT_DIR_NEXT, '1_site_cliente.png');
  const p1Static = path.join(OUT_DIR_STATIC, '1_site_cliente.png');
  await page.screenshot({ path: p1Next });
  fs.copyFileSync(p1Next, p1Static);
  console.log('   ✓ 1_site_cliente.png');

  // 2. Login na Central Técnica
  console.log('2. Realizando Login na Central Técnica...');
  await page.goto('http://localhost:3000/login', { waitUntil: 'networkidle' });
  await page.fill('input[type="email"]', 'admin@waarcondicionado.com.br');
  await page.fill('input[type="password"]', 'Admin@WA2026');
  await page.click('button[type="submit"]');
  await page.waitForTimeout(3000);

  // 3. Orçamentos & Comercial
  console.log('3. Capturando Tela de Orçamentos...');
  await page.goto('http://localhost:3000/orcamentos', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  const p2Next = path.join(OUT_DIR_NEXT, '2_orcamento.png');
  const p2Static = path.join(OUT_DIR_STATIC, '2_orcamento.png');
  await page.screenshot({ path: p2Next });
  fs.copyFileSync(p2Next, p2Static);
  console.log('   ✓ 2_orcamento.png');

  // 4. Proposta Digital
  console.log('4. Capturando Proposta Comercial Digital...');
  await page.goto('http://localhost:3000/proposta', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  const p3Next = path.join(OUT_DIR_NEXT, '3_proposta.png');
  const p3Static = path.join(OUT_DIR_STATIC, '3_proposta.png');
  await page.screenshot({ path: p3Next });
  fs.copyFileSync(p3Next, p3Static);
  console.log('   ✓ 3_proposta.png');

  // 5. Ordens de Serviço & Despacho
  console.log('5. Capturando Central de Ordens de Serviço...');
  await page.goto('http://localhost:3000/ordens-servico', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  const p4Next = path.join(OUT_DIR_NEXT, '4_ordens_servico.png');
  const p4Static = path.join(OUT_DIR_STATIC, '4_ordens_servico.png');
  await page.screenshot({ path: p4Next });
  fs.copyFileSync(p4Next, p4Static);
  console.log('   ✓ 4_ordens_servico.png');

  // 6. Rastreamento do Cliente
  console.log('6. Capturando Portal de Acompanhamento ao Vivo...');
  await page.goto('http://localhost:3000/acompanhar', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  const p5Next = path.join(OUT_DIR_NEXT, '5_rastreio.png');
  const p5Static = path.join(OUT_DIR_STATIC, '5_rastreio.png');
  await page.screenshot({ path: p5Next });
  fs.copyFileSync(p5Next, p5Static);
  console.log('   ✓ 5_rastreio.png');

  // 7. Estoque Auditável (Galpão vs Van)
  console.log('7. Capturando Gestão de Estoque...');
  await page.goto('http://localhost:3000/estoque', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);
  const p6Next = path.join(OUT_DIR_NEXT, '6_estoque.png');
  const p6Static = path.join(OUT_DIR_STATIC, '6_estoque.png');
  await page.screenshot({ path: p6Next });
  fs.copyFileSync(p6Next, p6Static);
  console.log('   ✓ 6_estoque.png');

  await browser.close();
  console.log('🎉 Todas as telas reais foram capturadas com sucesso!');
}

capture().catch(console.error);
