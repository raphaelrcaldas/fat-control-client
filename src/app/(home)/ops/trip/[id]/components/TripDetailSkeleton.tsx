/**
 * Skeleton da casca da página de detalhe do tripulante. Espelha o hero, a
 * barra de abas e o conteúdo da aba da URL para zero layout-shift na carga.
 */

import clsx from "clsx";
import { usePermBased } from "../../../../hooks/usePermBased";
import { TripHorasAnterioresSkeleton } from "./TripHorasAnterioresSkeleton";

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
      <div
         data-testid="skeleton-dados"
         className="rounded border border-slate-200 bg-white"
      >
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

interface TripDetailSkeletonProps {
   /** Abas que a tela vai mostrar (já filtradas por permissão). */
   abas: ReadonlyArray<{ key: string; label: string }>;
   /** Aba da URL. */
   aba: string;
}

export function TripDetailSkeleton({ abas, aba }: TripDetailSkeletonProps) {
   const { hasPerm } = usePermBased();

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
                     <div className="h-9 w-20 rounded bg-white/25" />
                  </div>
               </div>
            </div>

            {/* Abas: mesmas medidas das reais; o rótulo invisível dá a largura. */}
            <div className="flex overflow-hidden border-b border-slate-200 px-2 sm:px-6">
               {abas.map(({ key, label }) => (
                  <div
                     key={key}
                     className={clsx(
                        "flex shrink-0 items-center gap-2 border-b-2 px-2.5 py-3 text-sm font-medium whitespace-nowrap sm:px-4",
                        key === aba
                           ? "border-primary-500"
                           : "border-transparent"
                     )}
                  >
                     <span className="hidden h-4 w-4 sm:block" />
                     <span className="rounded bg-slate-200 text-transparent">
                        {label}
                     </span>
                  </div>
               ))}
            </div>

            {/* Conteúdo */}
            <div className="p-3">
               {aba === "horas" ? (
                  // Sem o tripulante não se sabe se está ativo: vale a permissão.
                  <TripHorasAnterioresSkeleton
                     podeEditar={hasPerm("ops.tripulantes", "update")}
                  />
               ) : (
                  <SectionSkeleton />
               )}
            </div>
         </div>
      </div>
   );
}
