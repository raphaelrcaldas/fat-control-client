"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { useState } from "react";
import { TextInput, Button } from "flowbite-react";
import { HiSearch, HiX } from "react-icons/hi";
import { MdFilterList } from "react-icons/md";
import clsx from "clsx";
import { MultiSelect } from "@/components/MultiSelect";
import { SegmentedControl } from "@/components/SegmentedControl";
import type { CartaoPresenca } from "../utils/listagem";

const CARTAO_OPTIONS: { label: string; value: CartaoPresenca }[] = [
   { label: "Todos", value: "all" },
   { label: "Com", value: "com" },
   { label: "Sem", value: "sem" },
];

interface FiltersProps {
   busca: string;
   onBuscaChange: (value: string) => void;
   /** Derivadas dos dados: só os P/G que existem na lista. */
   pgOptions: { value: string; label: string }[];
   filterPG: string[];
   onFilterPGChange: (value: string[]) => void;
   cartao: CartaoPresenca;
   onCartaoChange: (value: CartaoPresenca) => void;
   totalCount: number;
   filteredCount: number;
   isLoading: boolean;
   /**
    * Falha sem nenhum dado em cache: controles desabilitados e sem contador —
    * "Exibindo 0 de 0" ao lado do alerta de erro diria que a lista é vazia.
    */
   semDados?: boolean;
   hasActiveFilters: boolean;
   onClearFilters: () => void;
}

/**
 * Busca e recortes da listagem — espelha os filtros de
 * `aeromedica/cartoes-saude`.
 *
 * O filtro de validade não mora aqui: é o próprio resumo (SummaryBar), para o
 * número e a ação serem a mesma coisa. Aqui fica quem é o piloto (busca, P/G)
 * e se ele tem cartão.
 *
 * No celular P/G e Cartão ficam atrás do botão "Filtros"; no desktop (md+) o
 * wrapper vira `contents` e eles dividem a linha com a busca.
 */
export default function Filters({
   busca,
   onBuscaChange,
   pgOptions,
   filterPG,
   onFilterPGChange,
   cartao,
   onCartaoChange,
   totalCount,
   filteredCount,
   isLoading,
   semDados = false,
   hasActiveFilters,
   onClearFilters,
}: FiltersProps) {
   const [showFilters, setShowFilters] = useState(false);
   const activeCount = filterPG.length + (cartao !== "all" ? 1 : 0);
   const bloqueado = isLoading || semDados;

   return (
      <>
         <div className="flex flex-col gap-3 p-3 md:flex-row md:flex-wrap md:items-center">
            <div className="flex gap-2 md:min-w-64 md:flex-1 md:basis-64">
               <div className="min-w-0 flex-1">
                  <TextInput
                     disabled={bloqueado}
                     icon={HiSearch}
                     type="search"
                     aria-label="Buscar piloto"
                     placeholder="Buscar por nome ou SARAM..."
                     value={busca}
                     onChange={(e) => onBuscaChange(e.target.value)}
                     sizing="sm"
                     theme={CAMPO_COMPACTO}
                  />
               </div>
               <Button
                  disabled={bloqueado}
                  type="button"
                  color={activeCount > 0 ? "primary" : "light"}
                  onClick={() => setShowFilters((v) => !v)}
                  aria-expanded={showFilters}
                  aria-controls="cartoes-instrucao-filtros"
                  // `h-auto`: estica até a altura da busca, ao lado.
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
               id="cartoes-instrucao-filtros"
               className={clsx(
                  "flex-col gap-3 md:contents",
                  showFilters ? "flex" : "hidden"
               )}
            >
               <MultiSelect
                  disabled={bloqueado}
                  options={pgOptions}
                  selected={filterPG}
                  onChange={onFilterPGChange}
                  sizing="sm"
                  placeholder="P/G"
                  ariaLabel="Posto/graduação"
                  className="min-w-0 md:w-44"
               />

               {/* Rótulo visível: "Com" e "Sem" sozinhos não dizem do quê. O
                   nome acessível vem da `legend` do SegmentedControl, por isso
                   o rótulo fica fora da árvore. */}
               {/* SegmentedControl não tem `disabled`: na carga, `inert`
                   tira o trilho do clique e do Tab. */}
               <div
                  inert={bloqueado}
                  className={clsx(
                     "flex items-center gap-2",
                     bloqueado && "opacity-50"
                  )}
               >
                  <span
                     aria-hidden
                     className="shrink-0 text-xs font-medium text-slate-600"
                  >
                     Cartão
                  </span>
                  <SegmentedControl
                     sizing="sm"
                     options={CARTAO_OPTIONS}
                     value={cartao}
                     onChange={onCartaoChange}
                     ariaLabel="Cartão de instrução"
                     className="flex-1 md:flex-none"
                  />
               </div>
            </div>
         </div>

         {/* Contador: renderizado também na carga (com o número em bloco), para
             a lista não descer quando os dados chegam. `min-h`: o "Limpar
             filtros" é mais alto que o texto. */}
         {!semDados && (
            <div className="flex min-h-10 items-center justify-between border-t border-slate-200 bg-gray-50 px-3 py-1.5 text-xs">
               {isLoading ? (
                  <div
                     aria-hidden
                     className="h-4 w-44 animate-pulse rounded bg-slate-200"
                  />
               ) : (
                  <span className="text-gray-600">
                     Exibindo{" "}
                     <strong className="text-gray-900 tabular-nums">
                        {filteredCount}
                     </strong>{" "}
                     de{" "}
                     <strong className="text-gray-900 tabular-nums">
                        {totalCount}
                     </strong>{" "}
                     pilotos
                  </span>
               )}
               {!isLoading && hasActiveFilters && (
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
            </div>
         )}
      </>
   );
}
