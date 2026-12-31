"use client";

import { HiUserGroup } from "react-icons/hi";
import { Alert } from "@/components/ui/alert";
import type { PernoiteRow } from "../hooks/useSimulacao";
import { useImpactoComissoes } from "../hooks/useImpactoComissoes";
import { ComissSearchInline } from "./ComissSearchInline";
import { ImpactoComissRow } from "./ImpactoComissRow";

interface ImpactoComissPanelProps {
   pnts: PernoiteRow[];
   acrecDesloc: boolean;
}

/**
 * Painel "e se estes militares voarem esta missão?": acopla comissionamentos
 * abertos, um por um, e mostra para onde a completude de cada um iria.
 *
 * Vive fora do fluxo do cálculo de custo — a projeção é uma consulta
 * paralela, que se refaz sozinha quando os pernoites ou a lista de acoplados
 * mudam (ver `useImpactoComissoes`). Nada aqui altera o custo total da
 * missão: o comissionamento só muda quando a missão é cadastrada.
 */
export function ImpactoComissPanel({
   pnts,
   acrecDesloc,
}: ImpactoComissPanelProps) {
   const {
      disponiveis,
      carregandoAbertos,
      erroAbertos,
      recarregarAbertos,
      recarregandoAbertos,
      acoplados,
      acoplar,
      desacoplar,
      impactos,
      projetando,
      erro,
      bloqueioMeia,
   } = useImpactoComissoes({ pnts, acrecDesloc });

   const porId = new Map(impactos.map((i) => [i.comiss.id, i]));

   return (
      // Acompanha a rolagem no computador. A rolagem é a do `main`, abaixo do
      // cabeçalho; o teto de altura mantém o fim do painel alcançável.
      <section className="relative rounded border border-l-4 border-slate-200 border-l-amber-400 bg-white p-3 shadow-sm xl:sticky xl:top-0 xl:max-h-[calc(100dvh-var(--altura-topo)-(--spacing(10)))] xl:overflow-y-auto">
         <div className="mb-2 flex items-center justify-between gap-2">
            <div>
               {/* `h2`: o único título acima na página é o `h1` do masthead —
                   um `h3` aqui pularia nível. */}
               <h2 className="text-xs font-semibold tracking-wide text-amber-700 uppercase">
                  Impacto no comissionamento
                  {acoplados.length > 0 && (
                     <span className="ml-1.5 tabular-nums">
                        · {acoplados.length}
                     </span>
                  )}
               </h2>
               <p className="text-xs text-slate-500">
                  Projeção local — nada é gravado.
               </p>
            </div>
            {projetando && (
               <span className="flex shrink-0 items-center gap-1.5 text-xs text-amber-700 uppercase">
                  <span
                     aria-hidden
                     className="animate-sandbox-pulse size-2 rounded-[1px] bg-amber-400"
                  />
                  projetando
               </span>
            )}
         </div>

         <ComissSearchInline
            disponiveis={disponiveis}
            carregando={carregandoAbertos}
            erro={erroAbertos}
            recarregando={recarregandoAbertos}
            onRecarregar={recarregarAbertos}
            onAcoplar={acoplar}
         />

         {bloqueioMeia && (
            <Alert tone="danger" className="mt-2 p-2">
               {bloqueioMeia}
            </Alert>
         )}

         {erro && !bloqueioMeia && (
            <Alert tone="danger" className="mt-2 p-2">
               <span className="whitespace-pre-line">{erro}</span>
            </Alert>
         )}

         {acoplados.length === 0 ? (
            <div className="mt-3 flex flex-col items-center gap-2 rounded border border-dashed border-slate-200 px-4 py-6 text-center">
               <HiUserGroup className="size-6 text-slate-300" aria-hidden />
               <p className="text-xs text-slate-600">
                  Busque um militar comissionado para ver quanto esta missão
                  adiantaria a contagem dele.
               </p>
            </div>
         ) : (
            <div className="mt-3 divide-y divide-slate-100">
               {acoplados.map((c) => (
                  <ImpactoComissRow
                     key={c.id}
                     comiss={c}
                     impacto={porId.get(c.id) ?? null}
                     onRemover={() => desacoplar(c.id!)}
                  />
               ))}
            </div>
         )}
      </section>
   );
}
