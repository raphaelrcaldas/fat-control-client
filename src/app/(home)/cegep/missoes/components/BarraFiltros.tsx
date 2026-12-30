"use client";

import type { ReactNode } from "react";
import { HiFilter, HiX } from "react-icons/hi";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDateFull } from "@/../utils/dateHandler";

const CHIP =
   "inline-flex items-center gap-1 rounded border border-slate-200 bg-slate-50 py-1 px-2 text-xs leading-5 font-medium text-slate-700";

/** Etiqueta de um filtro; com `onRemove`, a etiqueta toda é o botão. */
export function Filtro({
   label,
   nome = label,
   onRemove,
}: {
   label: string;
   /** Nome do filtro no botão de remover, quando o texto é longo demais. */
   nome?: string;
   onRemove?: () => void;
}) {
   if (!onRemove) return <span className={CHIP}>{label}</span>;
   return (
      <button
         type="button"
         onClick={onRemove}
         aria-label={`Remover filtro ${nome}`}
         title={`Remover filtro ${nome}`}
         className={`${CHIP} focus-visible:outline-primary-600 group pr-1.5 hover:border-slate-300 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2`}
      >
         {label}
         <HiX
            aria-hidden
            className="size-3 text-slate-400 group-hover:text-slate-700"
         />
      </button>
   );
}

type Props = {
   /** Datas do filtro (ISO): no celular, é o que fica à vista. */
   periodo: [string, string];
   hasActiveFilters: boolean;
   onClear: () => void;
   activeFilterCount: number;
   /** Painel (ou janela, abaixo de `lg`) aberto. */
   filtersExpanded: boolean;
   onToggleFilters: () => void;
   painelId: string;
   /** Abaixo de `lg` o botão abre uma janela em vez do painel. */
   janela?: boolean;
   /** As etiquetas (`Filtro`). */
   children: ReactNode;
};

/** Filtros ativos (esquerda) + botão (direita). */
export function BarraFiltros({
   periodo,
   hasActiveFilters,
   onClear,
   activeFilterCount,
   filtersExpanded,
   onToggleFilters,
   painelId,
   janela = false,
   children,
}: Props) {
   return (
      /* Abaixo de `sm` as etiquetas saem (o número no botão já as sinaliza) e
         fica o período, que é o que limita a lista por padrão. */
      <section className="flex shrink-0 items-center justify-between gap-3 px-3 pt-3">
         <p className="min-w-0 truncate text-xs text-slate-500 tabular-nums sm:hidden">
            {formatDateFull(periodo[0])}
            {" a"} {formatDateFull(periodo[1])}
         </p>
         <div className="hidden min-w-0 items-start gap-2 sm:flex">
            {/* "Limpar todos" fica na coluna fixa, antes dos chips: se ele
                viesse depois, o chip da data (inserido quando o campo perde o
                foco, no mousedown do próprio botão) o empurraria antes do
                mouseup e o clique cairia fora. */}
            <div className="flex min-h-[30px] shrink-0 items-center gap-2">
               <span className="text-xs font-medium text-slate-600">
                  Filtros ativos:
               </span>
               {hasActiveFilters && (
                  <button
                     type="button"
                     onClick={onClear}
                     className="focus-visible:outline-primary-600 min-h-[24px] text-xs text-slate-500 underline hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                     Limpar todos
                  </button>
               )}
            </div>

            <div className="flex min-w-0 flex-wrap items-center gap-1.5">
               {children}
            </div>
         </div>
         <Button
            variant="outline"
            size="xs"
            className="h-[34px] gap-1"
            onClick={onToggleFilters}
            aria-expanded={filtersExpanded}
            aria-controls={janela ? undefined : painelId}
            aria-haspopup={janela ? "dialog" : undefined}
         >
            <HiFilter />
            {filtersExpanded && !janela ? "Ocultar" : "Filtros"}
            {activeFilterCount > 0 && <Badge>{activeFilterCount}</Badge>}
         </Button>
      </section>
   );
}

/** O lugar da barra, no esqueleto de antes de a tela montar. */
export function EsqueletoBarraFiltros() {
   return (
      <div
         aria-hidden
         className="flex items-center justify-between gap-3 px-3 pt-3"
      >
         <div className="h-4 w-40 rounded bg-slate-100 sm:w-96" />
         <div className="h-[34px] w-20 rounded border border-slate-200 bg-slate-50" />
      </div>
   );
}
