import { useId, useState, type ReactNode } from "react";
import { HiChevronDown } from "react-icons/hi";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { useFuncoes } from "@/hooks/queries";
import { cn } from "@/lib/utils";
import type { EscalaSort } from "services/routes/ops/escala";
import { minutesToTime } from "utils/dateHandler";
import type { montarEscala, TripEscala } from "../utils/buildEscala";

const LINHA =
   "grid grid-cols-[1.25rem_minmax(0,1fr)_4.25rem_4.25rem] gap-x-2 px-3 text-xs";

function Cartao({
   func,
   total,
   children,
}: {
   func: string;
   total: ReactNode;
   children: ReactNode;
}) {
   const { labelShort, colors, isLoading } = useFuncoes();
   return (
      <section className="relative overflow-hidden rounded border border-slate-200 bg-white pl-1 shadow-sm">
         <div
            aria-hidden
            className={cn("absolute inset-y-0 left-0 w-1", colors(func).bar)}
         />
         <header className="flex h-10 items-center justify-between gap-2 border-b border-slate-200 px-3">
            <h2 className="truncate text-sm font-semibold text-slate-900">
               {/* Sem o catálogo, o nome sairia como o código. */}
               {isLoading ? (
                  <Skeleton className="h-3 w-20" />
               ) : (
                  labelShort(func)
               )}
            </h2>
            {total}
         </header>
         {children}
      </section>
   );
}

function Linha({
   posicao,
   sort,
   dados: { trip, motivos, desadaptado, diasSemVoar },
}: {
   posicao?: number;
   sort: EscalaSort;
   dados: TripEscala;
}) {
   const avisos =
      motivos.length === 0 && desadaptado
         ? [
              {
                 label: "Desadaptado",
                 cor: "bg-amber-100 text-amber-800",
                 detalhe: `${diasSemVoar} dias sem voar`,
              },
           ]
         : motivos;
   const destaque = (coluna: EscalaSort) =>
      coluna === sort ? "font-semibold text-slate-900" : "text-slate-600";

   return (
      <li
         className={cn(
            LINHA,
            "gap-y-1 border-b border-slate-100 py-1.5 leading-5 tabular-nums last:border-b-0"
         )}
      >
         <span className="text-right text-slate-500">{posicao}</span>
         <span className="font-semibold text-slate-900 uppercase">
            {trip.trig || "—"}
         </span>
         <span className={cn("text-right", destaque("quads_asc"))}>
            {trip.quads_count}
            <span className="sr-only">
               {trip.quads_count === 1 ? " quadrinho" : " quadrinhos"}
            </span>
         </span>
         <span className={cn("text-right", destaque("horas_voo"))}>
            {minutesToTime(trip.tvoo_year)}
            <span className="sr-only"> de voo no ano</span>
         </span>
         {!trip.trig && (
            <span className="col-span-3 col-start-2 font-medium wrap-anywhere text-slate-900 capitalize">
               {trip.nome_guerra}
            </span>
         )}
         {avisos.map(({ label, cor, detalhe }, i) => (
            <span
               key={i}
               className="col-span-3 col-start-2 flex min-w-0 flex-wrap items-center gap-x-2 text-slate-600"
            >
               <Badge className={cn("wrap-anywhere", cor)}>{label}</Badge>
               {detalhe && <span className="whitespace-nowrap">{detalhe}</span>}
            </span>
         ))}
      </li>
   );
}

/** Uma função da escala: os disponíveis na ordem de prioridade e, recolhidos,
 *  os indisponíveis com o motivo. */
export function FuncaoEscala({
   secao: { func, disponiveis, indisponiveis },
   sort,
   ano,
}: {
   secao: ReturnType<typeof montarEscala>[number];
   sort: EscalaSort;
   ano: string;
}) {
   const [aberto, setAberto] = useState(false);
   const listaId = useId();

   return (
      <Cartao
         func={func}
         total={
            <span className="text-xs whitespace-nowrap text-slate-600">
               <b className="text-sm font-semibold text-emerald-700">
                  {disponiveis.length}
               </b>
               {disponiveis.length === 1 ? " disponível" : " disponíveis"}
            </span>
         }
      >
         {/* Fora do leitor de tela: cada linha já diz a unidade. */}
         <div
            aria-hidden
            className={cn(
               LINHA,
               "border-b border-slate-200 bg-slate-50 py-1 leading-5 text-slate-600"
            )}
         >
            <span className="col-span-2">Ordem</span>
            <span
               className={cn(
                  "text-right",
                  sort === "quads_asc" && "font-semibold text-slate-900"
               )}
            >
               Quadrinhos
            </span>
            <span
               className={cn(
                  "text-right",
                  sort === "horas_voo" && "font-semibold text-slate-900"
               )}
            >
               Horas {ano}
            </span>
         </div>

         {disponiveis.length > 0 ? (
            <ol>
               {disponiveis.map((dados, i) => (
                  <Linha
                     key={dados.trip.id}
                     posicao={i + 1}
                     sort={sort}
                     dados={dados}
                  />
               ))}
            </ol>
         ) : (
            <p className="px-3 py-3 text-xs text-slate-600">
               {indisponiveis.length > 0
                  ? "Ninguém disponível no período"
                  : "Nenhum tripulante nesta função"}
            </p>
         )}

         {indisponiveis.length > 0 && (
            <>
               <button
                  type="button"
                  aria-expanded={aberto}
                  aria-controls={listaId}
                  onClick={() => setAberto(!aberto)}
                  className="focus-visible:outline-primary-600 flex w-full items-center gap-2 border-t border-slate-200 px-3 py-2 text-xs leading-5 font-medium text-slate-700 outline-none hover:bg-slate-50 focus-visible:outline-[2px] focus-visible:-outline-offset-2 focus-visible:[outline-style:solid]"
               >
                  <HiChevronDown
                     aria-hidden
                     className={cn(
                        "size-4 shrink-0 text-slate-500 transition-transform",
                        aberto && "rotate-180"
                     )}
                  />
                  {indisponiveis.length}
                  {indisponiveis.length === 1
                     ? " indisponível"
                     : " indisponíveis"}
               </button>
               <ul
                  id={listaId}
                  hidden={!aberto}
                  className="border-t border-slate-200 bg-slate-50"
               >
                  {indisponiveis.map((dados) => (
                     <Linha key={dados.trip.id} sort={sort} dados={dados} />
                  ))}
               </ul>
            </>
         )}
      </Cartao>
   );
}

export function EsqueletoFuncao({ func }: { func: string }) {
   return (
      <Cartao func={func} total={<Skeleton className="h-3 w-20" />}>
         <div className="h-[29px] border-b border-slate-200 bg-slate-50" />
         {Array.from({ length: 6 }, (_, i) => (
            <div
               key={i}
               className={cn(
                  LINHA,
                  "h-[33px] items-center border-b border-slate-100"
               )}
            >
               <Skeleton className="col-start-2 h-3 w-10" />
               <Skeleton className="ml-auto h-3 w-5" />
               <Skeleton className="ml-auto h-3 w-10" />
            </div>
         ))}
      </Cartao>
   );
}
