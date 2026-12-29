const Bar = ({ className = "" }: { className?: string }) => (
   <div className={`animate-pulse rounded bg-slate-200 ${className}`} />
);

const FaintBar = ({ className = "" }: { className?: string }) => (
   <div className={`animate-pulse rounded bg-slate-100 ${className}`} />
);

/** Campo: rótulo, controle e, nas cotas, a ajuda. */
function FieldSkeleton({ ajuda = false }: { ajuda?: boolean }) {
   return (
      <div className="flex flex-col gap-2">
         <FaintBar className="h-4 w-24" />
         <Bar className="h-8.5 w-full" />
         {ajuda && <FaintBar className="h-4 w-20" />}
      </div>
   );
}

/**
 * Skeleton fiel ao cartão do teto: as três faixas (exercício e total, cotas e
 * barra, ações), para zero layout-shift ao carregar.
 */
export function OrcamentoFormSkeleton() {
   return (
      <div role="status">
         <span className="sr-only">Carregando orçamento…</span>
         <div aria-hidden className="divide-y divide-slate-200">
            <div className="grid grid-cols-2 gap-x-4 p-3.5">
               <FieldSkeleton />
               <FieldSkeleton />
            </div>
            <div className="p-3.5">
               <FaintBar className="mb-3 h-4 w-40" />
               <div className="grid grid-cols-2 gap-x-4">
                  <FieldSkeleton ajuda />
                  <FieldSkeleton ajuda />
               </div>
               <div className="mt-3.5 mb-1.5 flex justify-between">
                  <FaintBar className="h-4 w-40" />
                  <FaintBar className="h-4 w-20" />
               </div>
               <Bar className="h-2.5 w-full rounded-full" />
            </div>
            <div className="flex justify-end gap-2 px-3.5 py-3">
               <FaintBar className="h-9 w-19" />
               <Bar className="h-9 w-20" />
            </div>
         </div>
      </div>
   );
}
