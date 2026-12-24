"use client";

import clsx from "clsx";
import { Button } from "flowbite-react";
import { FaChevronDown, FaPen, FaShieldHalved, FaTrash } from "react-icons/fa6";
import {
   getRoleTheme,
   groupPermissionsByResource,
} from "@/constants/admin/roles";
import type { RoleDetail } from "services/routes/security/roles";
import { isAdminRole } from "../../../../acessos/helpers/access";
import { PermissionChip } from "./PermissionChip";

interface RoleCardProps {
   role: RoleDetail;
   totalPermissions: number;
   isExpanded: boolean;
   onToggle: () => void;
   onEdit: () => void;
   onDelete: () => void;
}

export function RoleCard({
   role,
   totalPermissions,
   isExpanded,
   onToggle,
   onEdit,
   onDelete,
}: RoleCardProps) {
   const theme = getRoleTheme(role.name);
   const grantedCount = new Set(role.permissions.map((p) => p.id)).size;
   const coverage =
      totalPermissions > 0
         ? Math.round((grantedCount / totalPermissions) * 100)
         : 0;
   const groupedPermissions = groupPermissionsByResource(role.permissions);
   const panelId = `role-panel-${role.id}`;
   const label = theme.label || role.name;

   // O `admin` passa por todo gate e a API recusa alterá-lo: sem painel
   if (isAdminRole(role)) {
      return (
         <div className="flex items-center gap-3 rounded border border-slate-200 bg-white p-3.5 shadow-sm sm:gap-3.5">
            <div
               className={clsx(
                  "flex h-9 w-9 shrink-0 items-center justify-center rounded-md",
                  theme.bg
               )}
            >
               <FaShieldHalved className={clsx("h-4 w-4", theme.text)} />
            </div>
            <div className="min-w-0 flex-1 space-y-1">
               <h2>
                  <span
                     className={clsx(
                        "inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold",
                        theme.bg,
                        theme.text
                     )}
                  >
                     {label}
                  </span>
               </h2>
               <p
                  className="ml-1 truncate text-xs text-gray-600"
                  title={role.description}
               >
                  {role.description}
               </p>
            </div>
            <span className="shrink-0 text-xs font-semibold text-gray-700">
               Acesso total
            </span>
         </div>
      );
   }

   return (
      <div
         className={clsx(
            "overflow-hidden rounded border bg-white shadow-sm transition-colors",
            isExpanded ? "border-slate-300" : "border-slate-200"
         )}
      >
         {/* h2 ao redor do gatilho: dá ao índice do leitor de tela o nome do
             perfil, e não nove "Permissões concedidas" idênticos */}
         <h2>
            <button
               onClick={onToggle}
               aria-expanded={isExpanded}
               aria-controls={panelId}
               // Sem isto o nome acessível sai concatenado ("Apoio
               // Avançado22/82setor de pessoal")
               aria-label={`${label} — ${grantedCount} de ${totalPermissions} permissões`}
               className={clsx(
                  // Grade explícita: identidade e números ficam vizinhos à
                  // esquerda; só o chevron é empurrado para a borda
                  // Largura fixa no texto (não `max-content`) para os números
                  // ficarem na mesma coluna em todos os cards — eles são comparados
                  // entre si, e é para isso que existe o `tabular-nums`
                  "grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 p-3.5 text-left transition-colors sm:grid-cols-[auto_minmax(0,--spacing(88))_auto_1fr_auto] sm:gap-3.5",
                  theme.hover
               )}
            >
               <div
                  className={clsx(
                     "flex h-9 w-9 shrink-0 items-center justify-center rounded-md",
                     theme.bg
                  )}
               >
                  <FaShieldHalved className={clsx("h-4 w-4", theme.text)} />
               </div>

               <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2">
                     <span
                        className={clsx(
                           "inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold",
                           theme.bg,
                           theme.text
                        )}
                     >
                        {label}
                     </span>
                     {/* No mobile a barra some, mas o número não: é o dado que
                         diz o alcance do perfil */}
                     <span className="text-xs font-semibold text-gray-700 tabular-nums sm:hidden">
                        {grantedCount}
                        <span className="font-normal text-gray-600">
                           /{totalPermissions}
                        </span>
                     </span>
                  </div>
                  <p
                     className="ml-1 truncate text-xs text-gray-600"
                     title={role.description}
                  >
                     {role.description}
                  </p>
               </div>

               <div className="hidden w-35 shrink-0 space-y-1.5 sm:block">
                  <div className="flex items-baseline justify-between text-xs">
                     <span className="font-semibold text-gray-700 tabular-nums">
                        {grantedCount}
                        <span className="font-normal text-gray-600">
                           /{totalPermissions}
                        </span>
                     </span>
                     <span className="text-gray-600">
                        {grantedCount === 1 ? "permissão" : "permissões"}
                     </span>
                  </div>
                  {/* Barra neutra: num painel de segurança, perfil mais amplo
                      não é "mais completo" — verde elogiaria privilégio */}
                  <div className="h-1.5 overflow-hidden rounded-full bg-slate-200">
                     <div
                        className="h-full rounded-full bg-slate-500 transition-all duration-500"
                        style={{ width: `${coverage}%` }}
                     />
                  </div>
               </div>

               <span aria-hidden className="hidden sm:block" />

               <FaChevronDown
                  className={clsx(
                     "h-4 w-4 shrink-0 text-gray-500 transition-transform duration-200",
                     isExpanded && "rotate-180"
                  )}
               />
            </button>
         </h2>

         <div
            id={panelId}
            // Colapsado, o painel tem altura 0 mas seus botões continuariam
            // focáveis: `inert` tira do Tab e do leitor de tela
            inert={!isExpanded}
            className={clsx(
               "grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none",
               isExpanded ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
            )}
         >
            <div className="overflow-hidden">
               <div className="space-y-3 border-t border-slate-200 bg-gray-50 p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                     <h3 className="text-xs font-semibold tracking-wide text-gray-600 uppercase">
                        Permissões concedidas
                     </h3>
                     <div className="flex gap-2">
                        <Button size="xs" color="light" onClick={onEdit}>
                           <FaPen className="mr-2 h-3 w-3" />
                           Editar
                        </Button>
                        <Button size="xs" color="light" onClick={onDelete}>
                           <FaTrash className="mr-2 h-3 w-3 text-red-600" />
                           Excluir
                        </Button>
                     </div>
                  </div>

                  {role.permissions.length === 0 ? (
                     <p className="text-xs text-gray-500">
                        Nenhuma permissão atribuída a este perfil
                     </p>
                  ) : (
                     <div className="space-y-2.5">
                        {Object.entries(groupedPermissions).map(
                           ([resource, permissions]) => (
                              <div
                                 key={resource}
                                 className="flex flex-col gap-1.5 sm:flex-row sm:items-baseline sm:gap-3"
                              >
                                 <span className="shrink-0 text-xs font-semibold tracking-wide text-gray-500 uppercase sm:w-36">
                                    {resource}
                                 </span>
                                 <div className="flex flex-wrap gap-2">
                                    {permissions.map((permission) => (
                                       <PermissionChip
                                          key={permission.id}
                                          permission={permission}
                                       />
                                    ))}
                                 </div>
                              </div>
                           )
                        )}
                     </div>
                  )}
               </div>
            </div>
         </div>
      </div>
   );
}
