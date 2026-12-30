"use client";

import { CardMission } from "./components/cardMission";
import { TableMission } from "./components/tableMission";
import { RegistrosSkeleton } from "./components/RegistrosSkeleton";
import { ActiveFiltersBar } from "./components/ActiveFiltersBar";
import { FiltersPanel } from "./components/FiltersPanel";
import { useMissoes } from "@/hooks/queries/useMissoes";
import { usePersistedState } from "@/hooks/usePersistedState";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import { Pagination } from "@/components/ui/pagination";
import { useRegistrosFilters } from "./hooks/useRegistrosFilters";
import { HiOutlineClipboardList, HiViewGrid, HiViewList } from "react-icons/hi";
import clsx from "clsx";
import { useEffect, useLayoutEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { contar } from "utils/plural";

const perPage = 20;

const VISOES = [
   { modo: "cards", rotulo: "Cards", icone: HiViewGrid },
   { modo: "table", rotulo: "Tabela", icone: HiViewList },
] as const;

export function RegisPage() {
   const [viewMode, setViewMode] = usePersistedState<"cards" | "table">(
      "missoes-view-mode",
      "cards"
   );
   const [filtersExpanded, setFiltersExpanded] = usePersistedState<boolean>(
      "missoes-filtros-expanded",
      true
   );

   // Abaixo de `lg` os filtros abrem numa janela, que começa sempre fechada: o
   // valor gravado vale só para o painel.
   const compacto = useAbaixoDe("lg");
   const [janelaAberta, setJanelaAberta] = useState(false);
   const fecharJanela = () => {
      // Desmontado sem `blur`, o campo perderia a data ainda em pausa.
      const foco = document.activeElement as HTMLInputElement | null;
      if (foco?.type === "date") foco.blur();
      setJanelaAberta(false);
   };
   // Alargada a tela, a janela fecha (e não reabre ao estreitar). Ela segue
   // montada até aqui para o campo de data ainda poder gravar.
   useLayoutEffect(() => {
      if (!compacto && janelaAberta) fecharJanela();
   }, [compacto, janelaAberta]);

   const filters = useRegistrosFilters();
   const {
      tipoDoc,
      nDoc,
      selectedTipo,
      userSearch,
      citySearch,
      dataInicio,
      dataFim,
      selectedEtiquetaIds,
      internacional,
      currentPage,
      handlePageChange,
      hasActiveFilters,
      localNDoc,
      localUserSearch,
      localCitySearch,
      tipoDocExibido,
      tipoExibido,
      etiquetasExibidas,
      dataInicioExibida,
      dataFimExibida,
      internacionalExibido,
      clearFilters,
   } = filters;

   const {
      data,
      isLoading,
      isFetching,
      isPlaceholderData,
      isError,
      error,
      refetch,
   } = useMissoes({
      page: currentPage,
      per_page: perPage,
      tipo_doc: tipoDoc.length > 0 ? tipoDoc.join(",") : undefined,
      n_doc: nDoc || undefined,
      tipo: selectedTipo.length > 0 ? selectedTipo.join(",") : undefined,
      ini: dataInicio || undefined,
      fim: dataFim || undefined,
      user_search: userSearch || undefined,
      city: citySearch || undefined,
      etiqueta_ids:
         selectedEtiquetaIds.length > 0
            ? selectedEtiquetaIds.join(",")
            : undefined,
      internacional: internacional ? internacional === "sim" : undefined,
   });

   const missoes = data?.items ?? null;
   const totalPages = data?.pages ?? 1;
   const total = data?.total ?? 0;

   // Página que não existe mais (link antigo, exclusão concorrente): vai à
   // última. Só com resposta atual, nunca com a da consulta anterior.
   const alemDoFim =
      !isPlaceholderData && !isError && total > 0 && currentPage > totalPages;
   useEffect(() => {
      if (alemDoFim) handlePageChange(totalPages);
   }, [alemDoFim, totalPages]);

   // Sem número na janela durante a busca, com erro, ou com filtro exibido que
   // ainda não chegou à URL. Data em digitação no `DateFilterInput` não conta:
   // até ele gravar, o número ainda é o anterior.
   const semNumero =
      !data ||
      isFetching ||
      isPlaceholderData ||
      isError ||
      localNDoc !== nDoc ||
      localUserSearch !== userSearch ||
      localCitySearch !== citySearch ||
      dataInicioExibida !== dataInicio ||
      dataFimExibida !== dataFim ||
      internacionalExibido !== internacional ||
      tipoDocExibido.join() !== tipoDoc.join() ||
      tipoExibido.join() !== selectedTipo.join() ||
      etiquetasExibidas.join() !== selectedEtiquetaIds.join();

   return (
      <div>
         <ActiveFiltersBar
            filters={filters}
            janela={compacto}
            filtersExpanded={compacto ? janelaAberta : filtersExpanded}
            onToggleFilters={() =>
               compacto ? setJanelaAberta(true) : setFiltersExpanded((v) => !v)
            }
         />

         <FiltersPanel
            filters={filters}
            show={filtersExpanded}
            janela={
               compacto || janelaAberta
                  ? {
                       aberta: janelaAberta,
                       fechar: fecharJanela,
                       resultado: semNumero
                          ? "Ver missões"
                          : `Ver ${contar(total, ["missão", "missões"])}`,
                    }
                  : undefined
            }
         />

         <section>
            {(isLoading && !missoes) ||
            alemDoFim ||
            (missoes?.length === 0 && isPlaceholderData) ? (
               // Lista vazia que é a da consulta ANTERIOR (keepPreviousData):
               // depois do "Limpar" ela ainda é a do filtro antigo, e
               // "Nenhuma missão encontrada" não vale até a resposta nova.
               <RegistrosSkeleton viewMode={viewMode} />
            ) : isError && !missoes ? (
               <ErrorState
                  embedded
                  title="Não foi possível carregar as missões"
                  error={error}
                  onRetry={refetch}
                  retrying={isFetching}
               />
            ) : (
               <>
                  <div
                     className={clsx(
                        "transition-opacity",
                        isFetching && "opacity-50"
                     )}
                  >
                     {/* Refetch que falha com a lista em tela: mantém o dado e avisa,
                      sem trocar a tela pelo erro. */}
                     {isError && (
                        <StaleNotice
                           className="mx-3 mt-3"
                           onRetry={refetch}
                           retrying={isFetching}
                        />
                     )}
                     {missoes?.length === 0 ? (
                        <EmptyState
                           embedded
                           icon={HiOutlineClipboardList}
                           title="Nenhuma missão encontrada"
                           action={
                              hasActiveFilters && (
                                 <Button
                                    variant="outline"
                                    size="xs"
                                    onClick={clearFilters}
                                 >
                                    Limpar Filtros
                                 </Button>
                              )
                           }
                        />
                     ) : (
                        <>
                           <div className="flex items-center justify-between gap-3 border-b border-slate-200 p-3">
                              <h2 className="min-w-0 truncate text-sm font-semibold text-slate-900">
                                 Registros Encontrados ({total})
                              </h2>
                              <div
                                 role="group"
                                 aria-label="Modo de visualização"
                                 className="flex shrink-0 rounded border border-slate-200 bg-slate-50 p-0.5"
                              >
                                 {VISOES.map(
                                    ({ modo, rotulo, icone: Icone }) => (
                                       <button
                                          key={modo}
                                          type="button"
                                          aria-label={`Ver em ${rotulo.toLowerCase()}`}
                                          aria-pressed={viewMode === modo}
                                          title={`Ver em ${rotulo.toLowerCase()}`}
                                          onClick={() => setViewMode(modo)}
                                          className={clsx(
                                             "focus-visible:outline-primary-600 flex min-h-6 items-center gap-1.5 rounded px-3 py-1.5 text-xs font-medium focus-visible:outline-2",
                                             viewMode === modo
                                                ? "bg-white text-slate-900 shadow-sm"
                                                : "text-slate-500 hover:text-slate-800"
                                          )}
                                       >
                                          <Icone
                                             aria-hidden
                                             className="size-4"
                                          />
                                          <span className="hidden sm:inline">
                                             {rotulo}
                                          </span>
                                       </button>
                                    )
                                 )}
                              </div>
                           </div>

                           {viewMode === "cards" ? (
                              <div className="grid grid-cols-1 lg:grid-cols-2 lg:gap-3 lg:p-3 xl:grid-cols-3 2xl:grid-cols-4">
                                 {missoes?.map((m) => (
                                    <CardMission key={m.id} missao={m} />
                                 ))}
                              </div>
                           ) : (
                              <TableMission missoes={missoes ?? []} />
                           )}
                        </>
                     )}
                  </div>
                  {missoes && missoes.length > 0 && (
                     <Pagination
                        className="border-t border-slate-200 p-3"
                        currentPage={currentPage}
                        totalPages={totalPages}
                        onPageChange={handlePageChange}
                        contagem={data}
                        atualizando={isPlaceholderData}
                     />
                  )}
               </>
            )}
         </section>
      </div>
   );
}
