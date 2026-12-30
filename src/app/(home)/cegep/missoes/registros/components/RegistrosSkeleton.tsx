// Espelha o layout real dos resultados (título, cards ou tabela) para zero
// layout-shift na troca skeleton → conteúdo. Lê o mesmo viewMode da listagem.

import clsx from "clsx";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { useEtiquetasMissoes } from "@/hooks/queries/useEtiquetasMissoes";
import { EsqueletoBarraFiltros } from "../../components/BarraFiltros";

/** Uma página inteira (`perPage` da lista). */
const ITENS = Array.from({ length: 20 }, (_, i) => i);
// Larguras fixas (nunca aleatórias) para evitar flicker/hydration mismatch.
const CARD_MILITARES = [0, 1, 2, 3];

function CardSkeleton() {
   return (
      <div className="animate-pulse bg-white p-3 max-lg:border-b-8 max-lg:border-slate-100 lg:rounded lg:border lg:border-slate-200">
         <div className="flex items-center gap-3">
            <div className="size-9 shrink-0 rounded-md bg-slate-200" />
            <div>
               <div className="flex h-6 items-center">
                  <div className="h-4 w-20 rounded bg-slate-200" />
               </div>
               <div className="flex h-4 items-center">
                  <div className="h-3 w-36 rounded bg-slate-100" />
               </div>
            </div>
         </div>

         {/* Datas (afastamento → regresso) */}
         <div className="mt-2 flex justify-between border-y border-slate-100 py-1.5">
            {[0, 1].map((i) => (
               <div
                  key={i}
                  className={clsx(
                     "flex h-8 flex-col justify-center gap-1.5",
                     i && "items-end"
                  )}
               >
                  <div className="h-2.5 w-20 rounded bg-slate-100" />
                  <div className="h-3 w-28 rounded bg-slate-200" />
               </div>
            ))}
         </div>

         {/* Pernoite */}
         <div className="flex h-[25px] items-center gap-3 border-b border-slate-100">
            <div className="h-3 w-28 rounded bg-slate-100" />
            <div className="h-3 w-24 rounded bg-slate-100" />
         </div>

         {/* Militares */}
         <div className="mt-2 grid grid-cols-2 gap-1">
            {CARD_MILITARES.map((i) => (
               <div key={i} className="h-5 rounded bg-slate-100" />
            ))}
         </div>
      </div>
   );
}

const TABLE_HEADERS = [
   "Documento",
   "Tipo",
   "Descrição",
   "Afastamento",
   "Regresso",
   "Militares",
   "Pernoites",
   "", // Internacional: coluna sem título
   "Etiquetas",
];

// Mesmas larguras das colunas flexíveis da tabela real, e a do conteúdo típico.
const COLUNAS: Record<string, [th: string, barra: string]> = {
   Tipo: ["", "w-7"],
   Descrição: ["", "w-40"],
   Afastamento: ["", "w-24"],
   Regresso: ["", "w-24"],
   Militares: ["w-[70%]", "h-5 w-24"],
   Pernoites: ["w-1/5", "h-5 w-24"],
   "": ["px-1", "w-4"],
   Etiquetas: ["w-[10%]", "h-5 w-16"],
};

function TableSkeleton() {
   return (
      <Table className="[--cell-px:--spacing(2)] 2xl:[--cell-px:--spacing(4)]">
         <TableHeader>
            <TableRow className="border-b border-slate-200">
               {TABLE_HEADERS.map((h) => (
                  <TableHead
                     key={h}
                     className={clsx(
                        "bg-slate-50 text-slate-400",
                        COLUNAS[h]?.[0]
                     )}
                  >
                     {h}
                  </TableHead>
               ))}
            </TableRow>
         </TableHeader>
         <TableBody className="animate-pulse border-b border-slate-200">
            {ITENS.map((i) => (
               <TableRow key={i}>
                  {TABLE_HEADERS.map((h) => (
                     <TableCell key={h} className={h ? undefined : "px-1"}>
                        {h === "Documento" ? (
                           <div className="flex items-center gap-2">
                              <div className="size-6 shrink-0 rounded-md bg-slate-200" />
                              <div className="h-4 w-12 rounded bg-slate-200" />
                           </div>
                        ) : (
                           <div
                              className={clsx(
                                 "rounded bg-slate-100",
                                 COLUNAS[h][1],
                                 !COLUNAS[h][1].includes("h-") && "h-4"
                              )}
                           />
                        )}
                     </TableCell>
                  ))}
               </TableRow>
            ))}
         </TableBody>
      </Table>
   );
}

/** O lugar do painel de filtros, que só fica aberto na tela a partir de `lg`. */
function EsqueletoPainelFiltros() {
   // A linha de etiquetas só existe se houver alguma.
   const { data: etiquetas = [] } = useEtiquetasMissoes();
   return (
      <div aria-hidden className="hidden px-3 pt-3 pb-1 lg:block">
         <div className="grid grid-cols-4 gap-3 xl:grid-cols-8">
            {Array.from({ length: 8 }, (_, i) => (
               <div key={i} className="h-[54px] rounded bg-slate-50" />
            ))}
         </div>
         {etiquetas.length > 0 && (
            <div className="mt-3 h-6 w-64 rounded bg-slate-50" />
         )}
      </div>
   );
}

export function RegistrosSkeleton({
   viewMode,
   filtros,
}: {
   viewMode: "cards" | "table";
   /** Com o lugar dos filtros: antes de a tela montar. */
   filtros?: { painelAberto: boolean };
}) {
   return (
      <div role="status">
         <span className="sr-only">Carregando missões…</span>
         {filtros && <EsqueletoBarraFiltros />}
         {filtros?.painelAberto && <EsqueletoPainelFiltros />}
         {/* Título dos resultados e alternador de visão */}
         <div
            aria-hidden
            className="flex items-center justify-between border-b border-slate-200 p-3"
         >
            <div className="h-5 w-52 animate-pulse rounded bg-slate-200" />
            <div className="h-[34px] w-20 rounded border border-slate-200 bg-slate-50 sm:w-44" />
         </div>

         <div aria-hidden>
            {viewMode === "cards" ? (
               <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-3 lg:p-3 xl:grid-cols-3 2xl:grid-cols-4">
                  {ITENS.map((i) => (
                     <CardSkeleton key={i} />
                  ))}
               </div>
            ) : (
               <TableSkeleton />
            )}
         </div>
      </div>
   );
}
