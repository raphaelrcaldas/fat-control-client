"use client";

import { useState } from "react";
import { Button } from "flowbite-react";
import { FaPlus, FaShieldHalved } from "react-icons/fa6";
import { usePermissions } from "@/hooks/queries/useSecurity";
import { useRoles } from "@/hooks/queries/useRoles";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { SectionHeader } from "@/components/ui/SectionHeader";
import type { RoleDetail } from "services/routes/security/roles";
import { RoleCard } from "./RoleCard";
import { RoleDeleteModal } from "./RoleDeleteModal";
import { RoleFormModal } from "./RoleFormModal";
import { RolesListSkeleton } from "./RolesListSkeleton";

export default function RolesTab() {
   const [expandedRoleId, setExpandedRoleId] = useState<number | null>(null);
   // `role: null` = perfil novo
   const [editing, setEditing] = useState<{ role: RoleDetail | null } | null>(
      null
   );
   const [deleting, setDeleting] = useState<RoleDetail | null>(null);

   const {
      data: roles,
      isLoading: loadingRoles,
      isError: rolesError,
      isFetching: fetchingRoles,
      refetch: refetchRoles,
   } = useRoles();
   const {
      data: allPermissions,
      isLoading: loadingPermissions,
      isError: permissionsError,
      isFetching: fetchingPermissions,
      refetch: refetchPermissions,
   } = usePermissions();

   const totalPermissions = allPermissions?.length ?? 0;
   const ready = !!roles && !!allPermissions;
   const isLoading = loadingRoles || loadingPermissions;
   const hasError = rolesError || permissionsError;
   const isFetching = fetchingRoles || fetchingPermissions;
   const retry = () => {
      // Só refaz o que falhou: a query que já deu certo não precisa voltar
      if (rolesError) refetchRoles();
      if (permissionsError) refetchPermissions();
   };

   const renderList = () => {
      if (isLoading) return <RolesListSkeleton />;

      // Os cards dependem das duas listas (o total de permissões alimenta a barra
      // de cada perfil): sem uma delas, a falha é dita como falha — nunca como
      // "Nenhum perfil encontrado".
      if (hasError && !ready) {
         return (
            <ErrorState
               title="Não foi possível carregar os perfis"
               onRetry={retry}
               retrying={isFetching}
            />
         );
      }

      if (!roles || roles.length === 0) {
         return (
            <EmptyState
               icon={FaShieldHalved}
               title="Nenhum perfil encontrado"
            />
         );
      }

      return (
         <div className="space-y-3">
            {/* Refetch que falhou com dado em tela: mantém os cards e avisa */}
            {hasError && (
               <StaleNotice
                  message="Não foi possível atualizar os perfis"
                  onRetry={retry}
                  retrying={isFetching}
               />
            )}
            {roles.map((role) => (
               <RoleCard
                  key={role.id}
                  role={role}
                  totalPermissions={totalPermissions}
                  isExpanded={expandedRoleId === role.id}
                  onToggle={() =>
                     setExpandedRoleId(
                        expandedRoleId === role.id ? null : role.id
                     )
                  }
                  onEdit={() => setEditing({ role })}
                  onDelete={() => setDeleting(role)}
               />
            ))}
         </div>
      );
   };

   return (
      <div className="space-y-3">
         <SectionHeader
            title="Perfis"
            count={ready ? roles.length : undefined}
            countLabel={roles?.length === 1 ? "perfil" : "perfis"}
         >
            {/* Casca imediata: o botão já monta e espera as duas listas */}
            <Button
               className="text-xs"
               size="sm"
               color="dark"
               disabled={!ready}
               onClick={() => setEditing({ role: null })}
            >
               <FaPlus className="mr-2 h-4 w-4" />
               Novo perfil
            </Button>
         </SectionHeader>

         {renderList()}

         {editing && ready && (
            <RoleFormModal
               role={editing.role}
               roles={roles}
               permissions={allPermissions}
               onClose={() => setEditing(null)}
            />
         )}

         {deleting && (
            <RoleDeleteModal
               role={deleting}
               onClose={() => setDeleting(null)}
            />
         )}
      </div>
   );
}
