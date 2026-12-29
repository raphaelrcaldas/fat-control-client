import { RelatorioResumoTripulante } from "./RelatorioResumoTripulante";
import { DataRelatorio, Tempo } from "./DataRelatorio";
import { SecaoCard } from "../../components/SecaoCard";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { IconType } from "react-icons";
import {
   MdOutlineNightsStay,
   MdOutlineSchedule,
   MdOutlineWbSunny,
} from "react-icons/md";
import { GiOwl } from "react-icons/gi";
import { formatDateFull, minutesToTime } from "utils/dateHandler";
import type {
   RelatorioAnual,
   ResumoAnual,
   AeronaveFuncaoAnual,
   ProjetoAnual,
} from "services/routes/estatistica/relatorioAnual";

// Abaixo de `lg` a tabela é espremida de propósito, como a do FatBird (ver
// `docs/ai/notes/ui-ux.md`): sem padding horizontal, sem faixa de fundo no
// cabeçalho e larguras fixas por coluna (soma 100%). Cabeçalho híbrido: sigla
// onde ela é curta e inequívoca, ícone nas colunas de tempo. A partir de `lg`
// volta o visual de desktop, com o nome por extenso. O nome completo fica
// sempre na árvore de acessibilidade (`sr-only lg:not-sr-only`) e, quando há
// sigla ou ícone, também no `title`.
const COLUNAS: {
   nome: string;
   title?: string;
   sigla?: string;
   Icone?: IconType;
   largura: string;
}[] = [
   { nome: "Aeronave", sigla: "ANV", largura: "w-[13%]" },
   { nome: "Função", sigla: "FUNC", largura: "w-[8%]" },
   { nome: "Horas", Icone: MdOutlineSchedule, largura: "w-[13%]" },
   { nome: "Diurno", Icone: MdOutlineWbSunny, largura: "w-[12%]" },
   {
      nome: "Noturno",
      title: "Noturno (inclui NVG)",
      Icone: MdOutlineNightsStay,
      largura: "w-[11%]",
   },
   { nome: "NVG", Icone: GiOwl, largura: "w-[11%]" },
   { nome: "Pousos", sigla: "POU", largura: "w-[7%]" },
   { nome: "Etapas", sigla: "ETP", largura: "w-[7%]" },
   { nome: "Último voo", sigla: "ULT VOO", largura: "w-[18%]" },
];

function LinhasAeronavesFuncoes({
   linhas,
   titulo,
}: {
   linhas: AeronaveFuncaoAnual[];
   titulo: string;
}) {
   return (
      <div
         tabIndex={0}
         role="region"
         aria-label={`${titulo}: detalhamento por aeronave e função`}
         className="focus-visible:outline-primary-600 overflow-x-auto focus-visible:relative focus-visible:z-20 focus-visible:outline-2"
      >
         <Table
            containerClassName="overflow-visible"
            className="whitespace-nowrap text-slate-800 tabular-nums [--cell-px:0] lg:[--cell-px:--spacing(3)]"
         >
            <TableHeader className="border-b border-slate-200">
               <TableRow>
                  {COLUNAS.map(({ nome, title, sigla, Icone, largura }) => (
                     <TableHead
                        key={nome}
                        className={cn(
                           "bg-transparent text-center font-normal tracking-tighter text-slate-600 lg:w-auto lg:bg-gray-50 lg:font-semibold lg:tracking-normal",
                           largura
                        )}
                        title={title ?? nome}
                     >
                        <span aria-hidden className="lg:hidden">
                           {Icone ? (
                              <Icone className="mx-auto size-4" />
                           ) : (
                              sigla
                           )}
                        </span>
                        <span className="sr-only lg:not-sr-only">{nome}</span>
                     </TableHead>
                  ))}
               </TableRow>
            </TableHeader>
            <TableBody className="divide-slate-200 text-center">
               {linhas.map((linha) => (
                  <TableRow key={`${linha.modelo}-${linha.func}`}>
                     <TableCell className="uppercase">{linha.modelo}</TableCell>
                     <TableCell className="font-semibold text-slate-900 uppercase">
                        {linha.func}
                     </TableCell>
                     <TableCell className="font-bold text-slate-900">
                        <Tempo minutos={linha.tvoo} />
                     </TableCell>
                     {[linha.diurno, linha.noturno, linha.nvg].map(
                        (valor, index) => (
                           <TableCell key={index}>
                              <Tempo minutos={valor} />
                           </TableCell>
                        )
                     )}
                     <TableCell>{linha.pousos}</TableCell>
                     <TableCell>{linha.etapas}</TableCell>
                     <TableCell>
                        <DataRelatorio data={linha.ultimo_voo} />
                     </TableCell>
                  </TableRow>
               ))}
            </TableBody>
         </Table>
      </div>
   );
}

// Nota do tempo sem regime. Parte dele pode vir do cadastro de horas
// anteriores (sem etapa e sem regime), detalhado por projeto; a frase sobre o
// regime fica só para o que sobra, vindo das etapas.
function NotaSemRegime({
   semRegime,
   projetos,
   ano,
   dataCadastro,
}: {
   semRegime: number;
   projetos: ProjetoAnual[];
   ano: number;
   dataCadastro: string | null;
}) {
   const temCadastro = projetos.length > 0 && dataCadastro !== null;
   const resto = temCadastro
      ? projetos.reduce((soma, p) => soma - p.horas_cadastro, semRegime)
      : semRegime;
   return (
      <div className="space-y-1 border-t border-slate-200 px-3.5 py-2 text-xs text-slate-600">
         {temCadastro && (
            <>
               <p>
                  Horas voadas em {ano} antes de {formatDateFull(dataCadastro)}{" "}
                  (Data de cadastro):
               </p>
               <ul className="list-disc pl-4">
                  {projetos.map((p) => (
                     <li key={p.projeto}>
                        <span className="uppercase">{p.modelo}</span> —{" "}
                        <span className="tabular-nums">
                           {minutesToTime(p.horas_cadastro)}
                        </span>
                     </li>
                  ))}
               </ul>
            </>
         )}
         {resto > 0 && (
            <p>
               {minutesToTime(resto)} sem regime informado. Esse tempo está
               incluído nas horas totais.
            </p>
         )}
      </div>
   );
}

function BlocoAnual({
   titulo,
   resumo,
   projetosDoCadastro,
   ano,
   dataCadastro,
}: {
   titulo: string;
   resumo: ResumoAnual;
   projetosDoCadastro: ProjetoAnual[];
   ano: number;
   dataCadastro: string | null;
}) {
   return (
      <SecaoCard
         titulo={titulo}
         controle={
            <p className="text-xs whitespace-nowrap text-slate-600">
               Total{" "}
               <strong className="text-slate-900 tabular-nums">
                  {minutesToTime(resumo.total.tvoo)}
               </strong>
            </p>
         }
      >
         {resumo.total.etapas === 0 ? (
            <p className="px-3.5 py-2.5 text-xs text-slate-600">
               Nenhuma etapa registrada neste ano.
            </p>
         ) : (
            <LinhasAeronavesFuncoes
               linhas={resumo.por_aeronave_funcao}
               titulo={titulo}
            />
         )}
         {/* Fora do condicional acima: as horas do cadastro não têm etapa. */}
         {resumo.total.sem_regime > 0 && (
            <NotaSemRegime
               semRegime={resumo.total.sem_regime}
               projetos={projetosDoCadastro}
               ano={ano}
               dataCadastro={dataCadastro}
            />
         )}
      </SecaoCard>
   );
}

export function RelatorioConteudo({
   relatorio,
}: {
   relatorio: RelatorioAnual;
}) {
   const { tripulante: trip, aeronaves, simuladores } = relatorio;
   const etapas = aeronaves.total.etapas + simuladores.total.etapas;
   const tvoo = aeronaves.total.tvoo + simuladores.total.tvoo;
   const doCadastro = (relatorio.por_projeto ?? []).filter(
      (p) => p.horas_cadastro > 0
   );
   return (
      <div className="space-y-2">
         <RelatorioResumoTripulante
            tripulante={trip}
            aeronaves={aeronaves}
            simuladores={simuladores}
         />
         {etapas === 0 && tvoo === 0 ? (
            <p className="rounded border border-dashed border-slate-300 bg-slate-50 px-3.5 py-7 text-center text-xs text-slate-600">
               Nenhuma etapa registrada em {relatorio.ano}.
            </p>
         ) : (
            <>
               <BlocoAnual
                  titulo="Aeronaves"
                  resumo={aeronaves}
                  projetosDoCadastro={doCadastro.filter((p) => !p.is_sim)}
                  ano={relatorio.ano}
                  dataCadastro={relatorio.data_cadastro}
               />
               <BlocoAnual
                  titulo="Simuladores"
                  resumo={simuladores}
                  projetosDoCadastro={doCadastro.filter((p) => p.is_sim)}
                  ano={relatorio.ano}
                  dataCadastro={relatorio.data_cadastro}
               />
            </>
         )}
      </div>
   );
}
