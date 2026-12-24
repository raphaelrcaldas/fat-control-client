"use client";

import Link from "next/link";
import { FaChevronRight, FaUserGroup } from "react-icons/fa6";
import {
   FuncBadge,
   TipoBadge,
} from "../../subprogramas/components/SubprogramaBadges";
import type { PaopSubprogramaItem } from "services/routes/instrucao/paops";

interface PaopItemCardProps {
   paopId: number;
   item: PaopSubprogramaItem;
}

/** Linha do plano: identifica o subprograma e leva à página dele. */
export function PaopItemCard({ paopId, item }: PaopItemCardProps) {
   const { subprograma, tripulantes } = item;

   return (
      <Link
         href={`/instrucao/paop/${paopId}/${item.id}`}
         className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 rounded border border-slate-200 bg-white p-2.5 shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50 sm:flex sm:flex-wrap sm:gap-x-4"
      >
         <span className="font-mono text-xs font-bold whitespace-nowrap text-slate-800">
            {subprograma.codigo}
         </span>
         <span
            className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-800"
            title={subprograma.descricao}
         >
            {subprograma.descricao}
         </span>

         {/* No celular, contagem e selos descem para a segunda linha, e a
             descrição e a seta ficam na primeira. */}
         <span className="col-span-2 row-start-2 flex items-center gap-4 sm:contents">
            <span className="flex items-center gap-1.5 text-xs text-slate-500 tabular-nums">
               <FaUserGroup className="size-3.5" aria-hidden />
               {tripulantes.length}
               <span className="sr-only">
                  {tripulantes.length === 1 ? "matriculado" : "matriculados"}
               </span>
            </span>

            <TipoBadge tipo={subprograma.tipo} />
            <FuncBadge func={subprograma.func} />
         </span>

         <FaChevronRight
            className="col-start-3 row-span-2 row-start-1 size-3.5 text-slate-400"
            aria-hidden
         />
      </Link>
   );
}
