"use client";

import {
   Table,
   TableBody,
   TableHead,
   TableHeadCell,
   TableRow,
} from "flowbite-react";
import { HiClipboardList, HiExclamationCircle } from "react-icons/hi";
import clsx from "clsx";
import { UserActionLog } from "services/routes/logs";
import { EmptyState } from "@/components/ui/EmptyState";
import { Pagination } from "@/components/Pagination";
import { type OrgTheme } from "@/lib/orgTheme";
import { LogRow } from "./LogRow";
import { LogsTableSkeleton } from "./LogsTableSkeleton";

// Padding folgado do tema global engolia a largura útil no mobile: com 6
// colunas, o px-6 padrão custava ~48px por coluna só de respiro. O px-1.5 é o
// piso que ainda separa as colunas sem roubar a largura do nome — abaixo dele
// dot, sigla e hora encostam; acima, o nome começa a ser truncado.
const LOGS_TABLE_THEME = {
   root: { base: "text-xs" },
   // Cabeçalho respira mais que o corpo de propósito: é uma linha só, e o ar
   // acima dos rótulos é o que separa a faixa de título da lista.
   head: { cell: { base: "bg-white px-1.5 py-2.5 md:px-5 md:py-2.5" } },
   // `py-0` no corpo: no dedo quem dita a altura da linha é o alvo de 44px do
   // botão de excluir, e qualquer padding vertical só empilha em cima dele.
   body: { cell: { base: "px-1.5 py-0 md:px-5 md:py-2" } },
};

interface LogsTableProps {
   logs: UserActionLog[];
   orgTemas: Record<string, OrgTheme>;
   loading: boolean;
   isFetching: boolean;
   /** Falha de carga — nunca deve ser anunciada como "nenhum log encontrado" */
   isError: boolean;
   onRetry: () => void;
   hasSearch: boolean;
   /** Lista mistura ações — só nesse caso a coluna Ação aparece no mobile */
   showAction: boolean;
   onClearSearch: () => void;
   onDeleteClick: (log: UserActionLog) => void;
   page: number;
   totalPages: number;
   total: number;
   perPage: number;
   onPageChange: (page: number) => void;
}

export function LogsTable({
   logs,
   orgTemas,
   loading,
   isFetching,
   isError,
   onRetry,
   hasSearch,
   showAction,
   onClearSearch,
   onDeleteClick,
   page,
   totalPages,
   total,
   perPage,
   onPageChange,
}: LogsTableProps) {
   // Falha de carga vem antes do vazio: sem isso a tela afirmaria que não há
   // log sobre dados que nunca chegaram a ser lidos
   if (isError && logs.length === 0) {
      return (
         <EmptyState
            icon={HiExclamationCircle}
            title="Não foi possível carregar os logs"
            description="Verifique a conexão e tente novamente."
            action={
               <button
                  onClick={onRetry}
                  className="text-xs text-slate-700 underline hover:text-slate-900"
                  type="button"
               >
                  Tentar novamente
               </button>
            }
         />
      );
   }

   // O EmptyState traz moldura própria — dentro do card viraria borda em borda
   if (!loading && logs.length === 0) {
      return (
         <EmptyState
            icon={HiClipboardList}
            title={
               hasSearch
                  ? "Nenhum log encontrado para essa busca"
                  : "Nenhum log encontrado"
            }
            action={
               hasSearch ? (
                  <button
                     onClick={onClearSearch}
                     className="text-xs text-slate-700 underline hover:text-slate-900"
                     type="button"
                  >
                     Limpar filtros
                  </button>
               ) : undefined
            }
         />
      );
   }

   return (
      <div className="rounded border border-slate-200 bg-white shadow-sm">
         {/* Refetch que falhou com a lista em tela: mantém as linhas e avisa */}
         {isError && (
            <p
               role="status"
               className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-500"
            >
               <span className="min-w-0 flex-1 truncate">
                  Não foi possível atualizar os logs
               </span>
               <button
                  type="button"
                  onClick={onRetry}
                  disabled={isFetching}
                  className="min-h-[24px] shrink-0 font-semibold text-slate-900 underline underline-offset-2 disabled:opacity-50"
               >
                  Tentar novamente
               </button>
            </p>
         )}
         {/* Rede de segurança: as colunas são dimensionadas para caber, mas se
             um dado extremo estourar a linha rola em vez de ser cortada.
             Carregando, o wrapper da tabela é o container válido do
             `role="status"` (um `<div>` não cabe dentro do `<tbody>`). */}
         <div role={loading ? "status" : undefined} className="overflow-x-auto">
            {loading && <span className="sr-only">Carregando logs…</span>}
            <Table
               hoverable
               theme={LOGS_TABLE_THEME}
               className={clsx(
                  "transition-opacity",
                  isFetching && !loading && "opacity-50"
               )}
            >
               <TableHead>
                  <TableRow>
                     <TableHeadCell>Data/Hora</TableHeadCell>
                     <TableHeadCell>Usuário</TableHeadCell>
                     <TableHeadCell className="text-center">
                        Unidade
                     </TableHeadCell>
                     {/* Coluna Ação só entra no mobile quando a lista mistura
                         ações — com filtro fixo ela repetiria o filtro */}
                     <TableHeadCell
                        className={clsx(
                           "text-center",
                           !showAction && "hidden md:table-cell"
                        )}
                     >
                        Ação
                     </TableHeadCell>
                     {/* No mobile o rótulo custa mais largura que o dot que ele
                         nomeia — some da tela, fica para o leitor de tela */}
                     <TableHeadCell className="text-center">
                        <span className="sr-only md:not-sr-only">Origem</span>
                     </TableHeadCell>
                     <TableHeadCell>
                        <span className="sr-only md:not-sr-only">Ações</span>
                     </TableHeadCell>
                  </TableRow>
               </TableHead>
               <TableBody className="divide-y divide-gray-200">
                  {loading ? (
                     <LogsTableSkeleton showAction={showAction} />
                  ) : (
                     logs.map((log) => (
                        <LogRow
                           key={log.id}
                           log={log}
                           tema={orgTemas[log.user.unidade]}
                           showAction={showAction}
                           onDeleteClick={onDeleteClick}
                        />
                     ))
                  )}
               </TableBody>
            </Table>
         </div>

         {!loading && total > 0 && (
            <nav
               className={clsx(
                  "flex flex-col items-center justify-between gap-3 border-t border-slate-200 p-3 sm:flex-row sm:p-3.5",
                  "transition-opacity",
                  isFetching && "pointer-events-none opacity-50"
               )}
               aria-label="Navegação da tabela"
            >
               {/* Faixa de contagem so com o rodape em linha: empilhada, ela
                   custa o dobro da altura do paginador para dizer o que ele ja
                   diz ("Pagina 2 de 5"), e empurra a navegacao para fora da
                   tela no celular. */}
               <span className="hidden text-xs font-normal text-gray-500 sm:inline">
                  Mostrando{" "}
                  <span className="font-semibold text-gray-900">
                     {(page - 1) * perPage + 1}-
                     {Math.min(page * perPage, total)}
                  </span>{" "}
                  de{" "}
                  <span className="font-semibold text-gray-900">{total}</span>
               </span>
               {totalPages > 1 && (
                  <Pagination
                     currentPage={page}
                     totalPages={totalPages}
                     onPageChange={onPageChange}
                  />
               )}
            </nav>
         )}
      </div>
   );
}
