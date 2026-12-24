"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { useState, useEffect, useId } from "react";
import { TextInput } from "flowbite-react";
import { HiChevronDown, HiChevronUp } from "react-icons/hi";
import clsx from "clsx";
import { FiltrosOrdem } from "../types";
import {
   STATUS_OPTIONS as statusOptions,
   STATUS_LABELS as statusLabels,
   type StatusType,
} from "@/constants/ops/ordens-missao/status";
import { useEtiquetas } from "@/hooks/queries";
import { DateFilterInput } from "@/components/DateFilterInput";
import { MultiSelect } from "@/components/MultiSelect";
import { formatDateFull, isDataIsoValida } from "utils/dateHandler";
import { EtiquetaChip } from "@/components/etiqueta/EtiquetaChip";

// Status disponíveis para filtro (sem rascunho, pois tem tab própria)
const statusOptionsAprovadas = statusOptions.filter((s) => s !== "rascunho");

interface FiltrosOrdemProps {
   /**
    * O que a tela mostra (busca digitada e escolhas ainda não comitadas), não
    * a URL: o pai guarda os valores otimistas para o "Limpar" zerá-los junto.
    */
   filtros: FiltrosOrdem;
   /**
    * Emite SÓ o campo que mudou. Um objeto completo regravaria os outros campos
    * como este componente os viu no render, desfazendo escolhas ainda não
    * comitadas — e, comparado com a URL, descartaria o desfazer de uma delas.
    */
   onFiltrosChange: (patch: Partial<FiltrosOrdem>) => void;
   onClearFiltros: () => void;
   // Valores default de período — não contam como filtro ativo
   defaultDates?: { dataInicio: string; dataFim: string };
}

export function FiltrosOrdemComponent({
   filtros,
   onFiltrosChange,
   onClearFiltros,
   defaultDates,
}: FiltrosOrdemProps) {
   const [expanded, setExpanded] = useState(false);
   const painelId = useId();
   const [allowOverflow, setAllowOverflow] = useState(false);

   // TanStack Query - cache automatico
   const etiquetasQuery = useEtiquetas();
   const allLabels = etiquetasQuery.data ?? [];

   // Status e etiquetas: `filtros` já traz o valor exibido (o pai os guarda
   // otimistas), então badges, chips e controles mostram a escolha na hora.
   const statusSel = filtros.status;
   const etiquetasSel = filtros.etiquetas_ids;
   const escolherStatus = (v: string[]) => onFiltrosChange({ status: v });
   const escolherEtiquetas = (ids: number[]) =>
      onFiltrosChange({ etiquetas_ids: ids });

   // Libera o overflow após a animação de expansão terminar
   useEffect(() => {
      if (expanded) {
         const timer = setTimeout(() => setAllowOverflow(true), 300);
         return () => clearTimeout(timer);
      } else {
         setAllowOverflow(false);
      }
   }, [expanded]);

   // Datas iguais ao default não contam como filtro ativo
   const isDataInicioCustom =
      !!filtros.dataInicio && filtros.dataInicio !== defaultDates?.dataInicio;
   const isDataFimCustom =
      !!filtros.dataFim && filtros.dataFim !== defaultDates?.dataFim;

   // Fim antes do início retorna lista vazia sem explicação — avisar
   const intervaloInvalido =
      !!filtros.dataInicio &&
      !!filtros.dataFim &&
      filtros.dataInicio > filtros.dataFim;

   // O campo de data só entrega data completa e válida (ver
   // `DateFilterInput`): "" e anos parciais da digitação nunca chegam à URL,
   // onde virariam o default.
   const commitData = (campo: "dataInicio" | "dataFim", valor: string) => {
      if (!isDataIsoValida(valor)) return false;
      onFiltrosChange({ [campo]: valor });
      return true;
   };

   // Lista de filtros ativos para badges
   const hasActiveFilters = !!(
      filtros.busca ||
      statusSel.length > 0 ||
      isDataInicioCustom ||
      isDataFimCustom ||
      etiquetasSel.length > 0
   );

   return (
      <div
         className={clsx(
            "rounded border border-gray-200 bg-white shadow",
            allowOverflow ? "overflow-visible" : "overflow-hidden"
         )}
      >
         <div className="flex w-full items-center justify-between p-4">
            <button
               type="button"
               onClick={() => setExpanded(!expanded)}
               aria-expanded={expanded}
               aria-controls={painelId}
               className="-my-2 flex min-w-0 flex-1 flex-wrap items-center gap-2 py-2 text-left transition-colors"
            >
               <span className="text-xs font-bold tracking-wider text-gray-500 uppercase">
                  Filtros
               </span>

               {/* Active Filters Badges */}
               {hasActiveFilters && (
                  <>
                     {filtros.busca && (
                        <span className="bg-primary-100 text-primary-700 rounded-full px-2 py-0.5 text-xs font-medium">
                           Busca: {filtros.busca}
                        </span>
                     )}

                     {isDataInicioCustom && (
                        <span className="bg-primary-100 text-primary-700 rounded-full px-2 py-0.5 text-xs font-medium">
                           Início: {formatDateFull(filtros.dataInicio)}
                        </span>
                     )}

                     {isDataFimCustom && (
                        <span className="bg-primary-100 text-primary-700 rounded-full px-2 py-0.5 text-xs font-medium">
                           Fim: {formatDateFull(filtros.dataFim)}
                        </span>
                     )}

                     {/* Status selecionados */}
                     {statusSel.map((s) => (
                        <span
                           key={s}
                           className="bg-primary-100 text-primary-700 rounded-full px-2 py-0.5 text-xs font-medium"
                        >
                           {statusLabels[s as StatusType] || s}
                        </span>
                     ))}

                     {/* Etiquetas selecionadas */}
                     {etiquetasSel.map((id) => {
                        const etiqueta = allLabels.find((e) => e.id === id);
                        if (!etiqueta) return null;
                        return (
                           <EtiquetaChip
                              key={id}
                              etiqueta={etiqueta}
                              size="sm"
                           />
                        );
                     })}
                  </>
               )}
            </button>
            <div className="flex shrink-0 items-center gap-3">
               {hasActiveFilters && (
                  <button
                     type="button"
                     onClick={onClearFiltros}
                     className="focus-visible:outline-primary-600 min-h-[24px] px-1 text-xs text-gray-600 transition-colors hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2"
                  >
                     Limpar
                  </button>
               )}
               <button
                  type="button"
                  onClick={() => setExpanded(!expanded)}
                  aria-expanded={expanded}
                  aria-controls={painelId}
                  className="focus-visible:outline-primary-600 -m-1 grid place-items-center rounded p-1 focus-visible:outline-2 focus-visible:outline-offset-2"
                  aria-label={
                     expanded ? "Recolher filtros" : "Expandir filtros"
                  }
               >
                  {expanded ? (
                     <HiChevronUp className="h-5 w-5 text-gray-500" />
                  ) : (
                     <HiChevronDown className="h-5 w-5 text-gray-500" />
                  )}
               </button>
            </div>
         </div>

         <div
            id={painelId}
            inert={!expanded}
            className={clsx(
               "grid transition-[grid-template-rows,opacity] duration-300 ease-in-out",
               expanded
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"
            )}
         >
            <div
               className={clsx(
                  allowOverflow ? "overflow-visible" : "overflow-hidden"
               )}
            >
               <div className="grid grid-cols-1 gap-3 px-4 pb-4 md:grid-cols-2 lg:grid-cols-5">
                  {/* Campo de Busca - ocupa 2 colunas em lg */}
                  <div className="min-w-0 md:col-span-2 lg:col-span-2">
                     <label
                        htmlFor="om-busca"
                        className="mb-1 block text-xs font-medium text-gray-500"
                     >
                        Busca
                     </label>
                     <TextInput
                        sizing="sm"
                        theme={CAMPO_COMPACTO}
                        id="om-busca"
                        type="text"
                        placeholder="Número, ICAO, descrição ou nome de guerra..."
                        value={filtros.busca}
                        onChange={(e) =>
                           onFiltrosChange({ busca: e.target.value })
                        }
                     />
                  </div>

                  {/* Status */}
                  <div className="min-w-0">
                     <span className="mb-1 block text-xs font-medium text-gray-500">
                        Status
                     </span>
                     <MultiSelect
                        options={statusOptionsAprovadas.map((s) => ({
                           value: s,
                           label: statusLabels[s],
                        }))}
                        selected={statusSel}
                        onChange={escolherStatus}
                        placeholder="Todos"
                        ariaLabel="Status"
                        sizing="sm"
                     />
                  </div>

                  {/* Data Início */}
                  <div className="min-w-0">
                     <label
                        htmlFor="om-data-inicio"
                        className="mb-1 block text-xs font-medium text-gray-500"
                     >
                        Data Início
                     </label>
                     <DateFilterInput
                        id="om-data-inicio"
                        value={filtros.dataInicio}
                        max={filtros.dataFim || undefined}
                        sizing="sm"
                        invalid={intervaloInvalido}
                        onCommit={(valor) => commitData("dataInicio", valor)}
                     />
                  </div>

                  {/* Data Fim */}
                  <div className="min-w-0">
                     <label
                        htmlFor="om-data-fim"
                        className="mb-1 block text-xs font-medium text-gray-500"
                     >
                        Data Fim
                     </label>
                     <DateFilterInput
                        id="om-data-fim"
                        value={filtros.dataFim}
                        min={filtros.dataInicio || undefined}
                        sizing="sm"
                        invalid={intervaloInvalido}
                        onCommit={(valor) => commitData("dataFim", valor)}
                     />
                     {intervaloInvalido && (
                        <p className="mt-1 text-xs text-red-500">
                           Data fim anterior à data início
                        </p>
                     )}
                  </div>

                  {/* Etiquetas - Button-based selector */}
                  {allLabels.length > 0 && (
                     <div className="min-w-0 lg:col-span-5">
                        <span className="mb-1 block text-xs font-medium text-gray-500">
                           Etiquetas
                        </span>
                        <div className="flex flex-wrap gap-2">
                           {allLabels.map((etiqueta) => {
                              const isSelected = etiquetasSel.includes(
                                 etiqueta.id
                              );
                              return (
                                 <EtiquetaChip
                                    key={etiqueta.id}
                                    etiqueta={etiqueta}
                                    selected={isSelected}
                                    onToggle={() =>
                                       escolherEtiquetas(
                                          isSelected
                                             ? etiquetasSel.filter(
                                                  (id) => id !== etiqueta.id
                                               )
                                             : [...etiquetasSel, etiqueta.id]
                                       )
                                    }
                                 />
                              );
                           })}
                        </div>
                     </div>
                  )}
               </div>
            </div>
         </div>
      </div>
   );
}
