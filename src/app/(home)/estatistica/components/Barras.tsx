import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { num } from "../utils";

export interface Barra {
   nome: string;
   valor: ReactNode;
   /** Comprimento da barra, de 0 a 100. */
   largura: number;
   /** Mostra a largura também como percentual. */
   percentual?: boolean;
   detalhe?: string;
   /** Soma de vários itens: barra cinza. */
   neutra?: boolean;
}

/** Lista de barras horizontais, todas na mesma escala. A coluna do nome vem de
 *  `--nome` e a do valor, de `--valor`. */
export function Barras({
   itens,
   className,
}: {
   itens: Barra[];
   className?: string;
}) {
   return (
      <ul
         className={cn(
            "grid gap-x-7 gap-y-3 px-3.5 py-3 text-xs [--valor:--spacing(24)] md:px-4",
            className
         )}
      >
         {itens.map((b) => (
            <li
               key={b.nome}
               className="grid min-w-0 grid-cols-[var(--nome)_1fr_var(--valor)] items-center gap-x-2.5 gap-y-0.5"
            >
               <span
                  title={b.nome}
                  className="truncate font-medium text-slate-900"
               >
                  {b.nome}
               </span>
               <span
                  aria-hidden
                  className="h-2.5 overflow-hidden rounded-xs bg-slate-100"
               >
                  {b.largura > 0 && (
                     <span
                        className={cn(
                           "block h-full min-w-0.5 rounded-xs",
                           b.neutra ? "bg-slate-400" : "bg-primary-600"
                        )}
                        style={{ width: `${b.largura}%` }}
                     />
                  )}
               </span>
               <span className="flex justify-end font-semibold text-slate-900 tabular-nums">
                  {b.valor}
                  {b.percentual && (
                     <span className="w-12 text-right font-normal text-slate-600">
                        {num(b.largura, 1)}%
                     </span>
                  )}
               </span>
               {b.detalhe && (
                  <span className="col-span-full text-slate-600 tabular-nums">
                     {b.detalhe}
                  </span>
               )}
            </li>
         ))}
      </ul>
   );
}
