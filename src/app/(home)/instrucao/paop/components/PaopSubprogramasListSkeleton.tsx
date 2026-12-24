"use client";

import { Skeleton } from "@/components/ui/Skeleton";

/** Espelha a lista do PaopSubprogramasModal (checkbox, código, descrição e os dois badges). */
export function PaopSubprogramasListSkeleton({ rows = 6 }: { rows?: number }) {
   return (
      <div role="status">
         <span className="sr-only">Carregando subprogramas…</span>
         <div aria-hidden className="max-h-[50vh] space-y-1 overflow-hidden">
            {Array.from({ length: rows }).map((_, i) => (
               <div
                  key={i}
                  className="flex min-h-[calc(--spacing(9)+2px)] flex-wrap items-center gap-x-3 gap-y-1 rounded border border-slate-200 p-2 sm:flex-nowrap"
               >
                  <Skeleton className="h-4 w-4 shrink-0" />
                  <Skeleton className="h-4 w-16 shrink-0" />
                  <Skeleton className="h-4 flex-1 basis-24 sm:basis-0" />
                  <span className="ml-auto flex shrink-0 gap-2 sm:gap-3">
                     <Skeleton className="h-5 w-28 shrink-0" />
                     <Skeleton className="h-5 w-12 shrink-0" />
                  </span>
               </div>
            ))}
         </div>
      </div>
   );
}
