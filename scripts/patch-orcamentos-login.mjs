import fs from 'node:fs';

const filePath = 'C:/Projetos/WAArcondicionado/orcamentos.html';
let content = fs.readFileSync(filePath, 'utf-8');

const targetStr = content.substring(
  content.indexOf('// =========================================================================\r\n  // 0. LOGIN DOS 4 USUÁRIOS'),
  content.indexOf('function sairSistema()')
);

const newLoginLogic = `// =========================================================================
  // 0. AUTENTICAÇÃO SEGURA VIA SUPABASE AUTH (CENTRAL TÉCNICA)
  // =========================================================================
  const API_ECOSSISTEMA = window.location.origin.includes('localhost')
    ? 'http://localhost:3000/manual'
    : (window.location.origin.includes('waarcondicionado.com.br') || window.location.origin.includes('wa-central-tecnica'))
      ? '/manual'
      : 'https://wa-central-tecnica.vercel.app/manual';

  let operadorAtual = sessionStorage.getItem("wa_op") || "";
  function verificarSessao() {
    document.getElementById("login-screen").style.display = operadorAtual ? "none" : "flex";
    document.getElementById("app-wrapper").style.display = operadorAtual ? "block" : "none";
    if (operadorAtual) document.getElementById("op-nome").innerText = operadorAtual;
  }

  async function fazerLogin() {
    const u = document.getElementById("login-user").value.trim();
    const p = document.getElementById("login-pass").value.trim();
    const erroEl = document.getElementById("login-erro");
    const btnEl = document.querySelector(".login-card button");

    if (!u || !p) {
      erroEl.innerText = "Por favor, digite seu usuário/e-mail e senha.";
      erroEl.style.display = "block";
      return;
    }

    try {
      if (btnEl) btnEl.innerText = "Autenticando...";
      erroEl.style.display = "none";

      const res = await fetch(\`\${API_ECOSSISTEMA}/api/auth/login\`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: u, password: p })
      });

      const data = await res.json();

      if (res.ok && data.success) {
        operadorAtual = data.user?.name || u;
        sessionStorage.setItem("wa_op", operadorAtual);
        verificarSessao();
        carregarCatalogoCentralTecnica();
      } else {
        erroEl.innerText = data.error || "Usuário ou senha incorretos no Supabase.";
        erroEl.style.display = "block";
      }
    } catch (err) {
      console.error(err);
      erroEl.innerText = "Erro ao conectar com a Central Técnica.";
      erroEl.style.display = "block";
    } finally {
      if (btnEl) btnEl.innerText = "Entrar";
    }
  }

  `;

content = content.replace(targetStr, newLoginLogic);
fs.writeFileSync(filePath, content, 'utf-8');
console.log('✅ orcamentos.html atualizado para Supabase Auth!');
