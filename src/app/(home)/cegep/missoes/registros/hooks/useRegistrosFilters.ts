"use client";

import { startTransition, useEffect } from "react";
import {
   useSearchParamsUpdater,
   getStringParam,
   getArrayParam,
   getNumberArrayParam,
   serializeArray,
   serializeNumberArray,
   serializeString,
} from "@/hooks/useSearchParamsState";
import { useCampoDaUrl } from "@/hooks/useCampoDaUrl";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { useEtiquetasMissoes } from "@/hooks/queries/useEtiquetasMissoes";
import { dateToIso, isDataIsoValida, todayIso } from "@/../utils/dateHandler";

function getDefaultIni(): string {
   const d = new Date();
   d.setDate(d.getDate() - 60);
   return dateToIso(d);
}

export const defaultIni = getDefaultIni();
export const defaultFim = todayIso();

/** Filtro Internacional: vazio = todas; "sim"/"nao" restringem. */
export type FiltroInternacional = "" | "sim" | "nao";

/** Escolhas de lista (multisselect e etiquetas), exibidas na hora. */
type Listas = {
   tipoDoc: string[];
   tipo: string[];
   etiquetas: number[];
};

/**
 * Estado dos filtros de registros de missão, com a URL como fonte da verdade.
 *
 * Mesmo desenho do painel de Pagamentos: os campos livres mantêm rascunho
 * local para dar retorno imediato ao digitar e escrevem na URL com debounce
 * (`useCampoDaUrl`), e o rascunho é ressincronizado quando a URL muda por fora
 * (voltar/avançar). As datas ficam por conta do `DateFilterInput`, que guarda
 * o próprio rascunho e só entrega data completa e válida (`commitData*`).
 *
 * As escolhas de lista (Tipo da Ordem, Tipo de Missão, etiquetas) e as datas
 * aparecem na hora (`*Exibido`/`*Exibida`) e partem do exibido: remover dois
 * chips antes de a navegação comitar acumula as duas remoções, e o "Limpar
 * todos" zera tudo antes do commit. A consulta à API segue a URL comitada
 * (`tipoDoc`, `selectedTipo`, `selectedEtiquetaIds`, `dataInicio`, `dataFim`),
 * como o `min`/`max` dos campos de data.
 */
export function useRegistrosFilters() {
   const { searchParams, setParams } = useSearchParamsUpdater();

   // Filtros lidos da URL
   const tipoDoc = getArrayParam(searchParams, "tipo_doc");
   const nDoc = getStringParam(searchParams, "n_doc");
   const selectedTipo = getArrayParam(searchParams, "tipo");
   const userSearch = getStringParam(searchParams, "user");
   const citySearch = getStringParam(searchParams, "city");
   const dataInicio = getStringParam(searchParams, "ini", defaultIni);
   const dataFim = getStringParam(searchParams, "fim", defaultFim);
   const etiquetasDaUrl = getNumberArrayParam(searchParams, "etiquetas");
   // Etiqueta excluída não filtra: sai da consulta, da tela e da URL. Só o
   // catálogo lido depois de a tela montar decide: o de antes pode não ter a
   // etiqueta recém-criada de um link, e o que falhou não prova nada.
   const catalogo = useEtiquetasMissoes({ refetchOnMount: "always" });
   const selectedEtiquetaIds =
      catalogo.isFetchedAfterMount && catalogo.isSuccess
         ? etiquetasDaUrl.filter((id) => catalogo.data.some((e) => e.id === id))
         : etiquetasDaUrl;
   // Até o catálogo responder, a consulta espera: iria com o id excluído.
   const aguardandoEtiquetas =
      etiquetasDaUrl.length > 0 &&
      !catalogo.isFetchedAfterMount &&
      !catalogo.isError;
   const etiquetaExcluida = selectedEtiquetaIds.length < etiquetasDaUrl.length;
   const etiquetasValidas = serializeNumberArray(selectedEtiquetaIds);
   const paramInternacional = getStringParam(searchParams, "internacional");
   const internacional: FiltroInternacional =
      paramInternacional === "sim" || paramInternacional === "nao"
         ? paramInternacional
         : "";
   const currentPage = Number(getStringParam(searchParams, "page", "1"));

   // `replace`, sem entrada nova no histórico; os outros filtros ficam.
   useEffect(() => {
      if (etiquetaExcluida) setParams({ etiquetas: etiquetasValidas });
   }, [etiquetaExcluida, etiquetasValidas, setParams]);

   // Rascunho local dos campos livres (feedback imediato + URL com debounce).
   const [localUserSearch, digitarUser, limparUser] = useCampoDaUrl(
      userSearch,
      (value) => setParams({ user: serializeString(value), page: undefined }),
      400
   );
   const [localCitySearch, digitarCity, limparCity] = useCampoDaUrl(
      citySearch,
      (value) => setParams({ city: serializeString(value), page: undefined }),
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
   // Listas: a escolha — do multisselect, do chip ou do botão — aparece na
   // hora, num valor só para o "Limpar" zerar todas numa transição. O valor da
   // URL segue alimentando a consulta; só a tela usa o exibido, para a
   // consulta não disparar por uma escolha que a navegação pode descartar.
   const [listas, escolherListas] = useEscolhaDaUrl<Listas>(
      {
         tipoDoc,
         tipo: selectedTipo,
         etiquetas: selectedEtiquetaIds,
      },
      (escolha) =>
         setParams({
            tipo_doc: serializeArray(escolha.tipoDoc),
            tipo: serializeArray(escolha.tipo),
            etiquetas: serializeNumberArray(escolha.etiquetas),
            page: undefined,
         })
   );
   // Datas: o `DateFilterInput` guarda o rascunho da digitação e entrega só
   // data completa (`commitData*`); o valor exibido vale desde a entrega e o
   // "Limpar" o devolve ao default.
   const [dataInicioExibida, escolherDataInicio] = useEscolhaDaUrl(
      dataInicio,
      (valor) =>
         setParams({ ini: serializeString(valor, defaultIni), page: undefined })
   );
   const [dataFimExibida, escolherDataFim] = useEscolhaDaUrl(dataFim, (valor) =>
      setParams({ fim: serializeString(valor, defaultFim), page: undefined })
   );
   const [internacionalExibido, setInternacional] =
      useEscolhaDaUrl<FiltroInternacional>(internacional, (valor) =>
         setParams({ internacional: serializeString(valor), page: undefined })
      );
   const {
      tipoDoc: tipoDocExibido,
      tipo: tipoExibido,
      etiquetas: etiquetasExibidas,
   } = listas;

   function setTipoDoc(value: string[]) {
      escolherListas({ ...listas, tipoDoc: value });
   }

   function setSelectedTipo(value: string[]) {
      escolherListas({ ...listas, tipo: value });
   }

   function handlePageChange(page: number) {
      setParams({ page: page === 1 ? undefined : String(page) });
   }

   // Campos livres: `digitar*` atualiza o rascunho e agenda a gravação.
   const handleUserSearchChange = digitarUser;
   const handleCitySearchChange = digitarCity;
   const handleNDocChange = digitarNDoc;

   // Datas: `DateFilterInput` só chama com o campo completo; recusa o que não
   // é data válida ("0024-03-15", ano pela metade) e devolve `false`.
   function commitDataInicio(valor: string): boolean {
      if (!isDataIsoValida(valor)) return false;
      escolherDataInicio(valor);
      return true;
   }

   function commitDataFim(valor: string): boolean {
      if (!isDataIsoValida(valor)) return false;
      escolherDataFim(valor);
      return true;
   }

   // O que o operador vê como ativo: listas exibidas e rascunhos dos campos
   // livres. Pela URL, "Limpar todos" só aparecia no commit da digitação.
   const activeFilterCount =
      tipoDocExibido.length +
      (localNDoc ? 1 : 0) +
      tipoExibido.length +
      (localUserSearch ? 1 : 0) +
      (localCitySearch ? 1 : 0) +
      (dataInicioExibida !== defaultIni ? 1 : 0) +
      (dataFimExibida !== defaultFim ? 1 : 0) +
      (internacionalExibido ? 1 : 0) +
      etiquetasExibidas.length;

   const hasActiveFilters = activeFilterCount > 0;

   // "Limpar" e os `remove*` cancelam o debounce do campo e zeram o rascunho:
   // senão uma digitação pendente regravava o filtro logo depois de limpo. O
   // "Limpar" é uma escrita só, numa transição que também zera, na hora, os
   // controles exibidos (listas e datas).
   function clearFilters() {
      // Fora da transição: o rascunho é `useState`, e dentro dela só mudaria na
      // tela quando a navegação comitasse.
      limparUser();
      limparCity();
      limparNDoc();
      startTransition(() => {
         escolherListas(
            { tipoDoc: [], tipo: [], etiquetas: [] },
            { gravar: false }
         );
         escolherDataInicio(defaultIni, { gravar: false });
         escolherDataFim(defaultFim, { gravar: false });
         setInternacional("", { gravar: false });
         setParams({
            tipo_doc: undefined,
            n_doc: undefined,
            tipo: undefined,
            user: undefined,
            city: undefined,
            ini: undefined,
            fim: undefined,
            etiquetas: undefined,
            internacional: undefined,
            page: undefined,
         });
      });
   }

   function removeTipoDoc(tipo: string) {
      setTipoDoc(tipoDocExibido.filter((t) => t !== tipo));
   }

   function removeNDoc() {
      setParams({ n_doc: undefined, page: undefined });
      limparNDoc();
   }

   function removeSelectedTipo(tipo: string) {
      setSelectedTipo(tipoExibido.filter((t) => t !== tipo));
   }

   function removeUserSearch() {
      setParams({ user: undefined, page: undefined });
      limparUser();
   }

   function removeCitySearch() {
      setParams({ city: undefined, page: undefined });
      limparCity();
   }

   function removeDataInicio() {
      escolherDataInicio(defaultIni);
   }

   function removeDataFim() {
      escolherDataFim(defaultFim);
   }

   function removeInternacional() {
      setInternacional("");
   }

   function removeEtiqueta(id: number) {
      escolherListas({
         ...listas,
         etiquetas: etiquetasExibidas.filter((eid) => eid !== id),
      });
   }

   function toggleEtiqueta(etiquetaId: number) {
      escolherListas({
         ...listas,
         etiquetas: etiquetasExibidas.includes(etiquetaId)
            ? etiquetasExibidas.filter((id) => id !== etiquetaId)
            : [...etiquetasExibidas, etiquetaId],
      });
   }

   return {
      tipoDoc,
      nDoc,
      selectedTipo,
      userSearch,
      citySearch,
      dataInicio,
      dataFim,
      dataInicioExibida,
      dataFimExibida,
      selectedEtiquetaIds,
      aguardandoEtiquetas,
      internacional,
      internacionalExibido,
      setInternacional,
      tipoDocExibido,
      tipoExibido,
      etiquetasExibidas,
      currentPage,
      localUserSearch,
      localCitySearch,
      localNDoc,
      setTipoDoc,
      setSelectedTipo,
      handlePageChange,
      handleUserSearchChange,
      handleCitySearchChange,
      handleNDocChange,
      commitDataInicio,
      commitDataFim,
      activeFilterCount,
      hasActiveFilters,
      clearFilters,
      removeTipoDoc,
      removeNDoc,
      removeSelectedTipo,
      removeUserSearch,
      removeCitySearch,
      removeDataInicio,
      removeDataFim,
      removeInternacional,
      removeEtiqueta,
      toggleEtiqueta,
   };
}

export type RegistrosFilters = ReturnType<typeof useRegistrosFilters>;
