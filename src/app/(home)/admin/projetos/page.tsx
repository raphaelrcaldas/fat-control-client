"use client";

import { useMemo, useState } from "react";
import { ApiError } from "services/Api";
import { Button } from "flowbite-react";
import { FaPlane } from "react-icons/fa6";
import { useToast } from "@/app/context/toast";
import {
   useProjetos,
   useCreateProjeto,
   useUpdateProjeto,
   useDeleteProjeto,
   useAssociarProjeto,
   useDesassociarProjeto,
   useTenants,
} from "@/hooks/queries";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import type { ProjetoAdminOut, ProjetoCreate } from "services/routes/projetos";
import { ProjetosHeader } from "./components/ProjetosHeader";
import {
   ProjetosTable,
   ProjetosTableSkeleton,
} from "./components/ProjetosTable";
import { ProjetoFormModal } from "./components/ProjetoFormModal";
import { ProjetoTenantsModal } from "./components/ProjetoTenantsModal";
import { tenantSigla } from "./components/TenantChip";
import { formatProjetoSaveError } from "./projetoErrors";

/**
 * Catálogo global de projetos de aeronave (control-plane de sistema) e as
 * organizações que operam cada um (`tenant_projetos`). Cada org só enxerga e
 * cadastra a frota dos projetos associados a ela.
 */
export default function AdminProjetosPage() {
   const { push } = useToast();

   const {
      data: projetosData,
      isLoading,
      isFetching,
      error,
      refetch,
   } = useProjetos();
   const projetos = useMemo(() => projetosData ?? [], [projetosData]);

   // Query secundária: nome/tema das orgs nos chips e opções do select de
   // associar. Sem ela os chips caem no id em caixa alta, e a falha é dita
   // dentro do modal de organizações. Refetch que falha mantém o `data` e liga
   // `isError`: só é bloqueante sem nada em cache.
   const {
      data: tenantsData,
      isLoading: tenantsLoading,
      isFetching: tenantsFetching,
      isError: tenantsRefetchError,
      refetch: refetchTenants,
   } = useTenants();
   const tenantsError = tenantsRefetchError && !tenantsData;
   const tenants = useMemo(() => tenantsData ?? [], [tenantsData]);
   const tenantsById = useMemo(
      () => new Map(tenants.map((t) => [t.organizacao_id, t])),
      [tenants]
   );

   const createMutation = useCreateProjeto();
   const updateMutation = useUpdateProjeto();
   const deleteMutation = useDeleteProjeto();
   const associarMutation = useAssociarProjeto();
   const desassociarMutation = useDesassociarProjeto();

   const [showForm, setShowForm] = useState(false);
   const [editando, setEditando] = useState<ProjetoAdminOut | null>(null);
   const [excluindo, setExcluindo] = useState<ProjetoAdminOut | null>(null);
   // Guarda só o id: o projeto do modal é derivado da lista, para refletir as
   // associações novas depois de cada invalidação.
   const [tenantsDeId, setTenantsDeId] = useState<string | null>(null);
   const tenantsDe = projetos.find((p) => p.id_projeto === tenantsDeId) ?? null;

   const isBusy =
      createMutation.isPending ||
      updateMutation.isPending ||
      deleteMutation.isPending ||
      associarMutation.isPending ||
      desassociarMutation.isPending;

   function sigla(id: string) {
      return tenantSigla(id, tenantsById.get(id));
   }

   async function handleSubmit(data: ProjetoCreate) {
      try {
         if (editando) {
            await updateMutation.mutateAsync({
               idProjeto: editando.id_projeto,
               data: { modelo: data.modelo },
            });
            push({ type: "success", message: "Projeto atualizado" });
         } else {
            await createMutation.mutateAsync(data);
            push({ type: "success", message: "Projeto cadastrado" });
         }
         setShowForm(false);
         setEditando(null);
      } catch (err) {
         push({
            type: "error",
            message: formatProjetoSaveError(err, "Erro ao salvar o projeto"),
         });
      }
   }

   async function handleDelete() {
      if (!excluindo) return;
      try {
         await deleteMutation.mutateAsync(excluindo.id_projeto);
         push({ type: "success", message: "Projeto excluído" });
         setExcluindo(null);
      } catch (err) {
         push({
            type: "error",
            message: formatProjetoSaveError(err, "Erro ao excluir o projeto"),
         });
      }
   }

   async function handleAssociar(organizacaoId: string): Promise<boolean> {
      if (!tenantsDe) return false;
      try {
         await associarMutation.mutateAsync({
            organizacaoId,
            idProjeto: tenantsDe.id_projeto,
         });
         push({
            type: "success",
            message: `${sigla(organizacaoId)} passa a operar o ${tenantsDe.modelo}`,
         });
         return true;
      } catch (err) {
         push({
            type: "error",
            message: formatProjetoSaveError(
               err,
               "Erro ao associar a organização"
            ),
         });
         return false;
      }
   }

   async function handleDesassociar(organizacaoId: string): Promise<boolean> {
      if (!tenantsDe) return false;
      try {
         await desassociarMutation.mutateAsync({
            organizacaoId,
            idProjeto: tenantsDe.id_projeto,
         });
         push({
            type: "success",
            message: `${sigla(organizacaoId)} deixou de operar o ${tenantsDe.modelo}`,
         });
         return true;
      } catch (err) {
         push({
            type: "error",
            message: formatProjetoSaveError(
               err,
               "Erro ao desassociar a organização"
            ),
         });
         return false;
      }
   }

   const operadoras = excluindo?.tenants.length ?? 0;

   return (
      <div className="space-y-2">
         <ProjetosHeader
            count={projetosData ? projetosData.length : undefined}
            onCreate={() => {
               setEditando(null);
               setShowForm(true);
            }}
         />

         {/* Refetch que falhou com o catálogo em tela: mantém e avisa */}
         {error && projetosData && (
            <p
               role="status"
               className="flex items-center gap-2 rounded border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500"
            >
               <span className="min-w-0 flex-1 truncate">
                  Não foi possível atualizar o catálogo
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

         {isLoading ? (
            <ProjetosTableSkeleton />
         ) : error && !projetosData ? (
            <div
               role="alert"
               className="space-y-3 rounded border border-red-300 bg-red-50 p-3.5"
            >
               <p className="text-xs text-red-800">
                  {error instanceof ApiError && error.message
                     ? error.message
                     : "Erro ao carregar o catálogo de projetos. Por favor, tente novamente."}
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
         ) : projetos.length === 0 ? (
            <EmptyState
               icon={FaPlane}
               title="Nenhum projeto cadastrado"
               description="Cadastre os projetos de aeronave e associe-os às organizações que os operam."
            />
         ) : (
            <ProjetosTable
               projetos={projetos}
               tenantsById={tenantsById}
               isBusy={isBusy}
               onTenants={(projeto) => setTenantsDeId(projeto.id_projeto)}
               onEdit={(projeto) => {
                  setEditando(projeto);
                  setShowForm(true);
               }}
               onDelete={setExcluindo}
            />
         )}

         <ProjetoFormModal
            show={showForm}
            projeto={editando}
            isSaving={createMutation.isPending || updateMutation.isPending}
            onClose={() => {
               setShowForm(false);
               setEditando(null);
            }}
            onSubmit={handleSubmit}
         />

         <ProjetoTenantsModal
            projeto={tenantsDe}
            tenants={tenants}
            tenantsById={tenantsById}
            tenantsLoading={tenantsLoading}
            tenantsError={tenantsError}
            tenantsFetching={tenantsFetching}
            onRetryTenants={() => refetchTenants()}
            associando={
               associarMutation.isPending
                  ? (associarMutation.variables?.organizacaoId ?? null)
                  : null
            }
            removendo={
               desassociarMutation.isPending
                  ? (desassociarMutation.variables?.organizacaoId ?? null)
                  : null
            }
            onClose={() => setTenantsDeId(null)}
            onAssociar={handleAssociar}
            onDesassociar={handleDesassociar}
         />

         <ConfirmModal
            show={excluindo !== null}
            title={`Excluir o projeto ${excluindo?.modelo ?? ""}?`}
            description={
               operadoras > 0
                  ? `${
                       operadoras === 1
                          ? "Ainda há 1 organização associada — desassocie-a"
                          : `Ainda há ${operadoras} organizações associadas — desassocie-as`
                    } antes. Projeto com aeronaves ou tripulantes também não é excluído.`
                  : "Projeto em uso por aeronaves ou tripulantes não é excluído — remova os vínculos antes."
            }
            isLoading={deleteMutation.isPending}
            onClose={() => setExcluindo(null)}
            onConfirm={handleDelete}
            confirmButtonText="Excluir"
            confirmDisabled={operadoras > 0}
         />
      </div>
   );
}
