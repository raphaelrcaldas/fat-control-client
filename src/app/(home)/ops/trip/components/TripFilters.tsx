"use client";

import { ListFilters } from "@/components/lista/ListFilters";
import { MultiSelect } from "@/components/ui/select";
import { OPER_LABELS } from "@/constants/tripulantes";
import { useFuncoes } from "@/hooks/queries";
import { postoOptions } from "@/constants/militar/postos";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import type { FuncType, OperType } from "../types/trip.types";

type TripFiltersProps = {
   /** O que a tela mostra: busca digitada e escolhas ainda não comitadas. */
   filters: {
      name: string;
      p_g: string[];
      func: FuncType[];
      oper: OperType[];
      active: boolean;
   };
   updateFilter: (key: string, value: string[] | boolean | string) => void;
   onClear: () => void;
   resultado: string;
};

const operOptions = Object.entries(OPER_LABELS).map(([value, label]) => ({
   value: value as OperType,
   label,
}));

export function TripFilters({
   filters,
   updateFilter,
   onClear,
   resultado,
}: TripFiltersProps) {
   const { funcoes, labelShort } = useFuncoes();
   // Siglas até `xl`: é o que deixa a busca legível na mesma linha. No celular
   // o campo tem a linha toda, e o nome inteiro cabe.
   const abaixoDeXl = useAbaixoDe("xl");
   const celular = useAbaixoDe("md");
   const curto = abaixoDeXl && !celular;

   // O próximo valor parte do exibido: duas etiquetas removidas antes de a
   // navegação comitar se acumulam.
   const chips = (
      key: "p_g" | "func" | "oper",
      nome: (valor: string) => string
   ) => {
      const atual: string[] = filters[key];
      return atual.map((valor) => ({
         key: `${key}-${valor}`,
         label: nome(valor),
         onRemove: () =>
            updateFilter(
               key,
               atual.filter((v) => v !== valor)
            ),
      }));
   };

   return (
      <ListFilters
         busca={{
            label: "Buscar tripulante",
            placeholder: "Buscar por trigrama ou nome...",
            value: filters.name,
            onChange: (v) => updateFilter("name", v),
         }}
         situacao={{
            label: "Situação do tripulante",
            ativos: filters.active,
            onChange: (v) => updateFilter("active", v),
         }}
         chips={[
            ...chips(
               "p_g",
               (v) => postoOptions.find((p) => p.value === v)?.label ?? v
            ),
            ...chips("func", labelShort),
            ...chips("oper", (v) => OPER_LABELS[v as OperType] ?? v),
         ]}
         onClear={onClear}
         resultado={resultado}
      >
         <MultiSelect
            label="Posto/Graduação"
            placeholder={curto ? "P/G" : undefined}
            options={postoOptions}
            selected={filters.p_g}
            onChange={(v) => updateFilter("p_g", v)}
            className="md:w-26 xl:w-40"
         />
         <MultiSelect
            label="Função"
            options={funcoes.map((f) => ({
               value: f.cod,
               label: f.nome_curto,
            }))}
            selected={filters.func}
            onChange={(v) => updateFilter("func", v)}
            className="md:w-28 xl:w-36"
         />
         <MultiSelect
            label="Operacionalidade"
            placeholder={curto ? "Oper." : undefined}
            options={operOptions}
            selected={filters.oper}
            onChange={(v) => updateFilter("oper", v)}
            className="md:w-25 xl:w-44"
         />
      </ListFilters>
   );
}
