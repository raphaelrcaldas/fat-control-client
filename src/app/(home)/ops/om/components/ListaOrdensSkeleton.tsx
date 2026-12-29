"use client";

// Skeleton que espelha a silhueta do OrdemItem:
// bloco do número + divisórias + colunas (status, etiquetas, doc, descrição, rota)

export function ListaOrdensSkeleton({ rows = 5 }: { rows?: number }) {
   return (
      <div role="status">
         <span className="sr-only">Carregando ordens de missão…</span>
         <div aria-hidden className="animate-pulse space-y-2">
            {Array.from({ length: rows }).map((_, i) => (
               <div
                  key={i}
                  className="relative overflow-hidden rounded border-y border-r border-slate-200 bg-white py-2.5 pr-3 pl-4 shadow"
               >
                  {/* Faixa lateral de status */}
                  <div className="absolute inset-y-0 left-0 w-1.5 bg-slate-200" />
                  <div className="flex items-center justify-between gap-2">
                     <div className="flex min-w-0 flex-1 items-center gap-3">
                        <div className="flex flex-col items-center gap-1">
                           <div className="hidden h-4 w-12 self-start rounded bg-slate-100 md:block" />
                           <div className="h-6 w-16 rounded bg-slate-200" />
                        </div>
                        <div className="hidden h-9 w-px bg-slate-200 md:block" />
                        <div className="hidden w-24 flex-col items-center gap-1 md:flex">
                           <div className="h-3 w-12 rounded bg-slate-100" />
                           <div className="h-4 w-16 rounded bg-slate-200" />
                        </div>
                        <div className="hidden h-9 w-px bg-slate-200 md:block" />
                        <div className="hidden w-32 flex-col items-center gap-1 md:flex">
                           <div className="h-3 w-14 rounded bg-slate-100" />
                           <div className="h-4 w-20 rounded-full bg-slate-200" />
                        </div>
                        <div className="hidden h-9 w-px bg-slate-200 xl:block" />
                        <div className="hidden w-48 flex-col gap-1 xl:flex">
                           <div className="h-3 w-28 rounded bg-slate-100" />
                           <div className="h-4 w-36 rounded bg-slate-200" />
                        </div>
                        <div className="hidden h-9 w-px bg-slate-200 lg:block" />
                        <div className="hidden w-48 flex-col gap-1 lg:flex">
                           <div className="h-3 w-16 rounded bg-slate-100" />
                           <div className="h-4 w-40 rounded bg-slate-200" />
                        </div>
                        <div className="hidden h-9 w-px bg-slate-200 md:block" />
                        <div className="h-5 w-40 rounded bg-slate-100" />
                     </div>
                     <div className="size-8 shrink-0 rounded bg-slate-100" />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between md:hidden">
                     <div className="h-4 w-32 rounded bg-slate-200" />
                     <div className="h-[23px] w-12 rounded-full bg-slate-200" />
                  </div>
               </div>
            ))}
         </div>
      </div>
   );
}
