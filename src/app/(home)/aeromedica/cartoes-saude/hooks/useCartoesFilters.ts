import { startTransition, useMemo } from "react";
import { useCampoDaUrl } from "@/hooks/useCampoDaUrl";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { useOrdenacao } from "@/hooks/useOrdenacao";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import type { DateStatus } from "@/utils/dateStatus";
import type { GetCartoesSaudeParams } from "services/routes/aeromedica/cartoesSaude";
import {
   DOCS,
   type AtaFilter,
   type SortField,
   type ValidadeFilter,
   type Vinculo,
} from "../types";

/** O que exige ação primeiro. */
export const SITUACOES: DateStatus[] = [
   "expired",
   "critical",
   "warning",
   "valid",
   "empty",
];

type Escolhas = {
   pg: string[];
   func: string[];
   vinculo: Vinculo;
   ata: AtaFilter;
   validade: ValidadeFilter | null;
};

const PADRAO: Escolhas = {
   pg: [],
   func: [],
   vinculo: "",
   ata: "",
   validade: null,
};

/** Valor desconhecido na URL cai no padrão: não pode esvaziar a lista enquanto o
 *  filtro aparece desligado. */
const conhecido = <T extends string>(valores: readonly T[], v: string | null) =>
   valores.find((x) => x === v);

function lerUrl(url: URLSearchParams): Escolhas {
   const doc = conhecido(DOCS, url.get("doc"));
   const status = conhecido(SITUACOES, url.get("status"));
   return {
      pg: url.get("pg")?.split(",").filter(Boolean) ?? [],
      func: url.get("func")?.split(",").filter(Boolean) ?? [],
      vinculo: conhecido(["naoTrip", "todos"], url.get("trip")) ?? "",
      ata: conhecido(["com", "sem"], url.get("ata")) ?? "",
      validade: doc && status ? { doc, status } : null,
   };
}

const paraUrl = ({ pg, func, vinculo, ata, validade }: Escolhas) => ({
   pg: pg.join(",") || undefined,
   func: func.join(",") || undefined,
   trip: vinculo || undefined,
   ata: ata || undefined,
   doc: validade?.doc,
   status: validade?.status,
});

/**
 * Filtros e ordenação da lista; os filtros ficam na URL. O que a tela mostra
 * (`busca`, `escolhas`) vale desde o clique; a consulta (`queryParams`) segue a
 * URL já gravada. Busca, ata e validade são aplicadas em `useCartoesView`.
 */
export function useCartoesFilters() {
   const { searchParams, setParams } = useSearchParamsUpdater();
   const naUrl = useMemo(() => lerUrl(searchParams), [searchParams]);

   const [busca, setBusca, limparBusca] = useCampoDaUrl(
      searchParams.get("search") ?? "",
      (search) => setParams({ search: search || undefined }),
      500
   );
   // Um objeto só: cada mudança, inclusive o Limpar, é uma escrita de URL.
   const [escolhas, setEscolhas] = useEscolhaDaUrl(naUrl, (e) =>
      setParams(paraUrl(e))
   );
   const { ordem, ordenar } = useOrdenacao<SortField>();

   function escolher(mudanca: Partial<Escolhas>) {
      const nova = { ...escolhas, ...mudanca };
      // Quem não é tripulante não tem função.
      if (nova.vinculo === "naoTrip") nova.func = [];
      setEscolhas(nova);
   }

   function limpar() {
      // Fora da transição: o rascunho é `useState`.
      limparBusca();
      startTransition(() => {
         setEscolhas(PADRAO, { gravar: false });
         setParams({ ...paraUrl(PADRAO), search: undefined });
      });
   }

   const queryParams = useMemo<GetCartoesSaudeParams>(
      () => ({
         p_g: naUrl.pg.join(",") || undefined,
         funcao: naUrl.func.join(",") || undefined,
         tripulante: { "": true, naoTrip: false, todos: undefined }[
            naUrl.vinculo
         ],
      }),
      [naUrl]
   );

   const temFiltro = (search: string | null, e: Escolhas) =>
      !!search?.trim() || Object.values(paraUrl(e)).some(Boolean);

   return {
      busca,
      setBusca,
      escolhas,
      escolher,
      ordem,
      ordenar,
      queryParams,
      /** De quem é a lista em tela. */
      termo: (naUrl.vinculo === ""
         ? ["tripulante", "tripulantes"]
         : ["militar", "militares"]) as [string, string],
      filtrado: temFiltro(busca, escolhas),
      /** Ainda vale logo após o Limpar, até a lista antiga sair da tela. */
      filtradoNaUrl: temFiltro(searchParams.get("search"), naUrl),
      limpar,
   };
}

export type CartoesFiltersApi = ReturnType<typeof useCartoesFilters>;
