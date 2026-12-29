"use client";

import { useEffect, useRef } from "react";
import { HiChevronLeft, HiChevronRight } from "react-icons/hi";
import { Button } from "@/components/ui/button";

interface FuncOption {
   value: string;
   label: string;
}

interface IndispBoardToolbarProps {
   func: string;
   funcOptions: FuncOption[];
   onFuncChange: (func: string) => void;
   onToday: () => void;
   onShiftDays: (days: number) => void;
   canBack: boolean;
   canForward: boolean;
}

/** Passo das setas: uma semana — a janela tem de 7 a 21 dias. */
const PASSO = 7;

/**
 * Controles da grade.
 *
 * No celular, apenas os chips de função: o arrasto navega no tempo.
 * Nas telas maiores, Hoje e as setas de semana continuam disponíveis.
 */
export function IndispBoardToolbar({
   func,
   funcOptions,
   onFuncChange,
   onToday,
   onShiftDays,
   canBack,
   canForward,
}: IndispBoardToolbarProps) {
   const selectedChip = useRef<HTMLButtonElement>(null);

   useEffect(() => {
      selectedChip.current?.scrollIntoView({
         block: "nearest",
         inline: "nearest",
      });
   }, [func, funcOptions]);

   return (
      <div className="flex shrink-0 items-center justify-between gap-2 border-b border-slate-200 px-3 py-2 sm:gap-3">
         {/* `-m-1 p-1`: a rolagem cortaria o anel de foco dos chips. */}
         <div
            role="group"
            aria-label="Função"
            className="-m-1 flex min-w-0 flex-1 [scrollbar-width:none] items-center gap-1.5 overflow-x-auto p-1"
         >
            {funcOptions.map((f) => (
               <Button
                  key={f.value}
                  ref={func === f.value ? selectedChip : undefined}
                  size="xs"
                  variant={func === f.value ? "default" : "outline"}
                  aria-pressed={func === f.value}
                  title={f.label}
                  onClick={() => onFuncChange(f.value)}
                  className="rounded font-semibold uppercase"
               >
                  {f.value}
               </Button>
            ))}
         </div>

         <div
            role="group"
            className="hidden shrink-0 sm:flex"
            aria-label="Navegação do período"
         >
            {/* Focável no limite: desabilitar de fato derrubaria o foco. */}
            <Button
               variant="outline"
               size="xs"
               className="rounded-r-none focus-visible:z-10 data-disabled:opacity-50"
               disabled={!canBack}
               focusableWhenDisabled
               onClick={() => onShiftDays(-PASSO)}
               aria-label={
                  canBack
                     ? "Mostrar semana anterior"
                     : "Semana anterior indisponível: início da janela carregada"
               }
               title={
                  canBack
                     ? "Semana anterior"
                     : "Início da janela carregada alcançado"
               }
            >
               <HiChevronLeft aria-hidden />
            </Button>
            <Button
               variant="outline"
               size="xs"
               className="-ml-px rounded-none font-semibold focus-visible:z-10"
               onClick={onToday}
            >
               Hoje
            </Button>
            <Button
               variant="outline"
               size="xs"
               className="-ml-px rounded-l-none focus-visible:z-10 data-disabled:opacity-50"
               disabled={!canForward}
               focusableWhenDisabled
               onClick={() => onShiftDays(PASSO)}
               aria-label={
                  canForward
                     ? "Mostrar próxima semana"
                     : "Próxima semana indisponível: fim da janela carregada"
               }
               title={
                  canForward
                     ? "Próxima semana"
                     : "Fim da janela carregada alcançado"
               }
            >
               <HiChevronRight aria-hidden />
            </Button>
         </div>
      </div>
   );
}
