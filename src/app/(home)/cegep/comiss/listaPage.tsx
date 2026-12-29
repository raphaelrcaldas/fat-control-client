"use client";

import clsx from "clsx";
import { HiOutlineClipboardList } from "react-icons/hi";
import { TableComiss } from "./components/tableComiss";
import { TableComissSkeleton } from "./components/TableComissSkeleton";
import type { useListaComiss } from "./useListaComiss";
import { ListFilters } from "@/components/lista/ListFilters";
import { SegmentedControl } from "@/components/SegmentedControl";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Pagination } from "@/components/ui/pagination";
import { MultiSelect, Select } from "@/components/ui/select";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import { postoGradRecords } from "@/constants/militar/postos";
import { contar } from "utils/plural";

const PG_OPTIONS = postoGradRecords.map((pg) => ({
   value: pg.short,
   label: pg.mid,
}));

const TIPO_OPTIONS = [
   { value: "periodo", label: "Período" },
   { value: "comparativo", label: "Comparativo" },
];

const MODULO_OPTIONS = [
   { value: "sim", label: "Com módulo" },
   { value: "nao", label: "Sem módulo" },
];

export function ListaPage({
   lista,
}: {
   lista: ReturnType<typeof useListaComiss>;
}) {
   const {
      statusExibido,
      escolherStatus,
      pgExibido,
      escolherPG,
      tipoExibido,
      escolherTipo,
      moduloExibido,
      escolherModulo,
      total,
      pagination,
      cmtos,
   } = lista;
   // Abaixo de `md` os seletores vão para o painel.
   const compacto = useAbaixoDe("md");
   const abaixoDeXl = useAbaixoDe("xl");

   const situacao = statusExibido === "fechado" ? "Fechados" : "Abertos";

   const chips = [
      // No celular o botão já diz "Fechados": a etiqueta o contaria de novo.
      ...(statusExibido === "fechado" && !compacto
         ? [
              {
                 key: "situacao",
                 label: situacao,
                 onRemove: () => escolherStatus("aberto"),
              },
           ]
         : []),
      ...pgExibido.map((pg) => ({
         key: `pg-${pg}`,
         label: PG_OPTIONS.find((o) => o.value === pg)?.label ?? pg,
         onRemove: () => escolherPG(pgExibido.filter((v) => v !== pg)),
      })),
      ...(tipoExibido
         ? [
              {
                 key: "tipo",
                 label:
                    TIPO_OPTIONS.find((o) => o.value === tipoExibido)?.label ??
                    tipoExibido,
                 onRemove: () => escolherTipo(""),
              },
           ]
         : []),
      ...(moduloExibido
         ? [
              {
                 key: "modulo",
                 label:
                    MODULO_OPTIONS.find((o) => o.value === moduloExibido)
                       ?.label ?? moduloExibido,
                 onRemove: () => escolherModulo(""),
              },
           ]
         : []),
   ];

   return (
      <>
         <ListFilters
            busca={{
               label: "Buscar militar",
               placeholder: compacto
                  ? "Nome do militar"
                  : "Nome completo ou de guerra",
               value: lista.searchUser,
               onChange: lista.setSearchUser,
            }}
            chips={chips}
            onClear={lista.clearFilters}
            podeLimpar={lista.hasActiveFilters}
            resumo={situacao}
            resultado={
               total === undefined
                  ? "Ver comissionamentos"
                  : `Ver ${contar(total, ["comissionamento", "comissionamentos"])}`
            }
         >
            <SegmentedControl
               sizing="sm"
               ariaLabel="Situação do comissionamento"
               options={[
                  { label: "Abertos", value: "aberto" },
                  { label: "Fechados", value: "fechado" },
               ]}
               value={statusExibido}
               onChange={escolherStatus}
               disabled={lista.isLoading}
               className="w-full md:w-auto"
            />
            <MultiSelect
               label="Posto/Graduação"
               placeholder={
                  abaixoDeXl && !compacto ? "Posto" : "Posto/Graduação"
               }
               options={PG_OPTIONS}
               selected={pgExibido}
               onChange={escolherPG}
               className={compacto ? undefined : "w-26 xl:w-37"}
            />
            <Select
               label="Tipo"
               options={TIPO_OPTIONS}
               value={tipoExibido}
               onChange={escolherTipo}
               className={compacto ? undefined : "w-28 xl:w-31"}
            />
            <Select
               label="Módulo"
               options={MODULO_OPTIONS}
               value={moduloExibido}
               onChange={escolherModulo}
               className={compacto ? undefined : "w-24 xl:w-28"}
            />
         </ListFilters>

         {lista.listaCarregando ? (
            <TableComissSkeleton />
         ) : lista.isError && lista.semDado ? (
            // Erro nunca vira "nenhum comissionamento": sem dado, mostra a
            // falha e oferece nova tentativa.
            <ErrorState
               embedded
               title="Não foi possível carregar os comissionamentos"
               onRetry={lista.refetch}
               retrying={lista.isFetching}
            />
         ) : cmtos.length === 0 ? (
            <EmptyState
               embedded
               icon={HiOutlineClipboardList}
               title="Nenhum comissionamento encontrado"
               description={
                  lista.listaFiltrada
                     ? "Tente ajustar ou limpar os filtros ativos"
                     : "Ainda não há comissionamentos cadastrados"
               }
            />
         ) : (
            <div
               className={clsx(
                  "transition-opacity",
                  lista.isFetching && "opacity-50"
               )}
            >
               {/* Refetch que falha com a lista em tela: mantém o dado e avisa,
                   sem trocar a tela pelo erro. */}
               {lista.isError && (
                  <StaleNotice
                     className="m-3"
                     onRetry={lista.refetch}
                     retrying={lista.isFetching}
                  />
               )}
               <TableComiss
                  cmtos={cmtos}
                  sortConfig={lista.sortConfig}
                  onSort={lista.handleSort}
               />
            </div>
         )}
         {lista.statusComis === "fechado" &&
            pagination &&
            pagination.total > 0 && (
               <Pagination
                  className="border-t border-slate-200 p-3"
                  currentPage={lista.page}
                  totalPages={pagination.pages}
                  onPageChange={(value) =>
                     lista.setParams({
                        page: value > 1 ? String(value) : undefined,
                     })
                  }
                  contagem={pagination}
                  atualizando={lista.isPlaceholderData}
               />
            )}
      </>
   );
}
