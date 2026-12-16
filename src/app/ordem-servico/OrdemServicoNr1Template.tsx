'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ExternalLink, FileText, Printer, ShieldCheck } from 'lucide-react';

interface OrgData {
  company_name: string;
  trade_name?: string;
  cnpj?: string;
  phone?: string;
  email?: string;
  website?: string;
  city?: string;
  state?: string;
  logo_url?: string;
  responsible_name?: string;
}

interface Props {
  org: OrgData;
  orderNumber: string;
  token: string;
  defaultWorkerName: string;
  defaultRole?: string;
  defaultActivities: string;
  defaultDateBr: string;
  showTechnicalToggle?: boolean;
  onSwitchToTechnical?: () => void;
}

function PageHeader({ org }: { org: OrgData }) {
  return (
    <div className="flex flex-col items-center justify-center mb-4">
      {org.logo_url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={org.logo_url}
          alt={org.company_name}
          className="h-20 w-auto max-w-[200px] object-contain"
        />
      ) : (
        <div className="text-xl font-black tracking-tight text-[#0B2545] uppercase">
          {org.trade_name || org.company_name}
        </div>
      )}
    </div>
  );
}

function PageFooter({ org, pageNumber }: { org: OrgData; pageNumber: number }) {
  const siteClean = (org.website || 'https://waarcondicionado.com.br').replace(/^https?:\/\//, '');
  const cityState = [org.city || 'Indaiatuba', org.state || 'SP'].filter(Boolean).join(' - ');
  return (
    <footer className="mt-6 pt-2 border-t border-slate-300 flex items-end justify-between gap-4 text-[10px] text-slate-700 leading-tight">
      <div className="w-6" />
      <div className="text-center flex-1">
        <div className="font-bold text-slate-900">
          {org.company_name}
          {org.cnpj ? ` · CNPJ ${org.cnpj}` : ''}
        </div>
        <div>
          {cityState}
          {org.phone ? ` · ${org.phone}` : ''}
        </div>
        <div className="flex items-center justify-center gap-4 text-sky-800 underline">
          <span>{siteClean}</span>
          {org.email && <span>{org.email}</span>}
        </div>
      </div>
      <div className="w-6 text-right font-semibold text-slate-800">{pageNumber}</div>
    </footer>
  );
}

export function OrdemServicoNr1Template({
  org,
  orderNumber,
  token,
  defaultWorkerName,
  defaultRole = 'Técnico em Climatização / Refrigeração',
  defaultActivities,
  defaultDateBr,
  showTechnicalToggle = true,
  onSwitchToTechnical,
}: Props) {
  const [workerName, setWorkerName] = useState(defaultWorkerName);
  const [workerRole, setWorkerRole] = useState(defaultRole);
  const [activities, setActivities] = useState(defaultActivities);
  const [materials, setMaterials] = useState('Uso de ferramentas manuais e ferramentas elétricas');
  const [docDate, setDocDate] = useState(defaultDateBr);

  return (
    <div className="space-y-4">
      {/* Barra de controle e preenchimento rápido (oculta na impressão) */}
      <div className="print:hidden max-w-[210mm] mx-auto bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs">
            <ShieldCheck className="w-4 h-4 text-[#0B2545]" />
            <strong className="text-slate-900">{org.company_name}</strong>
            <span className="text-slate-400">·</span>
            <span className="font-semibold text-slate-700">OS Segurança do Trabalho (NR-1)</span>
            <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">
              {orderNumber}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {showTechnicalToggle && onSwitchToTechnical && (
              <button
                type="button"
                onClick={onSwitchToTechnical}
                className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <FileText className="w-3.5 h-3.5" />
                Ver OS Técnica (Escopo)
              </button>
            )}
            <Link
              href={`/acompanhar?token=${token}`}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Acompanhar
            </Link>
            <button
              type="button"
              onClick={() => window.print()}
              className="h-9 px-4 rounded-xl bg-[#0B2545] hover:bg-[#133563] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              Imprimir / Salvar PDF (3 págs)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100 text-xs">
          <label className="space-y-1">
            <span className="text-[10px] font-bold uppercase text-slate-500">Função</span>
            <input
              type="text"
              value={workerRole}
              onChange={(e) => setWorkerRole(e.target.value)}
              className="w-full h-8 px-2.5 rounded-lg border border-slate-200 text-slate-900"
              placeholder="Ex: Técnico em Climatização"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[10px] font-bold uppercase text-slate-500">Nome do Colaborador</span>
            <input
              type="text"
              value={workerName}
              onChange={(e) => setWorkerName(e.target.value)}
              className="w-full h-8 px-2.5 rounded-lg border border-slate-200 text-slate-900"
              placeholder="Nome completo do técnico"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[10px] font-bold uppercase text-slate-500">Data da Ciência</span>
            <input
              type="text"
              value={docDate}
              onChange={(e) => setDocDate(e.target.value)}
              className="w-full h-8 px-2.5 rounded-lg border border-slate-200 text-slate-900"
              placeholder="DD/MM/AAAA"
            />
          </label>
          <label className="space-y-1 sm:col-span-2">
            <span className="text-[10px] font-bold uppercase text-slate-500">Atividades Desenvolvidas</span>
            <input
              type="text"
              value={activities}
              onChange={(e) => setActivities(e.target.value)}
              className="w-full h-8 px-2.5 rounded-lg border border-slate-200 text-slate-900"
            />
          </label>
          <label className="space-y-1">
            <span className="text-[10px] font-bold uppercase text-slate-500">Materiais e Equipamentos</span>
            <input
              type="text"
              value={materials}
              onChange={(e) => setMaterials(e.target.value)}
              className="w-full h-8 px-2.5 rounded-lg border border-slate-200 text-slate-900"
            />
          </label>
        </div>
      </div>

      {/* ==================== PÁGINA 1 ==================== */}
      <article className="max-w-[210mm] mx-auto bg-white border border-slate-200 shadow-sm p-6 sm:p-10 print:shadow-none print:border-none print:p-6 text-slate-950 font-sans">
        <PageHeader org={org} />

        {/* Título Oficial */}
        <div className="border border-black text-center py-2.5 px-3 mb-4">
          <h1 className="text-[13px] sm:text-[14px] font-black uppercase tracking-tight">
            ORDEM DE SERVIÇO SOBRE SEGURANÇA E MEDICINA DO TRABALHO
          </h1>
          <p className="text-[11px] font-bold mt-0.5">Portaria GM nº 3214 de 08/06/78 - MTE</p>
        </div>

        {/* Tabela Função / Nome / Empresa */}
        <table className="w-full border-collapse border border-black text-[11px] mb-4">
          <tbody>
            <tr>
              <td className="border border-black px-2 py-1.5 font-bold uppercase w-[28%]">FUNÇÃO:</td>
              <td className="border border-black px-2 py-1.5 font-semibold">{workerRole}</td>
            </tr>
            <tr>
              <td className="border border-black px-2 py-1.5 font-bold uppercase">NOME:</td>
              <td className="border border-black px-2 py-1.5 font-semibold">{workerName}</td>
            </tr>
            <tr>
              <td className="border border-black px-2 py-1.5 font-bold uppercase">EMPRESA:</td>
              <td className="border border-black px-2 py-1.5 font-black uppercase">{org.company_name}</td>
            </tr>
          </tbody>
        </table>

        {/* Advertência */}
        <div className="border border-black mb-4">
          <div className="bg-slate-200 border-b border-black text-center py-1 text-[11px] font-black uppercase">
            ADVERTÊNCIA
          </div>
          <p className="px-3 py-2 text-[10.5px] text-center leading-snug">
            O não cumprimento ao disposto nesta Ordem de Serviço sujeita o trabalhador &ldquo;as penas da lei, que vão
            desde <strong>advertência, suspensão até justa causa</strong>&rdquo;, nos termos do art. 482 da CLT,
            combinado com a NR-1 da Portaria 3.214/78 do MTE.
          </p>
        </div>

        {/* Regras Gerais e Específicas (01 a 26) */}
        <div className="border border-black">
          <div className="bg-slate-200 border-b border-black text-center py-1 text-[11px] font-black uppercase">
            REGRAS GERAIS E ESPECÍFICAS A SEREM OBSERVADAS
          </div>
          <ol className="px-4 py-2.5 text-[10px] leading-[1.38] space-y-0.5">
            <li>
              <strong>01. Observar e obedecer</strong> aos avisos, sinais e normas de segurança do trabalho;
            </li>
            <li>
              <strong>02. Não ingressar sem autorização</strong> nas áreas isoladas por corda, barreiras, bandeiras ou
              outros meios;
            </li>
            <li>
              <strong>03. Seguir</strong> as determinações de seus superiores;
            </li>
            <li>
              <strong>04.</strong> Todo empregado obrigar-se-á a tomar precauções devidas, de modo a garantir o{' '}
              <strong>bom uso dos equipamentos e a máxima segurança</strong> para si próprio, bem como para os demais
              colaboradores;
            </li>
            <li>
              <strong>05. Fazer uso do equipamento de proteção individual - EPI</strong>, quando necessário para o
              trabalho a ser realizado, verifique se os mesmos estão em perfeito estado de conservação;
            </li>
            <li>
              <strong>06.</strong> Responsabilizar-se pelo <strong>extravio, dano e uso</strong> inadequado do EPI;
            </li>
            <li>
              <strong>07. Não fazer uso de objetos de adorno</strong> (anéis, alianças, correntes, relógios e etc...)
              no trabalho com máquinas em movimento ou equipamentos elétricos;
            </li>
            <li>
              <strong>08. Trajar sempre</strong> o uniforme fornecido pela empresa em bom estado de conservação e crachá
              de identificação em local visível (quando este uso não os expuser a qualquer risco);
            </li>
            <li>
              <strong>09.</strong> O empregado deve <strong>trabalhar calçado</strong>, EPI adequado, ficando proibido o
              uso de sandálias, chinelos e outros que não foram entregues pela empresa;
            </li>
            <li>
              <strong>10.</strong> Nenhum empregado poderá executar serviço para o qual não esteja{' '}
              <strong>Habilitado</strong> e/ou <strong>Autorizado</strong>;
            </li>
            <li>
              <strong>11. Alertar</strong> os colaboradores para quaisquer atitudes que estiverem praticando ou
              executando de maneira incorreta;
            </li>
            <li>
              <strong>12.</strong> Manter os locais de trabalho em <strong>Ordem e Limpo</strong>;
            </li>
            <li>
              <strong>13. Não ingerir</strong> bebida alcoólica antes, nos intervalos (horário de almoço) ou durante a
              jornada de trabalho;
            </li>
            <li>
              <strong>14. Não fumar</strong> em locais proibidos;
            </li>
            <li>
              <strong>15.</strong> Para o desenvolvimento das atividades o profissional deve estar <strong>apto</strong>
              , em <strong>plena saúde física/mental, conforme atestado médico (ASO)</strong>;
            </li>
            <li>
              <strong>16. Comunique imediatamente</strong> ao chefe imediato e a segurança do trabalho, todas as
              condições inseguras que você encontrar;
            </li>
            <li>
              <strong>17. Todas as lesões</strong> devem ser comunicadas imediatamente ao chefe imediato e a segurança
              do trabalho, conforme procedimento para comunicação de acidente não importando a gravidade da mesma;
            </li>
            <li>
              <strong>18. Brincadeiras e brigas</strong> não serão toleradas nos locais de trabalho, sendo considerada
              falta grave;
            </li>
            <li>
              <strong>19.</strong> É <strong>obrigatória a inspeção rotineira</strong> de todas as ferramentas de
              trabalho antes da execução do serviço. Devendo ser informado o resultado ao seu responsável imediato;
            </li>
            <li>
              <strong>20. Observar</strong> os demais procedimentos, contidos nas normas e ordens de serviços;
            </li>
            <li>
              <strong>21.</strong> Ao dirigir <strong>respeite</strong> a velocidade máxima permitida pela via;
            </li>
            <li>
              <strong>22.</strong> Todos os profissionais autorizados a utilizar os veículos da empresa devem utilizar o{' '}
              <strong>cinto de segurança e checar as condições do veículo</strong>, informando ao responsável imediato a
              necessidade de manutenção periódica e preventiva;
            </li>
            <li>
              <strong>23. Em viagem</strong>, procure estar descansado e com boa saúde. É obrigatório fazer uma pausa
              para descanso, em viagens longas, pelo menos a cada duas horas, ou seja, viaje duas horas e descanse 15
              minutos;
            </li>
            <li>
              <strong>24. É obrigatório</strong> o treinamento para realização de atividades em altura ou ambiente
              confinado;
            </li>
            <li>
              <strong>25.</strong> Na realização de <strong>Serviço em altura</strong> acima de 2 metros, é{' '}
              <strong>obrigatório</strong> o uso do cinto de segurança;
            </li>
            <li>
              <strong>26.</strong> Se você tiver ingerido algum remédio que cause sonolência e/ou retardo dos reflexos,{' '}
              <strong>não dirija ou execute trabalhos em altura ou ambiente confinado nesse dia</strong>, informe ao seu
              responsável imediato;
            </li>
          </ol>
        </div>

        <PageFooter org={org} pageNumber={1} />
      </article>

      {/* ==================== PÁGINA 2 ==================== */}
      <article className="max-w-[210mm] mx-auto bg-white border border-slate-200 shadow-sm p-6 sm:p-10 print:shadow-none print:border-none print:p-6 print:break-before-page text-slate-950 font-sans">
        <PageHeader org={org} />

        {/* Atividades Desenvolvidas */}
        <div className="border border-black">
          <div className="bg-slate-200 border-b border-black text-center py-1 text-[11px] font-black uppercase">
            ATIVIDADES DESENVOLVIDAS
          </div>
          <div className="px-3 py-2 text-[11px] border-b border-black">{activities}</div>

          {/* Exames Médicos */}
          <div className="bg-slate-200 border-b border-black text-center py-1 text-[11px] font-black uppercase">
            EXAMES MÉDICOS E COMPLEMENTARES/RESULTADOS
          </div>
          <table className="w-full border-collapse text-[11px] border-b border-black">
            <thead>
              <tr>
                <th className="border-b border-r border-black px-2 py-1.5 text-center font-bold w-[40%]">Exame</th>
                <th className="border-b border-black px-2 py-1.5 text-center font-bold">Conclusão</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border-b border-r border-black px-2 py-1.5">Exame clínico</td>
                <td className="border-b border-black px-2 py-1.5">De acordo com a NR 7</td>
              </tr>
              <tr>
                <td className="border-r border-black px-2 py-1.5">Exames laboratoriais (PCMSO)</td>
                <td className="px-2 py-1.5">De acordo com a NR 7</td>
              </tr>
            </tbody>
          </table>

          {/* Materiais e Equipamentos */}
          <div className="bg-slate-200 border-b border-black text-center py-1 text-[11px] font-black uppercase">
            MATERIAIS E EQUIPAMENTOS UTILIZADOS
          </div>
          <div className="px-3 py-2.5 text-[11px] font-bold border-b border-black">{materials}</div>

          {/* Possíveis Riscos e Agentes */}
          <div className="bg-slate-200 border-b border-black text-center py-1 text-[11px] font-black uppercase">
            POSSÍVEIS RISCOS E AGENTES IDENTIFICADOS NAS ATIVIDADES
          </div>
          <table className="w-full border-collapse text-[11px] border-b border-black">
            <thead>
              <tr>
                <th className="border-b border-r border-black px-2 py-1.5 text-center font-bold uppercase w-[36%]">
                  TIPO DE RISCO
                </th>
                <th className="border-b border-black px-2 py-1.5 text-center font-bold uppercase">DESCRIÇÃO</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border-b border-r border-black px-2 py-1.5">Físico</td>
                <td className="border-b border-black px-2 py-1.5">Ruído</td>
              </tr>
              <tr>
                <td className="border-b border-r border-black px-2 py-1.5">Químico</td>
                <td className="border-b border-black px-2 py-1.5">Poeiras</td>
              </tr>
              <tr>
                <td className="border-b border-r border-black px-2 py-1.5">Biológico</td>
                <td className="border-b border-black px-2 py-1.5">Inexistente</td>
              </tr>
              <tr>
                <td className="border-b border-r border-black px-2 py-1.5">Ergonômico</td>
                <td className="border-b border-black px-2 py-1.5">Exigência de Posturas Inadequadas</td>
              </tr>
              <tr>
                <td className="border-r border-black px-2 py-1.5">Acidentes</td>
                <td className="px-2 py-1.5">Queda de mesmo nível e nível diferente.</td>
              </tr>
            </tbody>
          </table>

          {/* EPIs Recomendados */}
          <div className="bg-slate-200 border-b border-black text-center py-1 text-[11px] font-black uppercase">
            EPI&apos;S RECOMENDADOS
          </div>
          <table className="w-full border-collapse text-[11px]">
            <thead>
              <tr>
                <th className="border-b border-r border-black px-2 py-1.5 text-center font-bold w-[48%]">EPI</th>
                <th className="border-b border-r border-black px-2 py-1.5 text-center font-bold w-[26%]">
                  Uso constante
                </th>
                <th className="border-b border-black px-2 py-1.5 text-center font-bold w-[26%]">
                  Uso quando exposto ao risco
                </th>
              </tr>
            </thead>
            <tbody>
              {[
                'Uniforme',
                'Capacete com jugular',
                'Óculos de proteção',
                'Protetor auricular',
                'Botina de segurança',
                'Respirador semi facial PFF I',
              ].map((epi, idx, arr) => (
                <tr key={epi}>
                  <td
                    className={`${
                      idx < arr.length - 1 ? 'border-b' : ''
                    } border-r border-black px-2 py-1.5`}
                  >
                    {epi}
                  </td>
                  <td
                    className={`${
                      idx < arr.length - 1 ? 'border-b' : ''
                    } border-r border-black px-2 py-1.5 text-center`}
                  >
                    Sim
                  </td>
                  <td
                    className={`${
                      idx < arr.length - 1 ? 'border-b' : ''
                    } border-black px-2 py-1.5 text-center`}
                  >
                    Sim
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <PageFooter org={org} pageNumber={2} />
      </article>

      {/* ==================== PÁGINA 3 ==================== */}
      <article className="max-w-[210mm] mx-auto bg-white border border-slate-200 shadow-sm p-6 sm:p-10 print:shadow-none print:border-none print:p-6 print:break-before-page text-slate-950 font-sans">
        <PageHeader org={org} />

        {/* Medidas Preventivas */}
        <div className="border border-black mb-5">
          <div className="bg-slate-200 border-b border-black text-center py-1 text-[11px] font-black uppercase">
            MEDIDAS PREVENTIVAS
          </div>
          <ul className="list-disc pl-7 pr-4 py-3 text-[10.5px] leading-snug space-y-1">
            <li>Verificar diariamente as instalações antes de iniciar as atividades, quanto ao risco dos materiais em uso;</li>
            <li>Desligar a energia antes de manusear qualquer equipamento elétrico energizado, para manutenção;</li>
            <li>Sempre higienizar os EPI&apos;s e utilizá-los, durante a sua permanência nos setores da empresa e durante as atividades de rotina;</li>
            <li>Tomar todo o cuidado no manuseio de produtos químicos e aditivos diversos;</li>
            <li>Não permitir que pessoas estranhas manuseiem materiais ou equipamentos;</li>
            <li>Zelar pela segurança dos colaboradores que estiverem envolvidos nas atividades;</li>
            <li>Não permitir brincadeiras durante a execução das atividades;</li>
            <li>Advertir o colaborador que por ventura não estiver utilizando os EPI&apos;s e EPC&apos;s;</li>
            <li>Zelar pelos EPI&apos;s e EPC&apos;s, fornecidos pela Empresa;</li>
            <li>Seguir rigorosamente as recomendações contidas nas Normas e Procedimentos de Segurança da Empresa;</li>
            <li>Manter-se sempre atencioso durante a realização das atividades;</li>
            <li>
              Em caso de Acidentes de Trabalho e ou Trajeto, deverá comunicar com a máxima urgência a sua chefia, o
              Técnico em Segurança do Trabalho, da empresa, conforme Procedimento para Comunicação de Acidente;
            </li>
            <li>
              Comprometer-se a solicitar a substituição dos EPI&apos;s e EPC&apos;s sempre que se fizer necessário,
              efetuando a devolução dos EPI&apos;s usados;
            </li>
          </ul>
        </div>

        {/* Procedimentos em Caso de Acidente */}
        <div className="border border-black mb-5">
          <div className="bg-slate-200 border-b border-black text-center py-1 text-[11px] font-black uppercase">
            PROCEDIMENTOS EM CASO DE ACIDENTE OU SITUAÇÃO DE EMERGÊNCIA
          </div>
          <div className="px-3.5 py-3 text-[10.5px] leading-snug space-y-2">
            <p>
              Em caso de acidente de trabalho, comunique de imediato ao Setor de <strong>QSMS</strong> ou a um agente da
              Segurança do Trabalho, seguindo o <strong>PROCEDIMENTO PARA COMUNICAÇÃO DE ACIDENTE.</strong>
              <br />
              <strong>Obs.:</strong> O acidente não comunicado, não será considerado para efeitos legais.
            </p>
            <p>
              Da mesma forma, toda situação de emergência ou de risco iminente deve ser prontamente comunicada ao Setor
              de QSMS para imediata orientação.
            </p>
          </div>
        </div>

        {/* Observações */}
        <div className="border border-black mb-5">
          <div className="bg-slate-200 border-b border-black text-center py-1 text-[11px] font-black uppercase">
            OBSERVAÇÕES
          </div>
          <p className="px-3.5 py-3 text-[10.5px] text-center leading-snug">
            As orientações aqui contidas não esgotam o assunto sobre prevenção de acidentes, devendo ser observados
            todos os PROCEDIMENTOS existentes, ainda que verbais e, em especial, as Normas e Regulamentos da Empresa.
          </p>
        </div>

        {/* Declaração de Ciência */}
        <div className="border border-black">
          <div className="bg-slate-200 border-b border-black text-center py-1 text-[11px] font-black uppercase">
            DECLARAÇÃO DE CIÊNCIA DO CONTEÚDO DESTA ORDEM DE SERVIÇO
          </div>
          <p className="px-3.5 py-2.5 text-[11px] font-bold leading-snug border-b border-black">
            Declaro ter tomado conhecimento e ter recebido treinamento referente às Normas e Procedimentos de Segurança
            do Trabalho contidas nesta Ordem de Serviço, e durante a execução do meu trabalho atenderei as mesmas.
          </p>
          <div className="grid grid-cols-2">
            <div className="border-r border-black px-3 pt-1.5 pb-6">
              <span className="text-[9px] uppercase text-slate-600 block">ASSINATURA</span>
            </div>
            <div className="px-3 pt-1.5 pb-4 flex flex-col justify-between">
              <span className="text-[9px] uppercase text-slate-600 block">DATA</span>
              <div className="text-center text-lg font-black tracking-wide mt-1">{docDate}</div>
            </div>
          </div>
        </div>

        <PageFooter org={org} pageNumber={3} />
      </article>
    </div>
  );
}
