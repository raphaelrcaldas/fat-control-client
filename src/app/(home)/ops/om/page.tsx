"use client";

import { startTransition, useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Tabs, TabItem, Button, type TabsRef } from "flowbite-react";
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
import { DeleteOrdemModal } from "./components/DeleteOrdemModal";
import { useOrdens, useDeleteOrdem } from "@/hooks/queries";
import { type OrdemMissaoList } from "services/routes/om/ordens";
import { useAuth } from "@/app/context/auth";
import { useToast } from "@/app/context/toast";
import { dateToIso } from "utils/dateHandler";
import { markOmInAppOrigin, saveOmListUrl } from "./utils/omListUrl";
import { PermBased } from "../../hooks/usePermBased";
import { Pagination } from "@/components/Pagination";
import { useCampoDaUrl } from "@/hooks/useCampoDaUrl";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";

const tabsTheme = {
   tablist: {
      tabitem: {
         base: "flex items-center justify-center rounded-t px-4 py-3 text-xs font-medium first:ml-0 focus:outline-none focus:ring-0 disabled:cursor-not-allowed disabled:text-gray-400",
         variant: {
            underline: {
               base: "rounded-t",
               active: {
                  on: "active border-primary-600 text-primary-600 rounded-t border-b-2",
                  off: "border-b-2 border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-600",
               },
            },
         },
      },
   },
};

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
const TAB_INDEX: Record<TabKey, number> = { aprovadas: 0, rascunho: 1 };
const TAB_KEY: Record<number, TabKey> = { 0: "aprovadas", 1: "rascunho" };

export default function OrdensMissao() {
   const router = useRouter();
   const { activeOrg } = useAuth();
   const { push: pushToast } = useToast();
   const { searchParams, setParams } = useSearchParamsUpdater();

   // Ref imperativa do Tabs (não-controlado no Flowbite): permite ressincronizar
   // com a URL sem remontar o componente inteiro via key={tabParam}
   const tabsRef = useRef<TabsRef>(null);

   // Calculado por mount (não no load do módulo) para não envelhecer numa SPA aberta
   const [defaultDates] = useState(getDefaultDates);

   // URL search params como fonte de verdade (tab, página e filtros)
   const tabParam = (searchParams.get("tab") as TabKey) || "aprovadas";
   const activeTab = TAB_INDEX[tabParam] ?? 0;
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

   // Ressincroniza a tab quando a URL muda por fora (voltar/avançar).
   // setActiveTab dispara onActiveTabChange, mas o guard de handleTabChange
   // ignora a chamada quando a tab já corresponde à URL (sem loop).
   useEffect(() => {
      tabsRef.current?.setActiveTab(activeTab);
   }, [activeTab]);

   // Memoriza a URL atual da lista (tab/página/filtros) para os botões
   // "voltar" das telas de detalhe/clonagem/nova (ver utils/omListUrl)
   useEffect(() => {
      saveOmListUrl(window.location.pathname + window.location.search);
      markOmInAppOrigin();
   }, [searchParams]);

   // Paginacao derivada da URL
   const pageAprovadas = tabParam === "aprovadas" ? currentPage : 1;
   const pageRascunho = tabParam === "rascunho" ? currentPage : 1;

   // Modal de exclusao
   const [deleteModalOpen, setDeleteModalOpen] = useState(false);
   const [ordemToDelete, setOrdemToDelete] = useState<OrdemMissaoList | null>(
      null
   );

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

   const handleCloneOrdem = (ordem: OrdemMissaoList) => {
      router.push(`/ops/om/${ordem.id}/clonar`);
   };

   // Abre modal de confirmacao de exclusao
   const handleDeleteOrdem = (ordem: OrdemMissaoList) => {
      setOrdemToDelete(ordem);
      setDeleteModalOpen(true);
   };

   // Confirma exclusao (usa mutation)
   const confirmDeleteOrdem = () => {
      if (!ordemToDelete) return;

      deleteOrdemMutation.mutate(ordemToDelete.id, {
         onSuccess: () => {
            setDeleteModalOpen(false);
            setOrdemToDelete(null);
            pushToast({
               type: "success",
               title: "Sucesso",
               message: "Rascunho excluído",
            });
         },
         onError: (err) => {
            console.error("Erro ao excluir ordem:", err);
            pushToast({
               type: "error",
               title: "Erro",
               message: "Erro ao excluir a ordem. Tente novamente.",
            });
         },
      });
   };

   // Cancela exclusao
   const cancelDeleteOrdem = () => {
      setDeleteModalOpen(false);
      setOrdemToDelete(null);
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
   const handleTabChange = (tab: number) => {
      const key = TAB_KEY[tab] ?? "aprovadas";
      // Também dispara quando a ressincronização via ref chama setActiveTab:
      // se a tab já é a da URL, não há nada a atualizar
      if (key === tabParam) return;
      setParams({
         tab: key === "aprovadas" ? undefined : key,
         page: undefined,
      });
   };

   // Paginador compartilhado (`@/components/Pagination`, o das demais
   // listagens): compacto no celular — o do Flowbite estourava 13px a 360px e
   // punha rolagem lateral no <main> — e ancora a própria posição na troca de
   // página, então não rolamos para o topo aqui (brigaria com a âncora).
   const handlePageChange = (page: number) => {
      setParams({ page: page === 1 ? undefined : String(page) });
   };

   return (
      <div className="text-gray-900">
         <div className="mx-auto space-y-2">
            {/* Masthead — referência canônica (ver ops/operacoes) */}
            <header className="relative overflow-hidden rounded border border-slate-200 bg-white px-5 py-4 shadow-sm">
               {/* Espinha na cor da marca — ecoa a espinha dos cards */}
               <span
                  aria-hidden
                  className="bg-primary-600 absolute top-0 left-0 h-full w-1"
               />

               <div className="relative flex items-center justify-between gap-2 sm:gap-4">
                  <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                     <div className="bg-primary-50 text-primary-600 ring-primary-100 grid h-12 w-12 shrink-0 place-items-center rounded-md ring-1 ring-inset">
                        <HiOutlineClipboardList className="h-6 w-6" />
                     </div>
                     <div className="min-w-0">
                        <span className="text-primary-600 block font-mono text-[10px] font-bold tracking-[0.3em] uppercase">
                           Gestão Operacional
                        </span>
                        <h1
                           title="Ordens de Missão"
                           className="truncate text-xl leading-none font-extrabold tracking-tight text-slate-900 sm:text-[28px]"
                        >
                           Ordens de Missão
                        </h1>
                     </div>
                  </div>

                  <PermBased
                     resource={"ops.ordem_missao"}
                     requiredPerm={"create"}
                  >
                     {/* Link real: prefetch do Next e abrir em nova aba */}
                     <Button
                        as={Link}
                        href="/ops/om/nova"
                        color="primary"
                        size="sm"
                        className="px-3 text-xs font-semibold whitespace-nowrap sm:px-4"
                        title="Nova Ordem de Missão"
                     >
                        {/* No celular só o ícone: com rótulo o botão caía
                            para a linha de baixo do masthead. O texto segue
                            como nome acessível (sr-only) */}
                        <HiPlus className="h-4 w-4 sm:mr-2" />
                        <span className="sr-only sm:not-sr-only">
                           Nova Ordem de Missão
                        </span>
                     </Button>
                  </PermBased>
               </div>
            </header>

            {/* Erro global (qualquer uma das queries) com retry */}
            {(ordensAprovadasQuery.isError || ordensRascunhoQuery.isError) && (
               <div
                  role="alert"
                  className="flex items-center justify-between gap-4 rounded border border-red-200 bg-red-50 p-4 text-red-700"
               >
                  <span className="min-w-0 text-xs">
                     {ordensAprovadasQuery.error?.message ||
                        ordensRascunhoQuery.error?.message ||
                        "Erro ao carregar ordens"}
                  </span>
                  <Button
                     color="light"
                     size="sm"
                     className="shrink-0 text-xs"
                     disabled={
                        ordensAprovadasQuery.isFetching ||
                        ordensRascunhoQuery.isFetching
                     }
                     onClick={() => {
                        if (ordensAprovadasQuery.isError)
                           ordensAprovadasQuery.refetch();
                        if (ordensRascunhoQuery.isError)
                           ordensRascunhoQuery.refetch();
                     }}
                  >
                     Tentar novamente
                  </Button>
               </div>
            )}

            {/* Tabs não-controlado do Flowbite: ressincronização com a URL
                (voltar/avançar) via tabsRef.setActiveTab no effect acima —
                sem remontar filtros e listas a cada troca */}
            <Tabs
               ref={tabsRef}
               onActiveTabChange={handleTabChange}
               variant="underline"
               theme={tabsTheme}
            >
               <TabItem
                  active={activeTab === 0}
                  title={
                     <span className="flex items-center gap-2">
                        Aprovadas
                        <span className="bg-primary-100 text-primary-700 rounded-full px-2 py-0.5 text-xs font-medium">
                           {ordensAprovadasQuery.isLoading
                              ? "–"
                              : paginationAprovadas.total}
                        </span>
                     </span>
                  }
               >
                  <div className="space-y-2">
                     <FiltrosOrdemComponent
                        filtros={filtrosExibidos}
                        onFiltrosChange={handleFiltrosChange}
                        onClearFiltros={clearFiltros}
                        defaultDates={defaultDates}
                     />
                     {!aprovadasSemDado && (
                        <p className="text-xs text-gray-500">
                           {ordensAprovadasQuery.isLoading
                              ? "Carregando missões..."
                              : `${paginationAprovadas.total} ${
                                   paginationAprovadas.total === 1
                                      ? "missão encontrada"
                                      : "missões encontradas"
                                }`}
                        </p>
                     )}
                     {aprovadasSemDado ? null : ordensAprovadasQuery.isLoading ||
                       (ordensAprovadasQuery.isPlaceholderData &&
                          ordensAprovadas.length === 0) ? (
                        // Lista vazia que é a da consulta ANTERIOR
                        // (keepPreviousData): depois do "Limpar" ela ainda é a
                        // do filtro antigo, e o texto do vazio só vale quando
                        // a resposta nova chegar.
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
                              onCloneOrdem={handleCloneOrdem}
                              onDeleteOrdem={handleDeleteOrdem}
                              hasActiveFilters={hasActiveFilters}
                              onClearFiltros={clearFiltros}
                              onCreateOrdem={() => router.push("/ops/om/nova")}
                           />
                           {paginationAprovadas.pages > 1 && (
                              <div>
                                 <Pagination
                                    currentPage={pageAprovadas}
                                    totalPages={paginationAprovadas.pages}
                                    onPageChange={handlePageChange}
                                 />
                              </div>
                           )}
                        </div>
                     )}
                  </div>
               </TabItem>
               <TabItem
                  active={activeTab === 1}
                  title={
                     <span className="flex items-center gap-2">
                        Rascunhos
                        <span className="rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-600">
                           {ordensRascunhoQuery.isLoading
                              ? "–"
                              : paginationRascunho.total}
                        </span>
                     </span>
                  }
               >
                  <div className="space-y-2">
                     {!rascunhoSemDado && (
                        <p className="text-xs text-gray-500">
                           {ordensRascunhoQuery.isLoading
                              ? "Carregando rascunhos..."
                              : `${paginationRascunho.total} ${
                                   paginationRascunho.total === 1
                                      ? "rascunho encontrado"
                                      : "rascunhos encontrados"
                                }`}
                        </p>
                     )}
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
                              onCloneOrdem={handleCloneOrdem}
                              onDeleteOrdem={handleDeleteOrdem}
                              emptyTitle="Nenhum rascunho encontrado"
                              onCreateOrdem={() => router.push("/ops/om/nova")}
                           />
                           {paginationRascunho.pages > 1 && (
                              <div>
                                 <Pagination
                                    currentPage={pageRascunho}
                                    totalPages={paginationRascunho.pages}
                                    onPageChange={handlePageChange}
                                 />
                              </div>
                           )}
                        </div>
                     )}
                  </div>
               </TabItem>
            </Tabs>
         </div>

         {/* Modal de exclusao */}
         <DeleteOrdemModal
            isOpen={deleteModalOpen}
            ordemNumero={ordemToDelete?.numero || ""}
            ordemUae={activeOrg ?? ""}
            ordemDataSaida={ordemToDelete?.data_saida || ""}
            ordemStatus={ordemToDelete?.status}
            onConfirm={confirmDeleteOrdem}
            onCancel={cancelDeleteOrdem}
            isDeleting={deleteOrdemMutation.isPending}
         />
      </div>
   );
}
