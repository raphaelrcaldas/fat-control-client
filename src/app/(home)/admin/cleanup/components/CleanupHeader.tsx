"use client";

import { Button } from "flowbite-react";
import { HiRefresh } from "react-icons/hi";
import { MdAutoDelete } from "react-icons/md";
import clsx from "clsx";

interface CleanupHeaderProps {
   isFetching: boolean;
   onRefresh: () => void;
}

export function CleanupHeader({ isFetching, onRefresh }: CleanupHeaderProps) {
   return (
      <header className="relative overflow-hidden rounded border border-slate-200 bg-white px-5 py-4 shadow-sm">
         {/* Espinha neutra — escopo de admin de sistema. O vermelho desta tela
             fica para o que é de fato perigo: contagem de órfãos, aviso e
             confirmação da exclusão. */}
         <span
            aria-hidden
            className="absolute top-0 left-0 h-full w-1 bg-slate-600"
         />

         {/* Sem `flex-wrap`: a 360px o botao caia para uma segunda linha e o
             masthead custava o dobro da altura para dizer o mesmo. A folga vem
             de encolher a caixa de icone e de esconder o rotulo do botao — o
             icone e o `aria-label` seguram o sentido. */}
         <div className="relative flex items-center justify-between gap-3 sm:gap-3.5">
            <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
               <div className="grid size-9 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-600 ring-1 ring-slate-200 ring-inset sm:size-12">
                  <MdAutoDelete className="size-5 sm:size-6" />
               </div>
               <div className="min-w-0">
                  <span className="block font-mono text-[10px] font-bold tracking-[0.3em] text-slate-600 uppercase">
                     Administração
                  </span>
                  <h1 className="truncate text-lg leading-tight font-extrabold tracking-tight text-slate-900 sm:text-[28px] sm:leading-none">
                     Limpeza de Dados
                  </h1>
               </div>
            </div>

            {/* Secundário claro, como nas demais telas de admin: nesta tela o
                peso visual fica para as ações destrutivas */}
            <Button
               size="sm"
               color="light"
               onClick={onRefresh}
               disabled={isFetching}
               aria-label="Atualizar contagens"
               className="shrink-0 text-xs font-semibold whitespace-nowrap"
            >
               <HiRefresh
                  className={clsx("size-4", isFetching && "animate-spin")}
               />
               <span className="ml-2 hidden sm:inline">Atualizar</span>
            </Button>
         </div>
      </header>
   );
}
