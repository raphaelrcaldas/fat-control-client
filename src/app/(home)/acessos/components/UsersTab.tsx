import { memo, useState } from "react";
import clsx from "clsx";
import { FaArrowRightToBracket } from "react-icons/fa6";
import type { Tenant } from "services/routes/tenants";
import { useToast } from "@/app/context/toast";
import { useAuth } from "@/app/context/auth";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { useSetUserRoles } from "@/hooks/queries/useRoles";
import { UsersTable } from "./UsersTable";
import { RemoveAccessDescription } from "./RemoveAccessDescription";
import { useDevLogin } from "../hooks/useDevLogin";
import type { RoleFilterOption } from "../helpers/access";
import { orgLabel } from "../helpers/tenantLabel";
import type { AccessRow } from "../helpers/types";

interface UsersTabProps {
   tenants: Tenant[];
   isFetching: boolean;
   /** Filtro de busca (estado no pai: o masthead mostra a contagem filtrada) */
   filterName: string;
   setFilterName: (value: string) => void;
   /** Filtro por perfil (id) e as opções presentes na lista, com contagem */
   roleFilter: number | null;
   setRoleFilter: (value: number | null) => void;
   roleOptions: RoleFilterOption[];
   onClearFilters: () => void;
   rows: AccessRow[];
   /** Perfis indisponíveis (carregando ou falhou): trava a edição */
   editDisabled?: boolean;
   onRefresh: () => void;
   onEdit: (row: AccessRow) => void;
}

export const UsersTab = memo(function UsersTab({
   tenants,
   isFetching,
   filterName,
   setFilterName,
   roleFilter,
   setRoleFilter,
   roleOptions,
   onClearFilters,
   rows,
   editDisabled = false,
   onRefresh,
   onEdit,
}: UsersTabProps) {
   const { push } = useToast();
   const { userId: currentUserId } = useAuth();

   const removeMutation = useSetUserRoles();
   const [removing, setRemoving] = useState<AccessRow | null>(null);

   // "Logar como" é utilitário de dev (o endpoint só responde fora de prod);
   // esconde o botão e o modal em produção.
   const isDev = process.env.NODE_ENV !== "production";
   const devLogin = useDevLogin();

   async function removeAccess() {
      if (!removing) return;
      try {
         const result = await removeMutation.mutateAsync({
            userId: removing.user.id,
            organizacao_id: removing.organizacaoId,
            role_ids: [],
            role_ids_atuais: removing.roles.map((r) => r.id),
         });
         if (result.ok) {
            push({
               type: "success",
               message: result.message ?? "Acesso removido",
            });
            setRemoving(null);
         } else if (result.status === 409) {
            push({
               type: "error",
               message:
                  "Os perfis mudaram. Confira a lista atualizada e tente de novo.",
            });
            setRemoving(null);
         } else {
            push({
               type: "error",
               message: result.message || "Erro ao remover o acesso",
            });
         }
      } catch (error) {
         console.error("setUserRoles failed", error);
         push({ type: "error", message: "Erro ao remover o acesso" });
      }
   }

   return (
      <>
         <ConfirmModal
            show={removing !== null}
            title="Remover todo o acesso?"
            description={
               removing && (
                  <RemoveAccessDescription
                     userName={`${removing.user.p_g} ${removing.user.nome_guerra}`}
                     orgName={orgLabel(removing.organizacaoId, tenants)}
                     roles={removing.roles}
                  />
               )
            }
            isLoading={removeMutation.isPending}
            onClose={() => setRemoving(null)}
            onConfirm={removeAccess}
            confirmButtonText="Sim, remover"
         />

         {isDev && (
            <ConfirmModal
               show={devLogin.showModal}
               title="Login como usuário?"
               description="Você será redirecionado e terá as mesmas permissões deste usuário."
               isLoading={devLogin.isLoggingIn}
               onClose={() => devLogin.setShowModal(false)}
               onConfirm={devLogin.confirmLogin}
               icon={FaArrowRightToBracket}
               iconColor="text-blue-500"
               confirmButtonColor="blue"
               confirmButtonText="Fazer Login"
            />
         )}

         <div
            className={clsx("transition-opacity", isFetching && "opacity-50")}
         >
            <UsersTable
               rows={rows}
               filterName={filterName}
               roleFilter={roleFilter}
               roleOptions={roleOptions}
               currentUserId={currentUserId}
               isUpdating={isFetching}
               editDisabled={editDisabled}
               tenants={tenants}
               showDevLogin={isDev}
               onFilterChange={setFilterName}
               onRoleFilterChange={setRoleFilter}
               onClearFilters={onClearFilters}
               onRefresh={onRefresh}
               onEdit={onEdit}
               onDevLogin={devLogin.requestLogin}
               onRemove={setRemoving}
            />
         </div>
      </>
   );
});
