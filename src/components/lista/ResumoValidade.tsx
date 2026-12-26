import type { IconType } from "react-icons";
import { cn } from "@/lib/utils";
import { getStatusConfig, type DateStatus } from "@/utils/dateStatus";

export type RecorteValidade<D extends string> = { doc: D; status: DateStatus };

/**
 * Quantos militares há em cada situação de validade, por documento. O contador
 * também é o filtro daquele documento, e clicar de novo desliga. A contagem não
 * muda com a busca nem com os outros filtros aplicados na tela.
 */
export function ResumoValidade<D extends string>({
   docs,
   recorte,
   onChange,
}: {
   docs: {
      key: D;
      label: string;
      icon: IconType;
      detalhe: string;
      /** Na ordem de leitura. Sem número: carregando. */
      contagens: { status: DateStatus; total?: number }[];
   }[];
   recorte: RecorteValidade<D> | null;
   onChange: (recorte: RecorteValidade<D> | null) => void;
}) {
   return (
      <div className="flex flex-col divide-y divide-slate-200 overflow-hidden rounded border border-slate-200 bg-white shadow-sm xl:flex-row xl:divide-x xl:divide-y-0">
         {docs.map(({ key, label, icon: Icon, detalhe, contagens }) => (
            <section
               key={key}
               aria-label={label}
               className={cn(
                  "flex min-w-0 flex-1 flex-col gap-1.5 px-3 py-2.5 sm:flex-row sm:items-center sm:gap-3.5",
                  // Três documentos lado a lado: o nome sobe, para os
                  // contadores terem a coluna inteira.
                  docs.length > 2 && "xl:flex-col xl:items-stretch xl:gap-1.5"
               )}
            >
               <div
                  className={cn(
                     "flex items-center gap-2 sm:w-28 sm:shrink-0",
                     docs.length > 2 && "xl:w-auto"
                  )}
               >
                  <Icon aria-hidden className="size-4.5 text-slate-500" />
                  <div
                     className={cn(
                        "flex flex-1 justify-between gap-2 sm:block",
                        docs.length > 2 && "xl:flex"
                     )}
                  >
                     <p className="text-xs font-semibold text-slate-800">
                        {label}
                     </p>
                     <p className="text-xs whitespace-nowrap text-slate-500">
                        {detalhe}
                     </p>
                  </div>
               </div>
               <div className="grid flex-1 grid-cols-[repeat(auto-fit,minmax(3.75rem,1fr))] gap-1">
                  {contagens.map(({ status, total }) => {
                     const cor = getStatusConfig(status);
                     const ativo =
                        recorte?.doc === key && recorte.status === status;
                     return (
                        <button
                           key={status}
                           type="button"
                           disabled={total === undefined}
                           aria-pressed={ativo}
                           aria-label={`${label}: ${cor.label}, ${total ?? "carregando"}`}
                           onClick={() =>
                              onChange(ativo ? null : { doc: key, status })
                           }
                           className={cn(
                              "focus-visible:outline-primary-600 rounded border py-1 pr-0.5 pl-1.5 text-left outline-none focus-visible:outline-[2px] focus-visible:outline-offset-[2px] focus-visible:[outline-style:solid] sm:max-xl:px-2",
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
                                 total === undefined &&
                                    "animate-pulse rounded bg-slate-200 text-transparent"
                              )}
                           >
                              {total ?? "00"}
                           </span>
                           <span
                              className={cn(
                                 "block text-xs whitespace-nowrap",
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
