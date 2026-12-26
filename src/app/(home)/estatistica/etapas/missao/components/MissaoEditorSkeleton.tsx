"use client";

import type { ReactNode } from "react";
import clsx from "clsx";

import { EDITOR_TOP_H } from "./MissaoEditorLayout";

// Skeleton que espelha o MissaoEditorLayout:
// sidebar (título + botão + itens de etapa) | header + seções

export function MissaoEditorSkeleton() {
   return (
      <div
         role="status"
         className="flex h-[calc(100dvh-var(--altura-topo)-(--spacing(2)))] min-h-0 animate-pulse flex-col overflow-hidden border border-slate-200 bg-gray-50 shadow md:h-[calc(100dvh-var(--altura-topo)-(--spacing(4)))]"
      >
         <span className="sr-only">Carregando missão…</span>
         <div className="flex min-h-0 flex-1">
            {/* Sidebar */}
            <div className="hidden h-full w-80 shrink-0 flex-col border-r border-gray-200 bg-gray-50 lg:flex">
               <div
                  className={clsx(
                     "flex flex-col justify-center border-b border-gray-200 bg-white py-2 pr-3 pl-4",
                     EDITOR_TOP_H
                  )}
               >
                  {/* masthead: caixa de ícone + eyebrow, título e obs */}
                  <div className="flex items-center gap-3">
                     <div className="h-10 w-10 shrink-0 rounded-md bg-slate-100" />
                     <div className="flex flex-1 flex-col gap-1.5">
                        <div className="h-2.5 w-14 rounded bg-slate-200" />
                        <div className="h-5 w-24 rounded bg-slate-200" />
                        <div className="h-3 w-32 rounded bg-slate-100" />
                     </div>
                  </div>
               </div>
               <div className="flex flex-col gap-2 p-3">
                  {Array.from({ length: 4 }).map((_, i) => (
                     <div
                        key={i}
                        className="flex flex-col gap-2 border border-gray-200 bg-white p-3 pl-4 shadow"
                     >
                        <div className="flex items-center justify-between">
                           <div className="h-4 w-32 rounded bg-slate-200" />
                           <div className="h-3 w-12 rounded bg-slate-100" />
                        </div>
                        <div className="flex items-center justify-between">
                           <div className="h-3 w-24 rounded bg-slate-100" />
                           <div className="h-4 w-12 rounded bg-slate-200" />
                        </div>
                     </div>
                  ))}
               </div>
               <div className="mt-auto flex gap-2 border-t border-gray-200 bg-white p-3">
                  <div className="h-9 flex-1 rounded bg-slate-100" />
                  <div className="h-9 w-28 rounded bg-slate-100" />
               </div>
            </div>

            {/* Header + conteúdo */}
            <div className="flex min-h-0 w-full flex-col">
               {/* espelha o MissaoHeader: mesma grade, colunas e linhas */}
               <div
                  className={clsx(
                     "relative flex w-full shrink-0 items-center border-b border-gray-200 bg-white px-3 py-2 sm:px-5 sm:py-2.5 lg:py-0",
                     EDITOR_TOP_H
                  )}
               >
                  <span className="absolute top-0 left-0 h-full w-1 bg-slate-200 lg:hidden" />
                  <div className="grid w-full grid-cols-[auto_1fr_auto] items-center gap-x-1.5 gap-y-1.5 sm:gap-x-3 sm:gap-y-2">
                     <div className="flex items-center gap-1 sm:row-span-2">
                        <div className="-my-0.5 -ml-1.5 size-9 rounded bg-slate-100" />
                        <div className="h-8 w-8 rounded-full bg-slate-100 lg:hidden" />
                     </div>
                     <div className="min-w-0">
                        <div className="flex h-8.5 items-center min-[360px]:h-4.75 sm:h-3.75 lg:hidden">
                           <div className="h-2.5 w-16 rounded bg-slate-200" />
                        </div>
                        <div className="flex h-7 items-center sm:h-7.5">
                           <div className="h-4 w-full max-w-28 rounded bg-slate-200 sm:h-5" />
                        </div>
                     </div>
                     <div className="flex items-center gap-1 sm:row-span-2 sm:gap-2">
                        <div className="h-8 w-8 rounded-full bg-slate-100 sm:hidden" />
                        <div className="hidden h-8 w-28 rounded bg-slate-100 sm:block" />
                        <div className="h-8 w-18 rounded bg-slate-200 sm:w-24" />
                     </div>
                     <div className="col-span-3 flex h-12 items-center min-[360px]:h-6 sm:col-span-1 sm:col-start-2 sm:h-5">
                        <div className="h-3.5 w-56 max-w-full rounded bg-slate-100" />
                     </div>
                  </div>
               </div>
               <div className="flex-1 overflow-hidden py-5">
                  <div className="mx-auto flex max-w-5xl flex-col gap-4">
                     <SecaoSkeleton titulo="w-28">
                        <DadosVooSkeleton />
                     </SecaoSkeleton>
                     <SecaoSkeleton titulo="w-40">
                        <div className="h-24 rounded bg-slate-100" />
                     </SecaoSkeleton>
                  </div>
               </div>
            </div>
         </div>
      </div>
   );
}

function SecaoSkeleton({
   titulo,
   children,
}: {
   titulo: string;
   children: ReactNode;
}) {
   return (
      <div className="border border-gray-200 bg-white shadow-sm">
         <div className="flex items-center gap-2 border-b border-gray-300 bg-gray-50/60 px-3.5 py-2.5">
            <div className="h-2 w-2 rounded-full bg-gray-200" />
            <div className="flex h-4 items-center">
               <div className={clsx("h-3 rounded bg-gray-200", titulo)} />
            </div>
         </div>
         <div className="p-3.5">{children}</div>
      </div>
   );
}

function CampoSkeleton({
   className,
   controle = "h-8.5",
}: {
   className?: string;
   controle?: string;
}) {
   return (
      <div className={className}>
         <div className="mb-1 flex h-4 items-center">
            <div className="h-3 w-16 rounded bg-slate-100" />
         </div>
         <div className={clsx("w-full rounded bg-slate-100", controle)} />
      </div>
   );
}

// Espelha as três grades e as observações do DadosVooSection.
function DadosVooSkeleton() {
   return (
      <div className="space-y-5">
         <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
            <CampoSkeleton />
            <CampoSkeleton />
            <CampoSkeleton />
            <CampoSkeleton />
         </div>
         {[0, 1].map((grade) => (
            <div
               key={grade}
               className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-6"
            >
               {Array.from({ length: 6 }, (_, i) => (
                  <CampoSkeleton
                     key={i}
                     // Sagem e Parte 1 são toggles, mais baixos no celular
                     controle={
                        grade === 0 && i > 3 ? "h-6 sm:h-8.5" : undefined
                     }
                  />
               ))}
            </div>
         ))}
         <CampoSkeleton controle="h-15.5" />
      </div>
   );
}
