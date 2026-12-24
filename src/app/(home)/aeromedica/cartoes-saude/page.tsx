"use client";

import { useState, useMemo, useCallback, startTransition } from "react";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { MdHealthAndSafety } from "react-icons/md";
import clsx from "clsx";
import { Button } from "flowbite-react";
import { useCartoesSaude } from "@/hooks/queries";
import { useCampoDaUrl } from "@/hooks/useCampoDaUrl";
import { useEscolhaDaUrl } from "@/hooks/useEscolhaDaUrl";
import type { UserCartaoSaude } from "services/routes/aeromedica/cartoesSaude";
import type { DateStatus } from "@/utils/dateStatus";
import {
   DOCS,
   SEVERIDADES,
   type SortField,
   type SortDirection,
   type TripFilter,
   type ValidadeFilter,
   type DocKey,
   type CartaoStats,
} from "./types";
import { getCemalStatus, getDateStatus } from "./utils/dateStatus";
import { compareByAntiguidade } from "utils/sortByAntiguidade";
import SummaryBar from "./components/SummaryBar";
import SummaryBarSkeleton from "./components/SummaryBarSkeleton";
import Filters from "./components/Filters";
import CartoesSaudeTable from "./components/CartoesSaudeTable";
import CartoesSaudeTableSkeleton from "./components/CartoesSaudeTableSkeleton";
import CartoesSaudeCardList from "./components/CartoesSaudeCardList";
import CartoesSaudeCardListSkeleton from "./components/CartoesSaudeCardListSkeleton";
import EditCartaoDrawer from "./components/EditCartaoDrawer";
import OrfaosAlert from "./components/OrfaosAlert";
import { PermBased } from "../../hooks/usePermBased";
import { useExportCart } from "@/components/export/useExportCart";
import { ExportCartBar } from "@/components/export/ExportCartBar";
import { ExportCartDrawer } from "@/components/export/ExportCartDrawer";
import { ExportColumnsModal } from "@/components/export/ExportColumnsModal";
import { CARTOES_SAUDE_EXPORT_COLUMNS } from "./exportColumns";

// Fora do componente: identidade estavel, para o `toggle` do carrinho nao
// mudar a cada render e derrubar o `memo` das linhas.
const getUserId = (item: UserCartaoSaude) => item.user.id;
const getCartLabel = (item: UserCartaoSaude) =>
   `${item.user.posto.short} ${item.user.nome_guerra}`;
const NOUN = { one: "militar", many: "militares" };

// Valor do parâmetro `trip` para a escolha: o padrão ("Tripulantes") não vai à
// URL, e "Todos" precisa ser explícito (`updateParams` apaga "all").
function tripParamDe(value: TripFilter): string | undefined {
   return value === "all" ? "todos" : value === "naoTrip" ? value : undefined;
}

// Helper: parse comma-separated URL param into array
function parseCommaSeparated(value: string | null): string[] {
   if (!value) return [];
   return value.split(",").filter(Boolean);
}

export default function CartoesSaudePage() {
   const { searchParams, setParams } = useSearchParamsUpdater();

   // --- Leitura dos filtros da URL ---
   const urlSearch = searchParams.get("search") ?? "";
   // Identidade estável enquanto a URL não muda: alimentam `useEscolhaDaUrl`,
   // que não compara conteúdo.
   const pgParam = searchParams.get("pg");
   const funcParam = searchParams.get("func");
   const filterPG = useMemo(() => parseCommaSeparated(pgParam), [pgParam]);
   const filterFunc = useMemo(
      () => parseCommaSeparated(funcParam),
      [funcParam]
   );
   // Validados contra os valores conhecidos: `?status=xyz` na URL deixava a
   // tabela vazia enquanto o seletor continuava exibindo "Todos".
   // O padrao e "Tripulantes", e o padrao nao vai para a URL: "Todos" e que
   // precisa ser explicito (`?trip=todos`) — o `updateParams` apaga "all".
   // Qualquer outro valor cai no padrao.
   const tripParamRaw = searchParams.get("trip");
   const tripFilterUrl: TripFilter =
      tripParamRaw === "todos"
         ? "all"
         : tripParamRaw === "naoTrip"
           ? "naoTrip"
           : "trip";

   // O recorte de validade só existe com os dois lados válidos: um status
   // sem documento (ou vice-versa) não descreve nada, então cai em "all".
   const statusParamRaw = searchParams.get("status") as DateStatus | null;
   const docParamRaw = searchParams.get("doc") as DocKey | null;
   const validadeFilterUrl: ValidadeFilter = useMemo(
      () =>
         statusParamRaw &&
         docParamRaw &&
         SEVERIDADES.includes(statusParamRaw) &&
         DOCS.includes(docParamRaw)
            ? { tipo: "doc", doc: docParamRaw, status: statusParamRaw }
            : { tipo: "all" },
      [statusParamRaw, docParamRaw]
   );

   // Ata anexada é outro eixo, então tem seu próprio parâmetro em vez de
   // disputar o `status` com o farol de validade.
   const semAtaUrl = searchParams.get("sem_ata") === "1";

   const [sortField, setSortField] = useState<SortField | null>(null);
   const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
   const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
   const [showDrawer, setShowDrawer] = useState(false);

   // --- Helper para atualizar a URL ---
   // Escreve pelo `setParams` compartilhado, que compõe sobre a query mais
   // recente pretendida: duas escritas antes do commit não se desfazem.
   // "all" é o valor que o chamador usa para dizer "sem filtro" e não vai à URL.
   const updateParams = useCallback(
      (updates: Record<string, string | undefined>, resetPage = true) => {
         const next: Record<string, string | undefined> = {};
         for (const [key, value] of Object.entries(updates)) {
            next[key] = value === "all" ? undefined : value;
         }
         if (resetPage) next.page = undefined;
         setParams(next);
      },
      [setParams]
   );

   // --- Busca: rascunho local + gravação adiada na URL ---
   // `useCampoDaUrl` ignora o eco das próprias gravações: apagar o campo antes
   // do commit de uma gravação anterior não devolve o texto. Voltar/avançar
   // troca o rascunho.
   const [searchUser, setSearchUser, limparSearch] = useCampoDaUrl(
      urlSearch,
      (value) => updateParams({ search: value || undefined }),
      500
   );
   // A consulta segue a URL (`urlSearch`), não o rascunho: o atraso é o do
   // `useCampoDaUrl`, e o Limpar, que zera tudo numa escrita só, não dispara
   // consulta intermediária.

   // Recortes de um clique e listas (tripulante, validade, ata, P/G, função): a
   // escolha aparece na hora — botões, contadores do resumo, contador de
   // filtros e a própria lista, que filtra no cliente — e o valor da URL só
   // chega quando a navegação comita. O próximo valor parte do exibido, então
   // ligar e desligar "Sem ata" antes do commit termina onde o operador
   // parou. A consulta ao servidor segue a URL (`tripFilterUrl`, `filterPG`,
   // `filterFunc`): não dispara por uma escolha que a navegação pode
   // descartar.
   const [filterPGExibido, escolherPG] = useEscolhaDaUrl(
      filterPG,
      (values: string[]) =>
         updateParams({ pg: values.length > 0 ? values.join(",") : undefined })
   );
   const [filterFuncExibido, escolherFunc] = useEscolhaDaUrl(
      filterFunc,
      (values: string[]) =>
         updateParams({
            func: values.length > 0 ? values.join(",") : undefined,
         })
   );
   const [tripFilter, escolherTrip] = useEscolhaDaUrl(
      tripFilterUrl,
      (value: TripFilter) => updateParams({ trip: tripParamDe(value) })
   );
   const [validadeFilter, escolherValidade] = useEscolhaDaUrl(
      validadeFilterUrl,
      (value: ValidadeFilter) =>
         updateParams(
            value.tipo === "all"
               ? { status: undefined, doc: undefined }
               : { status: value.status, doc: value.doc }
         )
   );
   const [semAta, escolherSemAta] = useEscolhaDaUrl(
      semAtaUrl,
      (value: boolean) => updateParams({ sem_ata: value ? "1" : undefined })
   );

   // "Não Trip." não tem função: sai do filtro e do contador junto com a
   // escolha, numa só escrita de URL.
   const escolherTripFiltro = (value: TripFilter) => {
      if (value !== "naoTrip") return escolherTrip(value);
      startTransition(() => {
         escolherTrip(value, { gravar: false });
         escolherFunc([], { gravar: false });
         updateParams({ trip: tripParamDe(value), func: undefined });
      });
   };

   // Filtro de tripulante enviado ao backend
   const tripParam =
      tripFilterUrl === "trip"
         ? true
         : tripFilterUrl === "naoTrip"
           ? false
           : undefined;

   const {
      data: cartoesSaude = [],
      isLoading,
      isFetching,
      isPlaceholderData,
      isError,
      error,
      refetch,
   } = useCartoesSaude({
      search: urlSearch || undefined,
      p_g: filterPG.length > 0 ? filterPG.join(",") : undefined,
      funcao: filterFunc.length > 0 ? filterFunc.join(",") : undefined,
      tripulante: tripParam,
   });

   // Filtros client-side: validade e ata são independentes e se acumulam.
   const filteredClientSide = useMemo(() => {
      return cartoesSaude.filter((item) => {
         if (semAta && item.cemal_tem_ata !== false) return false;
         if (validadeFilter.tipo === "doc") {
            // Status do documento clicado, não o pior do militar: é o mesmo
            // critério que gerou o número no contador.
            const { doc, status } = validadeFilter;
            const atual =
               doc === "cemal"
                  ? getCemalStatus(item)
                  : getDateStatus(item.cartao?.[doc]);
            if (atual !== status) return false;
         }
         return true;
      });
   }, [cartoesSaude, validadeFilter, semAta]);

   // Sort (null = antiguidade da API)
   const sortedData = useMemo(() => {
      if (!sortField) return filteredClientSide;

      const sorted = [...filteredClientSide];
      sorted.sort((a, b) => {
         let comparison = 0;
         switch (sortField) {
            case "militar":
               comparison = compareByAntiguidade(a.user, b.user);
               break;
            case "cemal":
            case "tovn":
            case "imae": {
               const dateA = a.cartao?.[sortField] || "";
               const dateB = b.cartao?.[sortField] || "";
               // Datas ausentes vão sempre para o fim, independente da
               // direção — não competem na ordenação cronológica.
               if (!dateA && !dateB) comparison = 0;
               else if (!dateA) return 1;
               else if (!dateB) return -1;
               else comparison = dateA.localeCompare(dateB);
               break;
            }
         }
         return sortDirection === "asc" ? comparison : -comparison;
      });
      return sorted;
   }, [filteredClientSide, sortField, sortDirection]);

   const handleSort = useCallback(
      (field: SortField) => {
         if (sortField === field) {
            if (sortDirection === "desc") {
               setSortField(null);
               setSortDirection("asc");
            } else {
               setSortDirection("desc");
            }
         } else {
            setSortField(field);
            setSortDirection("asc");
         }
      },
      [sortField, sortDirection]
   );

   const selectedItem = useMemo(
      () =>
         cartoesSaude.find((item) => item.user.id === selectedUserId) ?? null,
      [cartoesSaude, selectedUserId]
   );

   const handleRowClick = useCallback((item: UserCartaoSaude) => {
      setSelectedUserId(item.user.id);
      setShowDrawer(true);
   }, []);

   const handleCloseDrawer = () => {
      setShowDrawer(false);
      setSelectedUserId(null);
   };

   // Carrinho de exportacao. A planilha sai so do que a listagem ja traz —
   // sem hidratacao por `POST /users/export`, porque nenhuma coluna de PII e
   // oferecida aqui.
   const cart = useExportCart<UserCartaoSaude>(getUserId);
   const [showCartDrawer, setShowCartDrawer] = useState(false);
   const [showExportModal, setShowExportModal] = useState(false);

   // O carrinho guarda o retrato do clique; um cartao editado depois sairia
   // com a validade antiga. Na hora de exportar, cada item e trocado pela
   // linha atual da listagem — o retrato so fica para quem saiu dela (busca,
   // P/G, funcao e tripulante sao server-side).
   const exportRows = useMemo(() => {
      const atual = new Map(cartoesSaude.map((c) => [c.user.id, c]));
      return cart.items.map((item) => atual.get(item.user.id) ?? item);
   }, [cart.items, cartoesSaude]);

   // O que esta marcado e o filtro esconde: sem isso, o contador da barra
   // parece nao bater com a lista.
   const selectedOffView =
      cart.count - sortedData.filter((item) => cart.has(item.user.id)).length;

   // Dois indicadores de "tem filtro", de propósito:
   // - `hasActiveFilters`, pelo que o operador vê (texto do campo e escolhas
   //   exibidas): o botão Limpar e o contador de filtros acendem com o clique,
   //   não só no commit;
   // - `listaFiltrada`, pelo que a lista em tela usou — a consulta (busca,
   //   P/G, função, tripulante) e os recortes de cliente (validade, ata): é
   //   ele que diz o que a lista, ou a falta dela, representa. Entre o
   //   Limpar e o commit, uma lista vazia ainda é a do filtro antigo.
   const listaFiltrada =
      !!urlSearch ||
      filterPG.length > 0 ||
      filterFunc.length > 0 ||
      tripFilterUrl !== "trip" ||
      validadeFilter.tipo !== "all" ||
      semAta;
   const hasActiveFilters =
      !!searchUser ||
      filterPGExibido.length > 0 ||
      filterFuncExibido.length > 0 ||
      tripFilter !== "trip" ||
      validadeFilter.tipo !== "all" ||
      semAta;

   // Limpar zera o campo e os recortes na hora (rascunho e escolhas exibidas),
   // numa só transição e numa só escrita de URL. O campo de busca zera fora da
   // transição: o rascunho é `useState`.
   const clearFilters = () => {
      limparSearch();
      startTransition(() => {
         escolherPG([], { gravar: false });
         escolherFunc([], { gravar: false });
         escolherTrip("trip", { gravar: false });
         escolherValidade({ tipo: "all" }, { gravar: false });
         escolherSemAta(false, { gravar: false });
         updateParams({
            search: undefined,
            pg: undefined,
            func: undefined,
            trip: undefined,
            status: undefined,
            doc: undefined,
            sem_ata: undefined,
         });
      });
   };

   // Lista vazia só com o placeholder (a consulta anterior): não diz nada sobre
   // a nova — skeleton até a resposta chegar, e não "nenhum resultado" (ou
   // pior, "nenhum militar cadastrado") sobre uma lista que ainda vai mudar.
   const listaCarregando =
      isLoading || (isPlaceholderData && sortedData.length === 0);

   // Stats por campo (iteração única) sobre o que a API devolveu, antes dos
   // recortes client-side (validade e ata) — senão o número que gerou o
   // clique sumiria ao clicar. Busca, P/G, função e tripulante são params da
   // query, então esses o resumo acompanha.
   const { cemalStats, tovnStats, imaeStats } = useMemo(() => {
      const emptyCounts = (): Record<DateStatus, number> => ({
         valid: 0,
         warning: 0,
         critical: 0,
         expired: 0,
         empty: 0,
      });
      const cemal = emptyCounts();
      const tovn = emptyCounts();
      const imae = emptyCounts();

      for (const item of cartoesSaude) {
         const c = item.cartao;
         cemal[getCemalStatus(item)]++;
         tovn[getDateStatus(c?.tovn)]++;
         imae[getDateStatus(c?.imae)]++;
      }

      // `efetivo` é o denominador comum das barras: com bases diferentes elas
      // não seriam comparáveis entre si, que é a razão de ficarem alinhadas.
      const build = (counts: Record<DateStatus, number>): CartaoStats => ({
         counts,
         efetivo: cartoesSaude.length,
         total: cartoesSaude.length - counts.empty,
      });

      return {
         cemalStats: build(cemal),
         tovnStats: build(tovn),
         imaeStats: build(imae),
      };
   }, [cartoesSaude]);

   return (
      // `md:pb-24` reservado SEMPRE a partir de `md` (onde a tabela, e com ela
      // a selecao, aparece): condicional, marcar o primeiro militar
      // empurraria a pagina inteira para cima. Abaixo de `md` so com carrinho
      // cheio — selecao feita na tabela que sobrevive ao celular girar para
      // retrato; ali nao ha como marcar, entao nao ha salto.
      <div
         className={clsx(
            "flex flex-col space-y-2 md:pb-24",
            !cart.isEmpty && "pb-24"
         )}
      >
         {/* Masthead */}
         <header className="relative overflow-hidden rounded border border-slate-200 bg-white px-5 py-4 shadow-sm">
            <span
               aria-hidden
               className="bg-primary-600 absolute top-0 left-0 h-full w-1"
            />
            <div className="relative flex items-center justify-between gap-3 sm:gap-4">
               <div className="flex min-w-0 items-center gap-3 sm:gap-4">
                  <div className="bg-primary-50 text-primary-600 ring-primary-100 grid h-12 w-12 shrink-0 place-items-center rounded-md ring-1 ring-inset">
                     <MdHealthAndSafety className="h-6 w-6" />
                  </div>
                  <div className="min-w-0">
                     <span className="text-primary-600 block font-mono text-[10px] font-bold tracking-[0.3em] uppercase">
                        Aeromédica
                     </span>
                     <h1 className="text-xl leading-none font-extrabold tracking-tight text-slate-900 sm:text-[28px]">
                        Cartões de Saúde
                     </h1>
                  </div>
               </div>
            </div>
         </header>

         {/* Documentos de usuários inativos (gated por permissão de remoção) */}
         <PermBased resource="aeromedica.cartoes" requiredPerm="delete">
            <OrfaosAlert />
         </PermBased>

         {/* Resumo por documento — os contadores são o filtro de validade */}
         {/* Com filtro de servidor na URL a barra fica mesmo com 0 cartões,
             zerada: sumir empurrava os filtros ~300px para cima no celular,
             no meio do toque. Só some sem filtro (org vazia de verdade) ou
             com erro sem dado, onde zeros seriam mentira. Placeholder vazio
             (troca de filtro, Limpar) é skeleton, como `listaCarregando`:
             sumir ali também saltava, e zeros da consulta anterior
             passariam pelos da nova. */}
         {isLoading || (isPlaceholderData && cartoesSaude.length === 0) ? (
            <SummaryBarSkeleton />
         ) : (
            (cartoesSaude.length > 0 ||
               (!isError &&
                  (!!urlSearch ||
                     filterPG.length > 0 ||
                     filterFunc.length > 0 ||
                     tripFilterUrl !== "trip"))) && (
               <div
                  className={clsx(
                     "transition-opacity",
                     isFetching && "opacity-50"
                  )}
               >
                  <SummaryBar
                     cemalStats={cemalStats}
                     imaeStats={imaeStats}
                     tovnStats={tovnStats}
                     validadeFilter={validadeFilter}
                     onValidadeFilterChange={escolherValidade}
                  />
               </div>
            )
         )}

         {/* Filtros + lista — sem `overflow-hidden`, para o card não recortar
             menu aberto de dentro dele. O canto arredondado da base fica por
             conta do wrapper da tabela. */}
         <div className="relative rounded border border-slate-200 bg-white shadow-sm">
            <Filters
               searchUser={searchUser}
               onSearchChange={setSearchUser}
               filterPG={filterPGExibido}
               onFilterPGChange={escolherPG}
               filterFunc={filterFuncExibido}
               onFilterFuncChange={escolherFunc}
               tripFilter={tripFilter}
               onTripFilterChange={escolherTripFiltro}
               semAta={semAta}
               onSemAtaChange={escolherSemAta}
               totalCount={cartoesSaude.length}
               filteredCount={sortedData.length}
               isLoading={isLoading}
               hasActiveFilters={hasActiveFilters}
               onClearFilters={clearFilters}
            />

            {listaCarregando ? (
               <>
                  <div className="md:hidden">
                     <CartoesSaudeCardListSkeleton />
                  </div>
                  <div className="hidden md:block">
                     <CartoesSaudeTableSkeleton />
                  </div>
               </>
            ) : isError && cartoesSaude.length === 0 ? (
               <div
                  role="alert"
                  className="flex flex-col items-center justify-center gap-1 px-6 py-12 text-center"
               >
                  <p className="text-xs font-semibold text-red-800">
                     Não foi possível carregar os cartões de saúde
                  </p>
                  <p className="max-w-md text-xs text-slate-500">
                     {error instanceof Error
                        ? error.message
                        : "Erro desconhecido"}
                  </p>
                  <Button
                     color="light"
                     size="xs"
                     className="mt-3"
                     onClick={() => refetch()}
                     disabled={isFetching}
                  >
                     Tentar novamente
                  </Button>
               </div>
            ) : (
               <>
                  {isError && (
                     <div
                        role="status"
                        className="flex flex-wrap items-center justify-between gap-2 border-t border-red-200 bg-red-50 px-3.5 py-2 text-xs text-red-800"
                     >
                        <span>
                           Não foi possível atualizar os cartões de saúde.
                           Exibindo a última consulta.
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
                        isFetching && "pointer-events-none opacity-50"
                     )}
                  >
                     {/* Cards no dedo, tabela no mouse: em 390px as 7 colunas
                         só existiam atrás de rolagem lateral.
                         As duas árvores ficam montadas e só uma é exibida (o
                         `client` não tem hook de media query): com ~130 linhas o
                         custo extra de DOM é aceitável e evita o flash de
                         remontagem ao girar o aparelho. Se a lista crescer muito,
                         é aqui que entra virtualização. */}
                     <div className="md:hidden">
                        <CartoesSaudeCardList
                           data={sortedData}
                           onCardClick={handleRowClick}
                           hasActiveFilters={listaFiltrada}
                           searchTerm={urlSearch}
                        />
                     </div>
                     {/* Regiao viva sempre montada: leitor de tela nao anuncia
                         `role="status"` que ja nasce com o texto. */}
                     <div role="status" className="hidden md:block">
                        {selectedOffView > 0 && (
                           <p className="px-4 py-2 text-xs text-slate-500">
                              {selectedOffView}{" "}
                              {selectedOffView === 1
                                 ? "selecionado fora do filtro atual"
                                 : "selecionados fora do filtro atual"}
                           </p>
                        )}
                     </div>
                     <div className="hidden md:block">
                        <CartoesSaudeTable
                           data={sortedData}
                           sortField={sortField}
                           sortDirection={sortDirection}
                           onSort={handleSort}
                           onRowClick={handleRowClick}
                           hasActiveFilters={listaFiltrada}
                           searchTerm={urlSearch}
                           isSelected={cart.has}
                           onToggle={cart.toggle}
                           onSelectMany={cart.addMany}
                           onUnselectMany={cart.removeMany}
                        />
                     </div>
                  </div>
               </>
            )}
         </div>

         {/* `desktopOnly={false}`: a tabela (e a selecao) aparece ja em `md`,
             abaixo do `lg` padrao da barra. Nos cards nao ha checkbox; a barra
             so aparece abaixo de `md` se a selecao veio da tabela (aparelho
             girado), e por isso continua la para revisar ou exportar. */}
         <ExportCartBar
            cart={cart}
            getId={getUserId}
            getLabel={getCartLabel}
            onReview={() => setShowCartDrawer(true)}
            onExport={() => setShowExportModal(true)}
            noun={NOUN}
            desktopOnly={false}
            // Some tambem com o drawer de edicao aberto: por baixo do backdrop
            // ela ficaria escurecida e alcancavel pelo Tab.
            hidden={showCartDrawer || showExportModal || showDrawer}
         />

         <ExportCartDrawer
            show={showCartDrawer}
            onClose={() => setShowCartDrawer(false)}
            cart={cart}
            getId={getUserId}
            getLabel={(item) => ({
               primary: getCartLabel(item),
               secondary: item.user.nome_completo ?? undefined,
            })}
            onExport={() => {
               setShowCartDrawer(false);
               setShowExportModal(true);
            }}
            title="Militares selecionados"
            noun={NOUN}
         />

         <ExportColumnsModal
            show={showExportModal}
            onClose={() => setShowExportModal(false)}
            rows={exportRows}
            columns={CARTOES_SAUDE_EXPORT_COLUMNS}
            fileBaseName="cartoes_saude"
            sheetName="Cartões de Saúde"
         />

         {/* Edit Drawer */}
         {showDrawer && selectedItem && (
            <EditCartaoDrawer
               show={showDrawer}
               onClose={handleCloseDrawer}
               item={selectedItem}
            />
         )}
      </div>
   );
}
