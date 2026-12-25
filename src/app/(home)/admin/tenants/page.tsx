"use client";

import { useMemo, useState } from "react";
import { Badge } from "flowbite-react";
import { FaPlus, FaSitemap } from "react-icons/fa6";
import PermDenied from "@/app/components/permDenied";
import { useIsSystemAdmin } from "@/app/(home)/hooks/useSystemAdmin";
import { useToast } from "@/app/context/toast";
import {
   useTenants,
   useCreateTenant,
   useUpdateTenant,
   useDeleteTenant,
   useOrganizacoes,
} from "@/hooks/queries";
import type { Tenant } from "services/routes/tenants";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHeader } from "@/components/header/PageHeader";
import { HeaderAction } from "@/components/header/HeaderAction";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { TenantsTable, TenantsTableSkeleton } from "./components/TenantsTable";
import { TenantRegisterModal } from "./components/TenantRegisterModal";
import { TenantConfigModal } from "./components/TenantConfigModal";
import { formatTenantSaveError } from "./tenantErrors";

export default function TenantsPage() {
   const { push } = useToast();
   const isSystemAdmin = useIsSystemAdmin();

   const {
      data: tenantsData,
      isLoading,
      isFetching,
      error,
      refetch,
   } = useTenants();
   // Query secundária (só alimenta o select de "Registrar"): a falha dela é
   // dita dentro do modal, não vira "todas as organizações já são tenants"
   const {
      data: organizacoesData,
      isLoading: orgsLoading,
      isFetching: orgsFetching,
      isError: orgsError,
      refetch: refetchOrgs,
   } = useOrganizacoes();
   const organizacoes = organizacoesData ?? [];
   const tenants = useMemo(() => tenantsData ?? [], [tenantsData]);
   const createMutation = useCreateTenant();
   const updateMutation = useUpdateTenant();
   const deleteMutation = useDeleteTenant();

   const [showRegisterModal, setShowRegisterModal] = useState(false);
   const [showDeleteModal, setShowDeleteModal] = useState(false);
   const [deletingTenant, setDeletingTenant] = useState<Tenant | null>(null);
   // Guarda só o id: o tenant exibido é derivado da lista, para o modal
   // refletir o dado fresco após atualizar tema/brasão.
   const [configId, setConfigId] = useState<string | null>(null);
   const configTenant =
      tenants.find((t) => t.organizacao_id === configId) ?? null;

   // Organizações do diretório que ainda não são tenants
   const availableOrgs = useMemo(() => {
      const tenantIds = new Set(tenants.map((t) => t.organizacao_id));
      return organizacoes.filter((o) => !tenantIds.has(o.sigla));
   }, [organizacoes, tenants]);

   const handleRegister = async (organizacaoId: string) => {
      try {
         const result = await createMutation.mutateAsync({
            organizacao_id: organizacaoId,
         });
         push({
            type: "success",
            message: result.message || "Tenant registrado com sucesso!",
         });
         setShowRegisterModal(false);
      } catch (err) {
         push({
            type: "error",
            message: formatTenantSaveError(err, "Erro ao registrar tenant"),
         });
      }
   };

   const handleToggleActive = async (tenant: Tenant) => {
      try {
         const result = await updateMutation.mutateAsync({
            organizacaoId: tenant.organizacao_id,
            data: { active: !tenant.active },
         });
         push({
            type: "success",
            message: result.message || "Tenant atualizado!",
         });
      } catch (err) {
         push({
            type: "error",
            message: formatTenantSaveError(err, "Erro ao atualizar tenant"),
         });
      }
   };

   const handleDelete = async () => {
      if (!deletingTenant) return;
      try {
         const result = await deleteMutation.mutateAsync(
            deletingTenant.organizacao_id
         );
         push({
            type: "success",
            message: result.message || "Tenant removido com sucesso!",
         });
         setShowDeleteModal(false);
         setDeletingTenant(null);
      } catch (err) {
         push({
            type: "error",
            message: formatTenantSaveError(err, "Erro ao remover tenant"),
         });
      }
   };

   // A leitura é aberta na API; gravar exige admin de sistema
   if (!isSystemAdmin) return <PermDenied />;

   const header = (
      <PageHeader
         tone="system"
         icon={FaSitemap}
         section="Administração"
         title="Tenants"
      >
         {!isLoading && tenantsData && (
            <Badge color="gray" size="sm" className="hidden sm:block">
               {tenants.length} {tenants.length === 1 ? "tenant" : "tenants"}
            </Badge>
         )}
         <HeaderAction
            icon={FaPlus}
            label="Registrar Tenant"
            variant="outline"
            onClick={() => setShowRegisterModal(true)}
         />
      </PageHeader>
   );

   if (isLoading) {
      return (
         <div className="space-y-2">
            {header}
            <TenantsTableSkeleton rows={6} />
         </div>
      );
   }

   // Erro sem dado em tela; com a lista em cache o erro vira aviso, abaixo
   if (error && !tenantsData) {
      return (
         <div className="space-y-2">
            {header}
            <ErrorState
               title="Não foi possível carregar os tenants"
               onRetry={refetch}
               retrying={isFetching}
            />
         </div>
      );
   }

   return (
      <div className="space-y-2">
         {header}

         {/* Refetch que falhou com a lista em tela: mantém e avisa */}
         {error && <StaleNotice onRetry={refetch} retrying={isFetching} />}

         {tenants.length === 0 ? (
            <EmptyState
               icon={FaSitemap}
               title="Nenhum tenant registrado"
               description="Registre uma organização do diretório como cliente da plataforma."
            />
         ) : (
            <TenantsTable
               tenants={tenants}
               isUpdating={updateMutation.isPending}
               onToggleActive={handleToggleActive}
               onConfig={(tenant) => setConfigId(tenant.organizacao_id)}
               onDelete={(tenant) => {
                  setDeletingTenant(tenant);
                  setShowDeleteModal(true);
               }}
            />
         )}

         <TenantRegisterModal
            show={showRegisterModal}
            availableOrgs={availableOrgs}
            orgsLoading={orgsLoading}
            orgsError={orgsError && !organizacoesData}
            orgsFetching={orgsFetching}
            onRetryOrgs={() => refetchOrgs()}
            isSaving={createMutation.isPending}
            onClose={() => setShowRegisterModal(false)}
            onSubmit={handleRegister}
         />

         <TenantConfigModal
            show={configTenant !== null}
            tenant={configTenant}
            onClose={() => setConfigId(null)}
         />

         <ConfirmModal
            show={showDeleteModal}
            title="Descadastrar tenant?"
            description={
               deletingTenant
                  ? `O tenant "${deletingTenant.organizacao.sigla}" deixará de ser cliente da plataforma. A organização permanece no diretório.`
                  : undefined
            }
            isLoading={deleteMutation.isPending}
            onClose={() => {
               setShowDeleteModal(false);
               setDeletingTenant(null);
            }}
            onConfirm={handleDelete}
            confirmButtonText="Sim, descadastrar"
         />
      </div>
   );
}
