"use client";

import { startTransition } from "react";
import {
   useSearchParamsUpdater,
   getStringParam,
   getArrayParam,
   serializeArray,
   serializeString,
} from "@/hooks/useSearchParamsState";
import { useCampoDaUrl } from "@/hooks/useCampoDaUrl";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { dateToIso, isDataIsoValida, todayIso } from "@/../utils/dateHandler";

function getDefaultIni(): string {
   const d = new Date();
   d.setDate(d.getDate() - 60);
   return dateToIso(d);
}

export const defaultIni = getDefaultIni();
export const defaultFim = todayIso();

/** Registros por página; o primeiro é o padrão. O último é o teto da API. */
export const ITENS_POR_PAGINA = [50, 100, 200, 500, 1000];
export const ITENS_POR_PAGINA_PADRAO = ITENS_POR_PAGINA[0];

/** Escolhas de lista (multisselect), exibidas na hora. */
type Listas = {
   tipoDoc: string[];
   tipo: string[];
   sit: string[];
};

/**
 * Estado dos filtros de pagamentos, com a URL como fonte da verdade.
 *
 * Os inputs de texto mantêm rascunho local para dar retorno imediato ao
 * digitar e só escrevem na URL com debounce (`useCampoDaUrl`) — sem isso cada
 * tecla dispararia uma navegação e um refetch. O rascunho é ressincronizado
 * quando a URL muda por fora (voltar/avançar do navegador). As datas ficam
 * por conta do `DateFilterInput`, que guarda o próprio rascunho e só entrega
 * data completa e válida (`commitData*`).
 *
 * As escolhas de lista (Tipo da Ordem, Tipo de Missão, Situação) e as datas
 * aparecem na hora (`*Exibido`/`*Exibida`) e partem do exibido: remover dois
 * chips antes de a navegação comitar acumula as duas remoções, e o "Limpar
 * todos" zera tudo antes do commit. A consulta à API segue a URL comitada
 * (`tipoDoc`, `selectedTipo`, `selectedSit`, `dataInicio`, `dataFim`), como o
 * `min`/`max` dos campos de data.
 */
export function usePagamentosFilters() {
   const { searchParams, setParams } = useSearchParamsUpdater();

   // Filtros lidos da URL
   const tipoDoc = getArrayParam(searchParams, "tipo_doc");
   // A API ignora número que não é só dígitos (link digitado à mão): aqui ele
   // também não existe, senão a tela mostraria um filtro que não filtra.
   const nDocDaUrl = getStringParam(searchParams, "n_doc");
   const nDoc = /^\d+$/.test(nDocDaUrl.trim()) ? nDocDaUrl : "";
   const selectedTipo = getArrayParam(searchParams, "tipo");
   const selectedSit = getArrayParam(searchParams, "sit");
   const userSearch = getStringParam(searchParams, "user");
   const dataInicio = getStringParam(searchParams, "ini", defaultIni);
   const dataFim = getStringParam(searchParams, "fim", defaultFim);
   const currentPage = Number(getStringParam(searchParams, "page", "1"));
   // Valor fora da lista (link antigo com 10 ou 20, URL digitada) vira o padrão:
   // o select não teria opção para ele, e acima do teto a API recusa a consulta.
   const perPageDaUrl = Number(getStringParam(searchParams, "per_page"));
   const itemsPerPage = ITENS_POR_PAGINA.includes(perPageDaUrl)
      ? perPageDaUrl
      : ITENS_POR_PAGINA_PADRAO;

   // Rascunho local dos campos livres (feedback imediato + URL com debounce).
   const [localUserSearch, digitarUser, limparUser] = useCampoDaUrl(
      userSearch,
      (value) => setParams({ user: serializeString(value), page: undefined }),
      400
   );
   const [localNDoc, digitarNDoc, limparNDoc] = useCampoDaUrl(
      nDoc,
      (value) =>
         setParams({
            n_doc: value === "" ? undefined : value,
            page: undefined,
         }),
      400
   );
   // Listas: a escolha — do multisselect ou do chip — aparece na hora, num
   // valor só para o "Limpar" zerar todas numa transição. O valor da URL segue
   // alimentando a consulta; só a tela usa o exibido, para a consulta não
   // disparar por uma escolha que a navegação pode descartar.
   const [listas, escolherListas] = useEscolhaDaUrl<Listas>(
      { tipoDoc, tipo: selectedTipo, sit: selectedSit },
      (escolha) =>
         setParams({
            tipo_doc: serializeArray(escolha.tipoDoc),
            tipo: serializeArray(escolha.tipo),
            sit: serializeArray(escolha.sit),
            page: undefined,
         })
   );
   // Datas: o `DateFilterInput` guarda o rascunho da digitação e entrega só
   // data completa (`commitData*`); o valor exibido vale desde a entrega e o
   // "Limpar" o devolve ao default. A janela não pode inverter: mexer numa
   // arrasta a outra junto — só aqui, na data completa, nunca num valor
   // intermediário da digitação. O arrasto lê a query pretendida, não a URL
   // comitada.
   const [dataInicioExibida, escolherDataInicio] = useEscolhaDaUrl(
      dataInicio,
      (valor) =>
         setParams((atual) => {
            const updates: Record<string, string | undefined> = {
               ini: serializeString(valor, defaultIni),
               page: undefined,
            };
            if (valor > (atual.get("fim") ?? defaultFim)) {
               updates.fim = serializeString(valor, defaultFim);
            }
            return updates;
         })
   );
   const [dataFimExibida, escolherDataFim] = useEscolhaDaUrl(dataFim, (valor) =>
      setParams((atual) => {
         const updates: Record<string, string | undefined> = {
            fim: serializeString(valor, defaultFim),
            page: undefined,
         };
         if (valor < (atual.get("ini") ?? defaultIni)) {
            updates.ini = serializeString(valor, defaultIni);
         }
         return updates;
      })
   );
   const {
      tipoDoc: tipoDocExibido,
      tipo: tipoExibido,
      sit: sitExibido,
   } = listas;

   function setTipoDoc(value: string[]) {
      escolherListas({ ...listas, tipoDoc: value });
   }

   function setSelectedTipo(value: string[]) {
      escolherListas({ ...listas, tipo: value });
   }

   function setSelectedSit(value: string[]) {
      escolherListas({ ...listas, sit: value });
   }

   function setCurrentPage(page: number) {
      setParams({ page: page === 1 ? undefined : String(page) });
   }

   function setItemsPerPage(value: number) {
      setParams({
         per_page:
            value === ITENS_POR_PAGINA_PADRAO ? undefined : String(value),
         page: undefined,
      });
   }

   const handleUserSearchChange = digitarUser;
   const handleNDocChange = digitarNDoc;

   // Datas: `DateFilterInput` só chama com o campo completo; recusa o que não
   // é data válida ("0024-03-15", ano pela metade) e devolve `false`. A outra
   // data arrasta junto (ver acima) e o campo dela já mostra o arrasto.
   function commitDataInicio(valor: string): boolean {
      if (!isDataIsoValida(valor)) return false;
      startTransition(() => {
         escolherDataInicio(valor);
         if (valor > dataFimExibida) escolherDataFim(valor, { gravar: false });
      });
      return true;
   }

   function commitDataFim(valor: string): boolean {
      if (!isDataIsoValida(valor)) return false;
      startTransition(() => {
         escolherDataFim(valor);
         if (valor < dataInicioExibida) {
            escolherDataInicio(valor, { gravar: false });
         }
      });
      return true;
   }

   // O que o operador vê como ativo: listas exibidas e rascunhos dos campos
   // livres. Pela URL, "Limpar todos" só aparecia no commit da digitação.
   const hasActiveFilters = !!(
      tipoDocExibido.length ||
      localNDoc ||
      tipoExibido.length ||
      sitExibido.length ||
      localUserSearch ||
      dataInicioExibida !== defaultIni ||
      dataFimExibida !== defaultFim
   );

   const activeFiltersCount =
      tipoDocExibido.length +
      (localNDoc ? 1 : 0) +
      tipoExibido.length +
      sitExibido.length +
      (localUserSearch ? 1 : 0) +
      (dataInicioExibida !== defaultIni ? 1 : 0) +
      (dataFimExibida !== defaultFim ? 1 : 0);

   // "Limpar" e os `remove*` cancelam o debounce do campo e zeram o rascunho:
   // senão uma digitação pendente regravava o filtro logo depois de limpo. O
   // "Limpar" é uma escrita só, numa transição que também zera, na hora, os
   // controles exibidos (listas e datas).
   function clearFilters() {
      // Fora da transição: o rascunho é `useState`, e dentro dela só mudaria na
      // tela quando a navegação comitasse.
      limparUser();
      limparNDoc();
      startTransition(() => {
         escolherListas({ tipoDoc: [], tipo: [], sit: [] }, { gravar: false });
         escolherDataInicio(defaultIni, { gravar: false });
         escolherDataFim(defaultFim, { gravar: false });
         setParams({
            tipo_doc: undefined,
            n_doc: undefined,
            tipo: undefined,
            sit: undefined,
            user: undefined,
            ini: undefined,
            fim: undefined,
            page: undefined,
         });
      });
   }

   function removeTipoDoc(tipo: string) {
      setTipoDoc(tipoDocExibido.filter((t) => t !== tipo));
   }

   function removeSelectedTipo(tipo: string) {
      setSelectedTipo(tipoExibido.filter((t) => t !== tipo));
   }

   function removeSelectedSit(sit: string) {
      setSelectedSit(sitExibido.filter((t) => t !== sit));
   }

   function removeNDoc() {
      setParams({ n_doc: undefined, page: undefined });
      limparNDoc();
   }

   function removeUserSearch() {
      setParams({ user: undefined, page: undefined });
      limparUser();
   }

   function removeDataInicio() {
      escolherDataInicio(defaultIni);
   }

   function removeDataFim() {
      escolherDataFim(defaultFim);
   }

   return {
      tipoDoc,
      nDoc,
      selectedTipo,
      selectedSit,
      tipoDocExibido,
      tipoExibido,
      sitExibido,
      userSearch,
      dataInicio,
      dataFim,
      dataInicioExibida,
      dataFimExibida,
      currentPage,
      itemsPerPage,
      localUserSearch,
      localNDoc,
      setTipoDoc,
      setSelectedTipo,
      setSelectedSit,
      setCurrentPage,
      setItemsPerPage,
      handleUserSearchChange,
      handleNDocChange,
      commitDataInicio,
      commitDataFim,
      hasActiveFilters,
      activeFiltersCount,
      clearFilters,
      removeTipoDoc,
      removeSelectedTipo,
      removeSelectedSit,
      removeNDoc,
      removeUserSearch,
      removeDataInicio,
      removeDataFim,
   };
}

export type PagamentosFilters = ReturnType<typeof usePagamentosFilters>;
