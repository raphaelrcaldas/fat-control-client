"use client";

import { Checkbox } from "flowbite-react";
import { Skeleton } from "@/components/ui/Skeleton";
import type { Role } from "services/routes/security/roles";
import { isAdminRole, roleLabel } from "../helpers/access";

export function RoleChecklist({
   options,
   checkedIds,
   isSystemScope,
   disabled,
   onToggle,
}: {
   options: Role[];
   checkedIds: number[];
   /** Contexto Sistema: só `admin` pode ser marcado */
   isSystemScope: boolean;
   disabled: boolean;
   onToggle: (roleId: number) => void;
}) {
   return (
      <fieldset>
         <legend className="mb-1 text-sm font-semibold text-slate-700">
            Perfis
         </legend>
         {isSystemScope && (
            <p className="pb-1 text-xs text-slate-500">
               No contexto Sistema, só Administrador.
            </p>
         )}
         <ul className="divide-y divide-slate-100">
            {options.map((role) => {
               const checked = checkedIds.includes(role.id);
               const id = `acesso-perfil-${role.id}`;
               return (
                  <li key={role.id} className="flex items-start gap-2 py-1.5">
                     <Checkbox
                        id={id}
                        color="primary"
                        className="mt-0.5 shrink-0"
                        checked={checked}
                        disabled={
                           disabled ||
                           // Desmarcar o que já está fora da regra é permitido
                           (isSystemScope && !isAdminRole(role) && !checked)
                        }
                        onChange={() => onToggle(role.id)}
                        aria-describedby={`${id}-desc`}
                     />
                     <div className="min-w-0 flex-1">
                        <label
                           htmlFor={id}
                           className="block min-h-[24px] truncate text-sm font-medium text-slate-800"
                           title={roleLabel(role.name)}
                        >
                           {roleLabel(role.name)}
                        </label>
                        <p
                           id={`${id}-desc`}
                           className="truncate text-xs text-slate-500"
                           title={role.description}
                        >
                           {role.description}
                        </p>
                     </div>
                  </li>
               );
            })}
         </ul>
      </fieldset>
   );
}

/** Mesma altura da lista real: trocar militar ou organização não move o modal. */
export function RoleChecklistSkeleton({
   rows,
   isSystemScope,
}: {
   rows: number;
   isSystemScope: boolean;
}) {
   return (
      <div role="status">
         <span className="sr-only">Carregando perfis atuais…</span>
         <p aria-hidden className="mb-1 text-sm font-semibold text-slate-700">
            Perfis
         </p>
         {isSystemScope && (
            <p aria-hidden className="pb-1 text-xs text-slate-500">
               No contexto Sistema, só Administrador.
            </p>
         )}
         <ul aria-hidden className="divide-y divide-slate-100">
            {Array.from({ length: rows }).map((_, i) => (
               <li key={i} className="flex items-start gap-2 py-1.5">
                  <Skeleton className="mt-0.5 size-[20px] shrink-0" />
                  <div className="flex h-[38px] flex-col gap-2">
                     <Skeleton className="h-4 w-32" />
                     <Skeleton className="h-3 w-24" />
                  </div>
               </li>
            ))}
         </ul>
      </div>
   );
}
