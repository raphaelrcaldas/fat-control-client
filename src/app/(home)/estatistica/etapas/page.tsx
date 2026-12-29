"use client";

import { useMemo, useState } from "react";
import { HiPlus } from "react-icons/hi";
import { CiPaperplane } from "react-icons/ci";
import { MdBarChart } from "react-icons/md";
import { ExportColumnsModal } from "@/components/export/ExportColumnsModal";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { cn } from "@/lib/utils";
import { contar, plural } from "utils/plural";
import { PermBased } from "../../hooks/usePermBased";
import { EtapasFiltros } from "./components/EtapasFiltros";
import { EtapasPendentesAlert } from "./components/EtapasPendentesAlert";
import { EtapasSelectionBar } from "./components/EtapasSelectionBar";
import { EtapasTable, EtapasTableSkeleton } from "./components/EtapasTable";
import { etapasExportColumns, sortEtapasForExport } from "./exportColumns";
import { useEtapaSelection } from "./hooks/useEtapaSelection";
import { useEtapasFilters } from "./hooks/useEtapasFilters";

export default function EtapasPage() {
   const [showExportModal, setShowExportModal] = useState(false);

   const filters = useEtapasFilters();
   const {
      cart,
      selectedIds,
      visibleSelectedCount,
      toggleEtapa,
      toggleMissao,
      toggleAll,
   } = useEtapaSelection(filters.missoes);

   const etapasParaExportar = useMemo(
      () => sortEtapasForExport(cart.items),
      [cart.items]
   );

   const { missoes, totalMissoes, totalEtapas, periodoInvalido } = filters;
   const carregando =
      !periodoInvalido &&
      (filters.loading || (filters.isRefetching && missoes.length === 0));
   const limpar = (
      <Button variant="outline" size="xs" onClick={filters.clearFilters}>
         Limpar filtros
      </Button>
   );

   return (
      // Reserva estável para a barra de seleção, que flutua sobre a lista.
      <div className="space-y-2 pb-28">
         <PageHeader icon={CiPaperplane} section="Estatística" title="Etapas">
            <PermBased resource="estatistica.etapas" requiredPerm="create">
               <HeaderAction
                  href="/estatistica/etapas/missao/nova"
                  icon={HiPlus}
                  label="Missão"
               />
            </PermBased>
         </PageHeader>

         {/* Só quem edita etapa pode resolver a pendência. O PermBased também
             impede a busca de disparar (o componente nem monta). */}
         <PermBased resource="estatistica.etapas" requiredPerm="update">
            <EtapasPendentesAlert
               dataIni={filters.urlDataIni}
               dataFim={filters.urlDataFim}
            />
         </PermBased>

         {/* Região viva sempre montada: inserida já com texto, o leitor de tela
             não anuncia. */}
         <p role="status" className="sr-only">
            {periodoInvalido ? "A data inicial é posterior à data final." : ""}
         </p>

         <div className="rounded border border-slate-200 bg-white shadow-sm">
            <EtapasFiltros
               filtros={filters}
               resultado={
                  carregando
                     ? "Ver etapas"
                     : `Ver ${contar(totalEtapas, ["etapa", "etapas"])}`
               }
            />

            <p
               aria-live="polite"
               className={cn(
                  "flex gap-3.5 border-b border-slate-200 px-3 py-2 text-xs text-slate-600 [&_b]:text-slate-900",
                  (periodoInvalido || missoes.length === 0) && "sr-only"
               )}
            >
               {!carregando && missoes.length > 0 && (
                  <>
                     <span>
                        <b>{totalMissoes}</b>{" "}
                        {plural(totalMissoes, ["missão", "missões"])}
                     </span>
                     <span>
                        <b>{totalEtapas}</b>{" "}
                        {plural(totalEtapas, ["etapa", "etapas"])}
                     </span>
                  </>
               )}
            </p>

            {periodoInvalido ? (
               // Não é "nenhuma etapa": é entrada inválida (422), e a consulta
               // nem dispara.
               <EmptyState
                  embedded
                  icon={MdBarChart}
                  title="A data inicial é posterior à data final."
                  action={limpar}
               />
            ) : carregando ? (
               <EtapasTableSkeleton />
            ) : filters.isError && missoes.length === 0 ? (
               // Falha não é "nenhuma etapa": não se sabe se há.
               <ErrorState
                  embedded
                  title="Não foi possível carregar as etapas"
                  error={filters.error}
                  onRetry={filters.refetch}
               />
            ) : missoes.length === 0 ? (
               <EmptyState
                  embedded
                  icon={MdBarChart}
                  title={
                     filters.listaFiltrada
                        ? "Nenhuma etapa encontrada"
                        : "Nenhuma etapa disponível"
                  }
                  description={
                     filters.listaFiltrada
                        ? "Não foram encontrados resultados com os filtros aplicados."
                        : "Utilize os filtros para visualizar as etapas."
                  }
                  action={filters.hasActiveFilters && limpar}
               />
            ) : (
               <>
                  {/* A atualização falhou com o dado anterior em tela. */}
                  {filters.isError && (
                     <StaleNotice
                        className="m-2"
                        onRetry={filters.refetch}
                        retrying={filters.isRefetching}
                     />
                  )}
                  <div
                     className={cn(
                        "transition-opacity duration-200",
                        filters.isRefetching && "pointer-events-none opacity-50"
                     )}
                  >
                     <EtapasTable
                        missoes={missoes}
                        selectedIds={selectedIds}
                        onToggleEtapa={toggleEtapa}
                        onToggleMissao={toggleMissao}
                        onToggleAll={toggleAll}
                     />
                  </div>
               </>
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
