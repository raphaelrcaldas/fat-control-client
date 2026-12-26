import { ListFilters } from "@/components/lista/ListFilters";
import { MultiSelect, Select } from "@/components/ui/select";
import { postoOptions } from "@/constants/militar/postos";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import { useFuncoes } from "@/hooks/queries";
import { getStatusConfig } from "@/utils/dateStatus";
import type { CartoesFiltersApi } from "../hooks/useCartoesFilters";

const VINCULOS: { value: "trip" | "naoTrip" | "todos"; label: string }[] = [
   { value: "trip", label: "Tripulantes" },
   { value: "naoTrip", label: "Não tripulantes" },
   { value: "todos", label: "Todos os militares" },
];

const ATAS: { value: "com" | "sem"; label: string }[] = [
   { value: "com", label: "Com ata" },
   { value: "sem", label: "Sem ata" },
];

const nomeDe = (opcoes: { value: string; label: string }[], valor: string) =>
   opcoes.find((o) => o.value === valor)?.label ?? valor;

/** Busca e filtros. O de validade se escolhe no resumo, acima da lista. */
export function Filters({
   filters: { busca, setBusca, escolhas, escolher, limpar },
   resultado,
}: {
   filters: CartoesFiltersApi;
   resultado: string;
}) {
   const { principais, label } = useFuncoes();
   const { pg, func, vinculo, ata, validade } = escolhas;
   // Sigla até `xl`, menos no painel do celular, onde o nome inteiro cabe.
   const abaixoDeXl = useAbaixoDe("xl");
   const celular = useAbaixoDe("md");

   const chips = [
      ...pg.map((v) => ({
         key: `pg-${v}`,
         label: nomeDe(postoOptions, v),
         onRemove: () => escolher({ pg: pg.filter((x) => x !== v) }),
      })),
      ...func.map((v) => ({
         key: `func-${v}`,
         label: label(v),
         onRemove: () => escolher({ func: func.filter((x) => x !== v) }),
      })),
   ];
   if (vinculo)
      chips.push({
         key: "vinculo",
         label: nomeDe(VINCULOS, vinculo),
         onRemove: () => escolher({ vinculo: "" }),
      });
   if (ata)
      chips.push({
         key: "ata",
         label: nomeDe(ATAS, ata),
         onRemove: () => escolher({ ata: "" }),
      });
   if (validade)
      chips.push({
         key: "validade",
         label: `${validade.doc.toUpperCase()} ${getStatusConfig(validade.status).label.toLowerCase()}`,
         onRemove: () => escolher({ validade: null }),
      });

   return (
      <ListFilters
         busca={{
            label: "Buscar militar",
            placeholder: "Buscar por nome...",
            value: busca,
            onChange: setBusca,
         }}
         chips={chips}
         onClear={limpar}
         resultado={resultado}
      >
         {/* "Tripulantes" é o padrão: escolhê-lo desliga o filtro. */}
         <Select
            label="Vínculo"
            placeholder="Tripulantes"
            options={VINCULOS}
            value={vinculo}
            onChange={(v) => escolher({ vinculo: v === "trip" ? "" : v })}
            className="md:w-28 xl:w-36"
         />
         <MultiSelect
            label="Posto/Graduação"
            placeholder={abaixoDeXl && !celular ? "P/G" : undefined}
            options={postoOptions}
            selected={pg}
            onChange={(v) => escolher({ pg: v })}
            className="md:w-24 xl:w-40"
         />
         <MultiSelect
            label="Função"
            options={principais.map((f) => ({ value: f.cod, label: f.nome }))}
            selected={func}
            onChange={(v) => escolher({ func: v })}
            disabled={vinculo === "naoTrip"}
            className="md:w-28 xl:w-36"
         />
         <Select
            label="Ata"
            options={ATAS}
            value={ata}
            onChange={(v) => escolher({ ata: v })}
            className="md:w-24 xl:w-28"
         />
      </ListFilters>
   );
}
