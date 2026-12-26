import { MultiSelect, Select } from "@/components/ui/select";
import { postoOptions } from "@/constants/militar/postos";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import { useFuncoes } from "@/hooks/queries";
import { getStatusConfig } from "@/utils/dateStatus";
import { ListFilters } from "./ListFilters";
import type { ConfigLista, Opcoes } from "./listaValidades";
import type { FiltrosMilitaresApi } from "./useFiltrosMilitares";

/** Busca, posto, função e os filtros próprios da tela. O de validade se escolhe
 *  no resumo, acima da lista. */
export function FiltrosMilitares<D extends string, O extends Opcoes>({
   docs,
   opcoes,
   funcao,
   busca: buscaDaTela,
   postos,
   filtros: { busca, setBusca, escolhas, escolher, escolherOpcao, limpar },
   resultado,
}: Pick<ConfigLista<never, D, O>, "docs" | "opcoes" | "funcao" | "busca"> & {
   postos?: string[];
   filtros: FiltrosMilitaresApi<D, O>;
   resultado: string;
}) {
   const { principais, label } = useFuncoes();
   const { pg, func, validade } = escolhas;
   const extras = Object.entries(opcoes);
   // Com quatro seletores, sigla até `xl`, menos no painel do celular, onde o
   // nome inteiro cabe.
   const apertado = extras.length > 1;
   const abaixoDeXl = useAbaixoDe("xl");
   const celular = useAbaixoDe("md");

   const chips = [
      ...pg.map((v) => ({
         key: `pg-${v}`,
         label: postoOptions.find((p) => p.value === v)?.label ?? v,
         onRemove: () => escolher({ pg: pg.filter((x) => x !== v) }),
      })),
      ...func.map((v) => ({
         key: `func-${v}`,
         label: label(v),
         onRemove: () => escolher({ func: func.filter((x) => x !== v) }),
      })),
   ];
   for (const [chave, { opcoes }] of extras) {
      const atual = opcoes.find((o) => o.value === escolhas.opcoes[chave]);
      if (atual)
         chips.push({
            key: chave,
            label: atual.label,
            onRemove: () => gravar(chave, ""),
         });
   }
   if (validade) {
      const status = getStatusConfig(validade.status).label;
      const doc = docs.find((d) => d.key === validade.doc);
      chips.push({
         key: "validade",
         label:
            docs.length > 1 ? `${doc?.label} ${status.toLowerCase()}` : status,
         onRemove: () => escolher({ validade: null }),
      });
   }

   function gravar(chave: string, valor: string) {
      escolherOpcao(
         { [chave]: valor } as Partial<typeof escolhas.opcoes>,
         valor && valor === opcoes[chave].semFuncao ? { func: [] } : undefined
      );
   }

   const seletores = (antes: boolean) =>
      extras
         .filter(([, o]) => !!o.antes === antes)
         .map(([chave, { label, padrao, opcoes, className }]) => (
            <Select
               key={chave}
               label={label}
               placeholder={padrao}
               options={[
                  ...(padrao ? [{ value: "padrao", label: padrao }] : []),
                  ...opcoes,
               ]}
               value={escolhas.opcoes[chave]}
               onChange={(v) => gravar(chave, v === "padrao" ? "" : v)}
               className={className}
            />
         ));

   return (
      <ListFilters
         busca={{
            label: "Buscar militar",
            placeholder: buscaDaTela?.placeholder ?? "Buscar por nome...",
            value: busca,
            onChange: setBusca,
         }}
         chips={chips}
         onClear={limpar}
         resultado={resultado}
      >
         {seletores(true)}
         <MultiSelect
            label="Posto/Graduação"
            placeholder={apertado && abaixoDeXl && !celular ? "P/G" : undefined}
            options={
               postos
                  ? postoOptions.filter(({ value }) =>
                       // O já escolhido fica, para aparecer pelo nome.
                       [...postos, ...pg].includes(value)
                    )
                  : postoOptions
            }
            selected={pg}
            onChange={(v) => escolher({ pg: v })}
            className={apertado ? "md:w-24 xl:w-40" : "md:w-36 xl:w-40"}
         />
         {funcao !== false && (
            <MultiSelect
               label="Função"
               options={principais.map((f) => ({
                  value: f.cod,
                  label: f.nome,
               }))}
               selected={func}
               onChange={(v) => escolher({ func: v })}
               disabled={extras.some(
                  ([chave, { semFuncao }]) =>
                     !!semFuncao && escolhas.opcoes[chave] === semFuncao
               )}
               className="md:w-28 xl:w-36"
            />
         )}
         {seletores(false)}
      </ListFilters>
   );
}
