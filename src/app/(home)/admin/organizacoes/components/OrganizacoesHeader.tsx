"use client";

import { Badge, Button } from "flowbite-react";
import { FaPlus, FaBuilding } from "react-icons/fa6";

interface OrganizacoesHeaderProps {
   count?: number;
   canManage: boolean;
   onCreate: () => void;
}

export function OrganizacoesHeader({
   count,
   canManage,
   onCreate,
}: OrganizacoesHeaderProps) {
   return (
      <header className="relative overflow-hidden rounded border border-slate-200 bg-white px-5 py-4 shadow-sm">
         {/* Espinha neutra — escopo de admin de sistema, sem cor de marca
             (primary é da org ativa, red é reservado a perigo) */}
         <span
            aria-hidden
            className="absolute top-0 left-0 h-full w-1 bg-slate-600"
         />

         <div className="relative flex items-center justify-between gap-3 sm:gap-3.5">
            <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
               <div className="grid h-12 w-12 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-600 ring-1 ring-slate-200 ring-inset">
                  <FaBuilding className="h-6 w-6" />
               </div>
               <div className="min-w-0">
                  <span className="block font-mono text-[10px] font-bold tracking-[0.3em] text-slate-600 uppercase">
                     Administração
                  </span>
                  <h1 className="text-xl leading-none font-extrabold tracking-tight text-slate-900 sm:text-[28px]">
                     Organizações
                  </h1>
               </div>
            </div>

            <div className="flex items-center gap-3">
               {count !== undefined && (
                  <Badge
                     color="gray"
                     size="lg"
                     className="hidden text-sm sm:flex"
                  >
                     {count} {count === 1 ? "organização" : "organizações"}
                  </Badge>
               )}
               {canManage && (
                  <Button
                     size="sm"
                     color="light"
                     onClick={onCreate}
                     className="text-xs font-semibold whitespace-nowrap"
                  >
                     <FaPlus className="h-4 w-4 sm:mr-2" />
                     <span className="sr-only sm:not-sr-only">
                        Nova Organização
                     </span>
                  </Button>
               )}
            </div>
         </div>
      </header>
   );
}
