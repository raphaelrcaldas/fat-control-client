import { cn } from "@/lib/utils";
import { getStatusConfig, type DateStatus } from "@/utils/dateStatus";
import type { ConfigLista, Opcoes, RecorteValidade } from "./listaValidades";

/**
 * Quantos militares há em cada situação de validade, por documento. O contador
 * também é o filtro daquele documento, e clicar de novo desliga. A contagem não
 * muda com a busca nem com os outros filtros aplicados na tela.
 *
 * Com mais de três documentos, abaixo de `xl` vira um quadro: uma linha por
 * documento, com o nome das situações só no topo.
 */
export function ResumoValidade<D extends string>({
   docs,
   contagens,
   detalhe = (comData) => `${comData} com data`,
   recorte,
   onChange,
}: {
   docs: ConfigLista<never, D, Opcoes>["docs"];
   /** Por documento, na ordem de `docs`. Sem número: carregando. */
   contagens: { status: DateStatus; total?: number }[][];
   /** Texto para quantos militares têm a data. */
   detalhe?: (comData: number) => string;
   recorte: RecorteValidade<D> | null;
   onChange: (recorte: RecorteValidade<D> | null) => void;
}) {
   const quadro = docs.length > 3;
   return (
      <div
         className={cn(
            "overflow-hidden rounded border border-slate-200 bg-white shadow-sm",
            quadro
               ? // O vão de 1px sobre o fundo desenha as divisórias.
                 "max-xl:py-1.5 xl:grid xl:grid-cols-3 xl:gap-px xl:bg-slate-200"
               : "flex flex-col divide-y divide-slate-200 xl:flex-row xl:divide-x xl:divide-y-0"
         )}
      >
         {quadro && (
            <div
               aria-hidden
               className="grid auto-cols-fr grid-flow-col gap-1 pr-3 pl-16 text-center text-xs whitespace-nowrap text-slate-600 xl:hidden"
            >
               {contagens[0].map(({ status }) => (
                  <span key={status}>{getStatusConfig(status).label}</span>
               ))}
            </div>
         )}
         {docs.map(({ key, label, nome = label, icon: Icon }, i) => (
            <section
               key={key}
               aria-label={nome}
               className={cn(
                  "flex min-w-0 flex-1",
                  quadro
                     ? "bg-white px-3 max-xl:items-center max-xl:py-0.5 xl:py-2.5"
                     : "flex-col gap-1.5 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-3.5",
                  // Três documentos lado a lado: o nome sobe, para os
                  // contadores terem a coluna inteira.
                  docs.length > 2 && "xl:flex-col xl:items-stretch xl:gap-1.5"
               )}
            >
               <div
                  className={cn(
                     "flex items-center gap-2",
                     quadro
                        ? "max-xl:w-13 max-xl:shrink-0"
                        : "sm:w-28 sm:shrink-0",
                     docs.length > 2 && "xl:w-auto"
                  )}
               >
                  {Icon && (
                     <Icon aria-hidden className="size-4.5 text-slate-500" />
                  )}
                  <div
                     className={cn(
                        "flex flex-1 justify-between gap-2 sm:block",
                        docs.length > 2 && "xl:flex"
                     )}
                  >
                     <p className="text-xs font-semibold text-slate-800">
                        {label}
                     </p>
                     <p
                        className={cn(
                           "text-xs whitespace-nowrap text-slate-500",
                           quadro && "max-xl:hidden"
                        )}
                     >
                        {contagens[i][0].total === undefined
                           ? "Carregando…"
                           : detalhe(
                                contagens[i].reduce(
                                   (n, { status, total = 0 }) =>
                                      status === "empty" ? n : n + total,
                                   0
                                )
                             )}
                     </p>
                  </div>
               </div>
               <div
                  className={cn(
                     "grid flex-1 gap-1",
                     quadro
                        ? "auto-cols-fr grid-flow-col"
                        : "grid-cols-[repeat(auto-fit,minmax(3.75rem,1fr))]"
                  )}
               >
                  {contagens[i].map(({ status, total }) => {
                     const cor = getStatusConfig(status);
                     const ativo =
                        recorte?.doc === key && recorte.status === status;
                     return (
                        <button
                           key={status}
                           type="button"
                           disabled={total === undefined}
                           aria-pressed={ativo}
                           aria-label={`${nome}: ${cor.label}, ${total ?? "carregando"}`}
                           onClick={() =>
                              onChange(ativo ? null : { doc: key, status })
                           }
                           className={cn(
                              "focus-visible:outline-primary-600 rounded border py-1 pr-0.5 pl-1.5 text-left outline-none focus-visible:outline-[2px] focus-visible:outline-offset-[2px] focus-visible:[outline-style:solid]",
                              quadro
                                 ? "max-xl:px-0 max-xl:text-center"
                                 : "sm:max-xl:px-2",
                              cor.color,
                              ativo
                                 ? [
                                      cor.bg,
                                      "border-current ring-1 ring-current",
                                   ]
                                 : "border-slate-200 enabled:hover:bg-gray-50"
                           )}
                        >
                           <span
                              className={cn(
                                 "block w-fit text-base leading-5 font-bold tabular-nums",
                                 quadro && "max-xl:mx-auto",
                                 quadro &&
                                    total === 0 &&
                                    !ativo &&
                                    "max-xl:text-slate-500",
                                 total === undefined &&
                                    "animate-pulse rounded bg-slate-200 text-transparent"
                              )}
                           >
                              {total ?? "00"}
                           </span>
                           <span
                              className={cn(
                                 "block text-xs whitespace-nowrap",
                                 quadro && "max-xl:hidden",
                                 ativo ? "font-medium" : "text-slate-600"
                              )}
                           >
                              {cor.label}
                           </span>
                        </button>
                     );
                  })}
               </div>
            </section>
         ))}
      </div>
   );
}
