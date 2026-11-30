import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

// Arquivo de links e diretório de saída
const DEFAULT_LINKS_FILE = 'C:\\Users\\Visitante\\Downloads\\links samsung.txt';
const OUTPUT_BASE_DIR = path.resolve(process.cwd(), 'downloads-temp', 'pdfs');

// Utilitário de sleep
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Mapeamento de letras da Samsung para o ano de lançamento
const YEAR_LETTER_MAP = {
  'F': 2013,
  'H': 2014,
  'J': 2015,
  'K': 2016,
  'M': 2017,
  'N': 2018,
  'R': 2019,
  'T': 2020,
  'A': 2021,
  'B': 2022,
  'C': 2023,
  'D': 2024
};

// Extrai o código do modelo da URL Samsung
function extractModelCode(url) {
  try {
    const parsed = new URL(url.trim());
    const match = parsed.pathname.match(/\/support\/model\/([^?#]+)/i);
    if (match && match[1]) {
      return match[1].replace(/\/+$/, '').trim();
    }
    const segments = parsed.pathname.split('/').filter(Boolean);
    return segments[segments.length - 1] || 'UNKNOWN_MODEL';
  } catch {
    return 'UNKNOWN_MODEL';
  }
}

// Identifica o ano e a idade estimada do modelo Samsung
function getModelYearInfo(modelCode) {
  const currentYear = new Date().getFullYear();
  let yearLetter = null;
  let year = null;

  // 1. Padrão RAC Residencial: AR + 2 dígitos capacidade + Letra do Ano (ex: AR09CVFAMWKNAZ -> C / 2023)
  const p1 = modelCode.match(/^AR(09|10|12|18|24)([A-Z])/i);
  if (p1) {
    yearLetter = p1[2].toUpperCase();
    year = YEAR_LETTER_MAP[yearLetter] || null;
  }

  // 2. Padrão RAC Triangular / Antigo: AR + série (ex: AR60H12... -> H / 2014)
  if (!year) {
    const p2 = modelCode.match(/^AR(\d{2})([A-Z])\d{2}/i);
    if (p2) {
      yearLetter = p2[2].toUpperCase();
      year = YEAR_LETTER_MAP[yearLetter] || null;
    }
  }

  // 3. Padrão Comercial / Cassete: AC + 3 dígitos capacidade + Letra do Ano (ex: AC036HE4DKG -> H / 2014)
  if (!year) {
    const p3 = modelCode.match(/^AC\d{3}([A-Z])/i);
    if (p3) {
      yearLetter = p3[1].toUpperCase();
      year = YEAR_LETTER_MAP[yearLetter] || null;
    }
  }

  // 4. Outros formatos de climatizadores / Multi / VRF
  if (!year) {
    const p4 = modelCode.match(/^[A-Z]{2}\d{2,3}([A-Z])/i);
    if (p4) {
      yearLetter = p4[1].toUpperCase();
      year = YEAR_LETTER_MAP[yearLetter] || null;
    }
  }

  const age = year ? currentYear - year : null;

  return {
    year,
    yearLetter,
    age
  };
}

// Sanitiza o nome da pasta para sistemas de arquivos
function sanitizeFolderName(name) {
  return name.replace(/[/\\?%*:|"<>]/g, '_').trim();
}

// Sanitiza nome de arquivo
function sanitizeFileName(name) {
  return name.replace(/[/\\?%*:|"<>]/g, '_').trim();
}

// Extrai o nome de arquivo do PDF a partir da URL ou Content-Disposition
function extractFileName(pdfUrl, contentDisposition, index = 1) {
  try {
    const urlObj = new URL(pdfUrl);
    const vpath = urlObj.searchParams.get('VPath');
    if (vpath) {
      const decodedVpath = decodeURIComponent(vpath);
      const name = decodedVpath.split(/[\/\\]/).pop();
      if (name && name.toLowerCase().endsWith('.pdf')) {
        return sanitizeFileName(name);
      }
    }

    if (contentDisposition) {
      const match = contentDisposition.match(/filename\*?=(?:UTF-8'')?["']?([^"';\r\n]+)["']?/i);
      if (match && match[1]) {
        let name = decodeURIComponent(match[1].trim());
        name = name.split(/[\/\\]/).pop();
        if (name) {
          if (!name.toLowerCase().endsWith('.pdf')) name += '.pdf';
          return sanitizeFileName(name);
        }
      }
    }

    const pathname = urlObj.pathname;
    const baseName = pathname.split('/').filter(Boolean).pop();
    if (baseName && baseName.toLowerCase().endsWith('.pdf')) {
      return sanitizeFileName(baseName);
    }
  } catch {}

  return `manual_${index}.pdf`;
}

// Faz o download de uma URL de PDF
async function downloadPdf(pdfUrl, destFilePath) {
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    'Accept': 'application/pdf,*/*;q=0.9',
    'Referer': 'https://www.samsung.com/'
  };

  const response = await fetch(pdfUrl, { headers });
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText}`);
  }

  const contentDisposition = response.headers.get('content-disposition');
  const arrayBuffer = await response.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (buffer.length < 500) {
    const preview = buffer.toString('utf-8', 0, 200);
    if (preview.includes('<!DOCTYPE') || preview.includes('<html')) {
      throw new Error('Resposta retornou HTML em vez de arquivo PDF');
    }
  }

  fs.mkdirSync(path.dirname(destFilePath), { recursive: true });
  fs.writeFileSync(destFilePath, buffer);

  return {
    bytes: buffer.length,
    contentDisposition
  };
}

// Analisa argumentos da linha de comando
function parseArgs() {
  const args = process.argv.slice(2);
  let limit = null;
  let start = 0;
  let skipExisting = false;
  let file = DEFAULT_LINKS_FILE;
  // Por padrão, filtra até 10 anos de idade (2016-2026)
  let maxAge = 10;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--test') {
      limit = 3;
    } else if (arg === '--limit' && args[i + 1]) {
      limit = parseInt(args[++i], 10);
    } else if (arg.startsWith('--limit=')) {
      limit = parseInt(arg.split('=')[1], 10);
    } else if (arg === '--start' && args[i + 1]) {
      start = parseInt(args[++i], 10);
    } else if (arg.startsWith('--start=')) {
      start = parseInt(arg.split('=')[1], 10);
    } else if (arg === '--skip-existing') {
      skipExisting = true;
    } else if (arg === '--file' && args[i + 1]) {
      file = args[++i];
    } else if (arg.startsWith('--file=')) {
      file = arg.split('=')[1];
    } else if (arg === '--max-age' && args[i + 1]) {
      maxAge = parseInt(args[++i], 10);
    } else if (arg.startsWith('--max-age=')) {
      maxAge = parseInt(arg.split('=')[1], 10);
    } else if (arg === '--all-years' || arg === '--no-filter') {
      maxAge = null;
    }
  }

  return { limit, start, skipExisting, file, maxAge };
}

async function main() {
  const { limit, start, skipExisting, file, maxAge } = parseArgs();
  const currentYear = new Date().getFullYear();
  const minYear = maxAge !== null ? currentYear - maxAge : null;

  console.log('='.repeat(70));
  console.log('📥 SCRIPT DE DOWNLOAD DE MANUAIS SAMSUNG (PLAYWRIGHT)');
  console.log('='.repeat(70));
  console.log(`📄 Arquivo de links:  ${file}`);
  console.log(`📁 Pasta de destino:   ${OUTPUT_BASE_DIR}`);
  if (maxAge !== null) {
    console.log(`⏱️ Filtro de idade:    Máquinas com no máximo ${maxAge} anos (ano >= ${minYear})`);
  } else {
    console.log(`⏱️ Filtro de idade:    Desativado (todos os anos)`);
  }
  if (limit) console.log(`🎯 Modo Limitado:      Processando até ${limit} links (a partir do índice ${start})`);
  else console.log(`🚀 Modo Completo:      Processando todos os links (a partir do índice ${start})`);
  if (skipExisting) console.log(`⏩ Pular existentes:   Ativado`);
  console.log('='.repeat(70) + '\n');

  if (!fs.existsSync(file)) {
    console.error(`❌ Arquivo não encontrado: ${file}`);
    process.exit(1);
  }

  const rawLines = fs.readFileSync(file, 'utf-8').split(/\r?\n/);
  const allUrls = rawLines
    .map(line => line.trim())
    .filter(line => line.length > 0 && line.startsWith('http'));

  console.log(`📋 Total de URLs encontradas no arquivo: ${allUrls.length}`);

  // Filtragem inicial por ano/idade
  const filteredItems = [];
  const ignoredOldItems = [];

  for (const url of allUrls) {
    const model = extractModelCode(url);
    const yearInfo = getModelYearInfo(model);

    if (maxAge !== null && yearInfo.year && yearInfo.year < minYear) {
      ignoredOldItems.push({ url, model, ...yearInfo });
    } else {
      filteredItems.push({ url, model, ...yearInfo });
    }
  }

  if (maxAge !== null) {
    console.log(`✅ Modelos selecionados (até ${maxAge} anos / >= ${minYear}): ${filteredItems.length}`);
    console.log(`⏭️ Modelos antigos ignorados (> ${maxAge} anos / < ${minYear}): ${ignoredOldItems.length}`);
  }

  let targetItems = filteredItems.slice(start);
  if (limit && limit > 0) {
    targetItems = targetItems.slice(0, limit);
  }

  console.log(`🎯 Modelos a processar nesta rodada: ${targetItems.length}\n`);

  if (targetItems.length === 0) {
    console.log('Nenhum modelo para processar com os filtros atuais.');
    return;
  }

  // Relatórios de execução
  const results = {
    downloaded: [], // { model, year, count, files, totalBytes, url }
    notFound: [],   // { model, year, url, reason }
    errors: [],     // { model, year, url, error }
    skipped: []     // { model, year, url, existingFiles }
  };

  // Inicializa o browser Playwright
  console.log('🌐 Inicializando navegador Chromium...');
  const browser = await chromium.launch({
    headless: true,
    args: ['--disable-blink-features=AutomationControlled', '--no-sandbox']
  });

  const context = await browser.newContext({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    viewport: { width: 1280, height: 800 }
  });

  const page = await context.newPage();

  try {
    for (let i = 0; i < targetItems.length; i++) {
      const item = targetItems[i];
      const currentUrl = item.url;
      const modelCode = item.model;
      const yearStr = item.year ? `${item.year} (~${item.age} anos)` : 'Ano N/D';
      const folderName = sanitizeFolderName(modelCode);
      const modelOutDir = path.join(OUTPUT_BASE_DIR, folderName);
      const itemNumber = i + 1;
      const totalItems = targetItems.length;

      console.log(`\n----------------------------------------------------------------------`);
      console.log(`[${itemNumber}/${totalItems}] Modelo: ${modelCode} [${yearStr}]`);
      console.log(`🔗 URL: ${currentUrl}`);
      console.log(`📁 Destino: ${modelOutDir}`);

      // Verifica se já existem arquivos baixados caso skipExisting esteja ativo
      if (skipExisting && fs.existsSync(modelOutDir)) {
        const existing = fs.readdirSync(modelOutDir).filter(f => f.toLowerCase().endsWith('.pdf'));
        if (existing.length > 0) {
          console.log(`⏩ Já existem ${existing.length} PDF(s) baixados. Pulando modelo.`);
          results.skipped.push({ model: modelCode, year: item.year, url: currentUrl, existingFiles: existing });
          continue;
        }
      }

      try {
        // 1. Navega até a página do modelo
        console.log('⏳ Carregando página de suporte...');
        await page.goto(currentUrl, { waitUntil: 'domcontentloaded', timeout: 35000 });
        
        await page.waitForTimeout(3000);

        // Fecha banner de cookies se existir
        try {
          const cookieBtn = await page.$('#truste-consent-button, button:has-text("Aceitar"), button:has-text("Concordo")');
          if (cookieBtn && (await cookieBtn.isVisible())) {
            await cookieBtn.click().catch(() => {});
          }
        } catch {}

        // 2. Rola até a seção de manuais/downloads
        await page.evaluate(() => {
          const section = document.querySelector('#downloads, .su-g-manual-download, .manuals-downloads, [id*="manual"]');
          if (section) {
            section.scrollIntoView({ behavior: 'smooth' });
          } else {
            window.scrollTo(0, document.body.scrollHeight / 2);
          }
        });
        await page.waitForTimeout(2000);

        // 3. Expande "Ver mais" se existir
        try {
          const moreButtons = await page.$$('button:has-text("Ver mais"), button:has-text("Carregar mais"), .manuals-downloads__more-btn, [data-an-la*="see more"]');
          for (const btn of moreButtons) {
            if (await btn.isVisible()) {
              console.log('   ➕ Clicando em "Ver mais" para expandir lista de manuais...');
              await btn.click().catch(() => {});
              await page.waitForTimeout(1500);
            }
          }
        } catch {}

        // 4. Localiza links de manuais e PDFs
        const rawFoundLinks = await page.evaluate(() => {
          const anchors = Array.from(document.querySelectorAll('a'));
          const found = [];

          for (const a of anchors) {
            const href = a.href || '';
            const text = (a.innerText || '').trim();
            const title = (a.getAttribute('title') || '').trim();
            const parentItem = a.closest('.manuals-downloads__item, .manuals-downloads__item-box, li');
            const itemTitle = parentItem?.querySelector('.manuals-downloads__title, strong, h3, h4')?.innerText?.trim() || '';

            if (href.endsWith('#downloads') || href.endsWith('#') || href.startsWith('javascript:')) {
              continue;
            }

            const isPdfUrl = href.toLowerCase().includes('.pdf') || 
                             href.includes('ContentsFile.aspx') || 
                             href.includes('downloadfile') ||
                             href.includes('downloadcenter.samsung.com');

            const isDownloadText = /^(baixar|download|user manual|manual do usu[aá]rio|guia|manual)$/i.test(text);

            if (isPdfUrl || (isDownloadText && href.startsWith('http'))) {
              found.push({
                href,
                text,
                title,
                itemTitle
              });
            }
          }
          return found;
        });

        // Deduplica links por URL
        const uniqueLinks = [];
        const seenHrefs = new Set();
        for (const linkObj of rawFoundLinks) {
          if (!seenHrefs.has(linkObj.href)) {
            seenHrefs.add(linkObj.href);
            uniqueLinks.push(linkObj);
          }
        }

        if (uniqueLinks.length === 0) {
          console.log(`⚠️ Nenhum link de manual/PDF encontrado na página.`);
          results.notFound.push({
            model: modelCode,
            year: item.year,
            url: currentUrl,
            reason: 'Nenhum PDF ou botão de download detectado no suporte Samsung'
          });
        } else {
          console.log(`🔍 Encontrado(s) ${uniqueLinks.length} arquivo(s) de manual para download:`);
          const downloadedFiles = [];
          let totalBytes = 0;

          fs.mkdirSync(modelOutDir, { recursive: true });

          for (let lIdx = 0; lIdx < uniqueLinks.length; lIdx++) {
            const linkObj = uniqueLinks[lIdx];
            const candidateName = extractFileName(linkObj.href, null, lIdx + 1);
            const targetFilePath = path.join(modelOutDir, candidateName);

            console.log(`   ⬇️ [${lIdx + 1}/${uniqueLinks.length}] Baixando: ${candidateName}...`);

            try {
              const dlResult = await downloadPdf(linkObj.href, targetFilePath);
              const mb = (dlResult.bytes / (1024 * 1024)).toFixed(2);
              console.log(`      ✅ Sucesso! (${mb} MB salvo em ${candidateName})`);
              
              downloadedFiles.push({
                fileName: candidateName,
                bytes: dlResult.bytes,
                url: linkObj.href
              });
              totalBytes += dlResult.bytes;
            } catch (dlErr) {
              console.error(`      ❌ Erro ao baixar ${candidateName}:`, dlErr.message);
            }
          }

          if (downloadedFiles.length > 0) {
            results.downloaded.push({
              model: modelCode,
              year: item.year,
              count: downloadedFiles.length,
              files: downloadedFiles.map(f => f.fileName),
              totalBytes,
              url: currentUrl
            });
            console.log(`✅ [OK] Total de ${downloadedFiles.length} PDF(s) baixado(s) com sucesso para ${modelCode}.`);
          } else {
            console.log(`⚠️ Links foram detectados mas nenhum download foi concluído com êxito.`);
            results.notFound.push({
              model: modelCode,
              year: item.year,
              url: currentUrl,
              reason: 'Links identificados falharam durante o download'
            });
          }
        }

      } catch (pageErr) {
        console.error(`❌ Erro no processamento do modelo ${modelCode}:`, pageErr.message);
        results.errors.push({
          model: modelCode,
          year: item.year,
          url: currentUrl,
          error: pageErr.message
        });
      }

      // Pausa de 2 segundos entre os modelos
      if (i < targetItems.length - 1) {
        console.log(`⏱️ Pausando 2 segundos antes do próximo modelo...`);
        await sleep(2000);
      }
    }

  } finally {
    await browser.close();
    console.log('\n🛑 Navegador finalizado.');
  }

  // ======================================================================
  // RELATÓRIO FINAL
  // ======================================================================
  console.log('\n' + '='.repeat(70));
  console.log('📊 RELATÓRIO FINAL DE EXECUÇÃO');
  console.log('='.repeat(70));
  console.log(`Total de links no arquivo:        ${allUrls.length}`);
  if (maxAge !== null) {
    console.log(`Filtro de idade aplicado:         Até ${maxAge} anos (>= ${minYear})`);
    console.log(`Modelos antigos ignorados:        ${ignoredOldItems.length}`);
  }
  console.log(`Modelos processados nesta rodada: ${targetItems.length}`);
  console.log(`✅ Modelos com PDF baixado:       ${results.downloaded.length}`);
  console.log(`⚠️ Modelos sem PDF encontrado:    ${results.notFound.length}`);
  console.log(`❌ Modelos com erro/timeout:      ${results.errors.length}`);
  if (results.skipped.length > 0) {
    console.log(`⏩ Modelos pulados (já baixados): ${results.skipped.length}`);
  }

  if (results.downloaded.length > 0) {
    console.log('\n--- MODELOS COM PDF BAIXADO ---');
    for (const item of results.downloaded) {
      const mb = (item.totalBytes / (1024 * 1024)).toFixed(2);
      const y = item.year ? `[${item.year}]` : '';
      console.log(` ✅ ${item.model.padEnd(22)} ${y.padEnd(8)} | ${item.count} PDF(s) | ${mb} MB | [${item.files.join(', ')}]`);
    }
  }

  if (results.notFound.length > 0) {
    console.log('\n--- MODELOS SEM PDF ENCONTRADO ---');
    for (const item of results.notFound) {
      const y = item.year ? `[${item.year}]` : '';
      console.log(` ⚠️ ${item.model.padEnd(22)} ${y.padEnd(8)} | ${item.reason}`);
    }
  }

  if (results.errors.length > 0) {
    console.log('\n--- MODELOS COM ERRO / TIMEOUT ---');
    for (const item of results.errors) {
      const y = item.year ? `[${item.year}]` : '';
      console.log(` ❌ ${item.model.padEnd(22)} ${y.padEnd(8)} | ${item.error}`);
    }
  }

  console.log('='.repeat(70) + '\n');
}

main().catch(err => {
  console.error('Erro fatal:', err);
  process.exit(1);
});
