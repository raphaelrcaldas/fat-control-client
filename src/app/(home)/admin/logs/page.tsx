"use client";

import { useEffect, useRef, useState } from "react";
import { HiRefresh } from "react-icons/hi";
import { HiOutlineListBullet } from "react-icons/hi2";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Pagination } from "@/components/ui/pagination";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useUserActionLogsPage } from "@/hooks/queries/useLogs";
import { useTenants } from "@/hooks/queries/useTenants";
import { isOrgTheme, type OrgTheme } from "@/lib/orgTheme";
import { cn } from "@/lib/utils";
import type { UserActionLog } from "services/routes/logs";
import { formatHoraLocal } from "utils/dateHandler";
import { LogDialog } from "./components/LogDialog";
import { LogsFilters } from "./components/LogsFilters";
import { LogsTable } from "./components/LogsTable";
import { PER_PAGE_OPTIONS, useLogsFilters } from "./hooks/useLogsFilters";

export default function LogsPage() {
   const filtros = useLogsFilters();
   const {
      data,
      isError,
      error,
      isFetching,
      isPlaceholderData,
      refetch,
      dataUpdatedAt,
   } = useUserActionLogsPage(filtros.queryParams);
   const tenants = useTenants();
   const [aberto, setAberto] = useState<UserActionLog | null>(null);
   const listaRef = useRef<HTMLDivElement>(null);

   const temas: Record<string, OrgTheme> = {};
   for (const { organizacao_id, tema } of tenants.data ?? []) {
      if (isOrgTheme(tema)) temas[organizacao_id] = tema;
   }

   const total = data?.total.toLocaleString("pt-BR");
   const semItens = data?.items.length === 0;
   // Excluído o último da última página (ou link com página que não existe
   // mais), a lista volta à última página que há.
   const alemDoFim = semItens && data.total > 0 && filtros.page > 1;
   useEffect(() => {
      if (alemDoFim && !isPlaceholderData) filtros.setPage(data.pages);
   }, [alemDoFim, isPlaceholderData]);

   // A lista vazia do filtro anterior não diz nada sobre o filtro novo.
   const carregando = !data || alemDoFim || (semItens && isPlaceholderData);

   return (
      <div className="space-y-2">
         <PageHeader
            tone="system"
            icon={HiOutlineListBullet}
            section="Administração"
            title="Logs"
         >
            {data && (
               <span className="text-xs text-slate-600 tabular-nums max-sm:hidden">
                  {total} {data.total === 1 ? "registro" : "registros"}
                  {/* Zero enquanto a lista em tela é a do filtro anterior. */}
                  {dataUpdatedAt > 0 && ` · ${formatHoraLocal(dataUpdatedAt)}`}
               </span>
            )}
            <HeaderAction
               icon={HiRefresh}
               label="Atualizar"
               variant="outline"
               onClick={() => refetch()}
               disabled={isFetching}
               iconClassName={cn(isFetching && "animate-spin")}
            />
         </PageHeader>

         <div
            ref={listaRef}
            tabIndex={-1}
            role="region"
            aria-label="Registros"
            className="overflow-clip rounded border border-slate-200 bg-white shadow-sm outline-none"
         >
            <LogsFilters
               filtros={filtros}
               resultado={
                  !data || isError || isFetching
                     ? "Ver registros"
                     : `Ver ${total} ${data.total === 1 ? "registro" : "registros"}`
               }
            />

            {isError && !data ? (
               <ErrorState
                  embedded
                  title="Não foi possível carregar os logs"
                  error={error}
                  onRetry={refetch}
                  retrying={isFetching}
               />
            ) : (
               <>
                  {isError && (
                     <StaleNotice
                        className="m-2"
                        message="Não foi possível atualizar os logs"
                        onRetry={refetch}
                        retrying={isFetching}
                     />
                  )}
                  {!carregando && semItens ? (
                     <EmptyState
                        embedded
                        icon={HiOutlineListBullet}
                        titleAs="h2"
                        title={
                           filtros.hasFilters
                              ? "Nenhum log encontrado"
                              : "Nenhum acesso registrado"
                        }
                        description={
                           filtros.hasFilters
                              ? "Nenhum resultado para os filtros aplicados."
                              : "Os acessos ao sistema aparecem aqui."
                        }
                        action={
                           filtros.hasFilters && (
                              <Button
                                 variant="outline"
                                 size="xs"
                                 onClick={filtros.limpar}
                              >
                                 Limpar filtros
                              </Button>
                           )
                        }
                     />
                  ) : (
                     <div
                        className={cn(
                           "transition-opacity",
                           !carregando && isFetching && "opacity-50"
                        )}
                     >
                        <LogsTable
                           logs={carregando ? undefined : data.items}
                           temas={temas}
                           onOpen={setAberto}
                        />
                     </div>
                  )}
                  {!carregando && data.total > 0 && (
                     <Pagination
                        className="border-t border-slate-200 p-3"
                        currentPage={filtros.page}
                        totalPages={data.pages}
                        onPageChange={filtros.setPage}
                        contagem={data}
                        porPagina={{
                           value: filtros.perPageExibido,
                           options: PER_PAGE_OPTIONS,
                           onChange: filtros.setPerPage,
                        }}
                        atualizando={isFetching}
                     />
                  )}
               </>
            )}
         </div>

         {aberto && (
            <LogDialog
               log={aberto}
               tema={temas[aberto.user.unidade]}
               focoSeExcluir={listaRef}
               onClose={() => setAberto(null)}
            />
         )}
      </div>
   );
}
