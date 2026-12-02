"use client";

import clsx from "clsx";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { getActionChipTheme } from "@/constants/admin/roles";
import type { PermissionDetail } from "services/routes/security/roles";

interface RemovePermissionModalProps {
   show: boolean;
   roleLabel: string;
   permission: PermissionDetail;
   isPending: boolean;
   onClose: () => void;
   onConfirm: () => void;
}

export function RemovePermissionModal({
   show,
   roleLabel,
   permission,
   isPending,
   onClose,
   onConfirm,
}: RemovePermissionModalProps) {
   const chip = getActionChipTheme(permission.action);

   return (
      <ConfirmModal
         show={show}
         title="Remover permissão"
         confirmButtonText="Remover"
         isLoading={isPending}
         onClose={onClose}
         onConfirm={onConfirm}
         description={
            <div className="space-y-4">
               <p>
                  O perfil deixará de ter acesso a esta ação. É possível
                  concedê-la novamente depois.
               </p>
               <div className="space-y-2 rounded border border-slate-200 bg-slate-50 p-3 text-left">
                  <dl className="space-y-1.5">
                     <div className="flex items-center gap-2">
                        <dt>Perfil:</dt>
                        <dd className="font-semibold text-gray-800">
                           {roleLabel}
                        </dd>
                     </div>
                     <div className="flex flex-wrap items-center gap-2">
                        <dt>Permissão:</dt>
                        <dd className="flex items-center gap-1.5">
                           <span className="font-mono font-semibold text-gray-800">
                              {permission.resource}
                           </span>
                           <span className="text-gray-400">.</span>
                           <span
                              className={clsx(
                                 "inline-flex items-center rounded-full border px-2 py-0.5 font-mono text-xs font-medium",
                                 chip.bg,
                                 chip.text,
                                 chip.border
                              )}
                           >
                              {permission.action}
                           </span>
                        </dd>
                     </div>
                  </dl>
                  {permission.description && (
                     <p className="text-gray-500">{permission.description}</p>
                  )}
               </div>
            </div>
         }
      />
   );
}
