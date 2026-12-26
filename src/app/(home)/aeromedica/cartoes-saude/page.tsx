"use client";

import { useMemo, useState } from "react";
import { MdHealthAndSafety } from "react-icons/md";
import clsx from "clsx";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { ExportCartBar } from "@/components/export/ExportCartBar";
import { ExportCartDrawer } from "@/components/export/ExportCartDrawer";
import { ExportColumnsModal } from "@/components/export/ExportColumnsModal";
import {
   selecaoDaPagina,
   useExportCart,
} from "@/components/export/useExportCart";
import { PageHeader } from "@/components/header/PageHeader";
import { MilitarDocsCardSkeleton } from "@/components/lista/MilitarCard";
import { OffPageNotice } from "@/components/lista/MilitarRow";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useCartoesSaude, useOrfaosAeromedica } from "@/hooks/queries";
import type { UserCartaoSaude } from "services/routes/aeromedica/cartoesSaude";
import { contar } from "utils/plural";
import { compareByAntiguidade } from "utils/sortByAntiguidade";
import { CartaoCard } from "./components/CartaoCard";
import { CartaoModal } from "./components/CartaoModal";
import { CartoesResumo } from "./components/CartoesResumo";
import {
   CartoesSaudeTable,
   CartoesSaudeTableSkeleton,
} from "./components/CartoesSaudeTable";
import { Filters } from "./components/Filters";
import OrfaosAlert from "./components/OrfaosAlert";
import { CARTOES_SAUDE_EXPORT_COLUMNS } from "./exportColumns";
import { useCartoesFilters } from "./hooks/useCartoesFilters";
import { useCartoesView } from "./hooks/useCartoesView";

// Fora do componente: identidade estável para o carrinho.
const getUserId = (item: UserCartaoSaude) => item.user.id;
const porAntiguidade = (a: UserCartaoSaude, b: UserCartaoSaude) =>
   compareByAntiguidade(a.user, b.user) || a.user.id - b.user.id;
const getCartLabel = (item: UserCartaoSaude) =>
   `${item.user.posto.short} ${item.user.nome_guerra}`;
const NOUN = { one: "militar", many: "militares" };

export default function CartoesSaudePage() {
   const filters = useCartoesFilters();
   const {
      data,
      isLoading,
      isFetching,
      isPlaceholderData,
      isError,
      error,
      refetch,
   } = useCartoesSaude(filters.queryParams);

   // O aviso de órfãos entra acima do resumo: se chegasse depois, empurraria a
   // lista já na tela. Por isso o esqueleto espera as duas consultas.
   // `isFetched`, e não `isLoading`: numa falha o aviso monta e consulta de
   // novo, o que voltaria ao esqueleto e o desmontaria, sem fim.
   const { hasPerm } = usePermBased();
   const podeLimpar = hasPerm("aeromedica.cartoes", "delete");
   const orfaos = useOrfaosAeromedica(podeLimpar);
   const abrindo = isLoading || (podeLimpar && !orfaos.isFetched);
   // Vazio da consulta anterior não responde à nova: segue como carregando.
   const semContagem = abrindo || (isPlaceholderData && data?.length === 0);
   // Lista vazia carregada também é dado; sem dado não há o que contar.
   const semDados = isError && !data;

   const { lista, contagens } = useCartoesView(
      semContagem ? undefined : data,
      filters
   );
   const carregando = semContagem || (isPlaceholderData && lista.length === 0);

   // A janela acompanha a lista: anexar uma ata pode criar o cartão. O retrato do
   // clique fica para quem saiu da lista com a janela aberta.
   const [clicado, setClicado] = useState<UserCartaoSaude | null>(null);
   const aberto =
      clicado &&
      (data?.find((item) => item.user.id === clicado.user.id) ?? clicado);

   // Sem hidratação por `POST /users/export`: nenhuma coluna de dado pessoal é
   // oferecida aqui.
   const cart = useExportCart<UserCartaoSaude>(getUserId, porAntiguidade);
   const [showCartDrawer, setShowCartDrawer] = useState(false);
   const [showExportModal, setShowExportModal] = useState(false);
   const selecao = selecaoDaPagina(cart, lista, getUserId);

   // O carrinho guarda o retrato do clique; na hora de exportar, cada item é
   // trocado pela linha atual. O retrato fica para quem saiu da lista (filtro
   // de vínculo, posto ou função, que é da API).
   const exportRows = useMemo(() => {
      const atual = new Map(data?.map((p) => [p.user.id, p]));
      return cart.items.map((item) => atual.get(item.user.id) ?? item);
   }, [cart.items, data]);

   return (
      // `md:pb-24` sempre, onde há seleção: condicional, marcar o primeiro
      // militar empurraria a página. No celular, só com o carrinho cheio
      // (seleção feita na tabela, aparelho girado).
      <div
         className={clsx(
            "flex flex-col gap-2 md:pb-24",
            !cart.isEmpty && "pb-24"
         )}
      >
         <PageHeader
            icon={MdHealthAndSafety}
            section="Aeromédica"
            title="Cartões de Saúde"
         >
            {!semContagem && data && (
               <span className="text-right text-xs text-slate-600 max-sm:max-w-20">
                  {lista.length < data.length && `${lista.length} de `}
                  {contar(data.length, filters.termo)}
               </span>
            )}
         </PageHeader>

         {!abrindo && podeLimpar && <OrfaosAlert />}

         {!semDados && (
            <div
               className={clsx(
                  "transition-opacity",
                  !semContagem && isFetching && "opacity-50"
               )}
            >
               <CartoesResumo
                  contagens={contagens}
                  validade={filters.escolhas.validade}
                  onChange={(validade) => filters.escolher({ validade })}
               />
            </div>
         )}

         <div className="relative overflow-clip rounded border border-slate-200 bg-white shadow-sm">
            <Filters
               filters={filters}
               resultado={
                  isError || isFetching
                     ? `Ver ${filters.termo[1]}`
                     : `Ver ${contar(lista.length, filters.termo)}`
               }
            />

            <OffPageNotice
               quantidade={carregando ? 0 : selecao.foraDaPagina}
               fora="do filtro atual"
               className="hidden md:block"
            />

            {carregando ? (
               <div role="status">
                  <span className="sr-only">Carregando cartões de saúde…</span>
                  <div inert>
                     <ul className="divide-y divide-slate-100 md:hidden">
                        {Array.from({ length: 10 }, (_, i) => (
                           <li key={i}>
                              <MilitarDocsCardSkeleton />
                           </li>
                        ))}
                     </ul>
                     <div className="hidden md:block">
                        <CartoesSaudeTableSkeleton rows={15} />
                     </div>
                  </div>
               </div>
            ) : semDados ? (
               <ErrorState
                  embedded
                  title="Não foi possível carregar os cartões de saúde"
                  error={error}
                  onRetry={refetch}
                  retrying={isFetching}
               />
            ) : (
               <>
                  {isError && (
                     <StaleNotice
                        className="m-2"
                        onRetry={refetch}
                        retrying={isFetching}
                     />
                  )}
                  <div
                     className={clsx(
                        "transition-opacity",
                        isFetching && "pointer-events-none opacity-50"
                     )}
                  >
                     {lista.length === 0 ? (
                        <EmptyState
                           embedded
                           icon={MdHealthAndSafety}
                           titleAs="h2"
                           title="Nenhum militar encontrado"
                           description={
                              filters.filtrado || filters.filtradoNaUrl
                                 ? "Nenhum resultado com os filtros aplicados."
                                 : undefined
                           }
                           action={
                              filters.filtrado && (
                                 <Button
                                    variant="outline"
                                    size="xs"
                                    onClick={filters.limpar}
                                 >
                                    Limpar filtros
                                 </Button>
                              )
                           }
                        />
                     ) : (
                        <>
                           <ul className="divide-y divide-slate-100 md:hidden">
                              {lista.map((item) => (
                                 <li key={item.user.id}>
                                    <CartaoCard
                                       item={item}
                                       onOpen={() => setClicado(item)}
                                    />
                                 </li>
                              ))}
                           </ul>
                           <div className="hidden md:block">
                              <CartoesSaudeTable
                                 lista={lista}
                                 selection={selecao}
                                 ordem={filters.ordem}
                                 onSort={filters.ordenar}
                                 isSelected={cart.has}
                                 onToggle={cart.toggle}
                                 onOpen={setClicado}
                              />
                           </div>
                        </>
                     )}
                  </div>
               </>
            )}
         </div>

         {/* `desktopOnly={false}`: a tabela, e com ela a seleção, já aparece em
             `md`, abaixo do `lg` padrão da barra. */}
         <ExportCartBar
            cart={cart}
            getId={getUserId}
            getLabel={getCartLabel}
            onReview={() => setShowCartDrawer(true)}
            onExport={() => setShowExportModal(true)}
            noun={NOUN}
            desktopOnly={false}
            hidden={showCartDrawer || showExportModal || !!aberto}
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

         {aberto && (
            <CartaoModal
               key={aberto.user.id}
               item={aberto}
               onClose={() => setClicado(null)}
            />
         )}
      </div>
   );
}
