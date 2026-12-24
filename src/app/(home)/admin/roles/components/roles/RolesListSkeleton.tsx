"use client";

import { Skeleton } from "@/components/ui/Skeleton";

// 9 linhas e alturas de 20/16px espelham os perfis reais do sistema: o card
// medido tem cerca de 70px, e um skeleton de 6 linhas mais baixas gerava salto
export function RolesListSkeleton({ rows = 9 }: { rows?: number }) {
   return (
      <div role="status" className="space-y-3">
         <span className="sr-only">Carregando perfis…</span>
         {Array.from({ length: rows }).map((_, i) => (
            <div
               key={i}
               aria-hidden
               className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm"
            >
               <div className="flex w-full items-center gap-3.5 p-3.5">
                  <Skeleton className="h-9 w-9 rounded-md" />
                  <div className="flex-1 space-y-1">
                     <Skeleton className="h-5 w-32 rounded-md" />
                     <Skeleton className="h-4 w-56" />
                  </div>
                  <div className="hidden w-40 space-y-2 sm:block">
                     <Skeleton className="h-3 w-full" />
                     <Skeleton className="h-1.5 w-full rounded-full" />
                  </div>
                  <Skeleton className="h-4 w-4" />
               </div>
            </div>
         ))}
      </div>
   );
}
