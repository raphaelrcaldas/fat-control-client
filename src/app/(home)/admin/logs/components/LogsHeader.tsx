"use client";

import { Badge, Button } from "flowbite-react";
import { HiClipboardList, HiRefresh } from "react-icons/hi";
import clsx from "clsx";

interface LogsHeaderProps {
   /** `null` = carga falhou: some a contagem em vez de anunciar "0 registros" */
   count: number | null;
   lastUpdated?: number;
   isFetching: boolean;
   onRefresh: () => void;
}

export function LogsHeader({
   count,
   lastUpdated,
   isFetching,
   onRefresh,
}: LogsHeaderProps) {
   const updatedAt = lastUpdated
      ? new Date(lastUpdated).toLocaleTimeString("pt-BR", {
           hour: "2-digit",
           minute: "2-digit",
        })
      : null;
   const registros =
      count === null
         ? null
         : `${count} ${count === 1 ? "registro" : "registros"}`;

   return (
      <header className="relative overflow-hidden rounded border border-slate-200 bg-white px-5 py-4 shadow-sm">
         {/* Espinha neutra — escopo de admin de sistema, sem cor de marca */}
         <span
            aria-hidden
            className="absolute top-0 left-0 h-full w-1 bg-slate-600"
         />

         <div className="relative flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
               <div className="grid size-9 shrink-0 place-items-center rounded-md bg-slate-100 text-slate-600 ring-1 ring-slate-200 ring-inset sm:size-12">
                  <HiClipboardList className="size-5 sm:size-6" />
               </div>
               <div className="min-w-0">
                  <span className="block font-mono text-[10px] font-bold tracking-[0.3em] text-slate-600 uppercase">
                     Administração
                  </span>
                  <h1 className="text-xl leading-none font-extrabold tracking-tight text-slate-900 sm:text-[28px]">
                     Logs
                  </h1>
                  {/* No mobile esta linha é o único indicador de volume e
                      frescor — o Badge só aparece a partir de sm */}
                  <span className="mt-0.5 block truncate text-xs text-gray-500">
                     {registros && (
                        <span className="sm:hidden">{registros}</span>
                     )}
                     {updatedAt && (
                        <>
                           {registros && <span className="sm:hidden"> · </span>}
                           atualizado às {updatedAt}
                        </>
                     )}
                  </span>
               </div>
            </div>

            <div className="flex shrink-0 items-center gap-3">
               {registros && (
                  <Badge
                     color="gray"
                     size="lg"
                     className="hidden text-sm sm:block"
                  >
                     {registros}
                  </Badge>
               )}
               <Button
                  size="sm"
                  color="light"
                  onClick={onRefresh}
                  disabled={isFetching}
                  aria-label="Atualizar registros"
                  className="text-xs font-semibold whitespace-nowrap"
               >
                  <HiRefresh
                     className={clsx("size-4", isFetching && "animate-spin")}
                  />
                  <span className="ml-2 hidden sm:inline">Atualizar</span>
               </Button>
            </div>
         </div>
      </header>
   );
}
