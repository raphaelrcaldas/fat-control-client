/**
 * Esqueleto das trilhas de auditoria. As medidas repetem as de `AuditTimeline`,
 * `AuditTimelineItem` e `AuditChanges`: **ao mexer lá, mexa aqui junto**.
 */
export function AuditTimelineSkeleton({
   linhasPorEvento = [2, 4, 2],
}: {
   /** Linhas de mudança de cada evento fingido, um por dia. Fixo, nunca
    *  aleatório: aleatório pisca e diverge na hidratação. */
   linhasPorEvento?: number[];
}) {
   return (
      <div role="status" aria-live="polite" className="animate-pulse">
         <span className="sr-only">Carregando histórico…</span>
         <div aria-hidden className="space-y-3">
            {linhasPorEvento.map((linhas, index) => (
               <div key={index}>
                  <div className="mb-1.5 flex h-4 items-center">
                     <div className="h-3 w-16 rounded bg-slate-100" />
                  </div>
                  <div className="relative ml-1.5 border-l border-slate-300 pl-4">
                     <div className="absolute top-0.5 -left-1.5 size-3 rounded-full border-2 border-white bg-slate-200" />
                     <div className="flex h-4 items-center justify-between">
                        <div className="h-3 w-40 rounded bg-slate-200" />
                        <div className="h-3 w-8 rounded bg-slate-100" />
                     </div>
                     <div className="mt-1 space-y-0.5">
                        {Array.from({ length: linhas }).map((_, linha) => (
                           <div key={linha} className="flex h-4 items-center">
                              <div className="h-3 w-full max-w-sm rounded bg-slate-100" />
                           </div>
                        ))}
                     </div>
                  </div>
               </div>
            ))}
         </div>
      </div>
   );
}
