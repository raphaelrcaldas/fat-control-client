/**
 * Skeleton da casca da página de detalhe do tripulante. Espelha o
 * cabeçalho, a barra de abas e o conteúdo da aba da URL para zero layout-shift na carga.
 */

import clsx from "clsx";
import { DetailHeader } from "@/components/header/DetailHeader";
import { Skeleton } from "@/components/ui/Skeleton";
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
      <div className="flex flex-col space-y-2">
         <span role="status" className="sr-only">
            Carregando tripulante…
         </span>
         <div className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
            <DetailHeader
               embedded
               backHref="/ops/trip"
               backLabel="Tripulantes"
               eyebrow="Tripulante"
               subtitle={null}
               media={<Skeleton className="h-7 w-10 shrink-0 sm:w-11" />}
            >
               <Skeleton className="h-8 w-20" />
            </DetailHeader>

            <div aria-hidden className="animate-pulse">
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
      </div>
   );
}
