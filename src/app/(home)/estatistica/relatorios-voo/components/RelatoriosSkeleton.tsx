export function RelatoriosSkeleton() {
   return (
      <div
         role="status"
         className="grid min-h-0 gap-2 lg:flex-1 lg:grid-cols-[minmax(320px,380px)_minmax(0,1fr)] 2xl:grid-cols-[500px_minmax(0,1fr)]"
      >
         <span className="sr-only">Carregando relatórios de voo…</span>
         <div
            aria-hidden
            className="animate-pulse overflow-hidden lg:rounded lg:border lg:border-slate-200 lg:bg-white lg:shadow-sm"
         >
            <div className="h-7 border-b border-slate-200 bg-slate-50" />
            {Array.from({ length: 7 }).map((_, i) => (
               <div
                  key={i}
                  className="flex h-13 items-center gap-3 border-b border-slate-100 px-3.5"
               >
                  <div className="h-3 w-9 rounded bg-slate-200" />
                  <div className="flex-1 space-y-1.5">
                     <div className="h-3 w-2/3 rounded bg-slate-200" />
                     <div className="h-3 w-1/3 rounded bg-slate-100" />
                  </div>
               </div>
            ))}
         </div>
         <div
            aria-hidden
            className="hidden animate-pulse rounded border border-slate-200 bg-slate-100 shadow-sm lg:block"
         />
      </div>
   );
}
