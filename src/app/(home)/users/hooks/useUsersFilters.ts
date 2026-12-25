"use client";

/**
 * Estado dos filtros da listagem de usuários, espelhado na URL
 * (compartilhável). Encapsula leitura dos params, o rascunho da busca
 * (`useCampoDaUrl`) e os handlers de atualização, deixando a página apenas
 * com a apresentação.
 *
 * Dois conjuntos de valores, de propósito:
 * - o que a TELA mostra (`filterName`, `filterPG`, `filterQuadro`,
 *   `filterEsp`, `filterActive`): rascunho da busca e escolhas otimistas, que
 *   valem desde o clique, antes de a navegação comitar — é deles que saem os
 *   controles, o contador de filtros e o "Limpar";
 * - o que a URL comitada diz (`queryParams`, `hasFilters`): é o que a lista em
 *   tela representa, então é dele que saem a consulta e o estado vazio.
 */

import { startTransition, useCallback } from "react";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { useCampoDaUrl } from "@/hooks/useCampoDaUrl";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import type { GetUsersParams } from "services/routes/users";

const DEFAULT_PER_PAGE = 50;
const DEFAULT_PAGE = 1;
const DEFAULT_ACTIVE = true;

export const PER_PAGE_OPTIONS = [25, 50, 100];

// Faz o parse de um param separado por vírgula (string vazia = array vazio).
function parseCommaSeparated(value: string | null): string[] {
   if (!value) return [];
   return value.split(",").filter(Boolean);
}

export interface UsersFilters {
   filterName: string;
   filterPG: string[];
   filterQuadro: string;
   filterEsp: string;
   filterActive: boolean;
   currentPage: number;
   perPage: number;
   perPageExibido: number;
   hasFilters: boolean;
   queryParams: GetUsersParams;
   setSearch: (value: string) => void;
   setPG: (values: string[]) => void;
   setQuadro: (value: string) => void;
   setEsp: (value: string) => void;
   setActive: (value: boolean) => void;
   setPage: (page: number) => void;
   setPerPage: (value: number) => void;
   /** Volta a listagem ao estado inicial (busca vazia, filtros default). */
   clearFilters: () => void;
}

export function useUsersFilters(): UsersFilters {
   const { searchParams, setParams } = useSearchParamsUpdater();

   // --- Leitura dos params da URL (comitada) ---
   const urlSearch = searchParams.get("search") ?? "";
   const urlPG = parseCommaSeparated(searchParams.get("pg"));
   const urlQuadro = searchParams.get("quadro") ?? "";
   const urlEsp = searchParams.get("esp") ?? "";
   // Recorte binario: ou ativos, ou inativos. Nao existe "todos" — a lista
   // sempre mostra uma das duas metades, e o backend recebe sempre um booleano
   // (`active: bool | None` em schemas/users.py aceita os dois).
   const activeParam = searchParams.get("active");
   const urlActive =
      activeParam === null ? DEFAULT_ACTIVE : activeParam === "true";
   const currentPage = Number(searchParams.get("page")) || DEFAULT_PAGE;
   const perPage = Number(searchParams.get("per_page")) || DEFAULT_PER_PAGE;

   // --- Helper de atualização da URL ---
   // Escreve pelo `setParams` compartilhado na forma funcional: a limpeza dos
   // defaults olha a query PRETENDIDA (a que inclui escritas ainda não
   // comitadas), não a do render. Com a URL comitada, escolher `per_page=100`
   // e, antes do commit, mudar um filtro lia `?per_page=50` (default
   // explícito vindo de link) e apagava o 100 que acabara de ser gravado.
   const updateParams = useCallback(
      (updates: Record<string, string | undefined>, resetPage = true) => {
         setParams((atual) => {
            const next = { ...updates };

            // Volta para a página 1 quando um filtro muda
            if (resetPage) {
               next.page = undefined;
            }

            // Limpa os defaults da URL (inclusive os que chegaram por link)
            if (
               !("per_page" in next) &&
               atual.get("per_page") === String(DEFAULT_PER_PAGE)
            ) {
               next.per_page = undefined;
            }
            if (
               !("page" in next) &&
               atual.get("page") === String(DEFAULT_PAGE)
            ) {
               next.page = undefined;
            }
            // active=true é o padrão, então some da URL
            if (!("active" in next) && atual.get("active") === "true") {
               next.active = undefined;
            }

            return next;
         });
      },
      [setParams]
   );

   // --- Busca: rascunho local que vai à URL depois de uma pausa ---
   const [filterName, setSearch, limparBusca] = useCampoDaUrl(
      urlSearch,
      (valor) => updateParams({ search: valor || undefined }),
      350
   );

   // --- Escolhas otimistas: valem desde o clique, até a navegação comitar ---
   const [filterPG, setPG] = useEscolhaDaUrl<string[]>(urlPG, (values) =>
      updateParams({ pg: values.length > 0 ? values.join(",") : undefined })
   );
   const [filterQuadro, setQuadro] = useEscolhaDaUrl(
      urlQuadro,
      (value: string) => updateParams({ quadro: value || undefined })
   );
   const [filterEsp, setEsp] = useEscolhaDaUrl(urlEsp, (value: string) =>
      updateParams({ esp: value || undefined })
   );
   const [filterActive, setActive] = useEscolhaDaUrl(
      urlActive,
      (value: boolean) =>
         updateParams({
            active: value === DEFAULT_ACTIVE ? undefined : String(value),
         })
   );

   const setPage = useCallback(
      (page: number) => {
         updateParams(
            { page: page > DEFAULT_PAGE ? String(page) : undefined },
            false
         );
      },
      [updateParams]
   );

   const [perPageExibido, setPerPage] = useEscolhaDaUrl<number>(
      perPage,
      (value) =>
         updateParams({
            per_page: value !== DEFAULT_PER_PAGE ? String(value) : undefined,
         })
   );

   // Uma transição só: zera os controles otimistas (que de outro modo
   // seguiriam mostrando o filtro até o commit) e grava a query numa escrita
   // única, não uma por controle.
   const clearFilters = () => {
      // Fora da transição: o rascunho é `useState`, e dentro dela só mudaria na
      // tela quando a navegação comitasse.
      limparBusca();
      startTransition(() => {
         setPG([], { gravar: false });
         setQuadro("", { gravar: false });
         setEsp("", { gravar: false });
         setActive(DEFAULT_ACTIVE, { gravar: false });
         updateParams({
            search: undefined,
            pg: undefined,
            quadro: undefined,
            esp: undefined,
            active: undefined, // deletado = volta ao default (só ativos)
         });
      });
   };

   // "Tem filtro" = a lista em tela foi filtrada, pela URL comitada. O status
   // default é "só ativos"; contá-lo como filtro deixava hasFilters SEMPRE true
   // e tornava inalcançável o empty-state "Nenhum usuário cadastrado". Usa a
   // URL, não o exibido: entre o "Limpar" e o commit a lista vazia ainda é a
   // do filtro antigo, e "Nenhum usuário cadastrado" seria mentira.
   const hasFilters = Boolean(
      urlSearch || urlPG.length > 0 || urlQuadro || urlEsp || !urlActive
   );

   const queryParams: GetUsersParams = {
      page: currentPage,
      per_page: perPage,
      search: urlSearch || undefined,
      p_g: urlPG.length > 0 ? urlPG.join(",") : undefined,
      quadro: urlQuadro || undefined,
      esp: urlEsp || undefined,
      active: urlActive,
   };

   return {
      filterName,
      filterPG,
      filterQuadro,
      filterEsp,
      filterActive,
      currentPage,
      perPage,
      perPageExibido,
      hasFilters,
      queryParams,
      setSearch,
      setPG,
      setQuadro,
      setEsp,
      setActive,
      setPage,
      setPerPage,
      clearFilters,
   };
}
