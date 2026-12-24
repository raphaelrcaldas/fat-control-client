"use client";

import { ADMIN_TABLE_THEME } from "../../../tableTheme";
import { Fragment } from "react";
import {
   Table,
   TableHead,
   TableHeadCell,
   TableBody,
   TableRow,
   TableCell,
} from "flowbite-react";
import { FaCubes, FaPenToSquare, FaTrashCan } from "react-icons/fa6";
import type { PermissionDetail } from "services/routes/security/resources";
import { Skeleton } from "@/components/ui/Skeleton";
import { getActionChipTheme, compareActions } from "@/constants/admin/roles";
import clsx from "clsx";

interface PermissionsTableProps {
   permissions: PermissionDetail[];
   onEdit: (permission: PermissionDetail) => void;
   onDelete: (permission: PermissionDetail) => void;
}

function groupByResource(permissions: PermissionDetail[]) {
   const grouped = new Map<string, PermissionDetail[]>();
   permissions.forEach((permission) => {
      const group = grouped.get(permission.resource) ?? [];
      group.push(permission);
      grouped.set(permission.resource, group);
   });
   grouped.forEach((group) =>
      group.sort((a, b) => compareActions(a.action, b.action))
   );
   return [...grouped.entries()].sort(([a], [b]) => a.localeCompare(b));
}

export function PermissionsTable({
   permissions,
   onEdit,
   onDelete,
}: PermissionsTableProps) {
   const groups = groupByResource(permissions);

   return (
      <div className="overflow-x-auto rounded border border-slate-200 bg-white shadow-sm">
         <Table theme={ADMIN_TABLE_THEME}>
            <TableHead>
               <TableRow>
                  <TableHeadCell className="w-39">Ação</TableHeadCell>
                  <TableHeadCell className="hidden sm:table-cell">
                     Descrição
                  </TableHeadCell>
                  <TableHeadCell className="w-21">
                     <span className="sr-only">Ações</span>
                  </TableHeadCell>
               </TableRow>
            </TableHead>
            <TableBody className="divide-y">
               {groups.map(([resource, resourcePermissions]) => (
                  <Fragment key={resource}>
                     <TableRow className="bg-gray-50">
                        <TableCell colSpan={3} className="py-2">
                           <div className="flex items-center gap-2">
                              <FaCubes
                                 className="h-3 w-3 text-gray-500"
                                 aria-hidden="true"
                              />
                              <span className="text-xs font-semibold tracking-wide text-gray-600 uppercase">
                                 {resource}
                              </span>
                              <span className="text-xs text-gray-500 tabular-nums">
                                 {resourcePermissions.length}
                              </span>
                           </div>
                        </TableCell>
                     </TableRow>

                     {resourcePermissions.map((permission) => {
                        const chip = getActionChipTheme(permission.action);
                        return (
                           <TableRow
                              key={permission.id}
                              className="bg-white hover:bg-gray-50"
                           >
                              <TableCell>
                                 <div className="space-y-1">
                                    <span
                                       className={clsx(
                                          "inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-medium",
                                          chip.bg,
                                          chip.text,
                                          chip.border
                                       )}
                                    >
                                       {permission.action}
                                    </span>
                                    {/* Descrição inline no mobile */}
                                    <p
                                       className="text-xs text-gray-500 sm:hidden"
                                       aria-hidden="true"
                                    >
                                       {permission.description}
                                    </p>
                                 </div>
                              </TableCell>
                              <TableCell className="hidden text-gray-600 sm:table-cell">
                                 {permission.description}
                              </TableCell>
                              <TableCell>
                                 <div className="flex items-center justify-end gap-1">
                                    <button
                                       onClick={() => onEdit(permission)}
                                       className="inline-flex items-center justify-center rounded p-2 text-gray-500 transition-colors hover:bg-gray-100 hover:text-gray-700"
                                       aria-label={`Editar permissão ${permission.resource}.${permission.action}`}
                                    >
                                       <FaPenToSquare className="h-3.5 w-3.5" />
                                    </button>
                                    <button
                                       onClick={() => onDelete(permission)}
                                       className="inline-flex items-center justify-center rounded p-2 text-gray-500 transition-colors hover:bg-red-100 hover:text-red-600"
                                       aria-label={`Excluir permissão ${permission.resource}.${permission.action}`}
                                    >
                                       <FaTrashCan className="h-3.5 w-3.5" />
                                    </button>
                                 </div>
                              </TableCell>
                           </TableRow>
                        );
                     })}
                  </Fragment>
               ))}
            </TableBody>
         </Table>
      </div>
   );
}

export function PermissionsTableSkeleton({ rows = 8 }: { rows?: number }) {
   return (
      <div
         role="status"
         className="overflow-x-auto rounded border border-slate-200 bg-white shadow-sm"
      >
         <span className="sr-only">Carregando permissões…</span>
         <Table theme={ADMIN_TABLE_THEME} aria-hidden>
            <TableHead>
               <TableRow>
                  <TableHeadCell className="w-39">Ação</TableHeadCell>
                  <TableHeadCell className="hidden sm:table-cell">
                     Descrição
                  </TableHeadCell>
                  <TableHeadCell className="w-21">
                     <span className="sr-only">Ações</span>
                  </TableHeadCell>
               </TableRow>
            </TableHead>
            <TableBody className="divide-y">
               {Array.from({ length: rows }).map((_, i) =>
                  i % 4 === 0 ? (
                     <TableRow key={i} className="bg-gray-50">
                        <TableCell colSpan={3} className="py-2">
                           <Skeleton className="h-3 w-25" />
                        </TableCell>
                     </TableRow>
                  ) : (
                     <TableRow key={i} className="bg-white">
                        <TableCell>
                           <Skeleton className="h-5 w-18 rounded-md" />
                        </TableCell>
                        <TableCell className="hidden sm:table-cell">
                           <Skeleton className="h-4 w-full max-w-sm" />
                        </TableCell>
                        <TableCell>
                           <div className="flex items-center justify-end gap-1">
                              <Skeleton className="h-8 w-8 rounded" />
                              <Skeleton className="h-8 w-8 rounded" />
                           </div>
                        </TableCell>
                     </TableRow>
                  )
               )}
            </TableBody>
         </Table>
      </div>
   );
}
