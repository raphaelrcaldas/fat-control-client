"use client";

import { useState } from "react";
import { Button } from "flowbite-react";
import { HiPlus } from "react-icons/hi";
import { MdFlightTakeoff } from "react-icons/md";
import clsx from "clsx";
import { useAllAeronaves } from "@/hooks/queries/useAeronaves";
import { AeronaveTable } from "./components/AeronaveTable";
import { AeronaveCard } from "./components/AeronaveCard";
import { AeronaveFormModal } from "./components/AeronaveFormModal";
import { SituacaoSummary } from "./components/SituacaoSummary";
import { AeronaveListSkeleton } from "./components/AeronaveListSkeleton";
import type { AeronavePublic } from "services/routes/aeronaves";
import type { SituacaoValue } from "./schemas/aeronaveSchema";
import { PermBased } from "@/app/(home)/hooks/usePermBased";
import { PageHeader } from "@/components/header/PageHeader";
import { HeaderAction } from "@/components/header/HeaderAction";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";

export default function AeronavesPage() {
   const [showFormModal, setShowFormModal] = useState(false);
   const [editingAeronave, setEditingAeronave] =
      useState<AeronavePublic | null>(null);
   const [selectedSituacao, setSelectedSituacao] =
      useState<SituacaoValue | null>(null);
   const { data, isLoading, isFetching, isError, refetch } = useAllAeronaves();

   const aeronaves = data ?? [];
   // Filtro client-side sobre a frota inteira (já carregada por inteiro
   // via useAllAeronaves). Os cards do resumo não usam esta lista — eles
   // sempre agregam sobre `aeronaves`, nunca sobre o resultado filtrado.
   //
   // O `a.active` não é enfeite: os cards contam situação **entre as ativas**
   // (ver SituacaoSummary), então sem ele o filtro traria também as inativas
   // daquela situação e a lista mostraria mais linhas do que o número no card
   // que foi clicado.
   const filteredAeronaves = selectedSituacao
      ? aeronaves.filter((a) => a.active && a.sit === selectedSituacao)
      : aeronaves;
   const showSkeleton = isLoading || (isFetching && !data);
   // Só troca a lista pelo estado de erro quando não há nada em tela. Um
   // refetch que falha (invalidação pós-mutation) mantém os dados anteriores
   // em vez de apagar uma lista boa.
   const showError = isError && !data;

   const handleEdit = (aeronave: AeronavePublic) => {
      setEditingAeronave(aeronave);
      setShowFormModal(true);
   };

   const handleOpenCreate = () => {
      setEditingAeronave(null);
      setShowFormModal(true);
   };

   const handleCloseFormModal = () => {
      setShowFormModal(false);
      setEditingAeronave(null);
   };

   return (
      <div className="space-y-2">
         <PageHeader
            icon={MdFlightTakeoff}
            section="Gestão Operacional"
            title="Aeronaves"
         >
            <PermBased resource={"ops.aeronaves"} requiredPerm={"create"}>
               <HeaderAction
                  icon={HiPlus}
                  label="Nova Aeronave"
                  onClick={handleOpenCreate}
               />
            </PermBased>
         </PageHeader>

         {isError && data && (
            <StaleNotice onRetry={refetch} retrying={isFetching} />
         )}

         {/* Content */}
         {showSkeleton ? (
            <AeronaveListSkeleton />
         ) : showError ? (
            <ErrorState
               title="Não foi possível carregar as aeronaves"
               onRetry={refetch}
               retrying={isFetching}
            />
         ) : aeronaves.length === 0 ? (
            <div className="flex h-56 flex-col items-center justify-center rounded border border-slate-200 bg-white shadow-sm">
               <div className="mb-3.5 rounded-full bg-gray-100 p-3.5">
                  <MdFlightTakeoff className="h-10 w-10 text-gray-400" />
               </div>
               <h2 className="mb-2 text-base font-semibold text-gray-900">
                  Nenhuma aeronave cadastrada
               </h2>
               <p className="mb-3.5 text-xs text-gray-500">
                  Cadastre a primeira aeronave para começar
               </p>

               <PermBased resource={"ops.aeronaves"} requiredPerm={"create"}>
                  <Button color="primary" onClick={handleOpenCreate} size="xs">
                     <HiPlus className="mr-2 h-4 w-4" />
                     Cadastrar Aeronave
                  </Button>
               </PermBased>
            </div>
         ) : (
            <div
               className={clsx(
                  "space-y-2 transition-opacity duration-200",
                  isFetching ? "opacity-50" : "opacity-100"
               )}
            >
               {/* Summary Cards — sempre a frota inteira, funcionam como filtro */}
               <SituacaoSummary
                  aeronaves={aeronaves}
                  selectedSituacao={selectedSituacao}
                  onSelectSituacao={setSelectedSituacao}
               />

               {filteredAeronaves.length === 0 ? (
                  <div className="flex h-56 flex-col items-center justify-center rounded border border-slate-200 bg-white shadow-sm">
                     <div className="mb-3.5 rounded-full bg-gray-100 p-3.5">
                        <MdFlightTakeoff className="h-10 w-10 text-gray-400" />
                     </div>
                     <h2 className="mb-2 text-base font-semibold text-gray-900">
                        Nenhuma aeronave nesta situação
                     </h2>
                     <p className="mb-3.5 text-xs text-gray-500">
                        Ajuste o filtro para ver outras aeronaves da frota
                     </p>
                     <Button
                        color="light"
                        size="xs"
                        onClick={() => setSelectedSituacao(null)}
                     >
                        Limpar filtro
                     </Button>
                  </div>
               ) : (
                  <>
                     {/* Desktop Table */}
                     <AeronaveTable
                        aeronaves={filteredAeronaves}
                        onEdit={handleEdit}
                     />

                     {/* Mobile Cards */}
                     <div className="space-y-2.5 md:hidden">
                        {filteredAeronaves.map((aeronave) => (
                           <AeronaveCard
                              key={aeronave.matricula}
                              aeronave={aeronave}
                              onEdit={handleEdit}
                           />
                        ))}
                     </div>
                  </>
               )}
            </div>
         )}

         {/* Modals */}
         <AeronaveFormModal
            show={showFormModal}
            onClose={handleCloseFormModal}
            editingAeronave={editingAeronave}
         />
      </div>
   );
}
