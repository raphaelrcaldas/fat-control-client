// Espelha a faixa do título + tabela (ou lista, abaixo de `md`) para zero
// layout-shift na troca skeleton → conteúdo.

import clsx from "clsx";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { EsqueletoBarraFiltros } from "../../components/BarraFiltros";
import { EsqueletoIndicadores } from "./Indicadores";

const COLS = [
   { label: "", w: "w-5" },
   { label: "Ordem", w: "w-14" },
   { label: "Militar", w: "w-24" },
   { label: "Sit", w: "w-3" },
   { label: "Descrição", w: "w-40" },
   { label: "Afastamento", w: "w-24" },
   { label: "Regresso", w: "w-24" },
   { label: "Dias", w: "w-4" },
   { label: "Diárias", w: "w-6" },
   { label: "Valor", w: "w-16" },
   { label: "", w: "w-4" },
];

export function PagamentosSkeleton({
   rows = 15,
   comBarra = false,
}: {
   rows?: number;
   /** Com o lugar da barra de filtros: antes de a tela montar. */
   comBarra?: boolean;
}) {
   const linhas = Array.from({ length: rows }, (_, i) => i);
   return (
      <div role="status">
         <span className="sr-only">Carregando pagamentos…</span>
         <div aria-hidden>
            {comBarra && <EsqueletoBarraFiltros />}
            <EsqueletoIndicadores />
            {/* Faixa do título */}
            <div className="mt-2 flex items-center justify-between gap-3 border-b border-slate-200 p-3 md:py-2">
               <div className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-1.5 md:flex md:h-[34px]">
                  <div className="flex size-6 items-center justify-center">
                     <div className="size-5 rounded bg-slate-200" />
                  </div>
                  <div className="h-4 w-48 animate-pulse rounded bg-slate-200" />
                  <div className="col-span-2 flex h-4 items-center sm:max-md:h-6 md:hidden">
                     <div className="h-3 w-32 rounded bg-slate-100" />
                  </div>
               </div>
               <div className="hidden h-[34px] w-20 rounded border border-slate-200 bg-slate-50 sm:block" />
            </div>

            <Table
               containerClassName="hidden md:block"
               className="[--cell-px:--spacing(2)] 2xl:[--cell-px:--spacing(4)]"
            >
               <TableHeader>
                  <TableRow className="border-b border-slate-200">
                     {COLS.map((c, i) => (
                        <TableHead
                           key={i}
                           className={clsx(
                              "bg-slate-50 text-slate-400",
                              c.label === "Descrição" && "w-full"
                           )}
                        >
                           {c.label}
                        </TableHead>
                     ))}
                  </TableRow>
               </TableHeader>
               <TableBody className="animate-pulse">
                  {linhas.map((r) => (
                     <TableRow key={r}>
                        {COLS.map((c, i) => (
                           <TableCell key={i} className="h-[41px] py-1">
                              <div
                                 className={clsx(
                                    "h-4 rounded bg-slate-100",
                                    c.w
                                 )}
                              />
                           </TableCell>
                        ))}
                     </TableRow>
                  ))}
               </TableBody>
            </Table>

            <ul className="animate-pulse divide-y divide-slate-200 md:hidden">
               {linhas.map((r) => (
                  <li key={r} className="flex items-center gap-3 px-3 py-2.5">
                     <div className="size-5 shrink-0 rounded bg-slate-200" />
                     <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="h-4 w-40 rounded bg-slate-200" />
                        <div className="h-5 w-56 max-w-full rounded bg-slate-100" />
                        <div className="h-3.5 w-full rounded bg-slate-100" />
                     </div>
                  </li>
               ))}
            </ul>
         </div>
      </div>
   );
}
