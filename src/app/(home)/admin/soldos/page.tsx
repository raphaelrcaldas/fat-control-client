"use client";

import { useMemo, useState } from "react";
import { useSoldos } from "@/hooks/queries";
import { HiCurrencyDollar, HiPlus } from "react-icons/hi";
import { SystemAdminOnly } from "../../hooks/useSystemAdmin";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { SoldoPublic } from "services/routes/admin/soldos";
import { SoldoFormData } from "./schemas/soldoSchema";
import { resolveMid, sortSoldosByAnt } from "./helpers/soldoHelpers";
import { useSoldosFilters } from "./hooks/useSoldosFilters";
import { useSoldoMutations } from "./hooks/useSoldoMutations";
import SoldosFilters from "./components/SoldosFilters";
import SoldoTable from "./components/SoldoTable";
import SoldoTableSkeleton from "./components/SoldoTableSkeleton";
import SoldoFormModal from "./components/SoldoFormModal";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

export default function SoldosPage() {
   const { circulo, setCirculo, onlyActive, setOnlyActive, queryParams } =
      useSoldosFilters();
   const [showModal, setShowModal] = useState(false);
   const [editingSoldo, setEditingSoldo] = useState<SoldoPublic | null>(null);
   const [soldoParaExcluir, setSoldoParaExcluir] = useState<SoldoPublic | null>(
      null
   );

   const {
      data: soldosData,
      isLoading,
      isFetching,
      error,
      refetch,
   } = useSoldos(queryParams);
   const soldos = useMemo(() => soldosData ?? [], [soldosData]);
   const { save, remove, isSaving, isDeleting } = useSoldoMutations();

   const sortedSoldos = useMemo(() => sortSoldosByAnt(soldos), [soldos]);

   const handleOpenModal = (soldo: SoldoPublic | null = null) => {
      setEditingSoldo(soldo);
      setShowModal(true);
   };

   const handleCloseModal = () => {
      setShowModal(false);
      setEditingSoldo(null);
   };

   // Deixa a falha subir: o modal devolve o 422 aos campos e só fecha no
   // caminho feliz.
   const handleSubmit = async (formData: SoldoFormData): Promise<void> => {
      await save(formData, editingSoldo);
      handleCloseModal();
   };

   const handleConfirmDelete = async () => {
      if (!soldoParaExcluir) return;
      const ok = await remove(soldoParaExcluir);
      if (ok) setSoldoParaExcluir(null);
   };

   const errorMessage = error instanceof Error ? error.message : null;
   // Falha sem dado em tela: "Nenhum soldo encontrado" seria mentira
   const semDado = Boolean(error) && !soldosData;
   const hasFilters = Boolean(circulo) || onlyActive;

   return (
      <div className="space-y-2">
         <PageHeader
            tone="system"
            icon={HiCurrencyDollar}
            section="Administração"
            title="Soldos"
         >
            <SystemAdminOnly>
               <HeaderAction
                  icon={HiPlus}
                  label="Novo Soldo"
                  variant="outline"
                  onClick={() => handleOpenModal()}
               />
            </SystemAdminOnly>
         </PageHeader>

         {/* Refetch que falhou com a tabela em tela: mantém e avisa */}
         {error && soldosData && (
            <StaleNotice
               message={errorMessage ?? "Não foi possível atualizar os soldos"}
               onRetry={refetch}
               retrying={isFetching}
            />
         )}

         <SoldosFilters
            circulo={circulo}
            onCirculoChange={setCirculo}
            onlyActive={onlyActive}
            onOnlyActiveChange={setOnlyActive}
            disabled={isLoading}
         />

         {!isLoading && !semDado && (
            <p className="text-xs font-medium text-slate-400">
               {sortedSoldos.length}{" "}
               {sortedSoldos.length === 1
                  ? "registro encontrado"
                  : "registros encontrados"}
            </p>
         )}

         {semDado ? (
            <ErrorState
               title="Não foi possível carregar os soldos"
               error={error}
               onRetry={refetch}
               retrying={isFetching}
            />
         ) : (
            <div className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
               {isLoading ? (
                  <SoldoTableSkeleton />
               ) : sortedSoldos.length === 0 ? (
                  <div className="px-4 py-14 text-center">
                     <p className="text-xs font-semibold text-slate-600">
                        Nenhum soldo encontrado
                     </p>
                     <p className="mt-1 text-xs text-slate-400">
                        {hasFilters
                           ? "Não há registros para os filtros selecionados."
                           : "Comece adicionando o primeiro registro de soldo."}
                     </p>
                  </div>
               ) : (
                  <div
                     className={`transition-opacity ${
                        isFetching ? "pointer-events-none opacity-50" : ""
                     }`}
                  >
                     <SoldoTable
                        soldos={sortedSoldos}
                        onEdit={handleOpenModal}
                        onDelete={setSoldoParaExcluir}
                     />
                  </div>
               )}
            </div>
         )}

         <ConfirmModal
            show={soldoParaExcluir !== null}
            title="Excluir soldo"
            description={
               soldoParaExcluir
                  ? `O soldo de ${resolveMid(soldoParaExcluir)} será removido. As missões do período têm o custo recalculado.`
                  : undefined
            }
            confirmButtonText="Sim, excluir"
            isLoading={isDeleting}
            onClose={() => setSoldoParaExcluir(null)}
            onConfirm={handleConfirmDelete}
         />

         <SoldoFormModal
            show={showModal}
            editingSoldo={editingSoldo}
            submitting={isSaving}
            onClose={handleCloseModal}
            onSubmit={handleSubmit}
         />
      </div>
   );
}
