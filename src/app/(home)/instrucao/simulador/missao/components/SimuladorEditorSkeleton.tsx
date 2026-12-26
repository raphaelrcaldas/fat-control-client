"use client";

import clsx from "clsx";
import { EDITOR_TOP_H } from "@/app/(home)/estatistica/etapas/missao/components/MissaoEditorLayout";

const SESSION_SKELETONS = [0, 1, 2, 3];
const FIELD_SKELETONS = [0, 1, 2, 3];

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
      <div className="space-y-2">
         <div
            role="status"
            aria-label="Carregando missão de simulador"
            className="flex h-[calc(100dvh-var(--altura-topo)-(--spacing(2)))] min-h-0 animate-pulse flex-col overflow-hidden rounded border border-slate-200 bg-gray-50 shadow md:h-[calc(100dvh-var(--altura-topo)-(--spacing(4)))]"
         >
            <div className="flex min-h-0 flex-1">
               <div className="hidden h-full w-88 shrink-0 flex-col border-r border-gray-200 bg-gray-50 lg:flex">
                  <div
                     className={clsx(
                        "flex shrink-0 items-center gap-3 border-b border-gray-200 bg-white py-2 pr-3 pl-4",
                        EDITOR_TOP_H
                     )}
                  >
                     <div className="size-10 shrink-0 rounded-md bg-slate-100" />
                     <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="h-2.5 w-14 rounded bg-slate-200" />
                        <div className="h-5 w-32 rounded bg-slate-200" />
                        <div className="h-3 w-40 rounded bg-slate-100" />
                     </div>
                  </div>
                  <div className="min-h-0 flex-1 space-y-2 overflow-hidden p-3">
                     {SESSION_SKELETONS.map((item) => (
                        <div
                           key={item}
                           className="h-24 border border-gray-200 bg-white shadow"
                        />
                     ))}
                  </div>
                  {(canCreate || canDelete) && (
                     <div
                        data-testid="skeleton-sidebar-footer"
                        className="flex shrink-0 gap-2 border-t border-gray-200 bg-white p-3"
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
                  )}
               </div>

               <div className="flex min-w-0 flex-1 flex-col">
                  <div
                     className={clsx(
                        "flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-3 sm:px-4",
                        EDITOR_TOP_H
                     )}
                  >
                     <div className="flex items-center gap-3">
                        <div className="size-9 rounded bg-slate-100" />
                        <div className="space-y-1.5">
                           <div className="h-5 w-36 rounded bg-slate-200" />
                           <div className="h-3 w-48 rounded bg-slate-100" />
                        </div>
                     </div>
                     <div className="h-8 w-16 rounded bg-slate-200 sm:w-32" />
                  </div>
                  <div className="flex-1 overflow-hidden p-3 sm:p-4">
                     <div className="mx-auto max-w-4xl space-y-3">
                        <div className="h-24 rounded border border-slate-200 bg-white shadow-sm" />
                        <div className="rounded border border-slate-200 bg-white p-3.5 shadow-sm">
                           <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                              {FIELD_SKELETONS.map((item) => (
                                 <div key={item} className="space-y-2">
                                    <div className="h-3 w-14 rounded bg-slate-100" />
                                    <div className="h-8 w-full rounded bg-slate-200" />
                                 </div>
                              ))}
                           </div>
                           <div className="grid grid-cols-3 gap-3 pt-4 sm:grid-cols-5">
                              {[0, 1, 2, 3, 4].map((item) => (
                                 <div
                                    key={item}
                                    className="h-8 rounded bg-slate-100"
                                 />
                              ))}
                           </div>
                        </div>
                        <div className="h-24 rounded border border-slate-200 bg-white shadow-sm" />
                     </div>
                  </div>
               </div>
            </div>
         </div>
      </div>
   );
}
