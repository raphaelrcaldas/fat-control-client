"use client";

import { startTransition, useEffect, useCallback, useMemo } from "react";
import { useComissRecords } from "@/hooks/queries/useComiss";
import { useCampoDaUrl } from "@/hooks/useCampoDaUrl";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { COMISS_SORT_KEYS, ComissOrderBy } from "services/routes/cegep/comiss";
import {
   useSearchParamsUpdater,
   getStringParam,
   getNumberParam,
   serializeArray,
   serializeString,
} from "@/hooks/useSearchParamsState";

const PER_PAGE = 20;
// Paridade com `le=10_000` de `page` em GET /cegep/comiss/: acima disso a API
// responde 422. Limitada, a página vem vazia com metadados e o efeito de
// ajuste leva a URL à última página existente.
const MAX_PAGE = 10_000;

// Ordenação aplicada enquanto a URL não traz `order_by`: abertos por
// antiguidade, fechados pelo fechamento mais recente. Uma coluna escolhida
// pelo usuário vai explícita na URL e se mantém ao alternar a situação.
const DEFAULT_SORT: Record<
   "aberto" | "fechado",
   { key: ComissOrderBy; direction: "asc" | "desc" }
> = {
   aberto: { key: "militar", direction: "asc" },
   fechado: { key: "data_fc", direction: "desc" },
};

/**
 * Filtros da URL e consulta da aba Registros. Mora na página, e não na lista,
 * para o total aparecer na aba; `ativa` é a aba Registros aberta.
 */
export function useListaComiss(ativa: boolean) {
   const { searchParams, setParams } = useSearchParamsUpdater();

   // Ler filtros da URL
   const rawStatus = getStringParam(searchParams, "status", "aberto");
   const statusComis = rawStatus === "fechado" ? "fechado" : "aberto";
   const urlSearch = getStringParam(searchParams, "search");
   const pgParam = searchParams.get("pg");
   const filterPG = pgParam ? pgParam.split(",").filter(Boolean) : [];
   const filterTipo = getStringParam(searchParams, "tipo");
   const filterModulo = getStringParam(searchParams, "modulo");
   const requestedPage = getNumberParam(searchParams, "page");
   const page =
      statusComis === "fechado" &&
      typeof requestedPage === "number" &&
      Number.isSafeInteger(requestedPage) &&
      requestedPage > 0
         ? Math.min(requestedPage, MAX_PAGE)
         : 1;
   // `direction` solta, sem `order_by` válido, é ignorada: vale o par padrão.
   const explicitOrderBy = COMISS_SORT_KEYS.find(
      (key) => key === getStringParam(searchParams, "order_by")
   );
   const orderBy = explicitOrderBy ?? DEFAULT_SORT[statusComis].key;
   const direction: "asc" | "desc" = explicitOrderBy
      ? getStringParam(searchParams, "direction") === "desc"
         ? "desc"
         : "asc"
      : DEFAULT_SORT[statusComis].direction;

   useEffect(() => {
      if (!ativa) return;
      // Links antigos com "todos" voltam à visão de acompanhamento.
      if (rawStatus !== "aberto" && rawStatus !== "fechado") {
         setParams({ status: undefined, page: undefined });
      } else if (statusComis === "aberto" && searchParams.has("page")) {
         setParams({ page: undefined });
      }
   }, [ativa, rawStatus, statusComis, searchParams, setParams]);

   // Busca: rascunho local + gravação adiada na URL. `useCampoDaUrl` ignora o
   // eco das próprias gravações (apagar o campo antes do commit de uma
   // gravação anterior não devolve o texto) e adota a URL que vem por fora.
   const [searchUser, setSearchUser, limparSearch] = useCampoDaUrl(
      urlSearch,
      (value) => setParams({ search: value || undefined, page: undefined }),
      500
   );

   // Recortes: a escolha aparece na hora — controle, tag, contador de filtros
   // e botão Limpar — e a URL só chega no commit. A consulta ao servidor segue
   // a URL (`statusComis`, `filterPG`...): não dispara por uma escolha que a
   // navegação pode descartar. Uma ação que mexe em vários (Limpar) grava a
   // query UMA vez: `escolher*(v, { gravar: false })` troca só o exibido e a
   // escrita vai à parte, na mesma transição.
   const [statusExibido, escolherStatus] = useEscolhaDaUrl(
      statusComis,
      (v: "aberto" | "fechado") =>
         setParams({ status: serializeString(v, "aberto"), page: undefined })
   );
   const [pgExibido, escolherPG] = useEscolhaDaUrl(filterPG, (v: string[]) =>
      setParams({ pg: serializeArray(v), page: undefined })
   );
   const [tipoExibido, escolherTipo] = useEscolhaDaUrl(
      filterTipo,
      (v: string) => setParams({ tipo: v || undefined, page: undefined })
   );
   const [moduloExibido, escolherModulo] = useEscolhaDaUrl(
      filterModulo,
      (v: string) => setParams({ modulo: v || undefined, page: undefined })
   );

   // React Query
   const {
      data: response,
      isLoading,
      isFetching,
      isError,
      isPlaceholderData,
      refetch,
   } = useComissRecords(
      {
         status: statusComis,
         // A URL muda busca e página numa só escrita; nunca pedir o termo
         // novo com a página antiga enquanto o debounce é sincronizado.
         search: urlSearch,
         pg: filterPG,
         tipo: filterTipo,
         modulo: filterModulo,
         order_by: orderBy,
         direction,
         page: statusComis === "fechado" ? page : undefined,
         per_page: statusComis === "fechado" ? PER_PAGE : undefined,
      },
      ativa
   );

   const cmtosRaw = response?.data;
   const cmtos = cmtosRaw || [];
   const pagination = response && "total" in response ? response : undefined;
   // Só com dado atual: nem na carga, nem com o da consulta anterior.
   const total =
      response && !isPlaceholderData
         ? (pagination?.total ?? cmtos.length)
         : undefined;

   // Exclusão concorrente pode esvaziar a última página. Corrige o endereço
   // somente com uma resposta atual, nunca usando metadados de placeholder.
   useEffect(() => {
      if (
         ativa &&
         statusComis === "fechado" &&
         pagination &&
         !isPlaceholderData &&
         !isError &&
         page > pagination.pages
      ) {
         setParams({
            page: pagination.pages > 1 ? String(pagination.pages) : undefined,
         });
      }
   }, [
      ativa,
      statusComis,
      pagination,
      isPlaceholderData,
      isError,
      page,
      setParams,
   ]);

   const handleSort = useCallback(
      (key: ComissOrderBy) => {
         const nextDirection =
            key === orderBy && direction === "asc" ? "desc" : "asc";
         const padrao = DEFAULT_SORT[statusComis];
         // Só o par idêntico ao padrão da situação sai da URL; qualquer outro
         // vai explícito, senão voltaria ao padrão (ex.: Militar asc em Fechados).
         const ehPadrao =
            key === padrao.key && nextDirection === padrao.direction;
         setParams({
            order_by: ehPadrao ? undefined : key,
            direction: ehPadrao ? undefined : nextDirection,
            page: undefined,
         });
      },
      [orderBy, direction, statusComis, setParams]
   );
   const sortConfig = useMemo(
      () => ({ key: orderBy, direction }),
      [orderBy, direction]
   );

   // Dois indicadores de "tem filtro", de propósito:
   // - `hasActiveFilters`, pelo que o operador vê (texto do
   //   campo e escolhas exibidas): o Limpar e as tags acendem com o clique,
   //   não só no commit;
   // - `listaFiltrada`, pela URL que a consulta usou: é ela que diz o que a
   //   lista em tela, ou a falta dela, representa. Entre o Limpar e o commit,
   //   uma lista vazia ainda é a do filtro antigo.
   const hasActiveFilters = !!(
      searchUser ||
      statusExibido !== "aberto" ||
      pgExibido.length > 0 ||
      tipoExibido ||
      moduloExibido
   );
   const listaFiltrada = !!(
      urlSearch ||
      statusComis !== "aberto" ||
      filterPG.length > 0 ||
      filterTipo ||
      filterModulo
   );
   // Lista vazia só com o placeholder (a consulta anterior): não diz nada sobre
   // a nova — skeleton até a resposta chegar, e não "nenhum comissionamento"
   // (ou "ainda não há cadastrados") sobre uma lista que ainda vai mudar.
   const listaCarregando =
      isLoading || (isPlaceholderData && cmtos.length === 0);

   // Limpar zera o campo e os recortes na hora (rascunho e escolhas exibidas),
   // numa só transição e numa só escrita de URL. O campo de busca zera fora da
   // transição: o rascunho é `useState`.
   const clearFilters = () => {
      limparSearch();
      startTransition(() => {
         escolherStatus("aberto", { gravar: false });
         escolherPG([], { gravar: false });
         escolherTipo("", { gravar: false });
         escolherModulo("", { gravar: false });
         setParams({
            search: undefined,
            status: undefined,
            pg: undefined,
            tipo: undefined,
            modulo: undefined,
            page: undefined,
         });
      });
   };

   return {
      // exibido
      searchUser,
      setSearchUser,
      statusExibido,
      escolherStatus,
      pgExibido,
      escolherPG,
      tipoExibido,
      escolherTipo,
      moduloExibido,
      escolherModulo,
      hasActiveFilters,
      clearFilters,
      // consulta
      statusComis,
      page,
      setParams,
      cmtos,
      semDado: !cmtosRaw,
      pagination,
      total,
      listaFiltrada,
      listaCarregando,
      isLoading,
      isFetching,
      isError,
      isPlaceholderData,
      refetch,
      sortConfig,
      handleSort,
   };
}
