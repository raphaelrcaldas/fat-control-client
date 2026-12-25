"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { memo, useMemo, useState } from "react";
import { TextInput, Button } from "flowbite-react";
import { HiSearch, HiX } from "react-icons/hi";
import { MdFilterList } from "react-icons/md";
import clsx from "clsx";
import { MultiSelect } from "@/components/MultiSelect";
import { postoGradRecords } from "@/constants/militar";
import { useFuncoes } from "@/hooks/queries";

const PG_OPTIONS = postoGradRecords.map((pg) => ({
   value: pg.short,
   label: pg.mid,
}));

interface FiltersProps {
   search: string;
   onSearchChange: (value: string) => void;
   filterPG: string[];
   onFilterPGChange: (value: string[]) => void;
   filterFunc: string[];
   onFilterFuncChange: (value: string[]) => void;
   totalCount: number;
   filteredCount: number;
   isLoading: boolean;
   /** Falha sem dado: "Exibindo 0 de 0" diria que a lista é vazia. */
   semDados: boolean;
   hasActiveFilters: boolean;
   onClearFilters: () => void;
}

/**
 * Busca e recortes da listagem.
 *
 * O filtro de status não mora aqui — ele é o próprio resumo (ver SummaryBar),
 * para o número e a ação serem a mesma coisa.
 *
 * No mobile os dois seletores ficam atrás do botão "Filtros": empilhados eles
 * ocupavam meia tela antes da primeira linha da lista. No desktop (md+) o
 * wrapper vira `contents` e eles voltam a dividir a linha com a busca.
 */
const Filters = memo(function Filters({
   search,
   onSearchChange,
   filterPG,
   onFilterPGChange,
   filterFunc,
   onFilterFuncChange,
   totalCount,
   filteredCount,
   isLoading,
   semDados,
   hasActiveFilters,
   onClearFilters,
}: FiltersProps) {
   const [showFilters, setShowFilters] = useState(false);
   const { principais } = useFuncoes();
   const funcOptions = useMemo(
      () => principais.map((f) => ({ value: f.cod, label: f.nome })),
      [principais]
   );

   const activeCount = filterPG.length + filterFunc.length;

   return (
      <>
         <div className="flex flex-col gap-3 p-3.5 md:flex-row md:flex-wrap md:items-center">
            <div className="flex gap-2 md:min-w-0 md:flex-1">
               <div className="min-w-0 flex-1">
                  <TextInput
                     sizing="sm"
                     theme={CAMPO_COMPACTO}
                     disabled={isLoading}
                     icon={HiSearch}
                     placeholder="Buscar por nome..."
                     value={search}
                     onChange={(e) => onSearchChange(e.target.value)}
                  />
               </div>
               <Button
                  disabled={isLoading}
                  type="button"
                  size="sm"
                  color={activeCount > 0 ? "primary" : "light"}
                  onClick={() => setShowFilters((v) => !v)}
                  aria-expanded={showFilters}
                  aria-controls="crm-filtros"
                  className="h-auto shrink-0 px-3 text-xs md:hidden"
               >
                  <span className="flex items-center gap-1.5">
                     <MdFilterList className="h-4 w-4" />
                     Filtros
                     {activeCount > 0 && <span>({activeCount})</span>}
                  </span>
               </Button>
            </div>

            <div
               id="crm-filtros"
               className={clsx(
                  "flex-col gap-3 md:contents",
                  showFilters ? "flex" : "hidden"
               )}
            >
               <MultiSelect
                  sizing="sm"
                  disabled={isLoading}
                  options={PG_OPTIONS}
                  selected={filterPG}
                  onChange={onFilterPGChange}
                  placeholder="P/G"
                  className="md:w-40"
               />

               <MultiSelect
                  sizing="sm"
                  disabled={isLoading}
                  options={funcOptions}
                  selected={filterFunc}
                  onChange={onFilterFuncChange}
                  placeholder="Função"
                  className="md:w-40"
               />
            </div>
         </div>

         {(!semDados || hasActiveFilters) && (
            <div className="flex min-h-10 items-center justify-between border-t border-slate-200 bg-gray-50 px-3.5 py-2 text-xs">
               {isLoading ? (
                  <div aria-hidden>
                     <div
                        aria-hidden
                        className="h-4 w-40 animate-pulse rounded bg-slate-200"
                     />
                  </div>
               ) : (
                  <>
                     {!semDados && (
                        <div className="flex items-center gap-3.5">
                           <span className="text-gray-600">
                              Exibindo{" "}
                              <strong className="text-gray-900">
                                 {filteredCount}
                              </strong>{" "}
                              de{" "}
                              <strong className="text-gray-900">
                                 {totalCount}
                              </strong>{" "}
                              militares
                           </span>
                        </div>
                     )}
                     {/* Sempre aqui enquanto houver filtro, inclusive sem
                         resultado: o botão não muda de lugar quando a lista
                         zera, que é quando mais se procura por ele. */}
                     {hasActiveFilters && (
                        <Button
                           type="button"
                           size="xs"
                           color="light"
                           onClick={onClearFilters}
                        >
                           <HiX className="mr-1.5 h-4 w-4" />
                           Limpar filtros
                        </Button>
                     )}
                  </>
               )}
            </div>
         )}
      </>
   );
});

export default Filters;
