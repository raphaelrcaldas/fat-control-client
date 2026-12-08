"use client";

import { Badge, Button } from "flowbite-react";
import {
   HiDocumentText,
   HiFilter,
   HiX,
   HiHashtag,
   HiClipboardList,
   HiUser,
   HiCalendar,
   HiTag,
} from "react-icons/hi";
import { formatDateFull } from "@/../utils/dateHandler";
import { PAINEL_FILTROS_ID } from "./FiltersPanel";
import {
   defaultFim,
   defaultIni,
   PagamentosFilters,
} from "../hooks/usePagamentosFilters";

const rotuloSit = (sit: string) =>
   sit === "d" ? "Diária" : sit === "c" ? "Comissionado" : "Grat Rep";

type Props = {
   filters: PagamentosFilters;
   showFilters: boolean;
   onToggleFilters: () => void;
};

export function ActiveFiltersBar({
   filters,
   showFilters,
   onToggleFilters,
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
      /* Chips ocultos no mobile (poluíam e quebravam a linha); o badge de
         contagem no botão "Filtros" já sinaliza que há filtros ativos.
         Reaparecem no sm+. */
      <section className="flex items-start justify-end gap-3 sm:justify-between">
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
               {tipoDocExibido.map((td) => (
                  <Badge key={`tipoDoc-${td}`} color="primary">
                     <div className="flex items-center gap-1.5">
                        <HiDocumentText className="h-3 w-3" />
                        <span>Ordem: {td === "om" ? "Missão" : "Serviço"}</span>
                        <button
                           type="button"
                           aria-label={`Remover filtro Ordem: ${td === "om" ? "Missão" : "Serviço"}`}
                           onClick={() => removeTipoDoc(td)}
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
                  <Badge key={`tipo-${tipo}`} color="primary">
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

               {sitExibido.map((sit) => (
                  <Badge key={`sit-${sit}`} color="primary">
                     <div className="flex items-center gap-1.5">
                        <HiTag className="h-3 w-3" />
                        <span>Situação: {rotuloSit(sit)}</span>
                        <button
                           type="button"
                           aria-label={`Remover filtro Situação: ${rotuloSit(sit)}`}
                           onClick={() => removeSelectedSit(sit)}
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
            </div>
         </div>
         <Button
            color="light"
            size="sm"
            onClick={onToggleFilters}
            aria-expanded={showFilters}
            aria-controls={PAINEL_FILTROS_ID}
            className="focus-visible:outline-primary-600 shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid"
         >
            <HiFilter className="mr-2 h-4 w-4" />
            <span className="w-11 text-left">
               {showFilters ? "Ocultar" : "Filtros"}
            </span>
            {hasActiveFilters && (
               <Badge color="gray" size="sm" className="ml-2">
                  {activeFiltersCount}
               </Badge>
            )}
         </Button>
      </section>
   );
}
