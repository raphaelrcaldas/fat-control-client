"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { Label, TextInput } from "flowbite-react";
import { clsx } from "clsx";
import {
   HiDocumentText,
   HiHashtag,
   HiClipboardList,
   HiUser,
   HiCalendar,
   HiTag,
} from "react-icons/hi";
import { DateFilterInput } from "@/components/DateFilterInput";
import { MultiSelect } from "@/components/MultiSelect";
import { PagamentosFilters } from "../hooks/usePagamentosFilters";

/** `id` do painel: o botão que o abre e fecha aponta para ele (`aria-controls`). */
export const PAINEL_FILTROS_ID = "pagamentos-filtros-painel";

type Props = {
   filters: PagamentosFilters;
   show: boolean;
};

export function FiltersPanel({ filters, show }: Props) {
   const {
      tipoDocExibido,
      tipoExibido,
      sitExibido,
      dataInicio,
      dataFim,
      dataInicioExibida,
      dataFimExibida,
      localNDoc,
      localUserSearch,
      setTipoDoc,
      setSelectedTipo,
      setSelectedSit,
      handleNDocChange,
      handleUserSearchChange,
      commitDataInicio,
      commitDataFim,
   } = filters;

   return (
      <section
         id={PAINEL_FILTROS_ID}
         inert={!show}
         className={clsx(
            "grid transition-[grid-template-rows] duration-300 ease-in-out",
            show ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
         )}
      >
         <div className="overflow-hidden">
            <div className="rounded border border-slate-200 bg-white px-4 py-3">
               <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
                  {/* Tipo da Ordem */}
                  <div>
                     <Label className="mb-1 flex items-center gap-1.5 text-xs text-gray-600">
                        <HiDocumentText className="text-gray-500" />
                        Tipo da Ordem
                     </Label>
                     <MultiSelect
                        options={[
                           { value: "om", label: "Missão" },
                           { value: "os", label: "Serviço" },
                        ]}
                        selected={tipoDocExibido}
                        onChange={setTipoDoc}
                        placeholder="Todos"
                        sizing="sm"
                     />
                  </div>

                  {/* Nº da Ordem */}
                  <div>
                     <Label
                        htmlFor="pg-n-ordem"
                        className="mb-1 flex items-center gap-1.5 text-xs text-gray-600"
                     >
                        <HiHashtag className="text-gray-500" />
                        Nº da Ordem
                     </Label>
                     <TextInput
                        id="pg-n-ordem"
                        type="text"
                        value={localNDoc}
                        onChange={(e) => handleNDocChange(e.target.value)}
                        onKeyDown={(e) => {
                           if (!(
                              (e.key >= "0" && e.key <= "9") ||
                              [
                                 "Backspace",
                                 "Tab",
                                 "Delete",
                                 "ArrowLeft",
                                 "ArrowRight",
                              ].includes(e.key)
                           )) {
                              e.preventDefault();
                           }
                        }}
                        placeholder="Número"
                        sizing="sm"
                        theme={CAMPO_COMPACTO}
                     />
                  </div>

                  {/* Tipo de Missão */}
                  <div>
                     <Label className="mb-1 flex items-center gap-1.5 text-xs text-gray-600">
                        <HiClipboardList className="text-gray-500" />
                        Tipo de Missão
                     </Label>
                     <MultiSelect
                        options={[
                           { value: "tal", label: "TAL" },
                           { value: "adm", label: "ADM" },
                           { value: "opr", label: "OPR" },
                        ]}
                        selected={tipoExibido}
                        onChange={setSelectedTipo}
                        placeholder="Todos"
                        sizing="sm"
                     />
                  </div>

                  {/* Situação */}
                  <div>
                     <Label className="mb-1 flex items-center gap-1.5 text-xs text-gray-600">
                        <HiTag className="text-gray-500" />
                        Situação
                     </Label>
                     <MultiSelect
                        options={[
                           { value: "d", label: "Diária" },
                           { value: "c", label: "Comissionado" },
                           { value: "g", label: "Grat Rep" },
                        ]}
                        selected={sitExibido}
                        onChange={setSelectedSit}
                        placeholder="Todos"
                        sizing="sm"
                     />
                  </div>

                  {/* Militar */}
                  <div>
                     <Label
                        htmlFor="pg-militar"
                        className="mb-1 flex items-center gap-1.5 text-xs text-gray-600"
                     >
                        <HiUser className="text-gray-500" />
                        Militar
                     </Label>
                     <TextInput
                        id="pg-militar"
                        type="text"
                        value={localUserSearch}
                        onChange={(e) => handleUserSearchChange(e.target.value)}
                        placeholder="Nome completo ou de guerra"
                        sizing="sm"
                        theme={CAMPO_COMPACTO}
                     />
                  </div>

                  {/* Data Afastamento */}
                  <div>
                     <Label
                        htmlFor="pg-afastamento"
                        className="mb-1 flex items-center gap-1.5 text-xs text-gray-600"
                     >
                        <HiCalendar className="text-gray-500" />
                        Afastamento
                     </Label>
                     <DateFilterInput
                        id="pg-afastamento"
                        value={dataInicioExibida}
                        // `min`/`max` pelo valor da URL: o arrasto da outra data
                        // acontece no commit, não durante a digitação.
                        max={dataFim || undefined}
                        onCommit={commitDataInicio}
                     />
                  </div>

                  {/* Data Regresso */}
                  <div>
                     <Label
                        htmlFor="pg-regresso"
                        className="mb-1 flex items-center gap-1.5 text-xs text-gray-600"
                     >
                        <HiCalendar className="text-gray-500" />
                        Regresso
                     </Label>
                     <DateFilterInput
                        id="pg-regresso"
                        value={dataFimExibida}
                        min={dataInicio || undefined}
                        onCommit={commitDataFim}
                     />
                  </div>
               </div>
            </div>
         </div>
      </section>
   );
}
