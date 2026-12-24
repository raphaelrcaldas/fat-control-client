/**
 * Skeleton da aba "Horas anteriores": espelha o card (data de cadastro,
 * observação, tabela por projeto e, para quem edita, as ações).
 */

const COL_FIXA = "flex w-12 justify-end sm:w-28";

export function TripHorasAnterioresSkeleton({
   podeEditar,
   linhas = 3,
}: {
   /** Sem escrita não há coluna de ações nem rodapé. */
   podeEditar: boolean;
   linhas?: number;
}) {
   return (
      <div role="status">
         <span className="sr-only">Carregando horas anteriores…</span>
         <div
            aria-hidden
            className="animate-pulse divide-y divide-slate-100 rounded border border-slate-200 bg-white shadow"
         >
            <div className="px-4 py-2.5">
               <div className="h-4 w-28 rounded bg-slate-200" />
            </div>
            {["h-13.75", "h-9.25"].map((altura) => (
               <div key={altura} className="flex items-center gap-3 px-4 py-3">
                  <div className="size-7.5 shrink-0 rounded-md bg-slate-100" />
                  <div className={`w-40 rounded bg-slate-100 ${altura}`} />
               </div>
            ))}
            {Array.from({ length: linhas + 1 }).map((_, i) => (
               <div
                  key={i}
                  className={
                     i === 0
                        ? "flex items-center gap-4 bg-gray-50 px-4 py-2"
                        : "flex h-[41px] items-center gap-4 px-4"
                  }
               >
                  <div className="flex-1">
                     <div className="h-4 w-16 rounded bg-slate-200 sm:w-24" />
                  </div>
                  {[0, 1, 2].map((col) => (
                     <div key={col} className={COL_FIXA}>
                        <div className="h-4 w-12 rounded bg-slate-100 sm:w-16" />
                     </div>
                  ))}
                  {podeEditar && <div className="w-[52px] shrink-0" />}
               </div>
            ))}
            {podeEditar && (
               <div className="flex justify-between gap-2 px-4 py-2.5">
                  <div className="h-8 w-32 rounded-md bg-slate-100" />
                  <div className="h-8 w-18 rounded-md bg-slate-100" />
               </div>
            )}
         </div>
      </div>
   );
}
