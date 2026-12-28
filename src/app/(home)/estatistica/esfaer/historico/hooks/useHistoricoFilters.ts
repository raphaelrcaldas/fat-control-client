"use client";

/**
 * Estado dos filtros da view de histórico espelhado na URL (compartilhável):
 * `ano` (ano de referência, SEMPRE explícito — gravado até no primeiro acesso)
 * e `search` (busca da lista de esforços). Só a ESCRITA na URL é debounced: o
 * `query` devolvido é o valor cru do input, e a lista filtra com ele a cada
 * tecla — filtro em array na memória não precisa de debounce, e adiá-lo só
 * atrasaria o feedback. A escrita adiada é de `useCampoDaUrl`.
 */

import { useCallback, useEffect } from "react";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { useCampoDaUrl } from "@/hooks/useCampoDaUrl";
import { parseAnoParam } from "../../utils";

export interface HistoricoFilters {
   anoRef: number;
   /** Valor do input de busca (feedback imediato de digitação). */
   query: string;
   setAnoRef: (ano: number) => void;
   setQuery: (value: string) => void;
   /** Esvazia a busca na hora (botões "Limpar"), sem esperar a pausa. */
   clearQuery: () => void;
}

export function useHistoricoFilters(): HistoricoFilters {
   const { searchParams, setParams } = useSearchParamsUpdater();

   const currentYear = new Date().getFullYear();

   // --- Leitura dos params da URL (mesma faixa aceita pelo backend) ---
   const anoRef = parseAnoParam(searchParams.get("ano"), currentYear);
   const urlSearch = searchParams.get("search") ?? "";

   // --- Busca: rascunho local + gravação adiada na URL ---
   // `useCampoDaUrl` ignora o eco das próprias gravações — apagar o campo
   // antes do commit de uma gravação anterior não devolve o texto — e adota a
   // URL que vem por fora (voltar/avançar).
   // Escritas pelo `setParams`: ele compõe sobre a query mais recente
   // pretendida, então dois updates antes do commit (a normalização do `ano`
   // e a busca) não se desfazem.
   const [query, setQuery, limparQuery] = useCampoDaUrl(
      urlSearch,
      (value) => setParams({ search: value || undefined }),
      350
   );

   // --- Ano sempre explícito e VÁLIDO na URL (normaliza ausente/inválido) ---
   useEffect(() => {
      if (searchParams.get("ano") !== String(anoRef)) {
         setParams({ ano: String(anoRef) });
      }
   }, [searchParams]);

   // --- Handlers ---
   const clearQuery = () => {
      limparQuery();
      setParams({ search: undefined });
   };

   const setAnoRef = useCallback(
      (ano: number) => {
         setParams({ ano: String(ano) });
      },
      [setParams]
   );

   return { anoRef, query, setAnoRef, setQuery, clearQuery };
}
