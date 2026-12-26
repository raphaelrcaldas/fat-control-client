"use client";

import { useMemo, useState } from "react";
import { FaPassport } from "react-icons/fa";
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
import { usePassaportes, usePassaportesOrfaos } from "@/hooks/queries";
import type { TripPassaporteOut } from "services/routes/inteligencia/passaportes";
import { contar } from "utils/plural";
import { compareByAntiguidade } from "utils/sortByAntiguidade";
import { EditPassaporteModal } from "./components/EditPassaporteModal";
import { Filters } from "./components/Filters";
import OrfaosAlert from "./components/OrfaosAlert";
import { PassaporteCard } from "./components/PassaporteCard";
import { PassaportesResumo } from "./components/PassaportesResumo";
import {
   PassaportesTable,
   PassaportesTableSkeleton,
} from "./components/PassaportesTable";
import { PASSAPORTES_EXPORT_COLUMNS } from "./exportColumns";
import { usePassaportesFilters } from "./hooks/usePassaportesFilters";
import { usePassaportesView } from "./hooks/usePassaportesView";

// Fora do componente: identidade estável para o carrinho.
const getTripId = (item: TripPassaporteOut) => item.trip_id;
const antiguidade = ({ posto_ant, ult_promo, ant_rel }: TripPassaporteOut) => ({
   posto: { ant: posto_ant },
   ult_promo,
   ant_rel,
});
// Empate pelo usuário, como a API: o id do carrinho é o do tripulante.
const porAntiguidade = (a: TripPassaporteOut, b: TripPassaporteOut) =>
   compareByAntiguidade(antiguidade(a), antiguidade(b)) ||
   a.user_id - b.user_id;
const getCartLabel = (item: TripPassaporteOut) =>
   `${item.p_g} ${item.nome_guerra}`;
const NOUN = { one: "militar", many: "militares" };

export default function PassaportesPage() {
   const filters = usePassaportesFilters();
   const { data, isLoading, isFetching, isError, error, refetch } =
      usePassaportes(filters.queryParams);

   // O aviso de órfãos entra acima do resumo: se chegasse depois, empurraria a
   // lista já na tela. Por isso o esqueleto espera as duas consultas.
   // `isFetched`, e não `isLoading`: numa falha o aviso monta e consulta de
   // novo, o que voltaria ao esqueleto e o desmontaria, sem fim.
   const { hasPerm } = usePermBased();
   const podeLimpar = hasPerm("inteligencia.passaportes", "delete");
   const orfaos = usePassaportesOrfaos(podeLimpar);
   const carregando = isLoading || (podeLimpar && !orfaos.isFetched);
   // Lista vazia carregada também é dado; sem dado não há o que contar.
   const semDados = isError && !data;

   const { lista, contagens } = usePassaportesView(
      carregando ? undefined : data,
      filters
   );

   // O militar de quando a janela abriu: atualizar a lista por baixo não pode
   // mexer no que está sendo digitado.
   const [aberto, setAberto] = useState<TripPassaporteOut | null>(null);

   // Sem hidratação por `POST /users/export`: nenhuma coluna de dado pessoal é
   // oferecida aqui.
   const cart = useExportCart<TripPassaporteOut>(getTripId, porAntiguidade);
   const [showCartDrawer, setShowCartDrawer] = useState(false);
   const [showExportModal, setShowExportModal] = useState(false);
   const selecao = selecaoDaPagina(cart, lista, getTripId);

   // O carrinho guarda o retrato do clique; na hora de exportar, cada item é
   // trocado pela linha atual. O retrato fica para quem saiu da lista (filtro
   // de posto ou função, que é da API).
   const exportRows = useMemo(() => {
      const atual = new Map(data?.map((p) => [p.trip_id, p]));
      return cart.items.map((item) => atual.get(item.trip_id) ?? item);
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
            icon={FaPassport}
            section="Inteligência"
            title="Passaportes"
         >
            {!carregando && data && (
               <span className="text-right text-xs text-slate-600 max-sm:max-w-20">
                  {lista.length < data.length && `${lista.length} de `}
                  {contar(data.length, ["militar", "militares"])}
               </span>
            )}
         </PageHeader>

         {!carregando && podeLimpar && <OrfaosAlert />}

         {!semDados && (
            <div
               className={clsx(
                  "transition-opacity",
                  !carregando && isFetching && "opacity-50"
               )}
            >
               <PassaportesResumo
                  contagens={contagens}
                  validade={filters.validade}
                  onChange={filters.setValidade}
               />
            </div>
         )}

         <div className="relative overflow-clip rounded border border-slate-200 bg-white shadow-sm">
            <Filters
               filters={filters}
               resultado={
                  isError || isFetching
                     ? "Ver militares"
                     : `Ver ${contar(lista.length, ["militar", "militares"])}`
               }
            />

            <OffPageNotice
               quantidade={carregando ? 0 : selecao.foraDaPagina}
               fora="do filtro atual"
               className="hidden md:block"
            />

            {carregando ? (
               <div role="status">
                  <span className="sr-only">Carregando passaportes…</span>
                  <div inert>
                     <ul className="divide-y divide-slate-100 md:hidden">
                        {Array.from({ length: 10 }, (_, i) => (
                           <li key={i}>
                              <MilitarDocsCardSkeleton />
                           </li>
                        ))}
                     </ul>
                     <div className="hidden md:block">
                        <PassaportesTableSkeleton rows={15} />
                     </div>
                  </div>
               </div>
            ) : semDados ? (
               <ErrorState
                  embedded
                  title="Não foi possível carregar os passaportes"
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
                           icon={FaPassport}
                           titleAs="h2"
                           title="Nenhum militar encontrado"
                           description={
                              filters.filtrado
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
                                 <li key={item.trip_id}>
                                    <PassaporteCard
                                       item={item}
                                       onOpen={() => setAberto(item)}
                                    />
                                 </li>
                              ))}
                           </ul>
                           <div className="hidden md:block">
                              <PassaportesTable
                                 lista={lista}
                                 selection={selecao}
                                 ordem={filters.ordem}
                                 onSort={filters.ordenar}
                                 isSelected={cart.has}
                                 onToggle={cart.toggle}
                                 onOpen={setAberto}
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
            getId={getTripId}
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
            getId={getTripId}
            getLabel={(item) => ({
               primary: getCartLabel(item),
               secondary: item.nome_completo ?? undefined,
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
            columns={PASSAPORTES_EXPORT_COLUMNS}
            fileBaseName="passaportes"
            sheetName="Passaportes"
         />

         {aberto && (
            <EditPassaporteModal
               key={aberto.trip_id}
               item={aberto}
               onClose={() => setAberto(null)}
            />
         )}
      </div>
   );
}
