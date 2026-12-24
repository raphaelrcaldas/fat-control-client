import type { CountableStatus } from "../types";
import { getStatusConfig } from "../utils/dateStatus";

// Skeleton que espelha SummaryBar (dois blocos com caixa de ícone, título e
// os 4 contadores com barra), para zero layout-shift quando os dados chegam.

const COUNTABLE: CountableStatus[] = [
   "expired",
   "critical",
   "warning",
   "valid",
];

function DocSummarySkeleton() {
   return (
      <div aria-hidden className="flex flex-1 items-center gap-2.5 p-2.5">
         <div className="flex w-28 shrink-0 items-center gap-2 sm:w-32">
            <div className="h-8 w-8 animate-pulse rounded-md bg-slate-200" />
            <div className="space-y-1">
               <div className="h-4 w-16 animate-pulse rounded bg-slate-200" />
               <div className="h-3 w-12 animate-pulse rounded bg-slate-100" />
            </div>
         </div>
         <div className="grid min-w-0 flex-1 grid-cols-2 gap-1.5 sm:grid-cols-4">
            {COUNTABLE.map((status) => (
               <div
                  key={status}
                  className="flex flex-col rounded border border-slate-200 px-1.5 py-1"
               >
                  {/* Mesmo texto e fontes do contador, transparentes: o número
                      desce para baixo do rótulo na mesma largura que o real. */}
                  <span className="flex flex-wrap items-baseline justify-between gap-x-1">
                     <span className="animate-pulse rounded bg-slate-100 text-[9px] font-semibold tracking-widest whitespace-nowrap text-transparent uppercase">
                        {getStatusConfig(status).label}
                     </span>
                     <span className="animate-pulse rounded bg-slate-200 text-sm font-bold text-transparent tabular-nums">
                        00
                     </span>
                  </span>
                  <span className="mt-auto block h-1 w-full animate-pulse rounded-full bg-slate-200" />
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
         className="flex flex-col divide-y divide-slate-200 overflow-hidden rounded border border-slate-200 bg-white shadow-sm xl:flex-row xl:divide-x xl:divide-y-0"
      >
         <span className="sr-only">Carregando resumo dos passaportes…</span>
         <DocSummarySkeleton />
         <DocSummarySkeleton />
      </div>
   );
}
