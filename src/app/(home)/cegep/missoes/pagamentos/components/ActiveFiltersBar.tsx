"use client";

import { formatDateFull } from "@/../utils/dateHandler";
import { BarraFiltros, Filtro } from "../../components/BarraFiltros";
import { getSituacaoConfig } from "../../registros/components/useSituacaoConfig";
import { PAINEL_FILTROS_ID } from "./FiltersPanel";
import {
   defaultFim,
   defaultIni,
   PagamentosFilters,
} from "../hooks/usePagamentosFilters";

type Props = {
   filters: PagamentosFilters;
   /** Painel (ou janela, abaixo de `lg`) aberto. */
   showFilters: boolean;
   onToggleFilters: () => void;
   /** Abaixo de `lg` o botão abre uma janela em vez do painel. */
   janela?: boolean;
};

export function ActiveFiltersBar({
   filters,
   showFilters,
   onToggleFilters,
   janela,
}: Props) {
   const {
      tipoDocExibido,
      tipoExibido,
      sitExibido,
      localNDoc,
      localUserSearch,
      dataInicioExibida,
      dataFimExibida,
      hasActiveFilters,
      activeFiltersCount,
      clearFilters,
      removeTipoDoc,
      removeSelectedTipo,
      removeSelectedSit,
      removeNDoc,
      removeUserSearch,
      removeDataInicio,
      removeDataFim,
   } = filters;

   return (
      <BarraFiltros
         periodo={[dataInicioExibida, dataFimExibida]}
         hasActiveFilters={hasActiveFilters}
         onClear={clearFilters}
         activeFilterCount={activeFiltersCount}
         filtersExpanded={showFilters}
         onToggleFilters={onToggleFilters}
         painelId={PAINEL_FILTROS_ID}
         janela={janela}
      >
         {tipoDocExibido.map((tipo) => (
            <Filtro
               key={tipo}
               label={`Ordem: ${tipo === "om" ? "Missão" : "Serviço"}`}
               onRemove={() => removeTipoDoc(tipo)}
            />
         ))}
         {localNDoc && (
            <Filtro label={`Nº ${localNDoc}`} onRemove={removeNDoc} />
         )}
         {tipoExibido.map((tipo) => (
            <Filtro
               key={tipo}
               label={`Tipo: ${tipo.toUpperCase()}`}
               onRemove={() => removeSelectedTipo(tipo)}
            />
         ))}
         {sitExibido.map((sit) => (
            <Filtro
               key={sit}
               label={`Situação: ${getSituacaoConfig(sit).label}`}
               onRemove={() => removeSelectedSit(sit)}
            />
         ))}
         {localUserSearch && (
            <Filtro
               label={`Militar: ${localUserSearch}`}
               onRemove={removeUserSearch}
            />
         )}
         <Filtro
            label={`Afastamento de: ${formatDateFull(dataInicioExibida)}`}
            nome="Afastamento de"
            onRemove={
               dataInicioExibida !== defaultIni ? removeDataInicio : undefined
            }
         />
         <Filtro
            label={`Afastamento até: ${formatDateFull(dataFimExibida)}`}
            nome="Afastamento até"
            onRemove={dataFimExibida !== defaultFim ? removeDataFim : undefined}
         />
      </BarraFiltros>
   );
}
