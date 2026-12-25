"use client";

import { MdBarChart } from "react-icons/md";
import { HiFilter, HiPlus } from "react-icons/hi";
import { CiPaperplane } from "react-icons/ci";
import { useState, useMemo } from "react";
import { EtapasTable } from "./components/EtapasTable/EtapasTable";
import { EtapasTableSkeleton } from "./components/EtapasTable/EtapasTableSkeleton";
import { EtapasFilterPanel } from "./components/EtapasFilterPanel";
import { ActiveFilterTags } from "./components/ActiveFilterTags";
import { EtapasPendentesAlert } from "./components/EtapasPendentesAlert";
import { ExportColumnsModal } from "@/components/export/ExportColumnsModal";
import { EtapasSelectionBar } from "./components/EtapasSelectionBar";
import { ResultadosInfo } from "./components/ResultadosInfo";
import { useEtapasFilters } from "./hooks/useEtapasFilters";
import { useEtapaSelection } from "./hooks/useEtapaSelection";
import { etapasExportColumns, sortEtapasForExport } from "./exportColumns";
import clsx from "clsx";
import { PermBased } from "../../hooks/usePermBased";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";

export default function EtapasPage() {
   const [showFilters, setShowFilters] = useState(false);
   const [showExportModal, setShowExportModal] = useState(false);

   const filters = useEtapasFilters();
   const {
      cart,
      selectedIds,
      visibleSelectedCount,
      allSelected,
      toggleEtapa,
      toggleMissao,
      toggleAll,
   } = useEtapaSelection(filters.missoes);

   const etapasParaExportar = useMemo(
      () => sortEtapasForExport(cart.items),
      [cart.items]
   );

   // Erro só entra sem dado em tela: com dado anterior (keepPreviousData) a
   // lista continua e o aviso vira uma faixa acima dela — ver mais abaixo.
   const errorSemDados = filters.isError && filters.missoes.length === 0;

   return (
      // Reserva estavel para a barra: selecionar a primeira etapa nao deve
      // reduzir de repente a area util da listagem.
      <div className="flex flex-1 flex-col space-y-2 overflow-hidden pb-24">
         <PageHeader icon={CiPaperplane} section="Estatística" title="Etapas">
            <PermBased resource="estatistica.etapas" requiredPerm="create">
               <HeaderAction
                  href="/estatistica/etapas/missao/nova"
                  icon={HiPlus}
                  label="Missão"
               />
            </PermBased>
            <HeaderAction
               icon={HiFilter}
               label="Filtros"
               variant="outline"
               onClick={() => setShowFilters((v) => !v)}
               aria-expanded={showFilters}
               aria-controls="filtros-panel"
               count={filters.activeFilterCount}
            />
         </PageHeader>

         <div
            className={clsx(
               "shrink-0 overflow-hidden rounded border border-slate-200 shadow-sm",
               !showFilters && "hidden"
            )}
         >
            <EtapasFilterPanel
               dataIni={filters.dataIni}
               dataFim={filters.dataFim}
               anv={filters.anv}
               tipoMissao={filters.tipoMissao}
               esfAerId={filters.esfAerId}
               filterOrigem={filters.filterOrigem}
               setFilterOrigem={filters.setFilterOrigem}
               filterDestino={filters.filterDestino}
               setFilterDestino={filters.setFilterDestino}
               filterTrip={filters.filterTrip}
               setFilterTrip={filters.setFilterTrip}
               filterFuncao={filters.filterFuncao}
               onFuncaoChange={filters.handleFuncaoChange}
               onEsfAerChange={filters.handleEsfAerChange}
               esfAerOptions={filters.esfAerOptions}
               aeronaveOptions={filters.aeronaveOptions}
               tipoMissaoOptions={filters.tipoMissaoOptions}
               onDataIniChange={filters.handleDataIniChange}
               onDataFimChange={filters.handleDataFimChange}
               onMultiSelectChange={filters.handleMultiSelectChange}
               hasActiveFilters={filters.hasActiveFilters}
               onClearFilters={filters.clearFilters}
            />
         </div>

         {/* Só quem edita etapa pode resolver a pendência — para os demais o
             aviso seria ruído sem ação possível. O PermBased também é o que
             impede a busca de disparar (o componente nem monta). */}
         <PermBased resource="estatistica.etapas" requiredPerm="update">
            <EtapasPendentesAlert
               dataIni={filters.urlDataIni}
               dataFim={filters.urlDataFim}
            />
         </PermBased>

         <ActiveFilterTags
            hasActiveFilters={filters.hasActiveFilters}
            dataIniActive={filters.dataIniActive}
            dataFimActive={filters.dataFimActive}
            dataIni={filters.dataIni}
            dataFim={filters.dataFim}
            anv={filters.anv}
            origem={filters.filterOrigem}
            destino={filters.filterDestino}
            trip={filters.filterTrip}
            funcao={filters.filterFuncao}
            esfAerId={filters.esfAerId}
            tipoMissao={filters.tipoMissao}
            esfAerOptions={filters.esfAerOptions}
            onRemoveDataIni={filters.resetDataIni}
            onRemoveDataFim={filters.resetDataFim}
            onRemoveAnv={() => filters.handleMultiSelectChange("anv", [])}
            onRemoveOrigem={filters.removeOrigem}
            onRemoveDestino={filters.removeDestino}
            onRemoveTrip={filters.removeTrip}
            onRemoveFuncao={() => filters.handleFuncaoChange("")}
            onRemoveEsfAer={() => filters.handleEsfAerChange("")}
            onRemoveTipoMissao={() =>
               filters.handleMultiSelectChange("tipo_missao_cod", [])
            }
            onClearAll={filters.clearFilters}
         />

         {/* Região viva PERSISTENTE (sempre montada, nunca condicional): NVDA/
             JAWS só garantem o anúncio se a região já existir no DOM antes do
             texto mudar — inserir a região já com conteúdo (ex.: dentro do
             ramo `periodoInvalido`) não é lido de forma confiável. */}
         <p role="status" className="sr-only">
            {filters.periodoInvalido
               ? "A data inicial é posterior à data final."
               : ""}
         </p>

         <div className="relative flex-1 overflow-auto">
            {filters.periodoInvalido ? (
               // Não é "nenhuma etapa encontrada": é entrada inválida (mesmo
               // 422 que o backend devolveria) — a query nem chega a disparar.
               // Sem role="status" aqui: o anúncio já é feito pela região viva
               // persistente acima — duplicar o role anunciaria duas vezes.
               <div className="flex h-64 flex-col items-center justify-center rounded border border-gray-200 bg-white">
                  <p className="mb-2 text-xs font-semibold text-gray-900">
                     A data inicial é posterior à data final.
                  </p>
                  <button
                     type="button"
                     onClick={filters.clearFilters}
                     className="text-primary-600 hover:text-primary-700 min-h-[24px] text-xs"
                  >
                     Limpar filtros
                  </button>
               </div>
            ) : filters.loading ||
              (filters.isRefetching && filters.missoes.length === 0) ? (
               <EtapasTableSkeleton />
            ) : errorSemDados ? (
               // Erro e vazio são estados diferentes: mostrar "nenhuma etapa"
               // quando a consulta falhou faz concluir, por engano, que não
               // há etapa — quando na verdade não se sabe.
               <ErrorState
                  title="Não foi possível carregar as etapas"
                  error={filters.error}
                  onRetry={filters.refetch}
                  retrying={filters.isRefetching}
               />
            ) : filters.missoes.length === 0 ? (
               <div className="flex h-64 flex-col items-center justify-center rounded border border-gray-200 bg-white">
                  <div className="mb-4 rounded-full bg-gray-100 p-3.5">
                     <MdBarChart className="h-10 w-10 text-gray-400" />
                  </div>
                  <p className="mb-2 text-base font-semibold text-gray-900">
                     {filters.listaFiltrada
                        ? "Nenhuma etapa encontrada"
                        : "Nenhuma etapa disponível"}
                  </p>
                  <p className="max-w-md text-center text-xs text-gray-500">
                     {filters.listaFiltrada
                        ? "Não foram encontrados resultados com os filtros aplicados."
                        : "Utilize os filtros para visualizar as etapas."}
                  </p>
                  {filters.hasActiveFilters && (
                     <button
                        type="button"
                        onClick={filters.clearFilters}
                        className="text-primary-600 hover:text-primary-700 mt-3 min-h-[24px] text-xs"
                     >
                        Limpar filtros
                     </button>
                  )}
               </div>
            ) : (
               <div className="space-y-2">
                  {filters.isError && (
                     // Refetch falhou mas há dado anterior em tela
                     // (keepPreviousData): mantém a lista e só avisa.
                     <StaleNotice
                        onRetry={filters.refetch}
                        retrying={filters.isRefetching}
                     />
                  )}

                  <div
                     className={clsx(
                        "transition-opacity duration-200",
                        filters.isRefetching && "pointer-events-none opacity-50"
                     )}
                  >
                     <EtapasTable
                        missoes={filters.missoes}
                        selectedIds={selectedIds}
                        onToggleEtapa={toggleEtapa}
                        onToggleMissao={toggleMissao}
                        onToggleAll={toggleAll}
                        allSelected={allSelected}
                     />
                  </div>

                  <div
                     className={clsx(
                        "rounded border border-gray-200 bg-white px-3.5 py-2.5",
                        "transition-opacity duration-200",
                        filters.isRefetching && "pointer-events-none opacity-50"
                     )}
                  >
                     <ResultadosInfo
                        totalMissoes={filters.totalMissoes}
                        totalEtapas={filters.totalEtapas}
                     />
                  </div>
               </div>
            )}
         </div>

         <EtapasSelectionBar
            cart={cart}
            visibleSelectedCount={visibleSelectedCount}
            onExport={() => setShowExportModal(true)}
            hidden={showExportModal}
         />

         <ExportColumnsModal
            show={showExportModal}
            onClose={() => setShowExportModal(false)}
            rows={etapasParaExportar}
            columns={etapasExportColumns}
            fileBaseName="etapas"
            sheetName="Etapas"
         />
      </div>
   );
}
