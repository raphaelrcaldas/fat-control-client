import { ListFilters } from "@/components/lista/ListFilters";
import { MultiSelect, Select } from "@/components/ui/select";
import { postoOptions } from "@/constants/militar/postos";
import { useFuncoes } from "@/hooks/queries";
import { getStatusConfig } from "@/utils/dateStatus";
import type { StatusPassaporte } from "services/routes/inteligencia/passaportes";
import type { PassaportesFiltersApi } from "../hooks/usePassaportesFilters";
import { DOC_LABEL } from "../types";
import {
   getStatusPassaporte,
   STATUS_PASSAPORTE,
} from "../utils/statusPassaporte";

/** Busca e filtros. O de validade se escolhe no resumo, acima da lista. */
export function Filters({
   filters,
   resultado,
}: {
   filters: PassaportesFiltersApi;
   resultado: string;
}) {
   const { principais, label } = useFuncoes();
   const { pg, func, status, validade } = filters;

   const varios = (
      chave: string,
      atual: string[],
      gravar: (v: string[]) => void,
      nome: (v: string) => string
   ) =>
      atual.map((valor) => ({
         key: `${chave}-${valor}`,
         label: nome(valor),
         onRemove: () => gravar(atual.filter((v) => v !== valor)),
      }));

   const chips = [
      ...varios(
         "pg",
         pg,
         filters.setPg,
         (v) => postoOptions.find((p) => p.value === v)?.label ?? v
      ),
      ...varios("func", func, filters.setFunc, label),
   ];
   if (status)
      chips.push({
         key: "status",
         label: getStatusPassaporte(status).label,
         onRemove: () => filters.setStatus(""),
      });
   if (validade)
      chips.push({
         key: "validade",
         label: `${DOC_LABEL[validade.doc]} ${getStatusConfig(validade.status).label.toLowerCase()}`,
         onRemove: () => filters.setValidade(null),
      });

   return (
      <ListFilters
         busca={{
            label: "Buscar militar",
            placeholder: "Buscar por nome...",
            value: filters.search,
            onChange: filters.setSearch,
         }}
         chips={chips}
         onClear={filters.limpar}
         resultado={resultado}
      >
         <MultiSelect
            label="Posto/Graduação"
            options={postoOptions}
            selected={pg}
            onChange={filters.setPg}
            className="md:w-36 xl:w-40"
         />
         <MultiSelect
            label="Função"
            options={principais.map((f) => ({ value: f.cod, label: f.nome }))}
            selected={func}
            onChange={filters.setFunc}
            className="md:w-28 xl:w-36"
         />
         <Select<StatusPassaporte>
            label="Status"
            options={STATUS_PASSAPORTE}
            value={status}
            onChange={filters.setStatus}
            className="md:w-28 xl:w-36"
         />
      </ListFilters>
   );
}
