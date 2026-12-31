"use client";

import { HiCalculator } from "react-icons/hi";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Pernoite, SimulacaoResultado } from "services/routes/cegep/missoes";
import { getPostoByShort } from "@/constants/militar/postos";
import { SITUACAO_CONFIG } from "@/constants/cegep/situacoes";
import { realCurrency, umaCasa } from "utils/financeiro";
import type { SimulacaoErrorInfo } from "../simulacaoErrors";
import { ResultadoSkeleton } from "./ResultadoSkeleton";
import { ExtratoAccordion } from "./ExtratoAccordion";

interface ResultadoPanelProps {
   resultado: SimulacaoResultado | null;
   /** Primeiro cálculo, sem resultado anterior para segurar a tela. */
   calculandoPrimeiro: boolean;
   /** O que está em tela ainda é do payload anterior. */
   atualizando: boolean;
   erro: SimulacaoErrorInfo | null;
   motivoBloqueio: string | null;
   onTentarNovamente: () => void;
   pnts: Pernoite[];
}

export function ResultadoPanel({
   resultado,
   calculandoPrimeiro,
   atualizando,
   erro,
   motivoBloqueio,
   onTentarNovamente,
   pnts,
}: ResultadoPanelProps) {
   return (
      <div className="min-w-0 rounded border border-slate-200 bg-white px-2 py-3 shadow-sm sm:px-3">
         <div className="mb-2 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
               Resultado
            </p>
            {/* O conteúdo não esmaece durante o recálculo: a esta densidade,
                opacidade come contraste e reprova o AA. Quem avisa é o pulso. */}
            {atualizando && resultado && (
               <span className="flex shrink-0 items-center gap-1.5 text-xs text-slate-500 uppercase">
                  <span
                     aria-hidden
                     className="animate-sandbox-pulse size-2 rounded-[1px] bg-slate-400"
                  />
                  calculando
               </span>
            )}
         </div>

         {/* Precedência: skeleton (primeiro cálculo) > erro > resultado >
             EmptyState. O erro some sozinho na próxima resposta boa. */}
         {calculandoPrimeiro && !resultado && <ResultadoSkeleton />}

         {!calculandoPrimeiro && erro && (
            <div className="space-y-4">
               <ErroBanner erro={erro} onRecalcular={onTentarNovamente} />
               {resultado && (
                  <div className="pointer-events-none space-y-4 opacity-50">
                     <ResultadoConteudo resultado={resultado} pnts={pnts} />
                  </div>
               )}
            </div>
         )}

         {/* Sem `EmptyState`: a moldura dele viraria cartão dentro de cartão,
             e a variante `embedded` tem altura de lista. */}
         {!erro && !resultado && !calculandoPrimeiro && (
            <div className="px-4 py-6 text-center">
               <HiCalculator
                  aria-hidden
                  className="mx-auto mb-3 size-10 text-gray-400"
               />
               <p className="text-sm font-medium text-gray-600">
                  Nenhuma simulação
               </p>
               <p className="mt-1 text-xs text-gray-500">
                  {motivoBloqueio ?? "Preencha os pernoites e os militares."}
               </p>
            </div>
         )}

         {!erro && resultado && (
            <div className="space-y-4">
               <ResultadoConteudo resultado={resultado} pnts={pnts} />
            </div>
         )}
      </div>
   );
}

/** Aviso persistente do erro. Sem valor vigente, repetir o pedido devolveria a
 * mesma recusa: não há botão. */
function ErroBanner({
   erro,
   onRecalcular,
}: {
   erro: SimulacaoErrorInfo;
   onRecalcular: () => void;
}) {
   return (
      <Alert tone="danger">
         {/* O 400 de falta de valor vigente vem multilinha
             ("Não há valores vigentes para simular:\n- ..."). */}
         <p className="whitespace-pre-line">{erro.message}</p>
         {erro.detalhes.length > 0 && (
            <ul className="list-disc pl-4">
               {erro.detalhes.map((d, i) => (
                  <li key={i}>{d}</li>
               ))}
            </ul>
         )}
         {!erro.semValorVigente && (
            <div className="mt-2 flex justify-end">
               <Button variant="outline" size="xs" onClick={onRecalcular}>
                  Tentar novamente
               </Button>
            </div>
         )}
      </Alert>
   );
}

/** Corpo do resultado — dias/diárias, resumo por combinação e extrato por
 * pernoite. Extraído para reuso no estado de erro (resultado antigo
 * esmaecido embaixo do banner) e no fluxo normal. */
function ResultadoConteudo({
   resultado,
   pnts,
}: {
   resultado: SimulacaoResultado;
   pnts: Pernoite[];
}) {
   return (
      <>
         {/* Dias/diárias — universais da missão (não somam por militar) */}
         <div className="text-xs text-slate-500 tabular-nums">
            <p>
               <span className="font-semibold text-slate-800">
                  {resultado.total_dias}
               </span>{" "}
               {resultado.total_dias === 1 ? "dia" : "dias"}
               <span aria-hidden className="mx-1.5 text-slate-300">
                  ·
               </span>
               <span className="font-semibold text-slate-800">
                  {onlyGrat(resultado) && resultado.total_diarias === 0
                     ? "—"
                     : umaCasa(resultado.total_diarias)}
               </span>{" "}
               diárias
            </p>
            <p>Dias e diárias são da missão — não multiplicam por militar</p>
         </div>

         {/* Resumo por combinação: só a combinação trunca; valores inteiros. */}
         <div className="rounded border border-slate-200">
            <table className="w-full border-collapse text-xs tabular-nums">
               <thead>
                  <tr className="border-b border-slate-200 bg-gray-50 text-gray-700 uppercase">
                     <th className="w-full max-w-0 truncate py-1.5 pr-1 pl-2 text-left font-semibold">
                        Combinação
                     </th>
                     <th className="px-1 py-1.5 text-right font-semibold whitespace-nowrap sm:px-2">
                        Unit.
                     </th>
                     <th className="px-1 py-1.5 text-right font-semibold whitespace-nowrap sm:px-2">
                        Qtd
                     </th>
                     <th className="py-1.5 pr-2 pl-1 text-right font-semibold whitespace-nowrap sm:pl-2">
                        Subtotal
                     </th>
                  </tr>
               </thead>
               <tbody>
                  {resultado.combinacoes.map((c, i) => {
                     const nome = `${getPostoByShort(c.p_g)?.mid ?? c.p_g.toUpperCase()} · ${SITUACAO_CONFIG[c.sit].label}`;
                     return (
                        <tr
                           key={`${c.p_g}-${c.sit}-${i}`}
                           className="border-b border-slate-100 last:border-b-0"
                        >
                           <td
                              className="w-full max-w-0 truncate py-1.5 pr-1 pl-2 text-slate-700"
                              title={nome}
                           >
                              {nome}
                           </td>
                           <td className="px-1 py-1.5 text-right whitespace-nowrap text-slate-600 sm:px-2">
                              {realCurrency(c.valor_unitario)}
                           </td>
                           <td className="px-1 py-1.5 text-right whitespace-nowrap text-slate-500 sm:px-2">
                              ×{c.qtd}
                           </td>
                           <td className="py-1.5 pr-2 pl-1 text-right font-semibold whitespace-nowrap text-slate-900 sm:pl-2">
                              {realCurrency(c.subtotal)}
                           </td>
                        </tr>
                     );
                  })}
               </tbody>
            </table>

            <div className="flex items-baseline justify-between gap-2 border-t-2 border-slate-700 bg-slate-100 p-2">
               <span className="text-xs font-bold tracking-wide text-slate-700 uppercase">
                  Total geral
               </span>
               <span className="text-xl font-bold whitespace-nowrap text-slate-900 tabular-nums">
                  {realCurrency(resultado.total_geral)}
               </span>
            </div>
         </div>

         {/* Extrato por pernoite */}
         {resultado.pernoites.length > 0 && (
            <div>
               <p className="mb-2 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                  Extrato por pernoite
               </p>
               <ExtratoAccordion pernoites={resultado.pernoites} pnts={pnts} />
            </div>
         )}
      </>
   );
}

function onlyGrat(resultado: SimulacaoResultado): boolean {
   return (
      resultado.combinacoes.length > 0 &&
      resultado.combinacoes.every((c) => c.sit === "g")
   );
}
