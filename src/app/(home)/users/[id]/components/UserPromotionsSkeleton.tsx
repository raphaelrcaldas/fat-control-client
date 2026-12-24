import { Skeleton } from "@/components/ui/Skeleton";

/**
 * Espelha a aba Promoções: o formulário de adicionar (só para quem pode
 * gerenciar) e o card "Progressão de Carreira" com as linhas.
 */
export function UserPromotionsSkeleton({
   comFormulario,
   rows = 3,
}: {
   comFormulario: boolean;
   rows?: number;
}) {
   return (
      <div role="status" className="space-y-4">
         <span className="sr-only">Carregando promoções…</span>
         {comFormulario && (
            <div
               aria-hidden
               className="flex items-end gap-2 rounded border border-slate-200 bg-gray-50 p-2 sm:gap-3 sm:p-3.5"
            >
               {[0, 1].map((i) => (
                  <div
                     key={i}
                     className="min-w-0 flex-1 sm:w-[180px] sm:flex-none"
                  >
                     <Skeleton className="mb-1 h-4 w-24" />
                     <Skeleton className="h-[38px] w-full sm:h-[32px]" />
                  </div>
               ))}
               <Skeleton className="h-[38px] w-10 shrink-0 sm:h-[32px] sm:w-24" />
            </div>
         )}

         <div aria-hidden className="rounded border border-slate-200 bg-white">
            <div className="border-b border-slate-100 px-4 py-2.5">
               <Skeleton className="h-4 w-36" />
            </div>
            <div className="divide-y divide-slate-100">
               {Array.from({ length: rows }).map((_, i) => (
                  <div key={i} className="flex items-center gap-3 px-4 py-3">
                     <Skeleton className="h-8 w-8 shrink-0 rounded-full" />
                     <div className="space-y-1.5">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3 w-20" />
                     </div>
                  </div>
               ))}
            </div>
         </div>
      </div>
   );
}
