import { Skeleton } from "@/components/ui/Skeleton";

/** Espelha `QuadsGroupCard`: título do grupo e uma linha por quadrinho. */
export function QuadsGerenciarSkeleton() {
   return (
      <div role="status" className="space-y-2">
         <span className="sr-only">Carregando grupos de quadrinhos…</span>
         {[3, 6, 5].map((linhas, i) => (
            <div
               key={i}
               aria-hidden
               className="rounded border border-slate-200 bg-white shadow-sm"
            >
               <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-3.5 py-1.5">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-8 w-24 sm:w-52" />
               </div>
               <div className="divide-y divide-slate-200">
                  {Array.from({ length: linhas }, (_, j) => (
                     <div
                        key={j}
                        className="flex items-center gap-4 px-3.5 py-1.5 md:py-1"
                     >
                        <div className="flex flex-1 flex-col gap-1 md:flex-row md:gap-4">
                           <Skeleton className="h-4 w-28 md:w-52" />
                           <Skeleton className="h-[26px] w-40 md:h-4" />
                        </div>
                        <Skeleton className="h-8 w-17" />
                     </div>
                  ))}
               </div>
            </div>
         ))}
      </div>
   );
}
