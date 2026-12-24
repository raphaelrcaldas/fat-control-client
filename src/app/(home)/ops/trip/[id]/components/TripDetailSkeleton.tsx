/**
 * Skeleton da casca da página de detalhe do tripulante. Espelha o hero, a
 * barra de abas e o conteúdo da aba da URL para zero layout-shift na carga.
 */

import clsx from "clsx";
import { usePermBased } from "../../../../hooks/usePermBased";
import { TripHorasAnterioresSkeleton } from "./TripHorasAnterioresSkeleton";

function FieldRowSkeleton() {
   return (
      <div className="flex items-center gap-3 px-4 py-3">
         <div className="h-7.5 w-7.5 shrink-0 rounded-md bg-slate-100" />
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
         <div className="border-b border-slate-100 px-4 py-2.5">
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
            <div className="from-primary-500 to-primary-700 bg-linear-to-r px-3 py-2 sm:px-5 sm:py-3.5">
               <div className="flex items-center gap-2.5 sm:gap-4">
                  <div className="hidden h-9 w-9 shrink-0 rounded bg-white/25 sm:block" />
                  <div className="size-[36px] shrink-0 rounded-full bg-white/25 sm:size-12" />
                  <div className="min-w-0 flex-1 space-y-2">
                     <div className="h-5 w-48 rounded bg-white/30" />
                     <div className="h-3 w-64 rounded bg-white/20" />
                  </div>
                  <div className="flex shrink-0 gap-3">
                     <div className="h-8 w-20 rounded bg-white/25" />
                     <div className="hidden h-8 w-32 rounded bg-white/25 sm:block" />
                  </div>
               </div>
            </div>

            {/* Abas: mesmas medidas das reais; o rótulo invisível dá a largura. */}
            <div className="flex overflow-hidden border-b border-slate-200 px-2 sm:px-5">
               {abas.map(({ key, label }) => (
                  <div
                     key={key}
                     className={clsx(
                        "flex shrink-0 items-center gap-2 border-b-2 px-2.5 py-2.5 text-xs font-medium whitespace-nowrap sm:px-3.5",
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
            <div className="p-2.5">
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
