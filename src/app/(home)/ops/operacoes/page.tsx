"use client";

import { useState } from "react";
import clsx from "clsx";
import { HiPlus } from "react-icons/hi";
import { TbPlaneInflight } from "react-icons/tb";

import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";
import { EsqueletoLista } from "@/components/lista/EsqueletoLista";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { focarAba, Tabs } from "@/components/ui/tabs";
import { contar } from "utils/plural";

import { usePermBased } from "../../hooks/usePermBased";
import { OperacaoFormModal } from "./components/OperacaoFormModal";
import { OperacoesFilters } from "./components/OperacoesFilters";
import { COLUNAS, OperacoesTable } from "./components/OperacoesTable";
import { useOperacoesFilters, type Aba } from "./hooks/useOperacoesFilters";

const ABAS = [
   { key: "todas", label: "Todas" },
   {
      key: "andamento",
      // No celular, só "Andamento": é o que deixa as abas numa linha.
      label: (
         <>
            <span className="max-sm:hidden">Em </span>
            <span className="max-sm:capitalize">andamento</span>
         </>
      ),
   },
   { key: "encerrada", label: "Encerradas" },
   { key: "planejada", label: "Planejadas" },
   { key: "cancelada", label: "Canceladas" },
] as const;

export default function OperacoesPage() {
   const filtros = useOperacoesFilters();
   const { data, isError, isFetching, isPlaceholderData, error, refetch } =
      filtros.consulta;
   const [criando, setCriando] = useState(false);
   const podeCriar = usePermBased().hasPerm("ops.operacoes", "create");

   const items = data?.items ?? [];
   // A lista vazia do filtro anterior não diz nada sobre o filtro novo.
   const carregando = !data || (isPlaceholderData && items.length === 0);

   const tentarDeNovo = () => {
      focarAba();
      refetch();
   };

   const conteudo = (
      <div className="space-y-2 pt-2">
         <OperacoesFilters
            filtros={filtros}
            resultado={
               carregando || isFetching
                  ? "Ver operações"
                  : `Ver ${contar(items.length, ["operação", "operações"])}`
            }
         />

         {isError && data && (
            <StaleNotice onRetry={tentarDeNovo} retrying={isFetching} />
         )}
         {isError && !data ? (
            <ErrorState
               title="Não foi possível carregar as operações"
               error={error}
               onRetry={tentarDeNovo}
               retrying={isFetching}
            />
         ) : carregando ? (
            <EsqueletoLista
               nome="as operações"
               colunas={COLUNAS}
               // Como na tabela: sem o Local abaixo de `lg`.
               className="max-xl:[--cell-px:--spacing(2)] max-lg:[&_tr>*:nth-child(3)]:hidden"
            />
         ) : items.length === 0 ? (
            <EmptyState
               icon={TbPlaneInflight}
               title={
                  filtros.temFiltro
                     ? "Nenhuma operação encontrada"
                     : "Nenhuma operação no período"
               }
               description={
                  filtros.temFiltro
                     ? "A busca cobre nome e documento de referência."
                     : podeCriar
                       ? "Amplie o período ou crie a primeira operação."
                       : "Amplie o período para ver outras operações."
               }
               action={
                  filtros.temFiltro && (
                     <Button
                        variant="outline"
                        size="xs"
                        onClick={() => {
                           // A primeira aba é "Todas", a que passa a valer.
                           focarAba('[role="tab"]');
                           filtros.limpar(true);
                        }}
                     >
                        Limpar filtros
                     </Button>
                  )
               }
            />
         ) : (
            <div
               className={clsx(
                  "overflow-clip rounded border border-slate-200 bg-white shadow-sm transition-opacity",
                  isFetching && "opacity-50"
               )}
            >
               <OperacoesTable items={items} />
            </div>
         )}
      </div>
   );

   return (
      <div className="space-y-2">
         <PageHeader
            icon={TbPlaneInflight}
            section="Gestão Operacional"
            title="Operações"
         >
            {podeCriar && (
               <HeaderAction
                  icon={HiPlus}
                  label="Nova operação"
                  onClick={() => setCriando(true)}
               />
            )}
         </PageHeader>

         <Tabs<Aba>
            label="Situação das operações"
            value={filtros.aba}
            onChange={filtros.setAba}
            tabs={ABAS.filter(
               ({ key }) =>
                  key !== "cancelada" ||
                  filtros.aba === key ||
                  !!data?.counts.cancelada
            ).map(({ key, label }) => ({
               key,
               label: (
                  <>
                     {label}
                     {data && (
                        <span className="font-normal tabular-nums">
                           {" "}
                           {data.counts[key]}
                        </span>
                     )}
                  </>
               ),
               content: conteudo,
            }))}
         />

         {criando && <OperacaoFormModal onClose={() => setCriando(false)} />}
      </div>
   );
}
