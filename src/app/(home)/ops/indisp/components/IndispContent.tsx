"use client";

import { ReactNode } from "react";
import clsx from "clsx";
import { CrewIndispList } from "services/routes/indisps";
import { IndispBoard } from "./board/IndispBoard";
import { IndispBoardSkeleton } from "./board/IndispBoardSkeleton";
import { LastIndisps } from "./panel/LastIndisps";
import { LastIndispsSkeleton } from "./panel/LastIndispsSkeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";

interface IndispContentProps {
   isLoading: boolean;
   isError: boolean;
   isFetching: boolean;
   indisps: CrewIndispList[] | undefined;
   dates: Date[];
   onRetry: () => void;
   onShiftDays: (days: number) => void;
   toolbar: ReactNode;
   focusedIso: string | null;
   onFocusDay: (iso: string) => void;
}

/**
 * Painel lateral — largura fixa para a grade ficar com o resto da tela.
 *
 * Só existe a partir de `xl`. As cinco colunas, os gaps e o padding cabem
 * em `w-80`, inclusive com scrollbar. Crescer no monitor largo só afastava
 * os dados e tirava espaço da grade. O cartão acompanha a altura do conteúdo.
 */
const PAINEL = "hidden min-h-0 shrink-0 items-start xl:flex xl:w-80";

/**
 * Máquina de estados da tela: carga, erro, vazio e conteúdo. A toolbar é a
 * mesma instância nos quatro — trocar de função tem que funcionar inclusive
 * quando a busca falhou.
 */
export function IndispContent({
   isLoading,
   isError,
   isFetching,
   indisps,
   dates,
   onRetry,
   onShiftDays,
   toolbar,
   focusedIso,
   onFocusDay,
}: IndispContentProps) {
   // 1. Primeira carga — espelha o layout de conteúdo (grade + painel lateral).
   if (isLoading) {
      return (
         <div className="flex min-h-0 flex-1 gap-2 overflow-hidden">
            <IndispBoardSkeleton
               dates={dates}
               focusedIso={focusedIso}
               onFocusDay={onFocusDay}
               toolbar={toolbar}
            />
            <div className={PAINEL}>
               <LastIndispsSkeleton />
            </div>
         </div>
      );
   }

   // 2. Erro — com retry. Só quando não há dado: um refetch falho com a grade
   // em tela a mantém (aviso no item 4).
   if (isError && !indisps) {
      return (
         <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
            {toolbar}
            <ErrorState
               embedded
               title="Não foi possível carregar as indisponibilidades"
               onRetry={onRetry}
               retrying={isFetching}
            />
         </div>
      );
   }

   // 3. Vazio — função sem tripulantes.
   if (!indisps || indisps.length === 0) {
      return (
         <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
            {toolbar}
            <section
               role="status"
               aria-labelledby="indisp-empty-title"
               className="m-auto max-w-md space-y-2 px-4 py-12 text-center"
            >
               <h2
                  id="indisp-empty-title"
                  className="text-xs font-semibold text-slate-700"
               >
                  Nenhum tripulante ativo nesta função
               </h2>
               <p className="text-xs text-slate-600">
                  Selecione outra função na barra acima para consultar a grade.
               </p>
            </section>
         </div>
      );
   }

   // 4. Conteúdo — refetch esmaece sem bloquear.
   return (
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-hidden">
         {isError && (
            <StaleNotice
               className="shrink-0"
               onRetry={onRetry}
               retrying={isFetching}
            />
         )}
         <div
            aria-busy={isFetching}
            className="flex min-h-0 flex-1 gap-2 overflow-hidden"
         >
            <IndispBoard
               indisps={indisps}
               dates={dates}
               focusedIso={focusedIso}
               onFocusDay={onFocusDay}
               onShiftDays={onShiftDays}
               toolbar={toolbar}
               isFetching={isFetching}
            />
            <div
               className={clsx(
                  PAINEL,
                  "transition-opacity",
                  isFetching && "opacity-50"
               )}
            >
               <LastIndisps indisps={indisps} />
            </div>
         </div>
      </div>
   );
}
