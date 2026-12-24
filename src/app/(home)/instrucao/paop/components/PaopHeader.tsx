"use client";

import { Button } from "flowbite-react";
import { FaPlus, FaCalendarCheck } from "react-icons/fa6";
import { PermBased } from "../../../hooks/usePermBased";

interface PaopHeaderProps {
   onCreate: () => void;
}

export function PaopHeader({ onCreate }: PaopHeaderProps) {
   return (
      <header className="relative overflow-hidden rounded border border-slate-200 bg-white px-5 py-4 shadow-sm">
         <span
            aria-hidden
            className="bg-primary-600 absolute top-0 left-0 h-full w-1"
         />

         <div className="relative flex items-center justify-between gap-3 sm:gap-4">
            <div className="flex min-w-0 items-center gap-3 sm:gap-4">
               <div className="bg-primary-50 text-primary-600 ring-primary-100 grid h-12 w-12 shrink-0 place-items-center rounded-md ring-1 ring-inset">
                  <FaCalendarCheck className="h-6 w-6" />
               </div>
               <div className="min-w-0">
                  <span className="text-primary-600 block font-mono text-[10px] font-bold tracking-[0.3em] uppercase">
                     Instrução
                  </span>
                  <h1 className="text-xl leading-none font-extrabold tracking-tight text-slate-900 sm:text-[28px]">
                     PAOP
                  </h1>
               </div>
            </div>

            <PermBased resource="instrucao.paop" requiredPerm="create">
               <Button
                  size="sm"
                  color="primary"
                  onClick={onCreate}
                  className="text-xs font-semibold whitespace-nowrap"
               >
                  <FaPlus className="h-4 w-4 sm:mr-2" />
                  <span className="sr-only sm:not-sr-only">Novo PAOP</span>
               </Button>
            </PermBased>
         </div>
      </header>
   );
}
