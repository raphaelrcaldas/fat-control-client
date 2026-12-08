"use client";

import { Badge } from "flowbite-react";
import { MdBarChart, MdFlightTakeoff, MdFlightLand } from "react-icons/md";
import { HiCalendar, HiX, HiUser } from "react-icons/hi";
import { formatDateFull } from "@/../utils/dateHandler";

interface SelectOption {
   value: string;
   label: string;
}

interface ActiveFilterTagsProps {
   hasActiveFilters: boolean;
   dataIniActive: boolean;
   dataFimActive: boolean;
   dataIni: string;
   dataFim: string;
   anv: string[];
   origem: string;
   destino: string;
   trip: string;
   funcao: string;
   esfAerId: string;
   tipoMissao: string[];
   esfAerOptions: SelectOption[];
   onRemoveDataIni: () => void;
   onRemoveDataFim: () => void;
   onRemoveAnv: () => void;
   onRemoveOrigem: () => void;
   onRemoveDestino: () => void;
   onRemoveTrip: () => void;
   onRemoveFuncao: () => void;
   onRemoveEsfAer: () => void;
   onRemoveTipoMissao: () => void;
   onClearAll: () => void;
}

export function ActiveFilterTags({
   hasActiveFilters,
   dataIniActive,
   dataFimActive,
   dataIni,
   dataFim,
   anv,
   origem,
   destino,
   trip,
   funcao,
   esfAerId,
   tipoMissao,
   esfAerOptions,
   onRemoveDataIni,
   onRemoveDataFim,
   onRemoveAnv,
   onRemoveOrigem,
   onRemoveDestino,
   onRemoveTrip,
   onRemoveFuncao,
   onRemoveEsfAer,
   onRemoveTipoMissao,
   onClearAll,
}: ActiveFilterTagsProps) {
   // Fonte única de "há filtro ativo": o hook já computa isto para o badge do
   // botão Filtros (que ignora datas default). Repetir a lista de condições
   // aqui divergia — as datas sempre existem na URL (seed default), então uma
   // checagem local por `dataIni`/`dataFim` truthy dava sempre true.
   if (!hasActiveFilters) return null;

   const esfAerLabel = esfAerId
      ? (esfAerOptions.find((o) => o.value === esfAerId)?.label ??
        `#${esfAerId}`)
      : "";

   return (
      // Ocultos no mobile (chips quebravam em várias linhas): o badge de
      // contagem no botão "Filtros" já sinaliza filtros ativos. Reaparecem no sm+.
      <div className="ml-1 hidden shrink-0 items-start gap-2 sm:flex">
         {/* "Limpar todos" fica na coluna fixa, antes dos chips: se ele viesse
             depois, o chip da data (inserido quando o campo perde o foco, no
             mousedown do próprio botão) o empurraria antes do mouseup e o
             clique cairia fora. */}
         <div className="flex min-h-6 shrink-0 items-center gap-2">
            <span className="text-xs font-medium text-gray-600">
               Filtros ativos:
            </span>
            <button
               type="button"
               onClick={onClearAll}
               className="-my-2 rounded px-1 py-2 text-xs text-gray-500 underline hover:text-gray-700"
            >
               Limpar todos
            </button>
         </div>

         <div className="flex min-w-0 flex-wrap items-center gap-2">
            {dataIniActive && (
               <Badge color="primary">
                  <div className="flex items-center gap-1.5">
                     <HiCalendar className="h-3 w-3" />
                     <span>De: {formatDateFull(dataIni)}</span>
                     <button
                        type="button"
                        aria-label="Remover filtro data inicial"
                        onClick={onRemoveDataIni}
                        className="hover:text-primary-900 -my-2 ml-0.5 grid size-[26px] shrink-0 place-items-center rounded"
                     >
                        <HiX className="h-3 w-3" />
                     </button>
                  </div>
               </Badge>
            )}

            {dataFimActive && (
               <Badge color="primary">
                  <div className="flex items-center gap-1.5">
                     <HiCalendar className="h-3 w-3" />
                     <span>Até: {formatDateFull(dataFim)}</span>
                     <button
                        type="button"
                        aria-label="Remover filtro data final"
                        onClick={onRemoveDataFim}
                        className="hover:text-primary-900 -my-2 ml-0.5 grid size-[26px] shrink-0 place-items-center rounded"
                     >
                        <HiX className="h-3 w-3" />
                     </button>
                  </div>
               </Badge>
            )}

            {anv.length > 0 && (
               <Badge color="primary">
                  <div className="flex items-center gap-1.5">
                     <MdFlightTakeoff className="h-3 w-3" />
                     <span>Aeronave: {anv.join(", ")}</span>
                     <button
                        type="button"
                        aria-label="Remover filtro aeronave"
                        onClick={onRemoveAnv}
                        className="hover:text-primary-900 -my-2 ml-0.5 grid size-[26px] shrink-0 place-items-center rounded"
                     >
                        <HiX className="h-3 w-3" />
                     </button>
                  </div>
               </Badge>
            )}

            {origem && (
               <Badge color="primary">
                  <div className="flex items-center gap-1.5">
                     <MdFlightTakeoff className="h-3 w-3" />
                     <span>Origem: {origem}</span>
                     <button
                        type="button"
                        aria-label="Remover filtro origem"
                        onClick={onRemoveOrigem}
                        className="hover:text-primary-900 -my-2 ml-0.5 grid size-[26px] shrink-0 place-items-center rounded"
                     >
                        <HiX className="h-3 w-3" />
                     </button>
                  </div>
               </Badge>
            )}

            {destino && (
               <Badge color="primary">
                  <div className="flex items-center gap-1.5">
                     <MdFlightLand className="h-3 w-3" />
                     <span>Destino: {destino}</span>
                     <button
                        type="button"
                        aria-label="Remover filtro destino"
                        onClick={onRemoveDestino}
                        className="hover:text-primary-900 -my-2 ml-0.5 grid size-[26px] shrink-0 place-items-center rounded"
                     >
                        <HiX className="h-3 w-3" />
                     </button>
                  </div>
               </Badge>
            )}

            {trip && (
               <Badge color="primary">
                  <div className="flex items-center gap-1.5">
                     <HiUser className="h-3 w-3" />
                     <span>Tripulante: {trip}</span>
                     <button
                        type="button"
                        aria-label="Remover filtro tripulante"
                        onClick={onRemoveTrip}
                        className="hover:text-primary-900 -my-2 ml-0.5 grid size-[26px] shrink-0 place-items-center rounded"
                     >
                        <HiX className="h-3 w-3" />
                     </button>
                  </div>
               </Badge>
            )}

            {trip && funcao && (
               <Badge color="primary">
                  <div className="flex items-center gap-1.5">
                     <span>Função: {funcao.toUpperCase()}</span>
                     <button
                        type="button"
                        aria-label="Remover filtro função"
                        onClick={onRemoveFuncao}
                        className="hover:text-primary-900 -my-2 ml-0.5 grid size-[26px] shrink-0 place-items-center rounded"
                     >
                        <HiX className="h-3 w-3" />
                     </button>
                  </div>
               </Badge>
            )}

            {esfAerId && (
               <Badge color="primary">
                  <div className="flex items-center gap-1.5">
                     <MdBarChart className="h-3 w-3" />
                     <span>ESF: {esfAerLabel}</span>
                     <button
                        type="button"
                        aria-label="Remover filtro esforço aéreo"
                        onClick={onRemoveEsfAer}
                        className="hover:text-primary-900 -my-2 ml-0.5 grid size-[26px] shrink-0 place-items-center rounded"
                     >
                        <HiX className="h-3 w-3" />
                     </button>
                  </div>
               </Badge>
            )}

            {tipoMissao.length > 0 && (
               <Badge color="primary">
                  <div className="flex items-center gap-1.5">
                     <span>Tipo de missão: {tipoMissao.join(", ")}</span>
                     <button
                        type="button"
                        aria-label="Remover filtro tipo missão"
                        onClick={onRemoveTipoMissao}
                        className="hover:text-primary-900 -my-2 ml-0.5 grid size-[26px] shrink-0 place-items-center rounded"
                     >
                        <HiX className="h-3 w-3" />
                     </button>
                  </div>
               </Badge>
            )}
         </div>
      </div>
   );
}
