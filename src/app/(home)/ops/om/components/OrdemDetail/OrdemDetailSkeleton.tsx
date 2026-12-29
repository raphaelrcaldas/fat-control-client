"use client";

import { DetailHeader } from "@/components/header/DetailHeader";
import { getOmListUrl } from "../../utils/omListUrl";
import { Skeleton } from "@/components/ui/Skeleton";
import { FormSection } from "./FormSection";
import { OrdemInfoLista } from "./OrdemBasicInfo";

// Skeleton que espelha a consulta do OrdemFormContent: header fixo + seções
// Informações, Tripulação, Etapas, Ordens Especiais e Classificação

// Título e contagem das seções Etapas e Ordens Especiais; a ação vazia dá à
// linha a mesma altura da tela
const tituloComContagem = (
   <>
      <span className="h-3.5 w-20 rounded bg-slate-200" />
      <span className="ml-2 h-4 w-6 rounded-full bg-slate-100" />
   </>
);
const alturaDaAcao = <div className="-my-px h-8" />;

export function OrdemDetailSkeleton() {
   return (
      <div className="flex flex-1 flex-col overflow-hidden rounded border border-gray-200 bg-gray-50 shadow">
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

         <div aria-hidden className="flex-1 overflow-y-auto">
            <div className="mx-auto space-y-4 p-4">
               <FormSection
                  title="Informações"
                  action={
                     <div className="-my-px ml-auto flex h-8 items-center gap-2">
                        <Skeleton className="h-8 w-10 sm:w-27" />
                        <Skeleton className="h-8 w-10 sm:w-35" />
                     </div>
                  }
               >
                  <OrdemInfoLista />
               </FormSection>

               <FormSection title="Tripulação" accentClass="bg-green-500">
                  <div className="grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3 max-sm:grid-cols-2 max-sm:gap-2">
                     {Array.from({ length: 5 }).map((_, i) => (
                        <div
                           key={i}
                           className="space-y-1.5 border border-gray-200 p-2"
                        >
                           <Skeleton className="mb-3 h-4 w-20" />
                           <Skeleton className="h-6.5 bg-slate-100" />
                           <Skeleton className="h-6.5 bg-slate-100" />
                        </div>
                     ))}
                  </div>
               </FormSection>

               <FormSection
                  title={tituloComContagem}
                  accentClass="bg-slate-200"
                  action={alturaDaAcao}
               >
                  <div className="space-y-px">
                     <Skeleton className="h-8" />
                     <Skeleton className="h-8 bg-slate-100" />
                     <Skeleton className="h-8 bg-slate-100" />
                  </div>
               </FormSection>

               <FormSection
                  title={tituloComContagem}
                  accentClass="bg-slate-200"
                  action={alturaDaAcao}
               >
                  <div className="space-y-3">
                     <Skeleton className="h-15.5 bg-slate-100" />
                     <Skeleton className="h-15.5 bg-slate-100" />
                  </div>
               </FormSection>

               <FormSection title="Classificação" accentClass="bg-primary-600">
                  <div className="flex gap-2">
                     <Skeleton className="h-6 w-28 rounded-full bg-slate-100" />
                     <Skeleton className="h-6 w-16 rounded-full bg-slate-100" />
                  </div>
               </FormSection>
            </div>
         </div>
      </div>
   );
}
