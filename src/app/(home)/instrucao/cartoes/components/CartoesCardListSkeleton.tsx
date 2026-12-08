// Skeleton que espelha CartoesCardList (faixa de status + nome + grade 3×2
// de documentos), para zero layout-shift.

const DOCS = [0, 1, 2, 3, 4, 5] as const;

export default function CartoesCardListSkeleton({
   cards = 6,
}: {
   cards?: number;
}) {
   return (
      <div role="status" className="space-y-2 p-2">
         <span className="sr-only">Carregando cartões dos pilotos…</span>
         {Array.from({ length: cards }).map((_, i) => (
            <div
               key={i}
               aria-hidden
               className="flex overflow-hidden rounded border border-slate-200 bg-white shadow-sm"
            >
               <div className="w-1 shrink-0 animate-pulse bg-slate-200" />
               <div className="min-w-0 flex-1 space-y-1.5 px-3 py-2">
                  {/* Alturas presas ao texto real (1rem = 14px): o nome é
                      `text-sm` (17,5px); cada casa tem a sigla de 10px
                      (`leading-none`) e a data numa linha de 16px. */}
                  <div className="flex h-[17.5px] items-center">
                     <div className="h-4 w-40 animate-pulse rounded bg-slate-200" />
                  </div>
                  <div className="grid grid-cols-3 gap-x-2 gap-y-1.5">
                     {DOCS.map((d) => (
                        <div key={d} className="min-w-0">
                           <div className="h-[10px] w-8 animate-pulse rounded bg-slate-100" />
                           <div className="mt-0.5 flex h-[18px] items-center gap-1">
                              <div className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-slate-200" />
                              <div className="h-3 w-14 animate-pulse rounded bg-slate-200" />
                           </div>
                        </div>
                     ))}
                  </div>
               </div>
            </div>
         ))}
      </div>
   );
}
