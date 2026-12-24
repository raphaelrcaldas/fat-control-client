import type { DateStatus } from "@/utils/dateStatus";
import { getStatusConfig } from "@/utils/dateStatus";

// Skeleton que espelha SummaryBar (caixa de ícone, identidade e os 5
// contadores com barra), para zero layout-shift quando os dados chegam.

const SEVERIDADES: DateStatus[] = [
   "expired",
   "critical",
   "warning",
   "valid",
   "empty",
];

export default function SummaryBarSkeleton() {
   return (
      <div
         role="status"
         className="flex items-center gap-2.5 overflow-hidden rounded border border-slate-200 bg-white p-2.5 shadow-sm"
      >
         <span className="sr-only">Carregando resumo do CRM…</span>
         {/* Alturas presas ao texto real (1rem = 16px): "Situação" é
             `text-xs` (line-box 16px) e a contagem é `text-[11px]`. É a
             identidade que dita a altura da faixa no desktop. */}
         <div
            aria-hidden
            className="flex w-24 shrink-0 items-center gap-2 sm:w-32"
         >
            <div className="h-8 w-8 animate-pulse rounded-md bg-slate-200" />
            <div className="space-y-1.5">
               <div className="flex h-4 items-center">
                  <div className="h-3 w-16 animate-pulse rounded bg-slate-200" />
               </div>
               <div className="flex h-3 items-center">
                  <div className="h-2 w-20 animate-pulse rounded bg-slate-100" />
               </div>
            </div>
         </div>
         <div
            aria-hidden
            className="grid min-w-0 flex-1 grid-cols-3 gap-1.5 sm:grid-cols-5"
         >
            {SEVERIDADES.map((status) => (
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
