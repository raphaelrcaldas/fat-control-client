"use client";

import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeadCell,
   TableRow,
   Tooltip,
} from "flowbite-react";
import { HiPencil } from "react-icons/hi";
import type { AeronavePublic } from "services/routes/aeronaves";
import clsx from "clsx";
import { PermBased } from "@/app/(home)/hooks/usePermBased";
import { situacaoMeta } from "../schemas/aeronaveSchema";

interface AeronaveTableProps {
   aeronaves: AeronavePublic[];
   onEdit: (aeronave: AeronavePublic) => void;
}

export function AeronaveTable({ aeronaves, onEdit }: AeronaveTableProps) {
   return (
      <div className="hidden overflow-x-auto rounded border border-slate-200 bg-white shadow-sm md:block">
         <Table
            hoverable
            className="text-center"
            theme={{
               root: { base: "text-xs" },
               head: {
                  cell: { base: "bg-white border-b border-slate-200 px-5" },
               },
               body: { cell: { base: "px-5" } },
            }}
         >
            <TableHead>
               <TableRow>
                  <TableHeadCell>Matrícula</TableHeadCell>
                  <TableHeadCell>Projeto</TableHeadCell>
                  <TableHeadCell>Tipo</TableHeadCell>
                  <TableHeadCell>Situação</TableHeadCell>
                  <TableHeadCell className="text-left">
                     Observação
                  </TableHeadCell>
                  <TableHeadCell>Status</TableHeadCell>
                  <TableHeadCell>Ações</TableHeadCell>
               </TableRow>
            </TableHead>
            <TableBody className="divide-y">
               {aeronaves.map((aeronave) => {
                  return (
                     <TableRow
                        key={aeronave.matricula}
                        className={clsx({
                           "bg-white": aeronave.active,
                           "bg-slate-50": !aeronave.active,
                        })}
                     >
                        <TableCell
                           className={clsx(
                              "w-px text-sm font-bold whitespace-nowrap",
                              {
                                 "text-gray-900": aeronave.active,
                                 "text-gray-500": !aeronave.active,
                              }
                           )}
                        >
                           {aeronave.matricula}
                        </TableCell>
                        <TableCell className="w-px text-center align-middle whitespace-nowrap">
                           <div className="flex flex-col leading-tight uppercase">
                              <span className="font-semibold text-gray-900">
                                 {aeronave.proj.modelo}
                              </span>
                              <span className="text-xs text-gray-500">
                                 {aeronave.proj.id_projeto}
                              </span>
                           </div>
                        </TableCell>
                        <TableCell className="w-px text-center align-middle whitespace-nowrap">
                           {aeronave.is_sim ? (
                              <span className="inline-flex items-center rounded-full bg-purple-100 px-2.5 py-0.5 text-xs font-medium text-purple-700">
                                 Simulador
                              </span>
                           ) : (
                              <span className="inline-flex items-center rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-medium text-sky-700">
                                 Aeronave
                              </span>
                           )}
                        </TableCell>
                        <TableCell className="w-px text-center align-middle whitespace-nowrap">
                           {/* O wrapper do Tooltip é um bloco `w-fit` que ignora o
                               `text-center`: o flex recentra o chip na coluna. */}
                           <div className="flex justify-center">
                              <Tooltip
                                 content={situacaoMeta(aeronave.sit).label}
                              >
                                 <span
                                    className={clsx(
                                       "inline-block w-9 rounded p-2 font-bold",
                                       situacaoMeta(aeronave.sit).badge
                                    )}
                                 >
                                    {aeronave.sit}
                                    {/* O Tooltip só dispara no hover/foco do
                                        mouse; o span não é focável. Sem isto o
                                        leitor de tela anuncia só a sigla. */}
                                    <span className="sr-only">
                                       {" "}
                                       {situacaoMeta(aeronave.sit).label}
                                    </span>
                                 </span>
                              </Tooltip>
                           </div>
                        </TableCell>
                        {/* Única coluna elástica: `w-full max-w-0` faz a célula
                            receber a sobra da tabela e truncar só quando ela
                            acaba; o texto inteiro fica no `title`. */}
                        <TableCell className="w-full max-w-0 text-left text-gray-600">
                           {aeronave.obs ? (
                              <span
                                 className="block truncate"
                                 title={aeronave.obs}
                              >
                                 {aeronave.obs}
                              </span>
                           ) : (
                              <>
                                 <span className="text-gray-500" aria-hidden>
                                    —
                                 </span>
                                 <span className="sr-only">sem observação</span>
                              </>
                           )}
                        </TableCell>
                        <TableCell className="w-px whitespace-nowrap">
                           <span
                              className={clsx(
                                 "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium",
                                 aeronave.active
                                    ? "bg-green-100 text-green-800"
                                    : "bg-slate-100 text-slate-700"
                              )}
                           >
                              {aeronave.active ? "Ativa" : "Inativa"}
                           </span>
                        </TableCell>
                        <TableCell className="w-px whitespace-nowrap">
                           <PermBased
                              resource={"ops.aeronaves"}
                              requiredPerm={"update"}
                           >
                              <button
                                 onClick={() => onEdit(aeronave)}
                                 // Hover em `primary-*` (era `blue-*` cravado,
                                 // que virava o único azul da tela numa org de
                                 // tema vermelho) e sob `pointer-fine`, senão
                                 // o estado gruda após o toque.
                                 className="pointer-fine:hover:bg-primary-50 pointer-fine:hover:text-primary-600 rounded p-1.5 text-gray-500 transition-colors"
                                 title="Editar"
                                 aria-label={`Editar aeronave ${aeronave.matricula}`}
                              >
                                 <HiPencil
                                    className="h-4 w-4"
                                    aria-hidden="true"
                                 />
                              </button>
                           </PermBased>
                        </TableCell>
                     </TableRow>
                  );
               })}
            </TableBody>
         </Table>
      </div>
   );
}
