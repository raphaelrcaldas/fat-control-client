"use client";

import { Skeleton } from "@/components/ui/Skeleton";

/** Espelha a barra de anos + os cards de subprograma do plano. */
export function PaopSkeleton() {
   return (
      <div role="status" className="space-y-2">
         <span className="sr-only">Carregando plano de instrução…</span>
         <div
            aria-hidden
            className="flex items-center gap-4 rounded border border-slate-200 bg-white p-2.5 shadow-sm"
         >
            <Skeleton className="h-8 w-40" />
            <Skeleton className="h-5 w-20" />
            <Skeleton className="h-4 w-48" />
            <Skeleton className="ml-auto h-8 w-52" />
         </div>

         {Array.from({ length: 3 }).map((_, i) => (
            <div
               key={i}
               aria-hidden
               className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 rounded border border-slate-200 bg-white p-2.5 shadow-sm sm:flex sm:gap-x-4"
            >
               <Skeleton className="h-5 w-16" />
               <Skeleton className="h-5.5 w-full sm:h-5 sm:flex-1" />
               <div className="col-span-2 row-start-2 flex items-center gap-4 sm:contents">
                  <Skeleton className="h-5 w-8" />
                  <Skeleton className="h-6 w-20" />
                  <Skeleton className="h-6 w-12" />
               </div>
               <Skeleton className="col-start-3 row-span-2 row-start-1 size-3.5" />
            </div>
         ))}
      </div>
   );
}
