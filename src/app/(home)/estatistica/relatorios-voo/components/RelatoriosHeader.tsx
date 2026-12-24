"use client";

import { Button } from "flowbite-react";
import { HiUpload, HiDocumentText } from "react-icons/hi";
import { PermBased } from "@/app/(home)/hooks/usePermBased";

export function RelatoriosHeader({ onEnviar }: { onEnviar: () => void }) {
   return (
      <header className="relative overflow-hidden rounded border border-slate-200 bg-white px-5 py-4 shadow-sm">
         <span
            aria-hidden
            className="bg-primary-600 absolute top-0 left-0 h-full w-1"
         />
         <div className="relative flex items-center justify-between gap-3 sm:gap-4">
            <div className="flex min-w-0 items-center gap-3 sm:gap-4">
               <div className="bg-primary-50 text-primary-600 ring-primary-100 grid h-12 w-12 shrink-0 place-items-center rounded-md ring-1 ring-inset">
                  <HiDocumentText className="h-6 w-6" />
               </div>
               <div className="min-w-0">
                  <span className="text-primary-600 block font-mono text-[10px] font-bold tracking-[0.3em] uppercase">
                     Estatística
                  </span>
                  <h1
                     title="Relatórios de voo"
                     className="truncate text-xl leading-none font-extrabold tracking-tight text-slate-900 sm:text-[28px]"
                  >
                     Relatórios de voo
                  </h1>
               </div>
            </div>
            <PermBased
               resource="estatistica.relatorios_voo"
               requiredPerm="create"
            >
               <Button
                  color="primary"
                  size="sm"
                  className="px-3 text-xs font-semibold whitespace-nowrap sm:px-4"
                  onClick={onEnviar}
               >
                  <HiUpload className="h-4 w-4 sm:mr-2" />
                  <span className="sr-only sm:not-sr-only">
                     Enviar relatórios
                  </span>
               </Button>
            </PermBased>
         </div>
      </header>
   );
}
