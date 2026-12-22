"use client";

import { useState } from "react";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useToast } from "@/app/context/toast";
import { getRoleTheme } from "@/constants/admin/roles";
import { useDeleteRole } from "@/hooks/queries/useRoles";
import type { RoleDetail } from "services/routes/security/roles";

interface RoleDeleteModalProps {
   role: RoleDetail;
   onClose: () => void;
}

export function RoleDeleteModal({ role, onClose }: RoleDeleteModalProps) {
   const [error, setError] = useState<{ message: string; inUse: boolean }>();
   const { push } = useToast();
   const deleteRole = useDeleteRole();

   const confirm = async () => {
      setError(undefined);
      try {
         const result = await deleteRole.mutateAsync(role.id);
         if (!result.ok) {
            setError({
               message: result.message || "Erro ao excluir o perfil",
               inUse: result.status === 409,
            });
            return;
         }
         push({
            type: "success",
            message: result.message || "Perfil excluído",
         });
         onClose();
      } catch (err) {
         console.error("deleteRole failed", err);
         setError({ message: "Ocorreu um erro inesperado", inUse: false });
      }
   };

   return (
      <ConfirmModal
         show
         title="Excluir perfil?"
         confirmButtonText="Excluir"
         isLoading={deleteRole.isPending}
         // Em uso: repetir não muda nada
         confirmDisabled={error?.inUse}
         onClose={onClose}
         onConfirm={confirm}
         description={
            <div className="space-y-3">
               <p>
                  O perfil <strong>{getRoleTheme(role.name).label}</strong> será
                  excluído. Não é possível desfazer.
               </p>
               {error && (
                  <p role="alert" className="text-red-700">
                     {error.message}
                  </p>
               )}
            </div>
         }
      />
   );
}
