"use client";

import { EtiquetaChip } from "@/components/etiqueta/EtiquetaChip";
import { DateFilterInput } from "@/components/DateFilterInput";
import { MultiSelect } from "@/components/MultiSelect";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useEtiquetasMissoes } from "@/hooks/queries/useEtiquetasMissoes";
import { NumeroOrdemInput } from "../../components/NumeroOrdemInput";
import {
   Campo,
   PainelFiltros,
   ROTULO,
   useJanelaFiltros,
} from "../../components/PainelFiltros";
import {
   FiltroInternacional,
   RegistrosFilters,
} from "../hooks/useRegistrosFilters";

/** `id` do painel: o botão que o abre e fecha aponta para ele (`aria-controls`). */
export const PAINEL_FILTROS_ID = "registros-filtros-painel";

type Props = {
   filters: RegistrosFilters;
   /** Painel recolhível aberto (telas largas). */
   show: boolean;
   /** Com ela, abaixo de `lg`, os campos vão para uma janela. */
   janela: ReturnType<typeof useJanelaFiltros> & {
      /** Botão que a fecha: "Ver 37 missões". */
      resultado: string;
   };
};

export function FiltersPanel({ filters, show, janela }: Props) {
   const {
      data: etiquetasDisponiveis = [],
      isError: erroEtiquetas,
      isFetching: buscandoEtiquetas,
      refetch: recarregarEtiquetas,
   } = useEtiquetasMissoes();
   const {
      tipoDocExibido,
      tipoExibido,
      dataInicioExibida,
      dataFimExibida,
      etiquetasExibidas,
      internacionalExibido,
      setInternacional,
      localNDoc,
      localUserSearch,
      localCitySearch,
      setTipoDoc,
      setSelectedTipo,
      handleNDocChange,
      handleUserSearchChange,
      handleCitySearchChange,
      commitDataInicio,
      commitDataFim,
      toggleEtiqueta,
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
         <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 xl:grid-cols-8">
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
            <Campo rotulo="Nº da Ordem" htmlFor="reg-n-ordem">
               <NumeroOrdemInput
                  id="reg-n-ordem"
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
            <Campo rotulo="Militar" htmlFor="reg-militar">
               <Input
                  id="reg-militar"
                  value={localUserSearch}
                  onChange={(e) => handleUserSearchChange(e.target.value)}
                  placeholder="Nome de guerra"
               />
            </Campo>
            <Campo
               rotulo="Cidade"
               htmlFor="reg-cidade"
               className="col-span-2 lg:col-span-1"
            >
               <Input
                  id="reg-cidade"
                  value={localCitySearch}
                  onChange={(e) => handleCitySearchChange(e.target.value)}
                  placeholder="Município"
               />
            </Campo>
            <Campo rotulo="Afastamento" htmlFor="reg-afastamento">
               <DateFilterInput
                  id="reg-afastamento"
                  value={dataInicioExibida}
                  onCommit={commitDataInicio}
               />
            </Campo>
            <Campo rotulo="Regresso" htmlFor="reg-regresso">
               <DateFilterInput
                  id="reg-regresso"
                  value={dataFimExibida}
                  onCommit={commitDataFim}
               />
            </Campo>
            <Campo
               rotulo={
                  <>
                     <span aria-hidden>🌎</span> Internacional
                  </>
               }
               htmlFor="reg-internacional"
               className="col-span-2 lg:col-span-1"
            >
               <NativeSelect
                  id="reg-internacional"
                  value={internacionalExibido}
                  onChange={(e) =>
                     setInternacional(e.target.value as FiltroInternacional)
                  }
               >
                  <option value="">Todas</option>
                  <option value="sim">Sim</option>
                  <option value="nao">Não</option>
               </NativeSelect>
            </Campo>
         </div>

         {/* Sem a lista por falha de carga, diz por quê em vez de sumir como se
             não houvesse etiquetas. */}
         {erroEtiquetas && etiquetasDisponiveis.length === 0 && (
            <StaleNotice
               role="alert"
               className="mt-3"
               message="Não foi possível carregar as etiquetas"
               onRetry={() => recarregarEtiquetas()}
               retrying={buscandoEtiquetas}
            />
         )}
         {etiquetasDisponiveis.length > 0 && (
            <div
               role="group"
               aria-label="Filtrar por etiquetas"
               className="mt-3 flex flex-wrap items-center gap-2"
            >
               <span aria-hidden className={ROTULO}>
                  Etiquetas
               </span>
               {etiquetasDisponiveis.map((etiqueta, index) => (
                  <EtiquetaChip
                     key={etiqueta.id ?? `etiqueta-${index}`}
                     etiqueta={etiqueta}
                     selected={etiquetasExibidas.includes(etiqueta.id!)}
                     onToggle={() => toggleEtiqueta(etiqueta.id!)}
                  />
               ))}
            </div>
         )}
      </PainelFiltros>
   );
}
