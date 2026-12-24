"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { useState } from "react";
import { Checkbox, TextInput } from "flowbite-react";
import { FaMagnifyingGlass } from "react-icons/fa6";
import { groupPermissionsByResource } from "@/constants/admin/roles";
import type { PermissionDetail } from "services/routes/security/roles";

interface PermissionPickerProps {
   permissions: PermissionDetail[];
   selectedIds: number[];
   disabled: boolean;
   onChange: (ids: number[]) => void;
}

export function PermissionPicker({
   permissions,
   selectedIds,
   disabled,
   onChange,
}: PermissionPickerProps) {
   const [search, setSearch] = useState("");
   const selected = new Set(selectedIds);
   const term = search.trim().toLowerCase();
   const visible = term
      ? permissions.filter((p) =>
           [p.resource, p.action, p.description].some((value) =>
              (value ?? "").toLowerCase().includes(term)
           )
        )
      : permissions;
   const groups = Object.entries(groupPermissionsByResource(visible));

   // Parte sempre do que está marcado: o que a busca esconde não se perde
   const mark = (ids: number[], checked: boolean) => {
      const next = new Set(selected);
      ids.forEach((id) => (checked ? next.add(id) : next.delete(id)));
      onChange([...next].sort((a, b) => a - b));
   };

   return (
      <fieldset disabled={disabled} className="min-w-0 space-y-2">
         <legend className="mb-1 text-xs font-semibold text-slate-700">
            Permissões
         </legend>
         <TextInput
            sizing="sm"
            theme={CAMPO_COMPACTO}
            type="search"
            icon={FaMagnifyingGlass}
            aria-label="Buscar permissão"
            placeholder="Recurso, ação ou descrição"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            // Enter na busca não pode salvar o perfil
            onKeyDown={(e) => {
               if (e.key === "Enter") e.preventDefault();
            }}
         />

         {groups.length === 0 && (
            <p className="text-xs text-slate-500">
               Nenhuma permissão encontrada
            </p>
         )}

         {groups.map(([resource, items]) => {
            const ids = items.map((p) => p.id);
            const marked = ids.filter((id) => selected.has(id)).length;
            const groupId = `perfil-recurso-${resource}`;
            return (
               <div key={resource} role="group" aria-label={resource}>
                  <div className="flex items-center gap-2 border-b border-slate-200 py-1">
                     <Checkbox
                        id={groupId}
                        color="primary"
                        className="shrink-0"
                        aria-label={`Marcar todos de ${resource}`}
                        ref={(el) => {
                           if (el) {
                              el.indeterminate =
                                 marked > 0 && marked < ids.length;
                           }
                        }}
                        checked={marked === ids.length}
                        onChange={(e) => mark(ids, e.target.checked)}
                     />
                     <label
                        htmlFor={groupId}
                        className="flex min-h-[24px] min-w-0 flex-1 items-center text-xs font-semibold tracking-wide text-slate-700 uppercase"
                     >
                        {resource}
                     </label>
                  </div>
                  <ul className="pl-6">
                     {items.map((permission) => {
                        const id = `perfil-permissao-${permission.id}`;
                        return (
                           <li
                              key={permission.id}
                              className="flex items-center gap-2 py-0.5"
                           >
                              <Checkbox
                                 id={id}
                                 color="primary"
                                 className="shrink-0"
                                 aria-label={`${resource}.${permission.action}`}
                                 aria-describedby={`${id}-desc`}
                                 checked={selected.has(permission.id)}
                                 onChange={(e) =>
                                    mark([permission.id], e.target.checked)
                                 }
                              />
                              <label
                                 htmlFor={id}
                                 className="flex min-h-[24px] min-w-0 flex-1 items-center gap-2 text-xs"
                                 title={permission.description}
                              >
                                 <span className="shrink-0 font-medium text-slate-800">
                                    {permission.action}
                                 </span>
                                 <span
                                    id={`${id}-desc`}
                                    className="truncate text-xs text-slate-500"
                                 >
                                    {permission.description}
                                 </span>
                              </label>
                           </li>
                        );
                     })}
                  </ul>
               </div>
            );
         })}
      </fieldset>
   );
}
