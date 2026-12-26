import { startTransition, useMemo } from "react";
import { postoOptions } from "@/constants/militar/postos";
import { useCampoDaUrl } from "@/hooks/useCampoDaUrl";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { useOrdenacao } from "@/hooks/useOrdenacao";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import type {
   CampoOrdem,
   ConfigLista,
   Opcoes,
   RecorteValidade,
} from "./listaValidades";

type Escolhas<D extends string, O extends Opcoes> = {
   pg: string[];
   func: string[];
   validade: RecorteValidade<D> | null;
   opcoes: { [K in keyof O]: O[K]["opcoes"][number]["value"] | "" };
};

const lista = (valor: string | null) => valor?.split(",").filter(Boolean) ?? [];

/** Valor desconhecido na URL cai no padrão: não pode esvaziar a lista enquanto o
 *  filtro aparece desligado. */
function lerUrl<D extends string, O extends Opcoes>(
   url: URLSearchParams,
   { docs, situacoes, opcoes, funcao }: ConfigLista<never, D, O>
): Escolhas<D, O> {
   // Com um documento só, a situação basta.
   const doc =
      docs.length === 1
         ? docs[0].key
         : docs.find((d) => d.key === url.get("doc"))?.key;
   const status = situacoes.find((s) => s === url.get("status"));
   return {
      pg: lista(url.get("pg")?.toLowerCase() ?? null).filter((v) =>
         postoOptions.some((p) => p.value === v)
      ),
      func: funcao === false ? [] : lista(url.get("func")),
      validade: doc && status ? { doc, status } : null,
      opcoes: Object.fromEntries(
         Object.entries(opcoes).map(([chave, { opcoes }]) => [
            chave,
            opcoes.find((o) => o.value === url.get(chave))?.value ?? "",
         ])
      ) as Escolhas<D, O>["opcoes"],
   };
}

/**
 * Filtros e ordenação de uma lista de militares com documentos; os filtros ficam
 * na URL. O que a tela mostra (`busca`, `escolhas`) vale desde o clique; a
 * consulta (`api`, `naUrl`) segue a URL já gravada.
 */
export function useFiltrosMilitares<T, D extends string, O extends Opcoes>(
   config: ConfigLista<T, D, O>
) {
   const { searchParams, setParams } = useSearchParamsUpdater();
   const naUrl = useMemo(
      () => lerUrl(searchParams, config as ConfigLista<never, D, O>),
      [searchParams, config]
   );

   const paraUrl = ({ pg, func, validade, opcoes }: Escolhas<D, O>) => ({
      pg: pg.join(",") || undefined,
      func: func.join(",") || undefined,
      ...(config.docs.length > 1 && { doc: validade?.doc }),
      status: validade?.status,
      ...Object.fromEntries(
         Object.entries(opcoes)
            // Opções que ainda vão chegar com os dados: o valor da URL espera.
            .filter(([chave]) => config.opcoes[chave].opcoes.length > 0)
            .map(([chave, v]) => [chave, v || undefined])
      ),
   });

   const [busca, setBusca, limparBusca] = useCampoDaUrl(
      searchParams.get("search") ?? "",
      (search) => setParams({ search: search || undefined }),
      500
   );
   // Um objeto só: cada mudança, inclusive o Limpar, é uma escrita de URL.
   const [escolhas, setEscolhas] = useEscolhaDaUrl(naUrl, (e) =>
      setParams(paraUrl(e))
   );
   const { ordem, ordenar } = useOrdenacao<CampoOrdem<D>>();

   function limpar() {
      const vazio = lerUrl(
         new URLSearchParams(),
         config as ConfigLista<never, D, O>
      );
      // Fora da transição: o rascunho é `useState`.
      limparBusca();
      startTransition(() => {
         setEscolhas(vazio, { gravar: false });
         setParams({
            ...paraUrl(vazio),
            ...Object.fromEntries(
               Object.keys(config.opcoes).map((chave) => [chave, undefined])
            ),
            search: undefined,
         });
      });
   }

   const temFiltro = (search: string | null, e: Escolhas<D, O>) =>
      !!search?.trim() || Object.values(paraUrl(e)).some(Boolean);

   return {
      busca,
      setBusca,
      escolhas,
      escolher: (mudanca: Partial<Omit<Escolhas<D, O>, "opcoes">>) =>
         setEscolhas({ ...escolhas, ...mudanca }),
      /** Filtro próprio da tela, com o que mais mudar junto dele. */
      escolherOpcao: (
         opcao: Partial<Escolhas<D, O>["opcoes"]>,
         mudanca: Partial<Omit<Escolhas<D, O>, "opcoes">> = {}
      ) =>
         setEscolhas({
            ...escolhas,
            ...mudanca,
            opcoes: { ...escolhas.opcoes, ...opcao },
         }),
      limpar,
      ordem,
      ordenar,
      naUrl,
      /** Posto e função, que a API filtra. */
      api: {
         p_g: naUrl.pg.join(",") || undefined,
         funcao: naUrl.func.join(",") || undefined,
      },
      filtrado: temFiltro(busca, escolhas),
      /** Ainda vale logo após o Limpar, até a lista antiga sair da tela. */
      filtradoNaUrl: temFiltro(searchParams.get("search"), naUrl),
   };
}

export type FiltrosMilitaresApi<
   D extends string,
   O extends Opcoes,
> = ReturnType<typeof useFiltrosMilitares<unknown, D, O>>;
