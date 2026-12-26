"use client";

import { ListFilters } from "@/components/lista/ListFilters";
import { MultiSelect, Select } from "@/components/ui/select";
import { especialidadeOptions } from "@/constants/militar/especialidades";
import { quadroOptions } from "@/constants/militar/quadros";
import { postoOptions } from "@/constants/militar/postos";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import type { UsersFilters } from "../hooks/useUsersFilters";

export function UserFilters({
   filtros,
   resultado,
}: {
   filtros: UsersFilters;
   resultado: string;
}) {
   const { filterPG, filterQuadro, filterEsp } = filtros;
   // Siglas até `xl`, para a busca caber na linha; no celular o nome cabe.
   const abaixoDeXl = useAbaixoDe("xl");
   const celular = useAbaixoDe("md");
   const curto = abaixoDeXl && !celular;

   const chips = filterPG.map((v) => ({
      key: `pg-${v}`,
      label: postoOptions.find((p) => p.value === v)?.label ?? v,
      onRemove: () => filtros.setPG(filterPG.filter((pg) => pg !== v)),
   }));
   if (filterQuadro)
      chips.push({
         key: "quadro",
         label: filterQuadro,
         onRemove: () => filtros.setQuadro(""),
      });
   if (filterEsp)
      chips.push({
         key: "esp",
         label: filterEsp,
         onRemove: () => filtros.setEsp(""),
      });

   return (
      <ListFilters
         busca={{
            label: "Buscar usuário",
            placeholder: "Buscar por nome de guerra ou completo...",
            value: filtros.filterName,
            onChange: filtros.setSearch,
         }}
         situacao={{
            label: "Situação do usuário",
            ativos: filtros.filterActive,
            onChange: filtros.setActive,
         }}
         chips={chips}
         onClear={filtros.clearFilters}
         resultado={resultado}
      >
         <MultiSelect
            label="Posto/Graduação"
            placeholder={curto ? "P/G" : undefined}
            options={postoOptions}
            selected={filterPG}
            onChange={filtros.setPG}
            className="md:w-26 xl:w-40"
         />
         <Select
            label="Quadro"
            options={quadroOptions}
            value={filterQuadro}
            onChange={filtros.setQuadro}
            className="md:w-26 xl:w-32"
         />
         <Select
            label="Especialidade"
            placeholder={curto ? "Esp." : undefined}
            options={especialidadeOptions}
            value={filterEsp}
            onChange={filtros.setEsp}
            className="md:w-22 xl:w-36"
         />
      </ListFilters>
   );
}
