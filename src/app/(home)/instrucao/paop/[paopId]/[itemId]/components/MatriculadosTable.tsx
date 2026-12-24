"use client";

import {
   Table,
   TableHead,
   TableHeadCell,
   TableBody,
   TableRow,
   TableCell,
   Button,
} from "flowbite-react";
import { FaUserMinus } from "react-icons/fa6";
import { formatDateFull } from "@/../utils/dateHandler";
import { Skeleton } from "@/components/ui/Skeleton";
import { PermBased } from "../../../../../hooks/usePermBased";
import type { TripulanteMatriculado } from "services/routes/instrucao/paops";

interface MatriculadosTableProps {
   tripulantes: TripulanteMatriculado[];
   isBusy: boolean;
   onRemover: (tripulante: TripulanteMatriculado) => void;
}

export function MatriculadosTable({
   tripulantes,
   isBusy,
   onRemover,
}: MatriculadosTableProps) {
   return (
      <div className="overflow-x-auto rounded border border-slate-200 bg-white shadow-sm">
         <Table
            hoverable
            theme={{
               root: { base: "text-xs" },
               head: { cell: { base: "px-1.5 sm:px-4" } },
               body: { cell: { base: "px-1.5 sm:px-4" } },
            }}
         >
            <TableHead>
               <TableRow>
                  <TableHeadCell className="w-8 text-center sm:w-16">
                     #
                  </TableHeadCell>
                  <TableHeadCell className="w-16 text-center sm:w-24">
                     Trigrama
                  </TableHeadCell>
                  <TableHeadCell className="w-14 text-center sm:w-28">
                     Posto
                  </TableHeadCell>
                  <TableHeadCell>Nome</TableHeadCell>
                  <TableHeadCell className="w-20 text-center sm:w-32">
                     Inclusão
                  </TableHeadCell>
                  <TableHeadCell className="w-12 text-center sm:w-20">
                     <span className="sr-only">Ações</span>
                  </TableHeadCell>
               </TableRow>
            </TableHead>
            <TableBody className="divide-y">
               {tripulantes.map((trip, i) => (
                  <TableRow key={trip.id} className="bg-white">
                     <TableCell className="text-center text-slate-500 tabular-nums">
                        {i + 1}
                     </TableCell>
                     <TableCell className="text-center font-mono text-xs font-bold text-slate-800 uppercase">
                        {trip.trig}
                     </TableCell>
                     <TableCell className="text-center text-slate-600 uppercase">
                        {trip.p_g}
                     </TableCell>
                     <TableCell>
                        <span className="font-semibold text-slate-800 uppercase">
                           {trip.nome_guerra}
                        </span>
                        {trip.nome_completo && (
                           <span className="mt-0.5 block text-xs text-slate-500 uppercase">
                              {trip.nome_completo}
                           </span>
                        )}
                     </TableCell>
                     <TableCell className="text-center text-slate-600 tabular-nums">
                        {formatDateFull(trip.data_inclusao)}
                     </TableCell>
                     <TableCell>
                        <div className="flex justify-center">
                           <PermBased
                              resource="instrucao.paop"
                              requiredPerm="update"
                           >
                              <Button
                                 size="xs"
                                 color="red"
                                 disabled={isBusy}
                                 onClick={() => onRemover(trip)}
                                 title="Desmatricular"
                              >
                                 <FaUserMinus className="size-3.5" />
                              </Button>
                           </PermBased>
                        </div>
                     </TableCell>
                  </TableRow>
               ))}
            </TableBody>
         </Table>
      </div>
   );
}

/** Espelha a tabela: mesmo cabeçalho (estático) e 5 linhas de duas linhas de texto. */
export function MatriculadosTableSkeleton() {
   return (
      <div role="status">
         <span className="sr-only">Carregando matriculados…</span>
         <div
            aria-hidden
            className="overflow-x-auto rounded border border-slate-200 bg-white shadow-sm"
         >
            <Table
               theme={{
                  root: { base: "text-xs" },
                  head: { cell: { base: "px-1.5 sm:px-4" } },
                  body: { cell: { base: "px-1.5 sm:px-4" } },
               }}
            >
               <TableHead>
                  <TableRow>
                     <TableHeadCell className="w-8 text-center sm:w-16">
                        #
                     </TableHeadCell>
                     <TableHeadCell className="w-16 text-center sm:w-24">
                        Trigrama
                     </TableHeadCell>
                     <TableHeadCell className="w-14 text-center sm:w-28">
                        Posto
                     </TableHeadCell>
                     <TableHeadCell>Nome</TableHeadCell>
                     <TableHeadCell className="w-20 text-center sm:w-32">
                        Inclusão
                     </TableHeadCell>
                     <TableHeadCell className="w-12 text-center sm:w-20" />
                  </TableRow>
               </TableHead>
               <TableBody className="divide-y">
                  {Array.from({ length: 5 }).map((_, i) => (
                     <TableRow key={i} className="bg-white">
                        <TableCell>
                           <Skeleton className="mx-auto h-4 w-4" />
                        </TableCell>
                        <TableCell>
                           <Skeleton className="mx-auto h-4 w-12" />
                        </TableCell>
                        <TableCell>
                           <Skeleton className="mx-auto h-4 w-12" />
                        </TableCell>
                        <TableCell>
                           <Skeleton className="h-4 w-32" />
                           <Skeleton className="mt-0.5 h-3 w-48" />
                        </TableCell>
                        <TableCell>
                           <Skeleton className="mx-auto h-4 w-20" />
                        </TableCell>
                        <TableCell>
                           <Skeleton className="mx-auto h-7 w-9" />
                        </TableCell>
                     </TableRow>
                  ))}
               </TableBody>
            </Table>
         </div>
      </div>
   );
}
