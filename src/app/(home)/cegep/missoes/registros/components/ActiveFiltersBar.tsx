"use client";

import { Badge, Button } from "flowbite-react";
import {
   HiX,
   HiDocumentText,
   HiHashtag,
   HiClipboardList,
   HiUser,
   HiLocationMarker,
   HiCalendar,
   HiTag,
   HiFilter,
} from "react-icons/hi";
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
   filtersExpanded: boolean;
   onToggleFilters: () => void;
};

export function ActiveFiltersBar({
   filters,
   filtersExpanded,
   onToggleFilters,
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
      /* Filtros ativos (esquerda) + toggle (direita) — igual Pagamentos. Chips
         ocultos no mobile (o badge de contagem no botão "Filtros" já sinaliza
         filtros ativos); reaparecem no sm+. */
      <section className="order-1 flex shrink-0 items-start justify-end gap-3 sm:justify-between">
         <div className="hidden items-start gap-2 sm:flex">
            {/* "Limpar todos" fica na coluna fixa, antes dos chips: se ele
                viesse depois, o chip da data (inserido quando o campo perde o
                foco, no mousedown do próprio botão) o empurraria antes do
                mouseup e o clique cairia fora. */}
            <div className="flex min-h-6 shrink-0 items-center gap-2">
               <span className="text-xs font-medium text-gray-600">
                  Filtros ativos:
               </span>
               {hasActiveFilters && (
                  <button
                     type="button"
                     onClick={clearFilters}
                     className="focus-visible:outline-primary-600 min-h-[24px] text-xs text-gray-500 underline hover:text-gray-700 focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                     Limpar todos
                  </button>
               )}
            </div>

            <div className="flex min-w-0 flex-wrap items-center gap-2">
               {tipoDocExibido.map((tipo) => (
                  <Badge key={tipo} color="primary">
                     <div className="flex items-center gap-1.5">
                        <HiDocumentText className="h-3 w-3" />
                        <span>
                           Ordem: {tipo === "om" ? "Missão" : "Serviço"}
                        </span>
                        <button
                           type="button"
                           aria-label={`Remover filtro Ordem: ${tipo === "om" ? "Missão" : "Serviço"}`}
                           onClick={() => removeTipoDoc(tipo)}
                           className="focus-visible:outline-primary-600 -my-2 ml-0.5 grid size-[26px] shrink-0 place-items-center rounded hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                           <HiX className="h-3 w-3" />
                        </button>
                     </div>
                  </Badge>
               ))}

               {localNDoc && (
                  <Badge color="primary">
                     <div className="flex items-center gap-1.5">
                        <HiHashtag className="h-3 w-3" />
                        <span>Nº {localNDoc}</span>
                        <button
                           type="button"
                           aria-label={`Remover filtro Nº ${localNDoc}`}
                           onClick={removeNDoc}
                           className="focus-visible:outline-primary-600 -my-2 ml-0.5 grid size-[26px] shrink-0 place-items-center rounded hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                           <HiX className="h-3 w-3" />
                        </button>
                     </div>
                  </Badge>
               )}

               {tipoExibido.map((tipo) => (
                  <Badge key={tipo} color="primary">
                     <div className="flex items-center gap-1.5">
                        <HiClipboardList className="h-3 w-3" />
                        <span>Tipo: {tipo.toUpperCase()}</span>
                        <button
                           type="button"
                           aria-label={`Remover filtro Tipo: ${tipo.toUpperCase()}`}
                           onClick={() => removeSelectedTipo(tipo)}
                           className="focus-visible:outline-primary-600 -my-2 ml-0.5 grid size-[26px] shrink-0 place-items-center rounded hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                           <HiX className="h-3 w-3" />
                        </button>
                     </div>
                  </Badge>
               ))}

               {localUserSearch && (
                  <Badge color="primary">
                     <div className="flex items-center gap-1.5">
                        <HiUser className="h-3 w-3" />
                        <span>Militar: {localUserSearch}</span>
                        <button
                           type="button"
                           aria-label={`Remover filtro Militar: ${localUserSearch}`}
                           onClick={removeUserSearch}
                           className="focus-visible:outline-primary-600 -my-2 ml-0.5 grid size-[26px] shrink-0 place-items-center rounded hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                           <HiX className="h-3 w-3" />
                        </button>
                     </div>
                  </Badge>
               )}

               {localCitySearch && (
                  <Badge color="primary">
                     <div className="flex items-center gap-1.5">
                        <HiLocationMarker className="h-3 w-3" />
                        <span>Cidade: {localCitySearch}</span>
                        <button
                           type="button"
                           aria-label={`Remover filtro Cidade: ${localCitySearch}`}
                           onClick={removeCitySearch}
                           className="focus-visible:outline-primary-600 -my-2 ml-0.5 grid size-[26px] shrink-0 place-items-center rounded hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                           <HiX className="h-3 w-3" />
                        </button>
                     </div>
                  </Badge>
               )}

               <Badge color="primary">
                  <div className="flex items-center gap-1.5">
                     <HiCalendar className="h-3 w-3" />
                     <span>
                        Afastamento: {formatDateFull(dataInicioExibida)}
                     </span>
                     {dataInicioExibida !== defaultIni && (
                        <button
                           type="button"
                           aria-label="Remover filtro Afastamento"
                           onClick={removeDataInicio}
                           className="focus-visible:outline-primary-600 -my-2 ml-0.5 grid size-[26px] shrink-0 place-items-center rounded hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                           <HiX className="h-3 w-3" />
                        </button>
                     )}
                  </div>
               </Badge>

               <Badge color="primary">
                  <div className="flex items-center gap-1.5">
                     <HiCalendar className="h-3 w-3" />
                     <span>Regresso: {formatDateFull(dataFimExibida)}</span>
                     {dataFimExibida !== defaultFim && (
                        <button
                           type="button"
                           aria-label="Remover filtro Regresso"
                           onClick={removeDataFim}
                           className="focus-visible:outline-primary-600 -my-2 ml-0.5 grid size-[26px] shrink-0 place-items-center rounded hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                           <HiX className="h-3 w-3" />
                        </button>
                     )}
                  </div>
               </Badge>

               {internacionalExibido && (
                  <Badge color="primary">
                     <div className="flex items-center gap-1.5">
                        <span aria-hidden>🌎</span>
                        <span>
                           Internacional:{" "}
                           {internacionalExibido === "sim" ? "Sim" : "Não"}
                        </span>
                        <button
                           type="button"
                           aria-label="Remover filtro Internacional"
                           onClick={removeInternacional}
                           className="focus-visible:outline-primary-600 -my-2 ml-0.5 grid size-[26px] shrink-0 place-items-center rounded hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                           <HiX className="h-3 w-3" />
                        </button>
                     </div>
                  </Badge>
               )}

               {etiquetasExibidas.map((id) => {
                  const etiqueta = etiquetasDisponiveis.find(
                     (e) => e.id === id
                  );
                  if (!etiqueta) return null;
                  return (
                     <span
                        key={id}
                        className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium text-white"
                        style={{ backgroundColor: etiqueta.cor }}
                     >
                        <HiTag className="h-3 w-3" />
                        {etiqueta.nome}
                        <button
                           type="button"
                           aria-label={`Remover filtro Etiqueta: ${etiqueta.nome}`}
                           onClick={() => removeEtiqueta(id)}
                           className="focus-visible:outline-primary-600 -my-2 ml-0.5 grid size-[26px] shrink-0 place-items-center rounded-full hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2"
                        >
                           <HiX className="h-3 w-3" />
                        </button>
                     </span>
                  );
               })}
            </div>
         </div>
         <Button
            color="light"
            size="sm"
            onClick={onToggleFilters}
            aria-expanded={filtersExpanded}
            aria-controls={PAINEL_FILTROS_ID}
            className="focus-visible:outline-primary-600 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid"
         >
            <HiFilter className="mr-2 h-4 w-4" />
            <span className="w-11 text-left">
               {filtersExpanded ? "Ocultar" : "Filtros"}
            </span>
            {activeFilterCount > 0 && (
               <Badge color="gray" size="sm" className="ml-2">
                  {activeFilterCount}
               </Badge>
            )}
         </Button>
      </section>
   );
}
