"use client";

import { startTransition, useState, useEffect, useMemo, useRef } from "react";
import { HiPlus, HiOutlineClipboardList } from "react-icons/hi";
import clsx from "clsx";
import {
   useSearchParamsUpdater,
   getStringParam,
   getArrayParam,
   getNumberArrayParam,
   serializeArray,
   serializeNumberArray,
   serializeString,
} from "@/hooks/useSearchParamsState";
import { FiltrosOrdem } from "./types";
import { FiltrosOrdemComponent } from "./components/FiltrosOrdem";
import { ListaOrdens } from "./components/ListaOrdens";
import { ListaOrdensSkeleton } from "./components/ListaOrdensSkeleton";
import { useOrdens, useDeleteOrdem } from "@/hooks/queries";
import { type OrdemMissaoList } from "services/routes/om/ordens";
import { useAuth } from "@/app/context/auth";
import { useToast } from "@/app/context/toast";
import { dateToIso, formatDateForDisplay } from "utils/dateHandler";
import { formatSaveError } from "utils/apiErrors";
import { contar } from "utils/plural";
import { saveOmListUrl } from "./utils/omListUrl";
import { PermBased } from "../../hooks/usePermBased";
import { Pagination } from "@/components/ui/pagination";
import { useCampoDaUrl } from "@/hooks/useCampoDaUrl";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { focarAba, Tabs } from "@/components/ui/tabs";

// Datas default em fuso local: 1º de janeiro do ano corrente até hoje + 30 dias
const getDefaultDates = () => {
   const hoje = new Date();
   const primeiroDiaAno = new Date(hoje.getFullYear(), 0, 1);
   const trintaDiasAFrente = new Date();
   trintaDiasAFrente.setDate(hoje.getDate() + 30);

   return {
      dataInicio: dateToIso(primeiroDiaAno),
      dataFim: dateToIso(trintaDiasAFrente),
   };
};

type TabKey = "aprovadas" | "rascunho";

export default function OrdensMissao() {
   const { activeOrg } = useAuth();
   const { push: pushToast } = useToast();
   const { searchParams, setParams } = useSearchParamsUpdater();

   // Calculado por mount (não no load do módulo) para não envelhecer numa SPA aberta
   const [defaultDates] = useState(getDefaultDates);

   // URL search params como fonte de verdade (tab, página e filtros)
   const tabParam: TabKey =
      searchParams.get("tab") === "rascunho" ? "rascunho" : "aprovadas";
   const currentPage = Number(searchParams.get("page")) || 1;

   // Filtros derivados da URL — voltar da página de detalhe ou compartilhar
   // o link preserva a visão filtrada; datas ausentes caem no default
   const filtros: FiltrosOrdem = useMemo(
      () => ({
         busca: getStringParam(searchParams, "busca"),
         status: getArrayParam(searchParams, "status"),
         dataInicio: getStringParam(
            searchParams,
            "inicio",
            defaultDates.dataInicio
         ),
         dataFim: getStringParam(searchParams, "fim", defaultDates.dataFim),
         etiquetas_ids: getNumberArrayParam(searchParams, "etiquetas"),
      }),
      [searchParams, defaultDates]
   );

   // Filtros ativos NA URL (datas iguais ao default não contam): é o que a
   // lista em tela representa, então controla o estado vazio. O contador e o
   // "Limpar" do painel de filtros saem do que a tela mostra (abaixo).
   const hasActiveFilters = !!(
      filtros.busca ||
      filtros.status.length > 0 ||
      filtros.dataInicio !== defaultDates.dataInicio ||
      filtros.dataFim !== defaultDates.dataFim ||
      filtros.etiquetas_ids.length > 0
   );

   // Grava só as chaves que o `patch` traz. Cada controle emite só o que mudou
   // e esta função grava exatamente essas chaves: comparar com a URL comitada
   // descartava o desfazer — marcar um status e desmarcá-lo antes do commit
   // emitia `[]`, igual ao que a URL tinha, e nada era gravado, então a escrita
   // pendente do status ficava valendo. A busca tem o campo próprio (abaixo).
   const gravarFiltros = (patch: Partial<FiltrosOrdem>) => {
      const updates: Record<string, string | undefined> = {};
      if (patch.status !== undefined) {
         updates.status = serializeArray(patch.status);
      }
      if (patch.dataInicio !== undefined) {
         updates.inicio = serializeString(
            patch.dataInicio,
            defaultDates.dataInicio
         );
      }
      if (patch.dataFim !== undefined) {
         updates.fim = serializeString(patch.dataFim, defaultDates.dataFim);
      }
      if (patch.etiquetas_ids !== undefined) {
         updates.etiquetas = serializeNumberArray(patch.etiquetas_ids);
      }

      if (Object.keys(updates).length > 0) {
         setParams({ ...updates, page: undefined });
      }
   };

   // Busca digitada: rascunho local (resposta imediata) que vai à URL depois de
   // uma pausa, e se realinha quando a URL muda por fora (voltar/avançar).
   const [buscaInput, digitarBusca, limparBusca] = useCampoDaUrl(
      filtros.busca,
      (valor) => setParams({ busca: valor || undefined, page: undefined }),
      500
   );

   // Escolhas otimistas: valem desde o clique, até a navegação comitar. Ficam
   // aqui (e não no painel) para o "Limpar" zerá-las junto, na mesma transição.
   // O próximo valor parte do exibido, então dois cliques antes do commit
   // acumulam.
   const [statusSel, escolherStatus] = useEscolhaDaUrl(filtros.status, (v) =>
      gravarFiltros({ status: v })
   );
   const [etiquetasSel, escolherEtiquetas] = useEscolhaDaUrl(
      filtros.etiquetas_ids,
      (ids) => gravarFiltros({ etiquetas_ids: ids })
   );
   // Datas: o campo (`DateFilterInput`) tem rascunho próprio e só entrega data
   // completa; o valor exibido aqui alimenta o selo de período e o `min`/`max`
   // do outro campo, e o "Limpar" o zera.
   const [dataInicioSel, escolherDataInicio] = useEscolhaDaUrl(
      filtros.dataInicio,
      (v) => gravarFiltros({ dataInicio: v })
   );
   const [dataFimSel, escolherDataFim] = useEscolhaDaUrl(filtros.dataFim, (v) =>
      gravarFiltros({ dataFim: v })
   );

   // O que a tela mostra: é o que o painel de filtros recebe.
   const filtrosExibidos: FiltrosOrdem = {
      busca: buscaInput,
      status: statusSel,
      dataInicio: dataInicioSel,
      dataFim: dataFimSel,
      etiquetas_ids: etiquetasSel,
   };

   // Memoriza a URL atual da lista (tab/página/filtros) para os botões
   // "voltar" das telas de detalhe/clonagem/nova (ver utils/omListUrl)
   useEffect(() => {
      saveOmListUrl(window.location.pathname + window.location.search);
   }, [searchParams]);

   // Paginacao derivada da URL
   const pageAprovadas = tabParam === "aprovadas" ? currentPage : 1;
   const pageRascunho = tabParam === "rascunho" ? currentPage : 1;

   const [ordemToDelete, setOrdemToDelete] = useState<OrdemMissaoList | null>(
      null
   );
   // A linha que tinha o foco vai sumir: ele volta para a aba.
   const excluiu = useRef(false);

   // ========================================
   // TanStack Query - Queries
   // ========================================

   // Query: Ordens aprovadas (nao-rascunho) com filtros
   const ordensAprovadasQuery = useOrdens({
      page: pageAprovadas,
      per_page: 20,
      // Ano da OM e numeração — como a OM é identificada. Precisa vir do
      // servidor: ordenar só a página já recortada acertaria a ordem dentro
      // dela e erraria quais OMs caem em cada página.
      ordem: "numerica",
      ...(filtros.status.length > 0
         ? { status: filtros.status }
         : { status_ne: "rascunho" }),
      ...(filtros.busca && { busca: filtros.busca }),
      ...(filtros.dataInicio && { data_inicio: filtros.dataInicio }),
      ...(filtros.dataFim && { data_fim: filtros.dataFim }),
      ...(filtros.etiquetas_ids.length > 0 && {
         etiquetas_ids: filtros.etiquetas_ids,
      }),
   });

   // Query: Rascunhos
   const ordensRascunhoQuery = useOrdens({
      page: pageRascunho,
      per_page: 20,
      status: ["rascunho"],
   });

   // Mutation: Excluir ordem
   const deleteOrdemMutation = useDeleteOrdem();

   // Erro só esconde a lista quando não há nada em tela: um refetch falho com a
   // página já carregada a mantém, e o aviso de erro abaixo diz que falhou.
   const aprovadasSemDado =
      ordensAprovadasQuery.isError && !ordensAprovadasQuery.data;
   const rascunhoSemDado =
      ordensRascunhoQuery.isError && !ordensRascunhoQuery.data;

   // Dados derivados das queries
   const ordensAprovadas = ordensAprovadasQuery.data?.items ?? [];
   const ordensRascunho = ordensRascunhoQuery.data?.items ?? [];
   const paginationAprovadas = {
      total: ordensAprovadasQuery.data?.total ?? 0,
      pages: ordensAprovadasQuery.data?.pages ?? 1,
   };
   const paginationRascunho = {
      total: ordensRascunhoQuery.data?.total ?? 0,
      pages: ordensRascunhoQuery.data?.pages ?? 1,
   };

   // Query da tab ativa — usada para corrigir página além do fim abaixo
   const activeQuery =
      tabParam === "rascunho" ? ordensRascunhoQuery : ordensAprovadasQuery;

   // Página além do fim (item excluído esvaziou a última página, ou ?page=99
   // digitado à mão) prende a lista em "Nenhum item encontrado" sem
   // paginação para voltar. Só corrige com dado real (não placeholder) para
   // não recuar durante um refetch em andamento.
   useEffect(() => {
      if (activeQuery.isPlaceholderData || !activeQuery.data) return;
      // Lista vazia devolve pages = 0: a página 1 já é o piso
      if (currentPage > Math.max(1, activeQuery.data.pages)) {
         setParams({
            page:
               activeQuery.data.pages > 1
                  ? String(activeQuery.data.pages)
                  : undefined,
         });
      }
   }, [activeQuery.isPlaceholderData, activeQuery.data, currentPage]);

   // ========================================
   // Handlers
   // ========================================

   const handleDeleteOrdem = (ordem: OrdemMissaoList) => {
      excluiu.current = false;
      setOrdemToDelete(ordem);
   };

   const confirmDeleteOrdem = async () => {
      try {
         await deleteOrdemMutation.mutateAsync(ordemToDelete.id);
         excluiu.current = true;
         setOrdemToDelete(null);
         pushToast({
            type: "success",
            title: "Sucesso",
            message: "Rascunho excluído",
         });
      } catch (err) {
         pushToast({
            type: "error",
            title: "Erro",
            message: formatSaveError(
               err,
               "Erro ao excluir a ordem. Tente novamente.",
               { fields: {} }
            ),
         });
      }
   };

   // Cada controle emite só o que mudou (`patch`).
   const handleFiltrosChange = (patch: Partial<FiltrosOrdem>) => {
      if (patch.busca !== undefined) digitarBusca(patch.busca);
      if (patch.status !== undefined) escolherStatus(patch.status);
      if (patch.etiquetas_ids !== undefined) {
         escolherEtiquetas(patch.etiquetas_ids);
      }
      // Datas: o campo já tem rascunho próprio e só entrega data completa;
      // aqui ela passa pelo valor exibido (que grava), para o selo de período,
      // o `min`/`max` do outro campo e o "Limpar" reagirem na hora.
      if (patch.dataInicio !== undefined) escolherDataInicio(patch.dataInicio);
      if (patch.dataFim !== undefined) escolherDataFim(patch.dataFim);
   };

   const clearFiltros = () => {
      // Fora da transição: o rascunho é `useState`, e dentro dela só mudaria na
      // tela quando a navegação comitasse.
      limparBusca();
      // Numa transição só: zera os controles otimistas (que de outro modo
      // seguiriam mostrando o filtro até o commit) e grava a query numa
      // escrita única, não uma por controle.
      startTransition(() => {
         escolherStatus([], { gravar: false });
         escolherEtiquetas([], { gravar: false });
         escolherDataInicio(defaultDates.dataInicio, { gravar: false });
         escolherDataFim(defaultDates.dataFim, { gravar: false });
         setParams({
            busca: undefined,
            status: undefined,
            inicio: undefined,
            fim: undefined,
            etiquetas: undefined,
            page: undefined,
         });
      });
   };

   // Troca de tab preserva todos os filtros (eles só se aplicam à tab Aprovadas)
   const [aba, escolherAba] = useEscolhaDaUrl<TabKey>(tabParam, (key) =>
      setParams({
         tab: key === "aprovadas" ? undefined : key,
         page: undefined,
      })
   );

   // Paginador compartilhado (`@/components/ui/pagination`, o das demais
   // listagens): compacto no celular — o do Flowbite estourava 13px a 360px e
   // punha rolagem lateral no <main> — e ancora a própria posição na troca de
   // página, então não rolamos para o topo aqui (brigaria com a âncora).
   const handlePageChange = (page: number) => {
      setParams({ page: page === 1 ? undefined : String(page) });
   };

   return (
      <div className="space-y-2 text-gray-900">
         {/* O total só é anunciado: na tela ele está no título da aba */}
         <p role="status" className="sr-only">
            {activeQuery.data &&
               contar(
                  activeQuery.data.total,
                  tabParam === "rascunho"
                     ? ["rascunho encontrado", "rascunhos encontrados"]
                     : ["missão encontrada", "missões encontradas"]
               )}
         </p>
         <PageHeader
            icon={HiOutlineClipboardList}
            section="Gestão Operacional"
            title="Ordens de Missão"
         >
            <PermBased resource={"ops.ordem_missao"} requiredPerm={"create"}>
               {/* Link real: prefetch do Next e abrir em nova aba */}
               <HeaderAction
                  href="/ops/om/nova"
                  icon={HiPlus}
                  label="Nova Ordem de Missão"
               />
            </PermBased>
         </PageHeader>

         {/* Sem nada na aba aberta é erro; o resto é lista desatualizada */}
         {activeQuery.isError && !activeQuery.data ? (
            <ErrorState
               title="Não foi possível carregar as ordens"
               error={activeQuery.error}
               onRetry={activeQuery.refetch}
               retrying={activeQuery.isFetching}
            />
         ) : (
            (ordensAprovadasQuery.isError || ordensRascunhoQuery.isError) && (
               <StaleNotice
                  message={
                     activeQuery.isError
                        ? undefined
                        : "Não foi possível atualizar a outra aba"
                  }
                  onRetry={() => {
                     if (ordensAprovadasQuery.isError)
                        ordensAprovadasQuery.refetch();
                     if (ordensRascunhoQuery.isError)
                        ordensRascunhoQuery.refetch();
                  }}
                  retrying={
                     ordensAprovadasQuery.isFetching ||
                     ordensRascunhoQuery.isFetching
                  }
               />
            )
         )}

         <Tabs
            label="Situação das ordens"
            value={aba}
            onChange={(key) => escolherAba(key)}
            tabs={[
               {
                  key: "aprovadas",
                  label: (
                     <span className="flex items-center justify-center gap-2">
                        Aprovadas
                        <span className="bg-primary-100 text-primary-700 rounded-full px-2 py-0.5 text-xs font-medium">
                           {ordensAprovadasQuery.isLoading
                              ? "–"
                              : paginationAprovadas.total}
                        </span>
                     </span>
                  ),
                  content: (
                     <div className="space-y-2 pt-2">
                        <FiltrosOrdemComponent
                           filtros={filtrosExibidos}
                           onFiltrosChange={handleFiltrosChange}
                           onClearFiltros={clearFiltros}
                           defaultDates={defaultDates}
                           resultado={
                              ordensAprovadasQuery.isError ||
                              ordensAprovadasQuery.isFetching
                                 ? "Ver ordens"
                                 : `Ver ${contar(paginationAprovadas.total, ["ordem", "ordens"])}`
                           }
                        />
                        {aprovadasSemDado ? null : ordensAprovadasQuery.isLoading ||
                          (ordensAprovadasQuery.isPlaceholderData &&
                             ordensAprovadas.length === 0) ? (
                           // Lista vazia que é a da consulta ANTERIOR
                           // (keepPreviousData): depois do "Limpar" ela ainda é
                           // a do filtro antigo, e o texto do vazio só vale
                           // quando a resposta nova chegar.
                           <ListaOrdensSkeleton />
                        ) : (
                           <div
                              className={clsx(
                                 "space-y-2 transition-opacity",
                                 ordensAprovadasQuery.isPlaceholderData &&
                                    "pointer-events-none opacity-50"
                              )}
                           >
                              <ListaOrdens
                                 ordens={ordensAprovadas}
                                 onDeleteOrdem={handleDeleteOrdem}
                                 onClearFiltros={
                                    hasActiveFilters
                                       ? () => {
                                            clearFiltros();
                                            // O botão some com o vazio.
                                            focarAba();
                                         }
                                       : undefined
                                 }
                              />
                              <Pagination
                                 currentPage={pageAprovadas}
                                 totalPages={paginationAprovadas.pages}
                                 onPageChange={handlePageChange}
                              />
                           </div>
                        )}
                     </div>
                  ),
               },
               {
                  key: "rascunho",
                  label: (
                     <span className="flex items-center justify-center gap-2">
                        Rascunhos
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                           {ordensRascunhoQuery.isLoading
                              ? "–"
                              : paginationRascunho.total}
                        </span>
                     </span>
                  ),
                  content: (
                     <div className="space-y-2 pt-2">
                        {rascunhoSemDado ? null : ordensRascunhoQuery.isLoading ? (
                           <ListaOrdensSkeleton />
                        ) : (
                           <div
                              className={clsx(
                                 "space-y-2 transition-opacity",
                                 ordensRascunhoQuery.isPlaceholderData &&
                                    "pointer-events-none opacity-50"
                              )}
                           >
                              <ListaOrdens
                                 ordens={ordensRascunho}
                                 onDeleteOrdem={handleDeleteOrdem}
                                 emptyTitle="Nenhum rascunho encontrado"
                              />
                              <Pagination
                                 currentPage={pageRascunho}
                                 totalPages={paginationRascunho.pages}
                                 onPageChange={handlePageChange}
                              />
                           </div>
                        )}
                     </div>
                  ),
               },
            ]}
         />

         <ConfirmModal
            show={ordemToDelete !== null}
            title="Excluir Rascunho"
            description={
               ordemToDelete && (
                  <>
                     <p className="mb-3">
                        Tem certeza que deseja excluir o rascunho{" "}
                        <span className="font-mono text-lg font-bold text-gray-900 uppercase">
                           {/* Rascunho pode não ter data: sem barra sobrando */}
                           {[
                              ordemToDelete.numero,
                              activeOrg,
                              formatDateForDisplay(ordemToDelete.data_saida),
                           ]
                              .filter(Boolean)
                              .join("/")}
                        </span>
                        ?
                     </p>
                     <p className="text-red-700">
                        Esta ação não pode ser desfeita.
                     </p>
                  </>
               )
            }
            confirmButtonText="Sim, excluir"
            isLoading={deleteOrdemMutation.isPending}
            onConfirm={confirmDeleteOrdem}
            onClose={() => setOrdemToDelete(null)}
            finalFocus={() =>
               excluiu.current
                  ? document.querySelector<HTMLElement>(
                       '[role="tab"][aria-selected="true"]'
                    )
                  : true
            }
         />
      </div>
   );
}
