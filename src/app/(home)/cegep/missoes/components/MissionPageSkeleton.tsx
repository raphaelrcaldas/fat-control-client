// Espelha o layout do MissionPage (header com ações + cards de seção) para
// zero layout-shift na troca skeleton → formulário. As ações (Editar/Clonar,
// Salvar) moram no header, dentro do MissionActionBar — não há barra de rodapé.

// Alturas aproximadas de cada seção empilhada, em ordem de render.
const SECTION_HEIGHTS = [
   "h-16", // Etiquetas
   "h-24", // Documento
   "h-20", // Descrição
   "h-28", // Classificação (com a linha Internacional)
   "h-32", // Período
   "h-28", // Observações
   "pernoites", // Pernoites: faixa do período + itens (ver PernoitesSkeleton)
   "h-24", // Militares
];

interface MissionPageSkeletonProps {
   /**
    * Missão gravada aberta para leitura: o cabeçalho traz o gatilho do custo
    * (`CustoMissao`) entre o título e as ações. Missão nova e clone abrem em
    * edição, sem ele.
    */
   comCusto?: boolean;
}

export function MissionPageSkeleton({
   comCusto = false,
}: MissionPageSkeletonProps) {
   return (
      <div role="status" className="flex w-full justify-center">
         <span className="sr-only">Carregando missão…</span>
         <div aria-hidden className="flex w-full max-w-7xl flex-col gap-2">
            {/* Header: voltar, identificador e ações (ícone no celular,
                rótulo a partir de sm — mesmo do MissionActionBar) */}
            <div className="flex items-center gap-2 rounded border border-slate-200 bg-white px-3 py-2 shadow-sm sm:gap-4 sm:px-3.5">
               <div className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-slate-200" />
               <div className="min-w-0 flex-1">
                  <div className="h-7 w-40 animate-pulse rounded bg-slate-200" />
               </div>
               {/* Gatilho do custo: selo + ícone no celular, selo + valor
                   compacto a partir de sm (medido em "R$ 13,4 mil"). */}
               {comCusto && (
                  <div className="h-8 w-15 shrink-0 animate-pulse rounded-md bg-slate-100 sm:w-27.5" />
               )}
               <div className="ml-auto flex shrink-0 items-center gap-2">
                  <div className="h-8 w-9 animate-pulse rounded bg-slate-200 sm:w-24" />
                  <div className="h-8 w-9 animate-pulse rounded bg-slate-100 sm:w-24" />
               </div>
            </div>

            {/* Seções */}
            <div className="space-y-2">
               {SECTION_HEIGHTS.map((h, i) => (
                  <div
                     key={i}
                     className="rounded border border-slate-200 bg-white p-3.5 shadow-sm"
                  >
                     <div className="mb-3 flex items-center gap-2">
                        <div className="h-3.5 w-1 rounded-full bg-slate-200" />
                        <div className="h-4 w-32 animate-pulse rounded bg-slate-200" />
                     </div>
                     {h === "pernoites" ? (
                        <PernoitesSkeleton />
                     ) : (
                        <div
                           className={`w-full animate-pulse rounded bg-slate-100 ${h}`}
                        />
                     )}
                  </div>
               ))}
            </div>
         </div>
      </div>
   );
}

// Faixa do período (cabeçalho, quadrados, linha do dia ativo e
// legenda) e dois itens da lista, nas mesmas alturas do componente real.
function PernoitesSkeleton() {
   return (
      <div className="space-y-2">
         <div className="rounded border border-slate-200 px-3 py-2">
            <div className="flex h-5 items-center justify-between">
               <div className="h-4 w-36 animate-pulse rounded bg-slate-200" />
               <div className="h-4 w-24 animate-pulse rounded bg-slate-100" />
            </div>
            <div className="mt-2 flex gap-1">
               {Array.from({ length: 6 }, (_, i) => (
                  <div
                     key={i}
                     className="size-7 animate-pulse rounded-sm bg-slate-200"
                  />
               ))}
            </div>
            <div className="mt-1 h-5 w-56 animate-pulse rounded bg-slate-100" />
            <div className="mt-1 h-4 w-40 animate-pulse rounded bg-slate-100" />
         </div>
         {Array.from({ length: 2 }, (_, i) => (
            <div
               key={i}
               className="h-10.5 animate-pulse rounded border border-slate-200 bg-slate-50"
            />
         ))}
      </div>
   );
}
