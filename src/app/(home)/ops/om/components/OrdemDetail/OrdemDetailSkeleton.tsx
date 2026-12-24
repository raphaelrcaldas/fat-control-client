"use client";

import { DetailHeader } from "@/components/header/DetailHeader";
import { getOmListUrl } from "../../utils/omListUrl";
import { Skeleton } from "@/components/ui/Skeleton";

// Skeleton que espelha o layout real do OrdemFormContent:
// header fixo + seções Informações, Tripulação, Etapas, Ordens Especiais e Classificação

function SectionSkeleton({
   // As seções reais Etapas e Ordens Especiais usam `FormSection` SEM
   // `title` (ver OrdemFormContent.tsx) — sem a faixa de cabeçalho com
   // borda inferior. Com withHeader=false o cabeçalho é desenhado no
   // corpo, espelhando o cabeçalho interno real dessas tabelas/listas
   // (ver EtapasTable.tsx), para não haver salto de layout.
   withHeader = true,
   contentClassName = "p-4",
   children,
}: {
   withHeader?: boolean;
   contentClassName?: string;
   children: React.ReactNode;
}) {
   return (
      <div className="rounded border border-slate-200 bg-white shadow-sm">
         {withHeader && (
            <div className="border-b border-slate-200 p-4">
               <div className="flex items-center gap-2">
                  <div className="h-4 w-1 rounded-full bg-slate-200" />
                  <div className="h-3.5 w-32 rounded bg-slate-200" />
               </div>
            </div>
         )}
         <div className={contentClassName}>{children}</div>
      </div>
   );
}

// Cabeçalho interno das seções sem título (Etapas, Ordens Especiais):
// barra + título + contador à esquerda, "Adicionar" à direita
function InlineHeaderSkeleton() {
   return (
      <div className="mb-3 flex items-center justify-between">
         <div className="flex items-center gap-2">
            <div className="h-4 w-1 rounded-full bg-slate-200" />
            <div className="h-3.5 w-20 rounded bg-slate-200" />
            <div className="h-4 w-6 rounded-full bg-slate-100" />
         </div>
         <div className="h-3.5 w-20 rounded bg-slate-100" />
      </div>
   );
}

export function OrdemDetailSkeleton() {
   return (
      <div className="flex flex-1 flex-col overflow-hidden rounded border border-slate-200 bg-slate-50 shadow">
         <DetailHeader
            embedded
            backHref={getOmListUrl()}
            backLabel="Ordens de Missão"
            eyebrow="Ordem de Missão"
            eyebrowShort="OM"
            badge={<Skeleton className="h-4 w-18 rounded-full" />}
         >
            <Skeleton className="h-8 w-10 sm:w-20" />
            <Skeleton className="h-8 w-10 sm:w-28" />
         </DetailHeader>
         <span role="status" className="sr-only">
            Carregando Ordem de Missão…
         </span>

         <div aria-hidden className="flex-1 animate-pulse overflow-y-auto">
            <div className="mx-auto space-y-4 p-4">
               {/* Informações: linha de inputs */}
               <SectionSkeleton>
                  <div className="grid grid-cols-4 gap-x-3 gap-y-3 xl:flex">
                     <div className="col-span-1 h-10 rounded bg-slate-100 xl:w-24" />
                     <div className="col-span-3 h-10 rounded bg-slate-100 xl:flex-2" />
                     <div className="col-span-4 h-10 rounded bg-slate-100 xl:flex-3" />
                     <div className="col-span-2 h-10 rounded bg-slate-100 xl:w-32" />
                     <div className="col-span-2 h-10 rounded bg-slate-100 xl:w-24" />
                  </div>
               </SectionSkeleton>

               {/* Tripulação: 6 slots */}
               <SectionSkeleton>
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
                     {Array.from({ length: 6 }).map((_, i) => (
                        <div
                           key={i}
                           className="space-y-2 rounded border border-slate-200 bg-white p-3"
                        >
                           <div className="h-3 w-16 rounded bg-slate-200" />
                           <div className="h-7 rounded-md bg-slate-100" />
                           <div className="h-7 rounded-md bg-slate-100" />
                        </div>
                     ))}
                  </div>
               </SectionSkeleton>

               {/* Etapas: tabela — FormSection sem título, cabeçalho no corpo */}
               <SectionSkeleton withHeader={false}>
                  <InlineHeaderSkeleton />
                  <div className="space-y-2">
                     <div className="h-9 rounded bg-slate-200" />
                     {Array.from({ length: 3 }).map((_, i) => (
                        <div key={i} className="h-10 rounded bg-slate-100" />
                     ))}
                  </div>
               </SectionSkeleton>

               {/* Ordens Especiais: cards — FormSection sem título, cabeçalho
                   no corpo; mesmo contentClassName da seção real */}
               <SectionSkeleton withHeader={false} contentClassName="px-4 py-5">
                  <InlineHeaderSkeleton />
                  <div className="space-y-3">
                     <div className="h-14 rounded bg-slate-100" />
                     <div className="h-14 rounded bg-slate-100" />
                  </div>
               </SectionSkeleton>

               {/* Classificação: etiquetas */}
               <SectionSkeleton>
                  <div className="flex gap-2">
                     <div className="h-6 w-20 rounded-full bg-slate-100" />
                     <div className="h-6 w-24 rounded-full bg-slate-100" />
                     <div className="h-6 w-16 rounded-full bg-slate-100" />
                  </div>
               </SectionSkeleton>
            </div>
         </div>
      </div>
   );
}
