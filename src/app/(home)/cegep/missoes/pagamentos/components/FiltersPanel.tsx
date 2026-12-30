"use client";

import { DateFilterInput } from "@/components/DateFilterInput";
import { MultiSelect } from "@/components/MultiSelect";
import { Input } from "@/components/ui/input";
import { NumeroOrdemInput } from "../../components/NumeroOrdemInput";
import {
   Campo,
   PainelFiltros,
   useJanelaFiltros,
} from "../../components/PainelFiltros";
import { PagamentosFilters } from "../hooks/usePagamentosFilters";

/** `id` do painel: o botão que o abre e fecha aponta para ele (`aria-controls`). */
export const PAINEL_FILTROS_ID = "pagamentos-filtros-painel";

type Props = {
   filters: PagamentosFilters;
   /** Painel recolhível aberto (telas largas). */
   show: boolean;
   /** Com ela, abaixo de `lg`, os campos vão para uma janela. */
   janela: ReturnType<typeof useJanelaFiltros> & {
      /** Botão que a fecha: "Ver 37 registros". */
      resultado: string;
   };
};

export function FiltersPanel({ filters, show, janela }: Props) {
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
      hasActiveFilters,
      clearFilters,
   } = filters;

   return (
      <PainelFiltros
         id={PAINEL_FILTROS_ID}
         show={show}
         janela={janela}
         hasActiveFilters={hasActiveFilters}
         onClear={clearFilters}
      >
         {/* Abaixo de `lg` é a janela, de duas colunas. */}
         <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-7">
            <Campo rotulo="Tipo da Ordem">
               <MultiSelect
                  ariaLabel="Tipo da Ordem"
                  options={[
                     { value: "om", label: "Missão" },
                     { value: "os", label: "Serviço" },
                  ]}
                  selected={tipoDocExibido}
                  onChange={setTipoDoc}
                  placeholder="Todos"
                  sizing="sm"
               />
            </Campo>
            <Campo rotulo="Nº da Ordem" htmlFor="pg-n-ordem">
               <NumeroOrdemInput
                  id="pg-n-ordem"
                  value={localNDoc}
                  onChange={handleNDocChange}
               />
            </Campo>
            <Campo rotulo="Tipo de Missão">
               <MultiSelect
                  ariaLabel="Tipo de Missão"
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
            </Campo>
            <Campo rotulo="Situação">
               <MultiSelect
                  ariaLabel="Situação"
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
            </Campo>
            <Campo
               rotulo="Militar"
               htmlFor="pg-militar"
               className="col-span-2 lg:col-span-1"
            >
               <Input
                  id="pg-militar"
                  value={localUserSearch}
                  onChange={(e) => handleUserSearchChange(e.target.value)}
                  placeholder="Nome completo ou de guerra"
               />
            </Campo>
            <Campo rotulo="Afastamento de" htmlFor="pg-afastamento">
               <DateFilterInput
                  id="pg-afastamento"
                  value={dataInicioExibida}
                  // `min`/`max` pelo valor da URL: o arrasto da outra data
                  // acontece no commit, não durante a digitação.
                  max={dataFim || undefined}
                  onCommit={commitDataInicio}
               />
            </Campo>
            <Campo rotulo="Afastamento até" htmlFor="pg-regresso">
               <DateFilterInput
                  id="pg-regresso"
                  value={dataFimExibida}
                  min={dataInicio || undefined}
                  onCommit={commitDataFim}
               />
            </Campo>
         </div>
      </PainelFiltros>
   );
}
