"use client";

// Skeleton fiel da listagem de etapas: barra "selecionar todas" + cards de
// missao (header + tabela interna), como o EtapasTable monta.
// Mesmas colunas/larguras/visibilidades responsivas do EtapaRow -> zero layout-shift.

import clsx from "clsx";
import { Table, TableBody, TableCell, TableRow } from "flowbite-react";

// Contagens fixas (sem Math.random) para evitar flicker e hydration mismatch.
const MISSOES_SKELETON = [2, 3, 8, 3]; // nº de etapas por card de missao

function Bar({ className }: { className?: string }) {
   return (
      <div className={clsx("animate-pulse rounded bg-slate-200", className)} />
   );
}

function EtapaRowSkeleton() {
   return (
      <TableRow>
         <TableCell className="w-9 px-0">
            <div className="flex w-9 items-center justify-center">
               <Bar className="size-[20px]" />
            </div>
         </TableCell>
         <TableCell className="w-10 sm:w-18">
            <Bar className="mx-auto h-4 w-14" />
         </TableCell>
         <TableCell className="w-10 sm:w-12">
            <Bar className="mx-auto h-4 w-10" />
         </TableCell>
         <TableCell className="w-10 sm:w-12">
            <Bar className="mx-auto h-4 w-10" />
         </TableCell>
         <TableCell className="w-11 sm:w-14">
            <Bar className="mx-auto h-4 w-10" />
         </TableCell>
         <TableCell className="w-11 sm:w-14">
            <Bar className="mx-auto h-4 w-10" />
         </TableCell>
         <TableCell className="w-11 sm:w-14">
            <Bar className="mx-auto h-4 w-10" />
         </TableCell>
         <TableCell className="hidden w-12 sm:table-cell">
            <Bar className="mx-auto h-4 w-10" />
         </TableCell>
         <TableCell className="hidden w-5 sm:table-cell" />
         <TableCell className="hidden w-68 md:table-cell">
            <Bar className="mx-auto h-4 w-56" />
         </TableCell>
         <TableCell className="hidden min-w-32 lg:table-cell">
            <div className="flex flex-wrap items-center gap-0.5">
               <Bar className="h-4.5 w-8.5 bg-slate-100" />
               <Bar className="h-4.5 w-8.5 bg-slate-100" />
               <Bar className="h-4.5 w-8.5 bg-slate-100" />
               <Bar className="h-4.5 w-8.5 bg-slate-100" />
               <Bar className="h-4.5 w-8.5 bg-slate-100" />
               <Bar className="h-4.5 w-8.5 bg-slate-100" />
               <Bar className="h-4.5 w-8.5 bg-slate-100" />
            </div>
         </TableCell>
         <TableCell className="w-9 pr-1 pl-0.5 sm:w-10 sm:px-1.5">
            <div className="flex items-center gap-0.5">
               <Bar className="h-7 w-6 bg-slate-100 sm:w-6.5" />
               <Bar className="h-7 w-6 bg-slate-100 sm:w-6.5" />
            </div>
         </TableCell>
      </TableRow>
   );
}

function InnerTableSkeleton({ rows }: { rows: number }) {
   return (
      <div className="overflow-x-auto">
         <Table
            className="text-center"
            theme={{
               root: { base: "w-full text-left text-xs text-gray-500" },
               body: { cell: { base: "px-1 py-0.5 align-middle" } },
            }}
         >
            <TableBody className="divide-y">
               {Array.from({ length: rows }, (_, i) => (
                  <EtapaRowSkeleton key={i} />
               ))}
            </TableBody>
         </Table>
      </div>
   );
}

function MissaoCardSkeleton({ rows }: { rows: number }) {
   return (
      <div className="mx-0.5 overflow-hidden rounded border border-gray-300 bg-white shadow">
         <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white py-1.5 pr-1.5">
            <div className="flex w-9 shrink-0 items-center justify-center">
               <Bar className="size-[20px]" />
            </div>
            <Bar className="h-4 w-28" />
         </div>
         <InnerTableSkeleton rows={rows} />
      </div>
   );
}

export function EtapasTableSkeleton() {
   return (
      <div role="status" className="space-y-2">
         <span className="sr-only">Carregando etapas…</span>
         <div className="mx-0.5 flex h-8 flex-wrap items-center gap-2 pr-1 pl-px">
            <div className="flex w-9 shrink-0 items-center justify-center">
               <Bar className="size-[20px]" />
            </div>
            <Bar className="h-4 w-56" />
         </div>
         {MISSOES_SKELETON.map((rows, i) => (
            <MissaoCardSkeleton key={i} rows={rows} />
         ))}
      </div>
   );
}
