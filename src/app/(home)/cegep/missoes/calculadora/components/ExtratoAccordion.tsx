"use client";

import { Accordion } from "@base-ui/react/accordion";
import { HiChevronDown } from "react-icons/hi";
import { cn } from "@/lib/utils";
import {
   Pernoite,
   SimulacaoPernoiteCombinacao,
   SimulacaoPernoiteResultado,
} from "services/routes/cegep/missoes";
import { formatPeriodoSemAno } from "utils/dateHandler";
import { realCurrency } from "utils/financeiro";
import { getPostoByShort } from "@/constants/militar/postos";
import { GRAT_REP_DESC, SITUACAO_CONFIG } from "@/constants/cegep/situacoes";

function qtdLabel(qtd: number): string {
   return qtd.toLocaleString("pt-BR", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 1,
   });
}

/**
 * Memória de cálculo de uma combinação como linhas de tabela (colunas
 * compartilhadas entre todas as parcelas do pernoite): cabeçalho
 * (PG · situação) + uma linha por parcela (qtd × valor), acréscimo quando
 * houver e o subtotal por militar. Valores UNITÁRIOS (1 militar) — o total
 * por quantidade fica no resumo por combinação.
 */
function ComboRows({
   combo,
   acDesloc,
   first,
}: {
   combo: SimulacaoPernoiteCombinacao;
   acDesloc: number;
   first: boolean;
}) {
   const isGrat = combo.sit === "g";
   const pg = getPostoByShort(combo.p_g)?.mid ?? combo.p_g.toUpperCase();

   return (
      <>
         <tr>
            <td
               colSpan={2}
               className={cn(
                  "font-semibold text-slate-800",
                  first ? "pt-2" : "pt-3"
               )}
            >
               {pg} · {SITUACAO_CONFIG[combo.sit].label}
            </td>
         </tr>
         {combo.vals.map((v, i) => (
            <tr key={i}>
               <td className="text-slate-500">
                  {isGrat
                     ? `${qtdLabel(v.qtd)} dias × ${realCurrency(v.valor)} (${GRAT_REP_DESC})`
                     : `${qtdLabel(v.qtd)} × ${realCurrency(v.valor)}`}
               </td>
               <td className="pl-3 text-right whitespace-nowrap text-slate-700">
                  {realCurrency(v.qtd * v.valor)}
               </td>
            </tr>
         ))}
         {/* Diária/comiss.: o subtotal do backend já embute o acréscimo do
             pernoite; sem esta linha a soma da nota não fecharia. */}
         {!isGrat && acDesloc > 0 && (
            <tr>
               <td className="text-slate-500">Acréscimo desloc.</td>
               <td className="pl-3 text-right whitespace-nowrap text-slate-700">
                  {realCurrency(acDesloc)}
               </td>
            </tr>
         )}
         <tr>
            <td className="border-t border-dashed border-slate-300 pt-0.5 text-slate-500">
               subtotal / militar
            </td>
            <td className="border-t border-dashed border-slate-300 pt-0.5 pl-3 text-right font-semibold whitespace-nowrap text-slate-900">
               {realCurrency(combo.subtotal)}
            </td>
         </tr>
      </>
   );
}

function PernoiteHeader({
   pernoite,
   pnt,
}: {
   pernoite: SimulacaoPernoiteResultado;
   pnt?: Pernoite;
}) {
   // Soma dos subtotais por combinação SEM multiplicar pela quantidade de
   // militares — memória de cálculo unitária (custo "por militar"), não o
   // custo total do pernoite (esse já está no resumo por combinação).
   const subtotalPorMilitar = pernoite.combinacoes.reduce(
      (sum, c) => sum + c.subtotal,
      0
   );

   const cidade = pnt?.cidade?.nome ?? "Cidade";
   const uf = pnt?.cidade ? `, ${pnt.cidade.uf}` : "";
   const periodo = `${formatPeriodoSemAno(pernoite.data_ini, pernoite.data_fim)} · ${pernoite.dias} ${pernoite.dias === 1 ? "dia" : "dias"}${pernoite.ac_desloc > 0 ? ` · +${realCurrency(pernoite.ac_desloc)}` : ""}`;

   // 1ª linha: cidade (só o nome trunca; UF e grupo ficam) e valor. O período
   // fica sozinho na 2ª, com a largura toda.
   return (
      <span className="block min-w-0 flex-1 text-xs tabular-nums">
         <span className="flex items-baseline justify-between gap-2">
            <span
               className="flex min-w-0 font-semibold"
               title={`${cidade}${uf} G${pernoite.grupo_cid}`}
            >
               <span className="truncate">{cidade}</span>
               <span className="shrink-0">{uf}</span>
               <span className="ml-1 shrink-0 font-normal text-slate-500">
                  G{pernoite.grupo_cid}
               </span>
            </span>
            <span className="shrink-0 font-semibold whitespace-nowrap text-slate-800">
               {realCurrency(subtotalPorMilitar)}{" "}
               <span className="font-normal text-slate-500">/ militar</span>
            </span>
         </span>
         <span className="block truncate text-slate-500" title={periodo}>
            {periodo}
         </span>
      </span>
   );
}

interface ExtratoAccordionProps {
   pernoites: SimulacaoPernoiteResultado[];
   pnts: Pernoite[];
}

export function ExtratoAccordion({ pernoites, pnts }: ExtratoAccordionProps) {
   if (pernoites.length === 0) return null;

   return (
      // O primeiro já vem aberto, e abrir outro fecha o anterior.
      <Accordion.Root
         defaultValue={[pernoites[0].indice]}
         className="divide-y divide-slate-200 rounded border border-slate-200"
      >
         {pernoites.map((pernoite) => (
            <Accordion.Item key={pernoite.indice} value={pernoite.indice}>
               <Accordion.Header>
                  <Accordion.Trigger className="group focus-visible:ring-primary flex w-full items-center gap-2 p-2 text-left text-slate-700 outline-hidden hover:bg-slate-50 focus-visible:ring-2 focus-visible:ring-inset">
                     <PernoiteHeader
                        pernoite={pernoite}
                        pnt={pnts[pernoite.indice]}
                     />
                     <HiChevronDown
                        aria-hidden
                        className="size-4 shrink-0 text-slate-400 group-data-panel-open:rotate-180"
                     />
                  </Accordion.Trigger>
               </Accordion.Header>
               <Accordion.Panel className="border-t border-slate-100 bg-slate-50 p-2">
                  <table className="w-full border-collapse text-xs tabular-nums">
                     <thead>
                        <tr className="border-b border-slate-300 text-gray-700 uppercase">
                           <th className="pb-1 text-left font-semibold">
                              Cálculo
                           </th>
                           <th className="pb-1 pl-3 text-right font-semibold">
                              Valor / militar
                           </th>
                        </tr>
                     </thead>
                     <tbody>
                        {pernoite.combinacoes.map((combo, i) => (
                           <ComboRows
                              key={`${combo.p_g}-${combo.sit}-${i}`}
                              combo={combo}
                              acDesloc={pernoite.ac_desloc}
                              first={i === 0}
                           />
                        ))}
                     </tbody>
                  </table>
                  {pernoite.ac_desloc === 0 && (
                     <p className="mt-2 text-xs text-slate-500">
                        sem acréscimo de deslocamento neste pernoite
                     </p>
                  )}
               </Accordion.Panel>
            </Accordion.Item>
         ))}
      </Accordion.Root>
   );
}
