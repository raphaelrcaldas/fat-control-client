"use client";

import { useMemo, useState } from "react";
import { Button } from "flowbite-react";
import { HiPlus } from "react-icons/hi";
import { TbPlaneInflight } from "react-icons/tb";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import useDebouncedValue from "@/hooks/useDebouncedValue";
import { useOperacoes } from "@/hooks/queries/useOperacoes";
import { PermBased } from "../../hooks/usePermBased";
import { OperacoesTable } from "./components/OperacoesTable";
import { OperacoesFilters } from "./components/OperacoesFilters";
import { OperacoesSkeleton } from "./components/OperacoesSkeleton";
import { OperacaoFormModal } from "./components/OperacaoFormModal";
import { useOperacoesFilters } from "./hooks/useOperacoesFilters";
import type { OperacoesFiltersState } from "./components/OperacoesFilters";
import type { GetOperacoesParams } from "services/routes/ops/operacoes";

export default function OperacoesPage() {
   // Padrão: ano corrente (1º jan → 31 dez), persistido + na URL.
   const defaults = useMemo<OperacoesFiltersState>(() => {
      const ano = new Date().getFullYear();
      return {
         status: null,
         tipo: null,
         date_start: `${ano}-01-01`,
         date_end: `${ano}-12-31`,
         q: "",
      };
   }, []);

   const [filters, setFilters] = useOperacoesFilters(defaults);
   const [showForm, setShowForm] = useState(false);
   const debouncedQ = useDebouncedValue(filters.q, 400);

   const params = useMemo<GetOperacoesParams>(
      () => ({
         status: filters.status ?? undefined,
         tipo: filters.tipo ?? undefined,
         date_start: filters.date_start || undefined,
         date_end: filters.date_end || undefined,
         q: debouncedQ.trim() || undefined,
      }),
      [
         filters.status,
         filters.tipo,
         filters.date_start,
         filters.date_end,
         debouncedQ,
      ]
   );

   const { data, isLoading, isFetching, error, refetch } = useOperacoes(params);

   const items = data?.items ?? [];
   // Sem dado os contadores ficam indefinidos (a barra mostra "–"): "0" antes
   // da resposta diria que não há operação em nenhum status.
   const counts = data?.counts;
   const showSkeleton = isLoading || (isFetching && !data);

   // Busca/tipo/período em uso: muda a saída do vazio — quem filtrou quer
   // limpar, não criar.
   const filtrando =
      filters.q.trim().length > 0 ||
      filters.tipo !== null ||
      filters.status !== null ||
      filters.date_start !== defaults.date_start ||
      filters.date_end !== defaults.date_end;

   return (
      <div className="flex flex-col space-y-2">
         <PageHeader
            icon={TbPlaneInflight}
            section="Gestão Operacional"
            title="Operações"
         >
            <PermBased resource="ops.operacoes" requiredPerm="create">
               <HeaderAction
                  icon={HiPlus}
                  label="Nova Operação"
                  onClick={() => setShowForm(true)}
               />
            </PermBased>
         </PageHeader>

         {/* Superfície única: trilho de status, filtros e tabela. A tabela não
             leva moldura própria — card dentro de card rouba a largura que
             falta às colunas. */}
         <div className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
            <OperacoesFilters
               value={filters}
               onChange={setFilters}
               counts={counts}
               disabled={showSkeleton}
               defaultDates={{
                  start: defaults.date_start,
                  end: defaults.date_end,
               }}
            />

            {showSkeleton ? (
               <OperacoesSkeleton />
            ) : error && !data ? (
               /* Erro e vazio são estados diferentes: mostrar "nenhuma
                  operação" quando a consulta falhou faz concluir que não há
                  operação quando na verdade não se sabe. */
               <ErrorState
                  embedded
                  title="Não foi possível carregar as operações"
                  error={error}
                  onRetry={refetch}
                  retrying={isFetching}
               />
            ) : items.length === 0 ? (
               <div className="flex flex-col items-center gap-1 px-6 py-12 text-center">
                  <TbPlaneInflight
                     aria-hidden
                     className="mb-2 h-7 w-7 text-slate-300"
                  />
                  {filtrando ? (
                     <>
                        <p className="text-xs font-semibold text-slate-700">
                           Nenhuma operação encontrada
                        </p>
                        <p className="text-xs text-slate-500">
                           A busca cobre nome e documento de referência.
                        </p>
                        <Button
                           color="light"
                           size="xs"
                           className="mt-3"
                           onClick={() => setFilters(defaults)}
                        >
                           Limpar filtros
                        </Button>
                     </>
                  ) : (
                     <>
                        <p className="text-xs font-semibold text-slate-700">
                           Nenhuma operação no período
                        </p>
                        <p className="text-xs text-slate-500">
                           Amplie o período ou crie a primeira operação.
                        </p>
                     </>
                  )}
               </div>
            ) : (
               <>
                  {/* Refetch falho com dado em tela: mantém a lista e avisa. */}
                  {error && (
                     <StaleNotice
                        className="m-2"
                        onRetry={refetch}
                        retrying={isFetching}
                     />
                  )}
                  <div
                     className={
                        isFetching ? "opacity-50 transition-opacity" : undefined
                     }
                  >
                     <OperacoesTable items={items} />
                  </div>
               </>
            )}
         </div>

         <OperacaoFormModal
            show={showForm}
            onClose={() => setShowForm(false)}
            editing={null}
         />
      </div>
   );
}
