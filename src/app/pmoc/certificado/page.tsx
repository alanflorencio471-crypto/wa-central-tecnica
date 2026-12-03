import { Metadata } from 'next';
import Link from 'next/link';
import { getOrganizationSettings } from '@/lib/organization';
import { getPmocContractByTokenOrId } from '@/lib/pmoc';
import { 
  ShieldCheck, 
  CheckCircle2, 
  Building2, 
  Calendar, 
  MapPin, 
  Phone, 
  User, 
  Award, 
  FileText, 
  AirVent,
  Clock,
  Sparkles
} from 'lucide-react';
import PmocCertificadoPrintClient from './PmocCertificadoPrintClient';

export const metadata: Metadata = {
  title: 'Certificado de Conformidade PMOC | Lei 13.589/2018',
  description: 'Certificado oficial de Plano de Manutenção, Operação e Controle de Climatização para fiscalização sanitária.',
};

export const dynamic = 'force-dynamic';

function formatDate(isoStr?: string | null) {
  if (!isoStr) return '—';
  try {
    return new Date(isoStr).toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return isoStr;
  }
}

export default async function PmocCertificadoPage({
  searchParams,
}: {
  searchParams: { token?: string; id?: string };
}) {
  const resolvedParams = await Promise.resolve(searchParams);
  const token = resolvedParams?.token;
  const id = resolvedParams?.id;

  const identifier = token || id || '';
  const contract = await getPmocContractByTokenOrId(identifier);
  const org = await getOrganizationSettings();

  if (!contract) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4">
        <div className="bg-slate-800 text-white p-8 rounded-2xl max-w-md w-full text-center border border-slate-700">
          <ShieldCheck className="w-12 h-12 text-sky-400 mx-auto mb-4" />
          <h1 className="text-xl font-bold mb-2">Certificado PMOC Não Encontrado</h1>
          <p className="text-slate-400 text-sm mb-6">
            O token do contrato informado não é válido ou foi revogado.
          </p>
          <Link
            href="/pmoc"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 font-semibold text-white transition text-sm"
          >
            Voltar ao Painel
          </Link>
        </div>
      </div>
    );
  }

  const equipments = contract.equipment_list || [];

  return (
    <div className="min-h-screen bg-slate-100 print:bg-white text-slate-800 antialiased font-sans pb-16">
      {/* Barra de Ações de Impressão */}
      <PmocCertificadoPrintClient contractNumber={contract.contract_number} shareToken={contract.share_token} />

      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-6">
        <div className="bg-white rounded-3xl print:rounded-none shadow-xl print:shadow-none border border-slate-200 print:border-none p-6 sm:p-10 space-y-8">
          
          {/* Cabeçalho Oficial do Certificado PMOC */}
          <header className="border-b-2 border-slate-200 pb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-2xl bg-[#0B2545] text-white flex items-center justify-center font-black text-2xl shadow-md uppercase">
                {org.company_name.slice(0, 4)}
              </div>
              <div>
                <span className="text-[11px] font-black uppercase tracking-wider text-emerald-700 block">
                  Lei Federal nº 13.589/2018 • Portaria MS nº 3.523/1998
                </span>
                <h1 className="text-lg sm:text-2xl font-black text-slate-900 leading-tight">
                  CERTIFICADO DE CONFORMIDADE PMOC
                </h1>
                <p className="text-xs text-slate-500 font-medium">
                  {org.company_name} • CNPJ: {org.cnpj} • {org.phone}
                </p>
              </div>
            </div>

            <div className="text-left sm:text-right bg-slate-50 print:bg-transparent p-3 rounded-2xl border border-slate-200 sm:border-none">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Nº do Registro PMOC
              </span>
              <span className="text-xl font-black text-slate-900 block font-mono">
                {contract.contract_number}
              </span>
              <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full inline-block mt-1">
                Válido para Vigilância Sanitária
              </span>
            </div>
          </header>

          {/* Dados do Estabelecimento e Responsável Técnico */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2">
              <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px] block">
                Estabelecimento Climatizado
              </span>
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <Building2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{contract.customer_name}</span>
              </div>
              {contract.customer_document && (
                <div className="text-slate-600 font-mono">
                  CNPJ/CPF: <strong>{contract.customer_document}</strong>
                </div>
              )}
              {contract.customer_address && (
                <div className="flex items-start gap-2 text-slate-600">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                  <span>{contract.customer_address} - {contract.customer_city || 'Indaiatuba'}</span>
                </div>
              )}
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 border border-slate-200 space-y-2">
              <span className="font-bold text-slate-400 uppercase tracking-wider text-[10px] block">
                Responsável Técnico & Frequência
              </span>
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <User className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{contract.responsible_name}</span>
              </div>
              <div className="text-slate-600">
                Registro Profissional: <strong>{contract.technical_registry || 'CFT/CRT SP 54075847'}</strong>
              </div>
              <div className="flex items-center gap-2 text-slate-600">
                <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="capitalize">Periodicidade da Rotina: <strong>{contract.frequency}</strong></span>
              </div>
              <div className="text-emerald-700 text-[11px] font-semibold">
                Próxima Visita Agendada: {formatDate(contract.next_visit_date)}
              </div>
            </div>
          </section>

          {/* Relação de Aparelhos Cobertos pelo PMOC */}
          <section className="space-y-3 print:break-inside-avoid">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2">
                <AirVent className="w-4 h-4 text-emerald-600" />
                Quadro de Equipamentos & Ambientes Climatizados ({equipments.length})
              </h2>
              <span className="text-xs text-slate-400">
                Inventário com TAG individual
              </span>
            </div>

            <div className="border border-slate-200 rounded-xl overflow-x-auto bg-white">
              <table className="w-full text-left text-xs divide-y divide-slate-200">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px]">
                  <tr>
                    <th className="py-2.5 px-3">TAG</th>
                    <th className="py-2.5 px-3">Ambiente / Sala</th>
                    <th className="py-2.5 px-3">Marca & Modelo</th>
                    <th className="py-2.5 px-3">Capacidade</th>
                    <th className="py-2.5 px-3">Fluido</th>
                    <th className="py-2.5 px-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {equipments.map((eq, i) => (
                    <tr key={i} className="hover:bg-slate-50/70 transition">
                      <td className="py-2.5 px-3 font-mono font-bold text-slate-900">
                        {eq.tag}
                      </td>
                      <td className="py-2.5 px-3 text-slate-800 font-semibold">
                        {eq.environment}
                      </td>
                      <td className="py-2.5 px-3 text-slate-600">
                        {eq.brand} {eq.model ? `• ${eq.model}` : ''}
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 font-mono">
                        {eq.capacity_btu}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500">
                        {eq.gas_type || 'R-410A'}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3" /> Conforme
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Plano de Ação & Rotinas Sanitárias Preventivas */}
          <section className="space-y-3">
            <h2 className="text-sm font-black text-slate-900 uppercase tracking-wider flex items-center gap-2 border-b border-slate-200 pb-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Rotina de Intervenções Preventivas da Qualidade do Ar (Anvisa)
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
              <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900 block">1. Higienização Química & Bactericida:</strong>
                  <span className="text-slate-600 text-[11px]">Lavagem de bandejas e aletas com detergente biodegradável e aspersão de sanitizante homologado na Anvisa.</span>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900 block">2. Controle e Troca de Filtros:</strong>
                  <span className="text-slate-600 text-[11px]">Eliminação de poeira e matéria orgânica acumulada para controle microbiológico de fungos e ácaros.</span>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900 block">3. Desobstrução e Drenagem:</strong>
                  <span className="text-slate-600 text-[11px]">Desobstrução do sifão e conduto de condensado evitando estagnação de água e proliferação bacteriana.</span>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 p-3 rounded-xl flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="text-slate-900 block">4. Estanqueidade & Componentes Elétricos:</strong>
                  <span className="text-slate-600 text-[11px]">Verificação de pressão de trabalho, consumo elétrico (amperagem) e integridade dos chicotes.</span>
                </div>
              </div>
            </div>
          </section>

          {/* Declaração de Responsabilidade Técnica & Assinatura */}
          <section className="border-2 border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4 bg-slate-50/50">
            <div className="flex items-start gap-3">
              <Award className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="text-sm font-black text-slate-900 uppercase">
                  Declaração de Conformidade & Validade Legal
                </h3>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Atestamos que os ambientes climatizados acima relacionados possuem Plano de Manutenção, Operação e Controle (PMOC) devidamente implantado e operacional, em observância estrita à <strong>Lei Federal nº 13.589/2018</strong>, à <strong>Portaria MS nº 3.523/1998</strong> e aos parâmetros de qualidade do ar interior da <strong>Resolução RE nº 09/2003 da Anvisa</strong>.
                </p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-6">
              <div className="text-center sm:text-left">
                <div className="h-14 border-b border-slate-400 w-64 flex items-end justify-center pb-1 font-serif italic text-sm text-slate-700">
                  {contract.responsible_name}
                </div>
                <div className="mt-1 text-xs font-bold text-slate-900">
                  {contract.responsible_name}
                </div>
                <div className="text-[11px] text-slate-500 font-mono">
                  Responsável Técnico • {contract.technical_registry || 'CFT/CRT SP 54075847'}
                </div>
              </div>

              <div className="text-center sm:text-right text-[11px] text-slate-500 space-y-1">
                <div className="inline-flex items-center gap-1.5 text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-full border border-emerald-200">
                  <ShieldCheck className="w-3.5 h-3.5" /> Certificado Registrado em Nuvem
                </div>
                <div className="text-[10px] text-slate-400 font-mono">
                  Token: {contract.share_token}
                </div>
              </div>
            </div>
          </section>

          {/* Rodapé Oficial */}
          <footer className="text-center text-[11px] text-slate-400 pt-4 border-t border-slate-200">
            {org.company_name} — Gestão de Climatização e PMOC • Documento oficial emitido em {new Date().toLocaleDateString('pt-BR')}
          </footer>

        </div>
      </main>
    </div>
  );
}
