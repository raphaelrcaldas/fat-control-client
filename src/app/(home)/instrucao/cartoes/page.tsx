"use client";

import clsx from "clsx";
import {
   startTransition,
   useCallback,
   useDeferredValue,
   useMemo,
   useState,
} from "react";
import { Button } from "flowbite-react";
import { useCartoes } from "@/hooks/queries";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { useCampoDaUrl } from "@/hooks/useCampoDaUrl";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import { postoGradRecords } from "@/constants/militar";
import type { TripCartoesOut } from "services/routes/instrucao/cartoes";
import { DOC_FIELDS, STATUS_LABELS } from "./cartoes.config";
import {
   applyFiltro,
   computeDocStats,
   parseFiltro,
   type CartaoFiltro,
} from "./utils/cartaoStats";
import {
   filtrarPilotos,
   ordenarPilotos,
   parseCartaoPresenca,
   type CartaoPresenca,
   type SortDirection,
   type SortField,
} from "./utils/listagem";
import CartoesMasthead from "./components/CartoesMasthead";
import SummaryBar from "./components/SummaryBar";
import SummaryBarSkeleton from "./components/SummaryBarSkeleton";
import Filters from "./components/Filters";
import CartoesTable from "./components/CartoesTable";
import CartoesTableSkeleton from "./components/CartoesTableSkeleton";
import CartoesCardList from "./components/CartoesCardList";
import CartoesCardListSkeleton from "./components/CartoesCardListSkeleton";
import EmptyState from "./components/EmptyState";
import EditCartoesModal from "./components/EditCartoesModal";
import OrfaosAlert from "./components/OrfaosAlert";
import { PermBased } from "../../hooks/usePermBased";

const SEM_PG: string[] = [];

export default function CartoesPage() {
   const { searchParams, setParams } = useSearchParamsUpdater();
   const { data, isLoading, isError, error, refetch, isFetching } =
      useCartoes();
   const pilotos = useMemo(() => data ?? [], [data]);

   // --- Opções de P/G, derivadas dos dados ---
   // Os `p_g` distintos na ordem da API (antiguidade). A chave em string dá
   // identidade estável às opções entre refetches que não mudam o efetivo.
   const pgChave = useMemo(
      () => [...new Set(pilotos.map((p) => p.p_g))].join(","),
      [pilotos]
   );
   const pgOptions = useMemo(
      () =>
         pgChave
            ? pgChave.split(",").map((value) => ({
                 value,
                 label:
                    postoGradRecords.find(
                       (r) => r.short === value.toLowerCase()
                    )?.mid ?? value.toUpperCase(),
              }))
            : [],
      [pgChave]
   );

   // --- Leitura da URL ---
   // Valores com identidade estável enquanto o param bruto não muda: alimentam
   // `useEscolhaDaUrl`, que não compara conteúdo.
   const urlSearch = searchParams.get("search") ?? "";
   const pgParam = searchParams.get("pg");
   // `?pg=` validado contra os dados, sem caixa: um P/G que não existe na
   // lista deixava a tabela vazia com o seletor dizendo outra coisa. O valor
   // que fica é o da API, que é o que se grava de volta.
   const filterPG = useMemo(() => {
      if (!pgParam) return SEM_PG;
      const porChave = new Map(
         pgOptions.map((o) => [o.value.toLowerCase(), o.value])
      );
      const validos = pgParam
         .split(",")
         .map((v) => porChave.get(v.toLowerCase()))
         .filter((v): v is string => !!v);
      return validos.length > 0 ? validos : SEM_PG;
   }, [pgParam, pgOptions]);
   const cartaoUrl = parseCartaoPresenca(searchParams.get("cartao"));
   const docParam = searchParams.get("doc");
   const statusParam = searchParams.get("status");
   // Recorte do resumo: par inválido cai em "sem recorte".
   const recorteUrl = useMemo(
      () => parseFiltro(docParam, statusParam),
      [docParam, statusParam]
   );

   // --- Busca: rascunho local + gravação adiada na URL ---
   const [busca, setBusca, limparBusca] = useCampoDaUrl(
      urlSearch,
      (value) => setParams({ search: value || undefined }),
      300
   );
   // A lista acompanha o rascunho (tudo é filtrado no navegador, não há
   // consulta para esperar); adiado, para a digitação não esperar o render
   // das duas árvores.
   const buscaAdiada = useDeferredValue(busca);

   // --- Escolhas de um clique: aparecem na hora, a URL chega no commit ---
   const [pgExibido, escolherPG] = useEscolhaDaUrl(
      filterPG,
      (values: string[]) =>
         setParams({ pg: values.length > 0 ? values.join(",") : undefined })
   );
   const [cartao, escolherCartao] = useEscolhaDaUrl(
      cartaoUrl,
      (value: CartaoPresenca) =>
         setParams({ cartao: value === "all" ? undefined : value })
   );
   // O contador clicado no resumo acende na hora, sem esperar a navegação.
   const [recorte, escolherRecorte] = useEscolhaDaUrl(
      recorteUrl,
      (value: CartaoFiltro | null) =>
         setParams({ doc: value?.doc, status: value?.status })
   );

   const [sortField, setSortField] = useState<SortField | null>(null);
   const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
   const handleSort = useCallback(
      (field: SortField) => {
         // asc → desc → volta à antiguidade.
         if (sortField !== field) {
            setSortField(field);
            setSortDirection("asc");
         } else if (sortDirection === "asc") {
            setSortDirection("desc");
         } else {
            setSortField(null);
            setSortDirection("asc");
         }
      },
      [sortField, sortDirection]
   );

   // --- Filtragem ---
   // Base do resumo: busca, P/G e Cartão, ANTES do recorte do resumo — senão
   // o número clicado sumiria ao clicar.
   const base = useMemo(
      () =>
         filtrarPilotos(pilotos, {
            busca: buscaAdiada,
            pg: pgExibido,
            cartao,
         }),
      [pilotos, buscaAdiada, pgExibido, cartao]
   );
   const stats = useMemo(() => computeDocStats(base), [base]);
   const filtrados = useMemo(() => applyFiltro(base, recorte), [base, recorte]);

   // Piloto editado: continua na lista mesmo que a edição o tire do filtro.
   // Sem isso a linha desmonta no refetch e o foco, que o modal devolve ao
   // gatilho dela, cai no <body>. Vale até QUALQUER filtro mudar (busca, P/G,
   // Cartão ou recorte): guarda a chave dos filtros do momento da edição e
   // solta o piloto quando ela muda — inclusive por voltar/avançar.
   const chaveFiltros = JSON.stringify([
      buscaAdiada,
      pgExibido,
      cartao,
      recorte,
   ]);
   const [fixado, setFixado] = useState<{ id: number; chave: string } | null>(
      null
   );
   if (fixado && fixado.chave !== chaveFiltros) setFixado(null);
   const fixadoId = fixado?.id ?? null;

   const visiveis = useMemo(() => {
      let lista = filtrados;
      if (fixadoId !== null && !filtrados.some((p) => p.trip_id === fixadoId)) {
         // Na posição de antiguidade dele, não no fim.
         const noFiltro = new Set(filtrados);
         lista = pilotos.filter(
            (p) => noFiltro.has(p) || p.trip_id === fixadoId
         );
      }
      return ordenarPilotos(lista, sortField, sortDirection);
   }, [filtrados, pilotos, fixadoId, sortField, sortDirection]);

   // --- Modal ---
   const [editItem, setEditItem] = useState<TripCartoesOut | null>(null);
   const handleEdit = useCallback(
      (p: TripCartoesOut) => {
         setEditItem(p);
         setFixado({ id: p.trip_id, chave: chaveFiltros });
      },
      [chaveFiltros]
   );

   // "Tem filtro" pelo que o operador vê — rascunho e escolhas exibidas.
   const hasActiveFilters =
      !!busca.trim() ||
      pgExibido.length > 0 ||
      cartao !== "all" ||
      recorte !== null;

   // Limpar zera o campo e os recortes na hora, numa só escrita de URL.
   // `limparBusca` fora da transição (o rascunho é `useState`); os demais só
   // zeram o exibido (`gravar: false`) e o `setParams` único grava tudo.
   // P/G e Cartão são só controlados: o exibido mora aqui, no
   // `useEscolhaDaUrl`, e zerá-lo basta.
   const clearFilters = () => {
      limparBusca();
      startTransition(() => {
         escolherPG([], { gravar: false });
         escolherCartao("all", { gravar: false });
         escolherRecorte(null, { gravar: false });
         setParams({
            search: undefined,
            pg: undefined,
            cartao: undefined,
            doc: undefined,
            status: undefined,
         });
      });
   };

   const recorteDoc = recorte
      ? DOC_FIELDS.find((f) => f.key === recorte.doc)
      : undefined;
   // Esmaece só com dado em tela; a primeira carga é do skeleton.
   const refetching = isFetching && !isLoading;

   const empty = (
      <EmptyState
         hasActiveFilters={hasActiveFilters}
         onClearFilters={clearFilters}
      />
   );

   return (
      <div className="flex flex-col space-y-2">
         <CartoesMasthead count={data ? data.length : null} />

         {/* Documentos de inativos (gated por permissão de remoção) */}
         <PermBased resource="instrucao.cartoes" requiredPerm="delete">
            <OrfaosAlert />
         </PermBased>

         {/* Resumo por documento — os contadores são o filtro de validade */}
         {isLoading ? (
            <SummaryBarSkeleton />
         ) : (
            pilotos.length > 0 && (
               <div
                  className={clsx(
                     "transition-opacity",
                     refetching && "opacity-50"
                  )}
               >
                  <SummaryBar
                     stats={stats}
                     filtro={recorte}
                     onFiltroChange={escolherRecorte}
                  />
               </div>
            )
         )}

         {/* Região viva sempre montada: inserida já preenchida, a maioria dos
             leitores não anunciaria o primeiro recorte. */}
         <p role="status" className="sr-only">
            {!isLoading && hasActiveFilters
               ? `${filtrados.length} de ${pilotos.length} pilotos` +
                 (recorte && recorteDoc
                    ? ` · ${recorteDoc.nome}: ${STATUS_LABELS[recorte.status]}`
                    : "")
               : ""}
         </p>

         {/* Filtros + lista — sem `overflow-hidden`, para o card não recortar
             menu aberto de dentro dele. */}
         <div className="relative rounded border border-slate-200 bg-white shadow-sm">
            <Filters
               busca={busca}
               onBuscaChange={setBusca}
               pgOptions={pgOptions}
               filterPG={pgExibido}
               onFilterPGChange={escolherPG}
               cartao={cartao}
               onCartaoChange={escolherCartao}
               totalCount={pilotos.length}
               filteredCount={filtrados.length}
               isLoading={isLoading}
               semDados={isError && !data}
               hasActiveFilters={hasActiveFilters}
               onClearFilters={clearFilters}
            />

            {isLoading ? (
               <>
                  <div className="md:hidden">
                     <CartoesCardListSkeleton />
                  </div>
                  <div className="hidden md:block">
                     <CartoesTableSkeleton />
                  </div>
               </>
            ) : isError && !data ? (
               <div
                  role="alert"
                  className="flex flex-col items-center justify-center gap-1 border-t border-slate-200 px-6 py-12 text-center"
               >
                  <p className="text-sm font-semibold text-red-800">
                     Não foi possível carregar os cartões
                  </p>
                  <p className="max-w-md text-xs text-slate-500">
                     {error instanceof Error
                        ? error.message
                        : "Erro desconhecido"}
                  </p>
                  <Button
                     color="light"
                     size="sm"
                     className="mt-3"
                     onClick={() => refetch()}
                     disabled={isFetching}
                  >
                     Tentar novamente
                  </Button>
               </div>
            ) : (
               <>
                  {/* Falha num refetch com dado em cache: mantém a lista e avisa. */}
                  {isError && (
                     <div
                        role="status"
                        className="flex flex-wrap items-center justify-between gap-2 border-t border-red-200 bg-red-50 px-4 py-2 text-sm text-red-800"
                     >
                        <span>
                           Não foi possível atualizar os cartões. Exibindo a
                           última consulta.
                        </span>
                        <Button
                           color="light"
                           size="xs"
                           onClick={() => refetch()}
                           disabled={isFetching}
                        >
                           Tentar novamente
                        </Button>
                     </div>
                  )}
                  <div
                     className={clsx(
                        "transition-opacity",
                        refetching && "opacity-50"
                     )}
                  >
                     {/* Cards no dedo, tabela no mouse: as duas árvores ficam
                         montadas e só uma é exibida (o `client` não tem hook
                         de media query). Com o efetivo de pilotos o DOM extra
                         é pequeno e evita o flash de remontagem ao girar o
                         aparelho. */}
                     <div className="md:hidden">
                        <CartoesCardList
                           data={visiveis}
                           onCardClick={handleEdit}
                           empty={empty}
                        />
                     </div>
                     <div className="hidden md:block">
                        <CartoesTable
                           data={visiveis}
                           sortField={sortField}
                           sortDirection={sortDirection}
                           onSort={handleSort}
                           onRowClick={handleEdit}
                           empty={empty}
                        />
                     </div>
                  </div>
               </>
            )}
         </div>

         {editItem && (
            <EditCartoesModal
               show={!!editItem}
               onClose={() => setEditItem(null)}
               item={editItem}
            />
         )}
      </div>
   );
}
