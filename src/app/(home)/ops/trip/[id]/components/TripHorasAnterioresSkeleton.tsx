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
            <div className="px-5 py-3">
               <div className="h-[17.5px] w-32 rounded bg-slate-200" />
            </div>
            {["h-[48px]", "h-[32px]"].map((altura) => (
               <div
                  key={altura}
                  className="flex items-center gap-3 px-5 py-3.5"
               >
                  <div className="size-9 shrink-0 rounded-md bg-slate-100" />
                  <div className={`w-40 rounded bg-slate-100 ${altura}`} />
               </div>
            ))}
            {Array.from({ length: linhas + 1 }).map((_, i) => (
               <div
                  key={i}
                  className={
                     i === 0
                        ? "flex items-center gap-4 bg-gray-50 px-5 py-2"
                        : "flex h-[39px] items-center gap-4 px-5"
                  }
               >
                  <div className="flex-1">
                     <div className="h-[17.5px] w-16 rounded bg-slate-200 sm:w-24" />
                  </div>
                  {[0, 1, 2].map((col) => (
                     <div key={col} className={COL_FIXA}>
                        <div className="h-[17.5px] w-12 rounded bg-slate-100 sm:w-16" />
                     </div>
                  ))}
                  {podeEditar && <div className="w-[52px] shrink-0" />}
               </div>
            ))}
            {podeEditar && (
               <div className="flex justify-between gap-2 px-5 py-3">
                  <div className="h-[31.5px] w-36 rounded-md bg-slate-100" />
                  <div className="h-[31.5px] w-20 rounded-md bg-slate-100" />
               </div>
            )}
         </div>
      </div>
   );
}
