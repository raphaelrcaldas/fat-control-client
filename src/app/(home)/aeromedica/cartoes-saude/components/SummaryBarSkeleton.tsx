import { getStatusConfig } from "../utils/dateStatus";
import { SEVERIDADES } from "../types";

// Skeleton que espelha SummaryBar (três faixas com caixa de ícone, sigla e
// os 5 contadores com barra), para zero layout-shift quando os dados chegam.

const DOCS = [0, 1, 2] as const;
function DocSummarySkeleton({ semDataLargo }: { semDataLargo: boolean }) {
   return (
      <div
         aria-hidden
         className="flex flex-1 items-center gap-3 p-2.5 lg:flex-col lg:items-stretch lg:gap-2"
      >
         <div className="flex w-12 shrink-0 flex-col items-center gap-1 sm:w-40 sm:flex-row sm:gap-2 lg:w-auto">
            <div className="h-8 w-8 animate-pulse rounded-md bg-slate-200" />
            <div className="space-y-1">
               <div className="h-4 w-12 animate-pulse rounded bg-slate-200 sm:w-14" />
               <div className="hidden h-3 w-24 animate-pulse rounded bg-slate-100 sm:block" />
            </div>
         </div>
         <div className="grid min-w-0 flex-1 grid-cols-3 gap-1.5 sm:grid-cols-5">
            {SEVERIDADES.map((status) => (
               <div
                  key={status}
                  className="rounded border border-slate-200 px-1.5 py-1"
               >
                  {/* Mesmo texto e fontes do contador, transparentes: o
                      número desce para baixo do rótulo só quando o real
                      também desceria. Isso depende do dado: o "sem data" de
                      IMAE e TOVN costuma ter dois dígitos; o do CEMAL, não. */}
                  <span className="flex flex-wrap items-baseline justify-between gap-x-1">
                     <span className="animate-pulse rounded bg-slate-100 text-[9px] font-semibold tracking-widest whitespace-nowrap text-transparent uppercase">
                        {getStatusConfig(status).label}
                     </span>
                     <span className="animate-pulse rounded bg-slate-200 text-sm font-bold text-transparent tabular-nums">
                        {semDataLargo && status === "empty" ? "00" : "0"}
                     </span>
                  </span>
                  <div className="mt-1 h-1 w-full animate-pulse rounded-full bg-slate-200" />
               </div>
            ))}
         </div>
      </div>
   );
}

export default function SummaryBarSkeleton() {
   return (
      <div
         role="status"
         className="flex flex-col divide-y divide-slate-200 overflow-hidden rounded border border-slate-200 bg-white shadow-sm lg:flex-row lg:divide-x lg:divide-y-0"
      >
         <span className="sr-only">
            Carregando resumo dos cartões de saúde…
         </span>
         {DOCS.map((i) => (
            <DocSummarySkeleton key={i} semDataLargo={i > 0} />
         ))}
      </div>
   );
}
