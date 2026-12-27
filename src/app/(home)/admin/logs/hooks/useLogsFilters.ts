"use client";

import { startTransition } from "react";
import { useCampoDaUrl } from "@/hooks/useCampoDaUrl";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { isDataIsoValida } from "utils/dateHandler";
import { OPCOES_DE_ACAO } from "../components/acoes";

/** A tela serve antes de tudo para ver os acessos. */
export const ACAO_PADRAO = "login";
/** Na URL, "sem filtro de ação" precisa de valor: ausente é o padrão. */
export const TODAS = "todas";

export const PER_PAGE_OPTIONS = [25, 50, 100];
const DEFAULT_PER_PAGE = 50;

/** Data inválida, ou fim antes do início, só chega por link: é ignorada. */
function lerPeriodo(params: Pick<URLSearchParams, "get">) {
   const [start, end] = ["start", "end"].map((chave) => {
      const valor = params.get(chave) ?? "";
      return isDataIsoValida(valor) ? valor : "";
   });
   return { start, end: end < start ? "" : end };
}

/** Filtros da listagem de logs, na URL (ver `users/hooks/useUsersFilters`). */
export function useLogsFilters() {
   const { searchParams, setParams } = useSearchParamsUpdater();

   const urlSearch = searchParams.get("search") ?? "";
   const acaoDoLink = searchParams.get("action");
   const urlAcao =
      acaoDoLink === TODAS || OPCOES_DE_ACAO.some((o) => o.value === acaoDoLink)
         ? acaoDoLink
         : ACAO_PADRAO;
   const urlPeriodo = lerPeriodo(searchParams);
   // A API recusa fração, e "Tentar novamente" só repetiria a recusa.
   const lerInteiro = (chave: string, padrao: number) => {
      const valor = Number(searchParams.get(chave));
      return Number.isSafeInteger(valor) && valor > 0 ? valor : padrao;
   };
   const page = lerInteiro("page", 1);
   const perPage = Math.min(lerInteiro("per_page", DEFAULT_PER_PAGE), 100);

   /** Filtro novo volta à primeira página. */
   const filtrar = (updates: Record<string, string | undefined>) =>
      setParams(() => ({ ...updates, page: undefined }));

   const [busca, setBusca, limparBusca] = useCampoDaUrl(
      urlSearch,
      (valor) => filtrar({ search: valor || undefined }),
      350
   );
   const [acao, setAcao] = useEscolhaDaUrl(urlAcao, (valor: string) =>
      filtrar({ action: valor === ACAO_PADRAO ? undefined : valor })
   );
   const [perPageExibido, setPerPage] = useEscolhaDaUrl(
      perPage,
      (valor: number) =>
         filtrar({
            per_page: valor === DEFAULT_PER_PAGE ? undefined : String(valor),
         })
   );

   // Exibido na hora: a data arrastada só pela URL chegaria ao campo já com a
   // pessoa digitando nele, e o navegador perderia o que foi teclado.
   const [periodo, setPeriodo] = useEscolhaDaUrl(
      urlPeriodo,
      ({ start, end }: ReturnType<typeof lerPeriodo>) =>
         filtrar({ start: start || undefined, end: end || undefined })
   );
   /** A data que inverteria o período arrasta a outra junto. */
   const gravarData = (chave: "start" | "end", valor: string) => {
      if (!isDataIsoValida(valor)) return false;
      const novo = { ...periodo, [chave]: valor };
      const inverteu = novo.start && novo.end && novo.start > novo.end;
      setPeriodo(inverteu ? { start: valor, end: valor } : novo);
      return true;
   };

   const setPage = (nova: number) =>
      setParams(() => ({ page: nova > 1 ? String(nova) : undefined }));

   const limpar = () => {
      limparBusca();
      startTransition(() => {
         setAcao(ACAO_PADRAO, { gravar: false });
         setPeriodo({ start: "", end: "" }, { gravar: false });
         filtrar({
            search: undefined,
            action: undefined,
            start: undefined,
            end: undefined,
         });
      });
   };

   return {
      busca,
      acao,
      inicio: periodo.start,
      fim: periodo.end,
      urlPeriodo,
      page,
      perPageExibido,
      hasFilters: Boolean(
         urlSearch ||
         urlAcao !== ACAO_PADRAO ||
         urlPeriodo.start ||
         urlPeriodo.end
      ),
      queryParams: {
         action: urlAcao === TODAS ? undefined : urlAcao,
         search: urlSearch || undefined,
         start: urlPeriodo.start || undefined,
         end: urlPeriodo.end || undefined,
         page,
         per_page: perPage,
      },
      setBusca,
      setAcao,
      gravarData,
      removerData: (chave: "start" | "end") =>
         setPeriodo({ ...periodo, [chave]: "" }),
      setPage,
      setPerPage,
      limpar,
   };
}
