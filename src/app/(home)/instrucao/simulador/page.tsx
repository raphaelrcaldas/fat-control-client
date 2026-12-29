"use client";

import { useRef } from "react";
import clsx from "clsx";
import { GiJoystick } from "react-icons/gi";
import { HiPlus, HiSearch, HiX } from "react-icons/hi";
import { MdFlightTakeoff } from "react-icons/md";
import { PageHeader } from "@/components/header/PageHeader";
import { HeaderAction } from "@/components/header/HeaderAction";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { useSimuladorFilters } from "./hooks/useSimuladorFilters";
import { useSimuladorActions } from "./hooks/useSimuladorActions";
import { DuplasList } from "./components/DuplasList/DuplasList";
import { DuplasListSkeleton } from "./components/DuplasList/DuplasListSkeleton";
import { SESSAO_LABEL } from "./helpers/itemLabel";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { PermBased } from "../../hooks/usePermBased";
import { EtapasPendentesAlert } from "../../estatistica/etapas/components/EtapasPendentesAlert";

export default function SimuladorPage() {
   const buscaRef = useRef<HTMLInputElement>(null);
   const filters = useSimuladorFilters();
   const { deleteDupla, isDeletingDupla } = useSimuladorActions();

   // Placeholder vazio (a lista do ano antigo, que era vazia) não diz nada
   // sobre o ano novo: skeleton até a resposta chegar.
   const carregando =
      filters.isLoading ||
      (filters.isPlaceholderData && filters.totalDuplas === 0);

   return (
      <div className="space-y-2">
         <PageHeader
            icon={GiJoystick}
            section="Instrução"
            title="Simulador de Voo"
         >
            <PermBased resource="estatistica.etapas" requiredPerm="create">
               {/* a sessão nova precisa cair no ano exibido na listagem */}
               <HeaderAction
                  href={`/instrucao/simulador/missao/nova?ano=${filters.anoExibido}`}
                  icon={HiPlus}
                  label="Nova Dupla"
               />
            </PermBased>
         </PageHeader>

         <div className="flex items-center gap-2 rounded border border-slate-200 bg-white p-2 shadow-sm">
            <div className="relative min-w-0 flex-1 sm:max-w-80">
               <Input
                  ref={buscaRef}
                  icon={HiSearch}
                  aria-label="Buscar piloto"
                  placeholder="Nome ou trigrama"
                  value={filters.filterPiloto}
                  onChange={(e) => filters.setFilterPiloto(e.target.value)}
                  className="h-[34px] pr-8"
               />
               {filters.filterPiloto && (
                  <button
                     type="button"
                     aria-label="Limpar busca"
                     onClick={() => {
                        filters.setFilterPiloto("");
                        buscaRef.current?.focus();
                     }}
                     className="focus-visible:outline-primary-500 absolute top-1/2 right-1 grid size-6 -translate-y-1/2 place-items-center rounded text-gray-500 hover:text-gray-800 focus-visible:outline-2"
                  >
                     <HiX aria-hidden className="size-4" />
                  </button>
               )}
            </div>
            <div className="w-24 shrink-0">
               <NativeSelect
                  aria-label="Ano"
                  value={filters.anoExibido}
                  onChange={(e) => filters.handleAnoChange(e.target.value)}
                  className="h-[34px]"
               >
                  {filters.yearOptions.map((ano) => (
                     <option key={ano} value={ano}>
                        {ano}
                     </option>
                  ))}
               </NativeSelect>
            </div>
         </div>

         <PermBased resource="estatistica.etapas" requiredPerm="update">
            <EtapasPendentesAlert
               dataIni={`${filters.anoUrl}-01-01`}
               dataFim={`${filters.anoUrl}-12-31`}
               isSimulador
               itemLabel={SESSAO_LABEL}
            />
         </PermBased>

         {filters.isError &&
            (filters.hasDuplas ? (
               <StaleNotice
                  message="Não foi possível atualizar as sessões do simulador. Exibindo a última consulta disponível."
                  onRetry={() => void filters.refetch()}
                  retrying={filters.isFetching}
               />
            ) : (
               <ErrorState
                  title="Não foi possível carregar as sessões do simulador"
                  onRetry={() => void filters.refetch()}
                  retrying={filters.isFetching}
               />
            ))}

         {carregando && <DuplasListSkeleton />}

         {/* Com erro mas dados em cache, o filtro sem resultado ainda merece o
             estado vazio: o aviso acima só fala da atualização que falhou. */}
         {!carregando &&
            (!filters.isError || filters.hasDuplas) &&
            filters.totalDuplas === 0 && (
               <EmptyState
                  icon={MdFlightTakeoff}
                  title={
                     filters.listaFiltrada
                        ? "Nenhuma dupla encontrada"
                        : "Nenhuma dupla disponível"
                  }
                  description={
                     filters.listaFiltrada
                        ? "Não foram encontrados resultados com os filtros aplicados."
                        : "Crie uma nova dupla para registrar a primeira sessão de simulador."
                  }
                  action={
                     filters.hasActiveFilters && (
                        <Button
                           variant="outline"
                           size="xs"
                           onClick={() => {
                              filters.clearFilters();
                              // o botão sai da tela com o estado vazio
                              buscaRef.current?.focus();
                           }}
                        >
                           Limpar filtros
                        </Button>
                     )
                  }
               />
            )}

         {filters.duplas.length > 0 && (
            <div
               className={clsx(
                  "transition-opacity duration-200",
                  filters.isRefetching && "pointer-events-none opacity-50"
               )}
            >
               <DuplasList
                  duplas={filters.duplas}
                  onDeleteDupla={deleteDupla}
                  isDeletingDupla={isDeletingDupla}
               />
            </div>
         )}
      </div>
   );
}
