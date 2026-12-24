"use client";

import { ADMIN_TABLE_THEME } from "../../../tableTheme";
import {
   Table,
   TableHead,
   TableHeadCell,
   TableBody,
   TableRow,
   TableCell,
} from "flowbite-react";
import { FaPenToSquare, FaTrashCan } from "react-icons/fa6";
import type { Resource } from "services/routes/security/resources";
import { Skeleton } from "@/components/ui/Skeleton";

interface ResourcesTableProps {
   resources: Resource[];
   /** Quantidade de permissões por nome de recurso; undefined enquanto carrega */
   permissionCounts?: Map<string, number>;
   /** `usePermissions` falhou: a coluna diz que a contagem está indisponível */
   permissionCountsError?: boolean;
   onEdit: (resource: Resource) => void;
   onDelete: (resource: Resource) => void;
}

export function ResourcesTable({
   resources,
   permissionCounts,
   permissionCountsError = false,
   onEdit,
   onDelete,
}: ResourcesTableProps) {
   return (
      <div className="overflow-x-auto rounded border border-slate-200 bg-white shadow-sm">
         <Table theme={ADMIN_TABLE_THEME} hoverable>
            <TableHead>
               <TableRow>
                  <TableHeadCell className="w-14">ID</TableHeadCell>
                  <TableHeadCell className="w-42">Nome</TableHeadCell>
                  <TableHeadCell className="hidden w-full sm:table-cell">
                     Descrição
                  </TableHeadCell>
                  <TableHeadCell className="hidden w-32 whitespace-nowrap md:table-cell">
                     Permissões
                  </TableHeadCell>
                  <TableHeadCell className="w-21">
                     <span className="sr-only">Ações</span>
                  </TableHeadCell>
               </TableRow>
            </TableHead>
            <TableBody className="divide-y">
               {resources.map((resource) => {
                  const count = permissionCounts?.get(resource.name) ?? 0;

                  return (
                     <TableRow key={resource.id} className="bg-white">
                        <TableCell className="font-mono text-xs text-gray-500">
                           {resource.id}
                        </TableCell>
                        <TableCell>
                           <div className="space-y-1">
                              <span className="inline-flex items-center rounded-md bg-gray-100 px-2 py-0.5 font-mono text-xs font-medium text-gray-800">
                                 {resource.name}
                              </span>
                              {/* Descrição inline no mobile */}
                              <p
                                 className="text-xs text-gray-500 sm:hidden"
                                 aria-hidden="true"
                              >
                                 {resource.description}
                              </p>
                           </div>
                        </TableCell>
                        <TableCell className="hidden text-gray-600 sm:table-cell">
                           {resource.description}
                        </TableCell>
                        <TableCell className="hidden whitespace-nowrap md:table-cell">
                           {permissionCounts === undefined ? (
                              // Sem contagem por falha da query: o skeleton
                              // ficaria preso para sempre
                              permissionCountsError ? (
                                 <span
                                    className="text-xs text-gray-500"
                                    title="Não foi possível carregar a contagem de permissões"
                                 >
                                    indisponível
                                 </span>
                              ) : (
                                 <Skeleton className="h-4 w-14" />
                              )
                           ) : (
                              <span
                                 className={
                                    count === 0
                                       ? "text-xs text-gray-500"
                                       : "text-xs text-gray-700 tabular-nums"
                                 }
                              >
                                 {count === 0
                                    ? "nenhuma"
                                    : `${count} ${count === 1 ? "permissão" : "permissões"}`}
                              </span>
                           )}
                        </TableCell>
                        <TableCell>
                           <div className="flex items-center justify-end gap-1">
                              <button
                                 onClick={() => onEdit(resource)}
                                 className="inline-flex items-center justify-center rounded p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
                                 aria-label={`Editar recurso ${resource.name}`}
                              >
                                 <FaPenToSquare className="h-3.5 w-3.5" />
                              </button>
                              <button
                                 onClick={() => onDelete(resource)}
                                 className="inline-flex items-center justify-center rounded p-2 text-gray-500 transition-colors hover:bg-red-100 hover:text-red-600"
                                 aria-label={`Excluir recurso ${resource.name}`}
                              >
                                 <FaTrashCan className="h-3.5 w-3.5" />
                              </button>
                           </div>
                        </TableCell>
                     </TableRow>
                  );
               })}
            </TableBody>
         </Table>
      </div>
   );
}

export function ResourcesTableSkeleton({ rows = 8 }: { rows?: number }) {
   return (
      <div
         role="status"
         className="overflow-x-auto rounded border border-slate-200 bg-white shadow-sm"
      >
         <span className="sr-only">Carregando recursos…</span>
         <Table theme={ADMIN_TABLE_THEME} hoverable aria-hidden>
            <TableHead>
               <TableRow>
                  <TableHeadCell className="w-14">ID</TableHeadCell>
                  <TableHeadCell className="w-42">Nome</TableHeadCell>
                  <TableHeadCell className="hidden w-full sm:table-cell">
                     Descrição
                  </TableHeadCell>
                  <TableHeadCell className="hidden w-32 whitespace-nowrap md:table-cell">
                     Permissões
                  </TableHeadCell>
                  <TableHeadCell className="w-21">
                     <span className="sr-only">Ações</span>
                  </TableHeadCell>
               </TableRow>
            </TableHead>
            <TableBody className="divide-y">
               {Array.from({ length: rows }).map((_, i) => (
                  <TableRow key={i} className="bg-white">
                     <TableCell>
                        <Skeleton className="h-3 w-6" />
                     </TableCell>
                     <TableCell>
                        <Skeleton className="h-5 w-25 rounded-md" />
                     </TableCell>
                     <TableCell className="hidden sm:table-cell">
                        <Skeleton className="h-4 w-full max-w-sm" />
                     </TableCell>
                     <TableCell className="hidden md:table-cell">
                        <Skeleton className="h-4 w-14" />
                     </TableCell>
                     <TableCell>
                        <div className="flex items-center justify-end gap-1">
                           <Skeleton className="h-8 w-8 rounded" />
                           <Skeleton className="h-8 w-8 rounded" />
                        </div>
                     </TableCell>
                  </TableRow>
               ))}
            </TableBody>
         </Table>
      </div>
   );
}
