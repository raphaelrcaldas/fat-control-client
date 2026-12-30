"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { HiDocumentText } from "react-icons/hi";
import { clsx } from "clsx";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Pagination } from "@/components/ui/pagination";
import { StaleNotice } from "@/components/ui/StaleNotice";
import {
   Table,
   TableBody,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import {
   usePagamentos,
   usePagamentosTotais,
} from "@/hooks/queries/usePagamentos";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import { PagamentoRecord } from "services/routes/cegep/financeiro";
import { contar } from "utils/plural";
import { UserMissionDetailModal } from "../../components/UserMissionDetailModal";
import { useJanelaFiltros } from "../components/PainelFiltros";
import { ActiveFiltersBar } from "./components/ActiveFiltersBar";
import { FaixaTitulo } from "./components/FaixaTitulo";
import { FiltersPanel } from "./components/FiltersPanel";
import { Indicadores, resumoDosTotais } from "./components/Indicadores";
import { PagamentosSkeleton } from "./components/PagamentosSkeleton";
import { UserRow, UserCard } from "./components/userRow";
import {
   ITENS_POR_PAGINA_PADRAO,
   usePagamentosFilters,
} from "./hooks/usePagamentosFilters";
import { usePagamentosSelection } from "./hooks/usePagamentosSelection";

const COLUNAS: [rotulo: string, className?: string][] = [
   ["Ordem", "sticky left-11 z-10 shadow-[1px_0_0_var(--border)]"],
   ["Militar"],
   ["Sit", "text-center"],
   ["Descrição"],
   ["Afastamento", "text-center"],
   ["Regresso", "text-center"],
   ["Dias", "text-right"],
   ["Diárias", "text-right"],
   ["Valor", "text-right"],
];

export function FilterPage() {
   const [showFilters, setShowFilters] = useState(false);
   const [showModal, setShowModal] = useState(false);
   const [selectedRecord, setSelectedRecord] = useState<PagamentoRecord | null>(
      null
   );

   const janela = useJanelaFiltros();
   const filters = usePagamentosFilters();
   const {
      tipoDoc,
      nDoc,
      selectedTipo,
      selectedSit,
      userSearch,
      dataInicio,
      dataFim,
      currentPage,
      itemsPerPage,
      setCurrentPage,
      setItemsPerPage,
      tipoDocExibido,
      tipoExibido,
      sitExibido,
      localNDoc,
      localUserSearch,
      dataInicioExibida,
      dataFimExibida,
   } = filters;

   // Os totais valem para o filtro inteiro: vão sem página nem limite.
   const filtrosDaApi = {
      tipo_doc: tipoDoc?.length ? tipoDoc : undefined,
      n_doc: nDoc || undefined,
      tipo: selectedTipo?.length ? selectedTipo : undefined,
      sit: selectedSit?.length ? selectedSit : undefined,
      user: userSearch?.toLowerCase() || undefined,
      ini: dataInicio || undefined,
      fim: dataFim || undefined,
   };
   const consulta = {
      page: currentPage,
      limit: itemsPerPage,
      ...filtrosDaApi,
   };

   const {
      data,
      isLoading,
      isFetching,
      isPlaceholderData,
      isError,
      error,
      refetch,
   } = usePagamentos(consulta);
   // Pedidos junto com a lista, não depois dela.
   const totais = usePagamentosTotais(filtrosDaApi);

   const misRecords = data?.items ?? null;
   const totalRecords = data?.total ?? 0;
   const totalPages = data?.total_pages ?? 1;

   // Com até 1000 registros por página, só a versão visível (cartões ou
   // tabela) é montada.
   const celular = useAbaixoDe("md");

   // Página que não existe mais (link antigo de quando havia menos registros
   // por página, exclusão concorrente): vai à última. Só com resposta atual,
   // nunca com o metadado da consulta anterior.
   const alemDoFim =
      !isPlaceholderData &&
      !isError &&
      totalRecords > 0 &&
      currentPage > totalPages;
   useEffect(() => {
      if (alemDoFim) setCurrentPage(totalPages);
   }, [alemDoFim, totalPages]);

   // Lista e totais contam as mesmas linhas. Se os dois, já parados, discordam,
   // gravaram por fora entre uma leitura e outra: refaz os totais. Uma vez por
   // combinação, para não repetir se a diferença persistir.
   const somadas =
      totais.data &&
      totais.data.diarias.quantidade +
         totais.data.representacao.quantidade +
         totais.data.comissionados.quantidade;
   const divergencia =
      somadas !== undefined &&
      data &&
      data.total !== somadas &&
      !isFetching &&
      !isPlaceholderData &&
      !totais.isFetching
         ? `${JSON.stringify(filtrosDaApi)}|${data.total}|${somadas}`
         : undefined;
   const pedidoRef = useRef<string>(null);
   const refazerTotais = totais.refetch;
   useEffect(() => {
      if (!divergencia || pedidoRef.current === divergencia) return;
      pedidoRef.current = divergencia;
      refazerTotais();
   }, [divergencia, refazerTotais]);

   const selecao = usePagamentosSelection(misRecords, JSON.stringify(consulta));

   const handleShowDetail = useCallback((record: PagamentoRecord) => {
      setSelectedRecord(record);
      setShowModal(true);
   }, []);

   // Sem número na janela durante a busca, com erro, ou com filtro exibido que
   // ainda não chegou à URL.
   const semNumero =
      !data ||
      isFetching ||
      isPlaceholderData ||
      isError ||
      localNDoc !== nDoc ||
      localUserSearch !== userSearch ||
      dataInicioExibida !== dataInicio ||
      dataFimExibida !== dataFim ||
      tipoDocExibido.join() !== tipoDoc.join() ||
      tipoExibido.join() !== selectedTipo.join() ||
      sitExibido.join() !== selectedSit.join();

   const linhas = misRecords?.map((record) => {
      const Linha = celular ? UserCard : UserRow;
      return (
         <Linha
            key={record.user_mis.id}
            record={record}
            checked={selecao.ids.has(record.user_mis.id)}
            bloqueado={isPlaceholderData}
            onSelect={selecao.marcar}
            onShowDetail={handleShowDetail}
         />
      );
   });

   return (
      <div>
         <ActiveFiltersBar
            filters={filters}
            janela={janela.compacto}
            showFilters={janela.compacto ? janela.aberta : showFilters}
            onToggleFilters={() =>
               janela.compacto ? janela.abrir() : setShowFilters((v) => !v)
            }
         />

         <FiltersPanel
            filters={filters}
            show={showFilters}
            janela={{
               ...janela,
               resultado: semNumero
                  ? "Ver registros"
                  : `Ver ${contar(totalRecords, ["registro", "registros"])}`,
            }}
         />

         {/* Sempre montada, para anunciar a chegada dos valores; o texto não
             muda com a página, então trocar de página não repete. */}
         <p role="status" className="sr-only">
            {totais.data && misRecords?.length
               ? resumoDosTotais(totais.data)
               : ""}
         </p>

         {/* Sem `overflow-hidden`: prenderia a faixa que gruda no topo. */}
         <section>
            {/* Loading inicial (sem dados) */}
            {isLoading && !misRecords ? (
               <PagamentosSkeleton rows={ITENS_POR_PAGINA_PADRAO} />
            ) : isError && !misRecords ? (
               <ErrorState
                  embedded
                  title="Não foi possível carregar os pagamentos"
                  error={error}
                  onRetry={refetch}
                  retrying={isFetching}
               />
            ) : misRecords && misRecords.length > 0 ? (
               <>
                  <Indicadores consulta={totais} />
                  <FaixaTitulo
                     selecao={selecao}
                     total={totalRecords}
                     bloqueado={isPlaceholderData}
                     currentPage={currentPage}
                     itemsPerPage={itemsPerPage}
                     onItemsPerPageChange={setItemsPerPage}
                  />
                  {/* Refetch que falha com a lista em tela: mantém o dado e avisa,
                      sem trocar a tela pelo erro. */}
                  {isError && (
                     <StaleNotice
                        className="m-3"
                        onRetry={refetch}
                        retrying={isFetching}
                     />
                  )}
                  {/* Refetch: esmaece o que está em tela, sem spinner */}
                  <div
                     className={clsx(
                        "transition-opacity",
                        isFetching && "opacity-50"
                     )}
                  >
                     {/* Só a versão visível é montada. */}
                     {celular ? (
                        <ul className="divide-y divide-slate-200 text-xs tabular-nums">
                           {linhas}
                        </ul>
                     ) : (
                        <Table className="tabular-nums [--cell-px:--spacing(2)] 2xl:[--cell-px:--spacing(4)]">
                           <TableHeader>
                              <TableRow className="border-b border-slate-200">
                                 <TableHead className="sticky left-0 z-10 w-11 min-w-11 bg-slate-50 px-1.5">
                                    <span className="sr-only">Seleção</span>
                                 </TableHead>
                                 {COLUNAS.map(([rotulo, className]) => (
                                    <TableHead
                                       key={rotulo}
                                       className={clsx(
                                          "bg-slate-50",
                                          className
                                       )}
                                    >
                                       {rotulo}
                                    </TableHead>
                                 ))}
                                 <TableHead className="bg-slate-50">
                                    <span className="sr-only">Custo</span>
                                 </TableHead>
                              </TableRow>
                           </TableHeader>
                           <TableBody className="border-b border-slate-200">
                              {linhas}
                           </TableBody>
                        </Table>
                     )}
                  </div>
                  <Pagination
                     className="border-t border-slate-200 p-3"
                     currentPage={currentPage}
                     totalPages={totalPages}
                     onPageChange={setCurrentPage}
                     atualizando={isPlaceholderData}
                  />
               </>
            ) : isLoading || alemDoFim || (misRecords && isPlaceholderData) ? (
               // A caminho da última página, ou lista vazia que é a da
               // consulta ANTERIOR (keepPreviousData): depois do "Limpar"
               // ela ainda é a do filtro antigo, e
               // "Nenhum registro encontrado" não vale até a resposta nova.
               <PagamentosSkeleton rows={ITENS_POR_PAGINA_PADRAO} />
            ) : (
               <EmptyState
                  embedded
                  icon={HiDocumentText}
                  title="Nenhum registro encontrado"
                  description="Ajuste os filtros para encontrar resultados"
               />
            )}
         </section>

         <UserMissionDetailModal
            show={showModal}
            onClose={() => setShowModal(false)}
            record={selectedRecord}
         />
      </div>
   );
}
