"use client";

import { memo } from "react";
import { Label, Select, TextInput } from "flowbite-react";
import { MdSearch } from "react-icons/md";
import { DateFilterInput } from "@/components/DateFilterInput";
import { MultiSelect } from "@/components/MultiSelect";
import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { SearchableSelect } from "@/components/SearchableSelect";
import { useFuncoes } from "@/hooks/queries";

interface SelectOption {
   value: string;
   label: string;
}

/**
 * Os valores recebidos são os EXIBIDOS (a escolha do operador e o texto dos
 * campos), que mudam na hora; a URL só os alcança no commit.
 */
interface EtapasFilterPanelProps {
   dataIni: string;
   dataFim: string;
   anv: string[];
   tipoMissao: string[];
   esfAerId: string;
   filterOrigem: string;
   setFilterOrigem: (v: string) => void;
   filterDestino: string;
   setFilterDestino: (v: string) => void;
   filterTrip: string;
   setFilterTrip: (v: string) => void;
   filterFuncao: string;
   onFuncaoChange: (v: string) => void;
   onEsfAerChange: (v: string) => void;
   esfAerOptions: SelectOption[];
   aeronaveOptions: SelectOption[];
   tipoMissaoOptions: SelectOption[];
   onDataIniChange: (v: string) => boolean;
   onDataFimChange: (v: string) => boolean;
   onMultiSelectChange: (key: string, values: string[]) => void;
   hasActiveFilters: boolean;
   onClearFilters: () => void;
}

export const EtapasFilterPanel = memo(function EtapasFilterPanel({
   dataIni,
   dataFim,
   anv,
   tipoMissao,
   esfAerId,
   filterOrigem,
   setFilterOrigem,
   filterDestino,
   setFilterDestino,
   filterTrip,
   setFilterTrip,
   filterFuncao,
   onFuncaoChange,
   onEsfAerChange,
   esfAerOptions,
   aeronaveOptions,
   tipoMissaoOptions,
   onDataIniChange,
   onDataFimChange,
   onMultiSelectChange,
   hasActiveFilters,
   onClearFilters,
}: EtapasFilterPanelProps) {
   const { funcoes } = useFuncoes();
   return (
      <div
         id="filtros-panel"
         className="border-t border-gray-200 bg-gray-50 p-3.5"
      >
         {/* Grid de 6 colunas SO no mobile, onde o `flex-wrap` acomodava os
             campos pela largura fixa de cada um e produzia linhas
             desbalanceadas (origem sozinha ao lado das datas, tripulante
             espremido ao lado do tipo de missao). Seis divide exato por 2 e
             por 3, que sao as duas unicas divisoes usadas aqui.

             A partir do `sm` volta tudo ao flex-wrap com as larguras fixas:
             ali a acomodacao automatica funciona e o grid so engessaria. Por
             isso cada campo carrega `col-span-*` e o `sm:col-auto` que o
             desliga. */}
         <div className="grid grid-cols-6 gap-2 sm:flex sm:flex-wrap">
            <div className="col-span-3 sm:col-auto sm:w-28">
               <Label
                  htmlFor="filtro-data-ini"
                  className="mb-1 block text-xs font-medium text-gray-700"
               >
                  Data inicial
               </Label>
               <DateFilterInput
                  id="filtro-data-ini"
                  value={dataIni}
                  max={dataFim}
                  onCommit={onDataIniChange}
               />
            </div>

            <div className="col-span-3 sm:col-auto sm:w-28">
               <Label
                  htmlFor="filtro-data-fim"
                  className="mb-1 block text-xs font-medium text-gray-700"
               >
                  Data final
               </Label>
               <DateFilterInput
                  id="filtro-data-fim"
                  value={dataFim}
                  min={dataIni}
                  onCommit={onDataFimChange}
               />
            </div>

            <div className="col-span-2 sm:col-auto sm:w-18">
               <Label
                  htmlFor="filtro-origem"
                  className="mb-1 block text-xs font-medium text-gray-700"
               >
                  Origem
               </Label>
               <TextInput
                  id="filtro-origem"
                  placeholder="SBPA"
                  value={filterOrigem}
                  onChange={(e) =>
                     setFilterOrigem(e.target.value.slice(0, 4).toUpperCase())
                  }
                  sizing="sm"
                  theme={CAMPO_COMPACTO}
                  maxLength={4}
               />
            </div>

            <div className="col-span-2 sm:col-auto sm:w-18">
               <Label
                  htmlFor="filtro-destino"
                  className="mb-1 block text-xs font-medium text-gray-700"
               >
                  Destino
               </Label>
               <TextInput
                  id="filtro-destino"
                  placeholder="SBBE"
                  value={filterDestino}
                  onChange={(e) =>
                     setFilterDestino(e.target.value.slice(0, 4).toUpperCase())
                  }
                  sizing="sm"
                  theme={CAMPO_COMPACTO}
                  maxLength={4}
               />
            </div>

            <div className="col-span-2 sm:col-auto sm:w-24">
               <Label className="mb-1 block text-xs font-medium text-gray-700">
                  Aeronave
               </Label>
               <MultiSelect
                  options={aeronaveOptions}
                  selected={anv}
                  onChange={(values) => onMultiSelectChange("anv", values)}
                  placeholder="Todas"
                  sizing="sm"
                  ariaLabel="Aeronave"
               />
            </div>

            <div className="col-span-6 sm:col-auto sm:w-64">
               <Label
                  htmlFor="filtro-esf-aer"
                  className="mb-1 block text-xs font-medium text-gray-700"
               >
                  Esforço Aéreo
               </Label>
               <SearchableSelect
                  id="filtro-esf-aer"
                  options={esfAerOptions}
                  value={esfAerId}
                  onChange={onEsfAerChange}
                  placeholder="Todos"
                  sizing="sm"
                  clearable
               />
            </div>

            <div className="col-span-6 sm:col-auto sm:w-44">
               <Label className="mb-1 block text-xs font-medium text-gray-700">
                  Tipo de Missão
               </Label>
               <MultiSelect
                  options={tipoMissaoOptions}
                  selected={tipoMissao}
                  onChange={(values) =>
                     onMultiSelectChange("tipo_missao_cod", values)
                  }
                  placeholder="Todos"
                  sizing="sm"
                  ariaLabel="Tipo de missão"
               />
            </div>

            <div className="col-span-6 sm:col-auto sm:flex-1">
               <Label
                  htmlFor="filtro-trip-search"
                  className="mb-1 block text-xs font-medium text-gray-700"
               >
                  Tripulante
               </Label>
               <div className="focus-within:border-primary-500 focus-within:ring-primary-500 flex overflow-hidden rounded border border-gray-300 bg-white focus-within:ring-2">
                  <Select
                     value={filterFuncao}
                     onChange={(e) => onFuncaoChange(e.target.value)}
                     disabled={!filterTrip}
                     aria-label="Função do tripulante"
                     title={
                        filterTrip
                           ? "Restringe a busca à função selecionada"
                           : "Digite um trigrama ou nome para filtrar por função"
                     }
                     sizing="sm"
                     theme={CAMPO_COMPACTO}
                     className="[&_select]:w-14 [&_select]:rounded-none [&_select]:border-0 [&_select]:border-r [&_select]:border-gray-300 [&_select]:bg-transparent [&_select]:shadow-none [&_select]:focus:border-gray-300 [&_select]:focus:ring-0 [&_select]:disabled:cursor-not-allowed [&_select]:disabled:opacity-50"
                  >
                     <option value="">--</option>
                     {funcoes.map((f) => (
                        <option key={f.cod} value={f.cod}>
                           {f.cod.toUpperCase()}
                        </option>
                     ))}
                  </Select>
                  <TextInput
                     id="filtro-trip-search"
                     icon={MdSearch}
                     placeholder="Buscar trigrama ou nome de guerra ..."
                     value={filterTrip}
                     onChange={(e) => setFilterTrip(e.target.value)}
                     sizing="sm"
                     theme={CAMPO_COMPACTO}
                     className="flex-1 [&_input]:rounded-none [&_input]:border-0 [&_input]:bg-transparent [&_input]:shadow-none [&_input]:focus:border-0 [&_input]:focus:ring-0"
                  />
               </div>
            </div>
         </div>

         {/* So no mobile: ali a fita de chips com "Limpar todos" fica oculta
             (`ActiveFilterTags`), e sem este botao o unico jeito de limpar era
             o estado vazio da lista. No `sm+` a fita existe — nao duplicar. */}
         {hasActiveFilters && (
            <div className="mt-2 flex justify-end sm:hidden">
               <button
                  type="button"
                  onClick={onClearFilters}
                  className="focus-visible:outline-primary-600 min-h-[24px] rounded px-2 py-1 text-xs leading-5 font-medium text-slate-500 underline-offset-2 outline-none hover:text-slate-800 hover:underline focus-visible:outline-[2px] focus-visible:outline-offset-[2px] focus-visible:[outline-style:solid]"
               >
                  Limpar filtros
               </button>
            </div>
         )}
      </div>
   );
});
