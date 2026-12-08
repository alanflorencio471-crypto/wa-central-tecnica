'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';
import { HelpCircle, X, BookOpen, CheckCircle2, Lightbulb } from 'lucide-react';

interface PageGuide {
  title: string;
  summary: string;
  steps: string[];
  tip: string;
}

const PAGE_GUIDES: Array<{ match: string; guide: PageGuide }> = [
  {
    match: '/dashboard',
    guide: {
      title: 'Manual — Hoje (Painel Inicial)',
      summary: 'Visão rápida do que exige ação imediata hoje: leads novos, orçamentos em negociação e atendimentos em campo.',
      steps: [
        'Confira os cards do topo para ver valores em negociação, aprovados e atendimentos sem data.',
        'Na coluna Comercial, clique no cliente para abrir o orçamento ou cobrar resposta no WhatsApp.',
        'Na coluna Operação, acompanhe os selos ao vivo (A Caminho / Em Execução) e clique em Abrir Agenda para escalar técnicos.',
      ],
      tip: 'Use esta tela toda manhã para priorizar o que vira faturamento no dia.',
    },
  },
  {
    match: '/clientes',
    guide: {
      title: 'Manual — Portfólio de Clientes',
      summary: 'Cadastro centralizado de clientes com CPF/CNPJ, WhatsApp, e-mail e histórico de OSs e faturamento.',
      steps: [
        'Clique em "+ Novo Cliente" para cadastrar um cliente manualmente com CPF/CNPJ (usado na emissão de NFS-e).',
        'Use a barra de busca para localizar rapidamente por nome, CNPJ, telefone ou cidade.',
        'Clique em "WhatsApp" para abrir conversa direta ou em "Editar" para atualizar endereço e observações.',
      ],
      tip: 'Manter CPF/CNPJ e e-mail preenchidos aqui agiliza a emissão de Nota Fiscal no Financeiro.',
    },
  },
  {
    match: '/orcamentos',
    guide: {
      title: 'Manual — Orçamentos',
      summary: 'Receba pedidos do site, monte propostas profissionais com cálculo automático e acompanhe aprovações.',
      steps: [
        'Novos pedidos do site entram como "Pendente". Clique para revisar itens, valores e condição PIX.',
        'Clique em "Enviar no WhatsApp" para mandar o link interativo da proposta ao cliente.',
        'Quando o cliente aprovar, altere para "Aprovado" (gera automaticamente a Ordem de Serviço na Agenda).',
        'Se o cliente recusar, registre o motivo obrigatório para melhorar suas próximas propostas.',
      ],
      tip: 'Use o link público /manual/solicitar?empresa=SEU-SLUG nos anúncios para capturar leads com UTM automático.',
    },
  },
  {
    match: '/portfolio',
    guide: {
      title: 'Manual — Visão Funil',
      summary: 'Acompanhe visualmente o funil comercial (Leads → Em Negociação → Aprovados → Recusados).',
      steps: [
        'Identifique orçamentos parados há mais tempo e faça follow-up no WhatsApp.',
        'Use os filtros para enxergar taxa de conversão e valor total em aberto.',
      ],
      tip: 'Revise o funil 2x por semana para não deixar dinheiro parado na mesa.',
    },
  },
  {
    match: '/marketing',
    guide: {
      title: 'Manual — Marketing & Campanhas',
      summary: 'Controle gastos de Google Ads e Meta Ads, cliques, leads e retorno sobre investimento (ROAS).',
      steps: [
        'Clique em "+ Nova Campanha" para lançar um relatório ou em "Sincronizar API" quando tiver Google/Meta conectados.',
        'Clique em "Enviar p/ Reembolso" para lançar o gasto automaticamente no Financeiro.',
        'Gere o Relatório Executivo em PDF para prestar contas aos sócios.',
      ],
      tip: 'Compare sempre o valor investido com o faturamento aprovado no mesmo mês.',
    },
  },
  {
    match: '/precos',
    guide: {
      title: 'Manual — Tabela de Preços',
      summary: 'Defina preços padrão de instalação, manutenção, visita técnica e margem para agilizar orçamentos.',
      steps: [
        'Ajuste os valores base por capacidade/serviço e clique em Salvar.',
        'Os novos valores passam a ser aplicados automaticamente nos próximos orçamentos.',
      ],
      tip: 'Mantenha a tabela atualizada para que toda a equipe comercial orce com o mesmo padrão.',
    },
  },
  {
    match: '/agenda',
    guide: {
      title: 'Manual — Agenda & Escala',
      summary: 'Defina data, período (manhã/tarde/noite) e técnico responsável por cada atendimento aprovado.',
      steps: [
        'Na coluna "Aguardando data", clique em "Definir data" ou envie o link de agendamento para o cliente escolher.',
        'Nos atendimentos agendados, selecione o Técnico no seletor inline.',
        'Clique em "Link Técnico" para enviar no WhatsApp o link de campo SEM LOGIN direto para o celular do técnico.',
      ],
      tip: 'Na aba "Disponibilidade", bloqueie dias cheios ou feriados para evitar conflitos.',
    },
  },
  {
    match: '/ordens-servico',
    guide: {
      title: 'Manual — Ordens de Serviço (OS)',
      summary: 'Acompanhe a execução em campo: status ao vivo, fotos Antes/Depois ilimitadas, imprevistos e assinatura.',
      steps: [
        'Clique em "Link Técnico" na linha da OS para enviar o acesso sem login no WhatsApp do técnico.',
        'Clique em "Executar" para atualizar status (A Caminho → Em Execução → Concluir & Assinar).',
        'Na aba Fotos, selecione quantas fotos quiser da galeria de uma vez (sem limite) para Antes e Depois.',
        'Ao concluir com assinatura do cliente, o Laudo PDF fica liberado automaticamente.',
      ],
      tip: 'O cliente pode acompanhar tudo em tempo real pelo link "Portal do Cliente" dentro de Detalhes.',
    },
  },
  {
    match: '/financeiro',
    guide: {
      title: 'Manual — Financeiro, Cobranças & NFS-e',
      summary: 'Controle receitas, despesas, pagamentos parciais, comissão/participação, cobranças PIX/Asaas e emissão de NFS-e.',
      steps: [
        'Use "+ Novo Lançamento" ou "Importar OS/Contratos" para trazer os atendimentos do mês.',
        'Clique em "Cobrar" para gerar PIX Taxa Zero (direto no seu banco) ou cobrança Asaas (com baixa automática).',
        'Clique em "NFS-e" para emitir a Nota Fiscal pela API (Nuvem Fiscal/Asaas) ou copiar os dados para o Emissor Nacional MEI.',
        'Para pagamentos em 2x (ex.: 50% sinal + 50% entrega), use "+ Parcial" na mesma linha.',
      ],
      tip: 'Configure sua Chave PIX e seu emissor de NFS-e em Gestão → Minha Empresa.',
    },
  },
  {
    match: '/configuracoes',
    guide: {
      title: 'Manual — Minha Empresa',
      summary: 'Configure identidade da empresa (nome, CNPJ, WhatsApp, PIX, garantia) e integrações de Pagamentos & NFS-e.',
      steps: [
        'Preencha Nome, CNPJ, WhatsApp oficial e Chave PIX — esses dados aparecem nas propostas, laudos e PIX Taxa Zero.',
        'No bloco "Pagamentos & NFS-e", escolha o emissor de nota (Nuvem Fiscal MEI, Asaas ou Manual) e salve suas credenciais.',
        'Se usar Nuvem Fiscal com Certificado Digital A1, envie o arquivo .pfx e a senha no bloco indicado.',
      ],
      tip: 'Cada empresa da plataforma tem suas próprias configurações 100% isoladas.',
    },
  },
  {
    match: '/admin',
    guide: {
      title: 'Manual — Equipe & Cadastros',
      summary: 'Cadastre administradores, orçamentistas e técnicos da sua empresa, redefina senhas e gerencie acessos.',
      steps: [
        'Preencha nome, e-mail, WhatsApp, senha inicial e perfil (Administrador, Orçamentista ou Técnico).',
        'O usuário já fica vinculado automaticamente à sua empresa.',
        'Use os botões da lista para bloquear acesso, trocar senha ou remover um colaborador.',
      ],
      tip: 'Técnicos não enxergam valores financeiros nem o menu de Gestão.',
    },
  },
  {
    match: '/contratos',
    guide: {
      title: 'Manual — Contratos Corporativos',
      summary: 'Crie contratos B2B com proposta executiva de 2 páginas, contrato completo e proteção por PIN do CNPJ.',
      steps: [
        'Cadastre o contrato com contratante, CNPJ, valor mensal/ciclo e escopo.',
        'Envie o link protegido pelo WhatsApp — o cliente acessa informando os 3 primeiros dígitos do CNPJ.',
      ],
      tip: 'Contratos ativos podem ser importados em 1 clique no Financeiro todo mês.',
    },
  },
  {
    match: '/super-admin',
    guide: {
      title: 'Manual — Super-Admin (Plataforma SaaS)',
      summary: 'Gerencie todas as empresas clientes do seu SaaS: criação, módulos ativos, domínios, planos e cobrança.',
      steps: [
        'Clique em "+ Nova Empresa" para criar um tenant isolado com o acesso do proprietário.',
        'Clique em "Módulos" em qualquer empresa para escolher exatamente quais menus ela contrata (ex.: Agenda + Financeiro + NFS-e).',
        'Use "+ Domínio" para apontar um domínio próprio e "Excluir" para remover empresas de teste.',
      ],
      tip: 'Somente o ADM Master da plataforma enxerga esta tela.',
    },
  },
];

const DEFAULT_GUIDE: PageGuide = {
  title: 'Manual da Plataforma',
  summary: 'Guia rápido de navegação e uso dos recursos disponíveis nesta tela.',
  steps: [
    'Use o menu lateral para alternar entre Hoje, Comercial, Operação, Base Técnica e Gestão.',
    'Clique nos botões de ação no topo de cada tela para criar registros, filtrar ou exportar.',
  ],
  tip: 'Em caso de dúvida sobre alguma etapa, acione o suporte da sua empresa.',
};

export function PageHelpButton() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const activeGuide =
    PAGE_GUIDES.find((g) => pathname === g.match || pathname.startsWith(`${g.match}/`))?.guide ||
    DEFAULT_GUIDE;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Manual de uso desta tela"
        className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 text-xs font-medium inline-flex items-center gap-1.5 transition"
      >
        <HelpCircle className="w-3.5 h-3.5 text-sky-600" />
        <span className="hidden sm:inline">Manual</span>
      </button>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-sky-600" />
                <h3 className="text-sm font-bold text-slate-900">{activeGuide.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-xs">
              <p className="text-slate-600 leading-relaxed">{activeGuide.summary}</p>

              <div className="space-y-2.5">
                <p className="font-semibold text-slate-900 uppercase tracking-wider text-[10px]">
                  Como executar passo a passo
                </p>
                <ol className="space-y-2">
                  {activeGuide.steps.map((step, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-slate-700 leading-relaxed">
                      <span className="w-5 h-5 rounded-full bg-sky-100 text-sky-800 font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 flex items-start gap-2 text-amber-900">
                <Lightbulb className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <span>
                  <strong>Dica:</strong> {activeGuide.tip}
                </span>
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-semibold inline-flex items-center gap-1.5"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" /> Entendi
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
