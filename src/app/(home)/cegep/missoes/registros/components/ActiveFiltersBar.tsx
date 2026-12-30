"use client";

import { EtiquetaChip } from "@/components/etiqueta/EtiquetaChip";
import { BarraFiltros, Filtro } from "../../components/BarraFiltros";
import { formatDateFull } from "@/../utils/dateHandler";
import { useEtiquetasMissoes } from "@/hooks/queries/useEtiquetasMissoes";
import { PAINEL_FILTROS_ID } from "./FiltersPanel";
import {
   defaultFim,
   defaultIni,
   RegistrosFilters,
} from "../hooks/useRegistrosFilters";

type Props = {
   filters: RegistrosFilters;
   /** Painel (ou janela, abaixo de `lg`) aberto. */
   filtersExpanded: boolean;
   onToggleFilters: () => void;
   /** Abaixo de `lg` o botão abre uma janela em vez do painel. */
   janela?: boolean;
};

export function ActiveFiltersBar({
   filters,
   filtersExpanded,
   onToggleFilters,
   janela = false,
}: Props) {
   const { data: etiquetasDisponiveis = [] } = useEtiquetasMissoes();
   const {
      tipoDocExibido,
      tipoExibido,
      localNDoc,
      localUserSearch,
      localCitySearch,
      dataInicioExibida,
      dataFimExibida,
      internacionalExibido,
      etiquetasExibidas,
      activeFilterCount,
      hasActiveFilters,
      clearFilters,
      removeTipoDoc,
      removeNDoc,
      removeSelectedTipo,
      removeUserSearch,
      removeCitySearch,
      removeDataInicio,
      removeDataFim,
      removeInternacional,
      removeEtiqueta,
   } = filters;

   return (
      <BarraFiltros
         periodo={[dataInicioExibida, dataFimExibida]}
         hasActiveFilters={hasActiveFilters}
         onClear={clearFilters}
         activeFilterCount={activeFilterCount}
         filtersExpanded={filtersExpanded}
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
         {localUserSearch && (
            <Filtro
               label={`Militar: ${localUserSearch}`}
               onRemove={removeUserSearch}
            />
         )}
         {localCitySearch && (
            <Filtro
               label={`Cidade: ${localCitySearch}`}
               onRemove={removeCitySearch}
            />
         )}
         <Filtro
            label={`Afastamento: ${formatDateFull(dataInicioExibida)}`}
            nome="Afastamento"
            onRemove={
               dataInicioExibida !== defaultIni ? removeDataInicio : undefined
            }
         />
         <Filtro
            label={`Regresso: ${formatDateFull(dataFimExibida)}`}
            nome="Regresso"
            onRemove={dataFimExibida !== defaultFim ? removeDataFim : undefined}
         />
         {internacionalExibido && (
            <Filtro
               label={`Internacional: ${internacionalExibido === "sim" ? "Sim" : "Não"}`}
               nome="Internacional"
               onRemove={removeInternacional}
            />
         )}
         {etiquetasExibidas.map((id) => {
            const etiqueta = etiquetasDisponiveis.find((e) => e.id === id);
            if (!etiqueta) return null;
            return (
               <EtiquetaChip
                  key={id}
                  etiqueta={etiqueta}
                  onRemove={() => removeEtiqueta(id)}
                  removeLabel={`Remover filtro Etiqueta: ${etiqueta.nome}`}
               />
            );
         })}
      </BarraFiltros>
   );
}
