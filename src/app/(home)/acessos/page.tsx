"use client";

import { useMemo, useState } from "react";
import { Button } from "flowbite-react";
import { useUsersRoles, useRoles } from "@/hooks/queries/useRoles";
import { useTenants } from "@/hooks/queries/useTenants";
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
            <p
               role="status"
               className="flex items-center gap-2 rounded border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500"
            >
               <span className="min-w-0 flex-1 truncate">
                  Não foi possível carregar perfis e organizações — adicionar e
                  editar acessos ficam indisponíveis
               </span>
               <button
                  type="button"
                  onClick={() => {
                     if (rolesError) refetchRoles();
                     if (tenantsError) refetchTenants();
                  }}
                  disabled={rolesFetching || tenantsFetching}
                  className="min-h-[24px] shrink-0 font-semibold text-slate-900 underline underline-offset-2 disabled:opacity-50"
               >
                  Tentar novamente
               </button>
            </p>
         )}

         {isPending ? (
            <AcessosSkeleton />
         ) : !userRoles ? (
            // Falha sem lista em tela: o skeleton ficaria preso para sempre
            <div
               role="alert"
               className="space-y-3 rounded border border-red-300 bg-red-50 p-3.5"
            >
               <p className="text-xs text-red-800">
                  Erro ao carregar os acessos. Por favor, tente novamente.
               </p>
               <Button
                  color="light"
                  size="xs"
                  onClick={() => refetch()}
                  disabled={isFetching}
               >
                  Tentar novamente
               </Button>
            </div>
         ) : (
            <>
               {/* Refetch que falhou com a lista em tela: mantém e avisa */}
               {isError && (
                  <p
                     role="status"
                     className="flex items-center gap-2 rounded border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500"
                  >
                     <span className="min-w-0 flex-1 truncate">
                        Não foi possível atualizar a lista
                     </span>
                     <button
                        type="button"
                        onClick={() => refetch()}
                        disabled={isFetching}
                        className="min-h-[24px] shrink-0 font-semibold text-slate-900 underline underline-offset-2 disabled:opacity-50"
                     >
                        Tentar novamente
                     </button>
                  </p>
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
