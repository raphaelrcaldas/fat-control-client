import { startTransition, useCallback, useMemo } from "react";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { useCampoDaUrl } from "@/hooks/useCampoDaUrl";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { useTrips } from "@/hooks/queries";
import type { FuncType, OperType } from "../types/trip.types";

const PER_PAGE_OPTIONS = [25, 50, 100];

const DEFAULT_PAGE = 1;
const DEFAULT_PER_PAGE = 25;
const DEFAULT_ACTIVE = true;

function parseCommaSeparated(value: string | null): string[] {
   if (!value) return [];
   return value.split(",").filter(Boolean);
}

/**
 * Filtros e paginação da listagem de tripulantes, espelhados na URL.
 *
 * Dois conjuntos de valores, de propósito:
 * - o que a TELA mostra (`filters`, `perPageExibido`): rascunho da busca e
 *   escolhas otimistas, que valem desde o clique, antes de a navegação
 *   comitar — é deles que saem os controles, os chips e o "Limpar";
 * - o que a URL comitada diz (`queryParams`, `listaFiltrada`, `currentPage`):
 *   é o que a lista em tela representa.
 */
export function useTripList() {
   const { searchParams, setParams } = useSearchParamsUpdater();

   // --- Read URL params (comitada) ---
   const urlSearch = searchParams.get("search") ?? "";
   const urlPG = parseCommaSeparated(searchParams.get("pg"));
   const urlFunc = parseCommaSeparated(searchParams.get("func")) as FuncType[];
   const urlOper = parseCommaSeparated(searchParams.get("oper")) as OperType[];
   const activeParam = searchParams.get("active");
   const urlActive =
      activeParam === null ? DEFAULT_ACTIVE : activeParam === "true";
   const currentPage = Number(searchParams.get("page")) || DEFAULT_PAGE;
   const perPage = Number(searchParams.get("per_page")) || DEFAULT_PER_PAGE;

   // --- URL update helper ---
   // Escreve pelo `setParams` compartilhado na forma funcional: a limpeza dos
   // defaults olha a query PRETENDIDA (a que inclui escritas ainda não
   // comitadas), não a do render. Com a URL comitada, escolher `per_page=50`
   // e, antes do commit, mudar um filtro lia `?per_page=25` (default
   // explícito vindo de link) e apagava o 50 que acabara de ser gravado.
   const updateParams = useCallback(
      (updates: Record<string, string | undefined>, resetPage = true) => {
         setParams((atual) => {
            const next = { ...updates };

            if (resetPage) {
               next.page = undefined;
            }

            // Clean defaults from URL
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
            if (
               !("active" in next) &&
               atual.get("active") === String(DEFAULT_ACTIVE)
            ) {
               next.active = undefined;
            }

            return next;
         });
      },
      [setParams]
   );

   // --- Query params (URL comitada) ---
   const queryParams = useMemo(
      () => ({
         active: urlActive,
         page: currentPage,
         per_page: perPage,
         search: urlSearch || undefined,
         p_g: urlPG.length > 0 ? urlPG : undefined,
         func: urlFunc.length > 0 ? urlFunc : undefined,
         oper: urlOper.length > 0 ? urlOper : undefined,
      }),
      // As listas são recriadas a cada render: a identidade só muda com o
      // conteúdo.
      [
         currentPage,
         perPage,
         urlSearch,
         urlPG.join(","),
         urlFunc.join(","),
         urlOper.join(","),
         urlActive,
      ]
   );

   const { data, isLoading, isFetching, isPlaceholderData, isError, refetch } =
      useTrips(queryParams);

   // --- Busca: rascunho local que vai à URL depois de uma pausa ---
   const [busca, setSearch, limparBusca] = useCampoDaUrl(
      urlSearch,
      (value) => updateParams({ search: value || undefined }),
      350
   );

   // --- Escolhas otimistas: valem desde o clique, até a navegação comitar ---
   // O próximo valor parte do exibido (quem chama usa `filters`), então dois
   // chips removidos antes do commit acumulam.
   const [pg, escolherPg] = useEscolhaDaUrl<string[]>(urlPG, (arr) =>
      updateParams({ pg: arr.length > 0 ? arr.join(",") : undefined })
   );
   const [func, escolherFunc] = useEscolhaDaUrl<string[]>(urlFunc, (arr) =>
      updateParams({ func: arr.length > 0 ? arr.join(",") : undefined })
   );
   const [oper, escolherOper] = useEscolhaDaUrl<string[]>(urlOper, (arr) =>
      updateParams({ oper: arr.length > 0 ? arr.join(",") : undefined })
   );
   const [active, escolherActive] = useEscolhaDaUrl<boolean>(
      urlActive,
      (value) =>
         updateParams({
            active: value === DEFAULT_ACTIVE ? undefined : String(value),
         })
   );
   const [perPageExibido, escolherPerPage] = useEscolhaDaUrl<number>(
      perPage,
      (newPerPage) =>
         updateParams({
            per_page:
               newPerPage !== DEFAULT_PER_PAGE ? String(newPerPage) : undefined,
         })
   );

   // O que a tela mostra (`FuncType`/`OperType` são strings do domínio).
   const filters = {
      name: busca,
      p_g: pg,
      func: func as FuncType[],
      oper: oper as OperType[],
      active,
   };

   // --- Update handlers ---
   const updateFilter = useCallback(
      (key: string, value: string[] | boolean | string) => {
         if (key === "name") {
            setSearch(value as string);
         } else if (key === "active") {
            escolherActive(value as boolean);
         } else if (key === "p_g") {
            escolherPg(value as string[]);
         } else if (key === "func") {
            escolherFunc(value as string[]);
         } else if (key === "oper") {
            escolherOper(value as string[]);
         }
      },
      [setSearch, escolherActive, escolherPg, escolherFunc, escolherOper]
   );

   // Limpa a query inteira (era `replace("?")`): todo parâmetro presente na
   // query pretendida — inclusive o que ainda não comitou — e os que esta tela
   // conhece. Numa transição só: zera os controles otimistas (que de outro modo
   // seguiriam mostrando o filtro até o commit) e grava a query numa escrita
   // única, não uma por controle.
   const clearFilters = () => {
      // Fora da transição: o rascunho é `useState`, e dentro dela só mudaria na
      // tela quando a navegação comitasse.
      limparBusca();
      startTransition(() => {
         escolherPg([], { gravar: false });
         escolherFunc([], { gravar: false });
         escolherOper([], { gravar: false });
         escolherActive(DEFAULT_ACTIVE, { gravar: false });
         escolherPerPage(DEFAULT_PER_PAGE, { gravar: false });
         setParams((atual) => {
            const limpar: Record<string, undefined> = {};
            for (const key of [
               "search",
               "pg",
               "func",
               "oper",
               "active",
               "page",
               "per_page",
               ...Array.from(atual.keys()),
            ]) {
               limpar[key] = undefined;
            }
            return limpar;
         });
      });
   };

   const handlePageChange = useCallback(
      (page: number) => {
         updateParams(
            { page: page > DEFAULT_PAGE ? String(page) : undefined },
            false
         );
      },
      [updateParams]
   );

   // "Tem filtro" pelo que a tela mostra (controles e rascunho da busca): o
   // "Limpar" aparece com o clique, não só depois do commit.
   const hasActiveFilters =
      pg.length > 0 ||
      func.length > 0 ||
      oper.length > 0 ||
      busca !== "" ||
      active !== DEFAULT_ACTIVE;

   // A lista em tela foi filtrada, pela URL comitada: é ela que diz o que as
   // linhas (ou a falta delas) representam. Entre o "Limpar" e o commit, uma
   // lista vazia ainda é a do filtro antigo.
   const listaFiltrada =
      urlPG.length > 0 ||
      urlFunc.length > 0 ||
      urlOper.length > 0 ||
      urlSearch !== "" ||
      urlActive !== DEFAULT_ACTIVE;

   return {
      trips: data?.items ?? [],
      loading: isLoading,
      isError,
      isFetching,
      isPlaceholderData,
      refetch,
      filters,
      hasActiveFilters,
      listaFiltrada,
      // Recorte da lista em tela (URL): o contador do masthead soma as linhas
      // dele, não o do segmento já clicado.
      listaAtivos: urlActive,
      updateFilter,
      clearFilters,
      // Página da URL: a que o paginador mostra e de onde ele parte. A dos
      // dados só vale para o texto "Mostrando" (`displayedPage`): com ela a
      // pastilha voltava à página antiga entre o commit e a chegada dos dados.
      currentPage,
      displayedPage: data?.page ?? currentPage,
      displayedPerPage: data?.per_page ?? perPage,
      perPage,
      perPageExibido,
      totalPages: data?.pages ?? 1,
      totalTrips: data?.total ?? 0,
      handlePageChange,
      handlePerPageChange: escolherPerPage,
      PER_PAGE_OPTIONS,
   };
}
