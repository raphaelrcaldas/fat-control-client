"use client";

import {
   CampoSkeleton,
   MissaoEditorSkeleton,
   SecaoSkeleton,
} from "@/app/(home)/estatistica/etapas/missao/components/MissaoEditorSkeleton";

interface SimuladorEditorSkeletonProps {
   /** Espelham o rodapé real da sidebar: "Nova sessão" e "Excluir missão" só
       existem com a permissão, e sem nenhuma das duas não há rodapé. */
   canCreate?: boolean;
   canDelete?: boolean;
}

export function SimuladorEditorSkeleton({
   canCreate = false,
   canDelete = false,
}: SimuladorEditorSkeletonProps) {
   return (
      <MissaoEditorSkeleton
         aviso="Carregando missão de simulador"
         sidebarClassName="w-88"
         rodape={
            canCreate || canDelete ? (
               <div
                  data-testid="skeleton-sidebar-footer"
                  className="mt-auto flex gap-2 border-t border-gray-200 bg-white p-3"
               >
                  {canCreate && (
                     <div
                        data-testid="skeleton-sidebar-action"
                        className="h-8 flex-1 rounded bg-slate-100"
                     />
                  )}
                  {canDelete && (
                     <div
                        data-testid="skeleton-sidebar-action"
                        className="h-8 flex-1 rounded bg-slate-100"
                     />
                  )}
               </div>
            ) : null
         }
      >
         <SessaoSecoesSkeleton />
      </MissaoEditorSkeleton>
   );
}

/** Os três cartões da sessão; serve também à espera dos catálogos. */
export function SessaoSecoesSkeleton() {
   return (
      <>
         <SecaoSkeleton titulo="w-32">
            <div className="h-10.5 rounded bg-slate-100" />
         </SecaoSkeleton>
         <SecaoSkeleton titulo="w-24">
            <div className="space-y-5">
               <div className="grid grid-cols-2 gap-3.5 @xl:grid-cols-4">
                  <CampoSkeleton />
                  <CampoSkeleton />
                  <CampoSkeleton />
                  <CampoSkeleton />
               </div>
               <div className="grid grid-cols-6 gap-3.5 @sm:grid-cols-[1fr_1fr_1fr_auto_auto]">
                  {[0, 1, 2].map((i) => (
                     <CampoSkeleton
                        key={i}
                        className="col-span-2 @sm:col-span-1"
                     />
                  ))}
                  {[0, 1].map((i) => (
                     <CampoSkeleton
                        key={i}
                        className="col-span-3 w-16 justify-self-center @sm:col-span-1 @sm:w-12"
                     />
                  ))}
               </div>
            </div>
         </SecaoSkeleton>
         <SecaoSkeleton titulo="w-36">
            <div className="grid grid-cols-1 gap-3 @xl:grid-cols-[minmax(0,3fr)_minmax(6.5rem,2fr)_auto]">
               <CampoSkeleton />
               <CampoSkeleton />
               <CampoSkeleton className="@xl:w-28" />
            </div>
         </SecaoSkeleton>
      </>
   );
}
