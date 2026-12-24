"use client";

import { useMemo, useState } from "react";
import { useUsersRoles, useRoles } from "@/hooks/queries/useRoles";
import { useTenants } from "@/hooks/queries/useTenants";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { AcessosHeader } from "./components/AcessosHeader";
import { AcessosSkeleton } from "./components/AcessosSkeleton";
import { UsersTab } from "./components/UsersTab";
import { UserAccessModal } from "./components/UserAccessModal";
import { groupAccess } from "./helpers/access";
import type { AccessRow } from "./helpers/types";
import { useUserRoleFilter } from "./hooks/useUserRoleFilter";

export default function AcessosPage() {
   const {
      data: userRoles,
      isPending,
      isFetching,
      isError,
      refetch,
   } = useUsersRoles();
   // Queries secundárias: alimentam os selects dos modais (perfis, orgs) e o
   // rótulo do escopo. Falha delas não derruba a lista, mas é dita — senão o
   // modal abriria vazio, como se não houvesse perfil nenhum.
   const {
      data: rolesData,
      isError: rolesError,
      isFetching: rolesFetching,
      refetch: refetchRoles,
   } = useRoles();
   const {
      data: tenantsData,
      isError: tenantsError,
      isFetching: tenantsFetching,
      refetch: refetchTenants,
   } = useTenants();
   const roles = rolesData ?? [];
   const tenants = tenantsData ?? [];

   /** `row: null` é o fluxo de adicionar */
   const [editing, setEditing] = useState<{ row: AccessRow | null } | null>(
      null
   );

   const rows = useMemo(() => groupAccess(userRoles ?? []), [userRoles]);

   // Filtro aqui (e não no UsersTab): o masthead mostra "3 de 12 usuários"
   const {
      filterName,
      setFilterName,
      roleFilter,
      setRoleFilter,
      roleOptions,
      clearFilters,
      filteredRows,
   } = useUserRoleFilter(rows);

   const catalogoErro =
      (rolesError && !rolesData) || (tenantsError && !tenantsData);

   return (
      <div className="space-y-2">
         <AcessosHeader
            count={userRoles ? filteredRows.length : undefined}
            total={userRoles ? rows.length : undefined}
            onAdd={() => setEditing({ row: null })}
            addDisabled={!rolesData || !tenantsData}
         />

         {catalogoErro && (
            <StaleNotice
               message="Não foi possível carregar perfis e organizações — adicionar e editar acessos ficam indisponíveis"
               onRetry={() => {
                  if (rolesError) refetchRoles();
                  if (tenantsError) refetchTenants();
               }}
               retrying={rolesFetching || tenantsFetching}
            />
         )}

         {isPending ? (
            <AcessosSkeleton />
         ) : !userRoles ? (
            // Falha sem lista em tela: o skeleton ficaria preso para sempre
            <ErrorState
               title="Não foi possível carregar os acessos"
               onRetry={refetch}
               retrying={isFetching}
            />
         ) : (
            <>
               {/* Refetch que falhou com a lista em tela: mantém e avisa */}
               {isError && (
                  <StaleNotice onRetry={refetch} retrying={isFetching} />
               )}
               <UsersTab
                  tenants={tenants}
                  isFetching={isFetching}
                  filterName={filterName}
                  setFilterName={setFilterName}
                  roleFilter={roleFilter}
                  setRoleFilter={setRoleFilter}
                  roleOptions={roleOptions}
                  onClearFilters={clearFilters}
                  rows={filteredRows}
                  editDisabled={!rolesData}
                  onRefresh={() => refetch()}
                  onEdit={(row) => setEditing({ row })}
               />
            </>
         )}

         {editing && (
            <UserAccessModal
               row={editing.row}
               roles={roles}
               tenants={tenants}
               onClose={() => setEditing(null)}
            />
         )}
      </div>
   );
}
