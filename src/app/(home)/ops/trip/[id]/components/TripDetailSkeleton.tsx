/**
 * Skeleton da casca da página de detalhe do tripulante. Espelha o hero, a
 * barra de abas e a seção de dados para zero layout-shift na carga.
 */

import { usePermBased } from "../../../../hooks/usePermBased";

function FieldRowSkeleton() {
   return (
      <div className="flex items-center gap-3 px-5 py-3.5">
         <div className="h-9 w-9 shrink-0 rounded-md bg-slate-100" />
         <div className="space-y-1.5">
            <div className="h-2.5 w-24 rounded bg-slate-100" />
            <div className="h-4 w-40 rounded bg-slate-200" />
         </div>
      </div>
   );
}

/** Espelha a seção "Dados do Tripulante": 5 campos editáveis. */
function SectionSkeleton() {
   return (
      <div className="rounded border border-slate-200 bg-white">
         <div className="border-b border-slate-100 px-5 py-3">
            <div className="h-4 w-36 rounded bg-slate-200" />
         </div>
         <div className="divide-y divide-slate-100">
            {Array.from({ length: 5 }).map((_, i) => (
               <FieldRowSkeleton key={i} />
            ))}
         </div>
      </div>
   );
}

export function TripDetailSkeleton() {
   // Espelha as abas da tela real: o Histórico só aparece com
   // `ops.tripulantes.view`.
   const { hasPerm } = usePermBased();
   const tabCount = hasPerm("ops.tripulantes", "view") ? 2 : 1;

   return (
      <div role="status" className="flex flex-col space-y-2">
         <span className="sr-only">Carregando tripulante…</span>
         <div
            aria-hidden
            className="animate-pulse overflow-hidden rounded border border-slate-200 bg-white shadow-sm"
         >
            {/* Hero */}
            <div className="from-primary-500 to-primary-700 bg-linear-to-r px-6 py-4">
               <div className="flex flex-wrap items-center gap-4">
                  <div className="h-10 w-10 shrink-0 rounded bg-white/25" />
                  <div className="h-14 w-14 shrink-0 rounded-full bg-white/25" />
                  <div className="min-w-0 flex-1 space-y-2">
                     <div className="h-5 w-48 rounded bg-white/30" />
                     <div className="h-3 w-64 rounded bg-white/20" />
                  </div>
                  <div className="hidden gap-3 sm:flex">
                     <div className="h-8 w-20 rounded bg-white/25" />
                     <div className="h-8 w-32 rounded bg-white/25" />
                  </div>
                  {/* Mobile: as ações quebram para uma segunda linha. */}
                  <div className="flex w-full items-center gap-2 sm:hidden">
                     <div className="h-8 w-20 rounded bg-white/25" />
                     <div className="h-8 w-24 rounded bg-white/25" />
                     <div className="h-8 w-20 rounded bg-white/25" />
                  </div>
               </div>
            </div>

            {/* Abas */}
            <div className="flex gap-6 border-b border-slate-200 px-6">
               {Array.from({ length: tabCount }).map((_, i) => (
                  <div key={i} className="py-3.5">
                     <div className="h-4 w-28 rounded bg-slate-200" />
                  </div>
               ))}
            </div>

            {/* Conteúdo */}
            <div className="p-3">
               <SectionSkeleton />
            </div>
         </div>
      </div>
   );
}
