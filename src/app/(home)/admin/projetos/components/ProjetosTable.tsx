"use client";

import { ADMIN_TABLE_THEME } from "../../tableTheme";
import {
   Table,
   TableHead,
   TableHeadCell,
   TableBody,
   TableRow,
   TableCell,
   Tooltip,
} from "flowbite-react";
import { FaPenToSquare, FaTrashCan, FaSitemap } from "react-icons/fa6";
import clsx from "clsx";
import type { ProjetoAdminOut } from "services/routes/projetos";
import type { Tenant } from "services/routes/tenants";
import { Skeleton } from "@/components/ui/Skeleton";
import { TenantChip, tenantSigla } from "./TenantChip";

/** Chips visíveis na célula de organizações; o restante vira "+N". Três
 *  siglas cabem na coluna no desktop; no celular (360px) só uma cabe sem
 *  empurrar as ações para trás do scroll lateral. */
const MAX_CHIPS = 3;
const MAX_CHIPS_MOBILE = 1;

const MAIS_CLASS =
   "min-h-[24px] shrink-0 items-center rounded border border-slate-200 bg-white px-1.5 py-0.5 text-xs font-semibold text-slate-600 tabular-nums transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50";

interface ProjetosTableProps {
   projetos: ProjetoAdminOut[];
   tenantsById: Map<string, Tenant>;
   isBusy: boolean;
   onTenants: (projeto: ProjetoAdminOut) => void;
   onEdit: (projeto: ProjetoAdminOut) => void;
   onDelete: (projeto: ProjetoAdminOut) => void;
}

/** Respiro horizontal menor no celular: com o `px-5` do tema as quatro
 *  colunas passam de 360px e as ações ficam atrás do scroll lateral; o
 *  `px-1.5` devolve ao nome do modelo o espaço que ele perde truncando. */
const CELL = "px-1.5 sm:px-5";

/** Cabeçalho compartilhado pela tabela e pelo skeleton — as larguras precisam
 *  ser as mesmas nos dois para não haver salto quando os dados chegam. */
function ProjetosTableHead() {
   return (
      <TableHead>
         <TableRow>
            <TableHeadCell className={clsx(CELL, "sm:w-18")}>
               Projeto
            </TableHeadCell>
            {/* Largura fixa no desktop (a célula trunca): cabe "SIM KC-390" +
                selo SIMULADOR com folga, e o skeleton fica igual à carga. */}
            <TableHeadCell className={clsx(CELL, "sm:w-49")}>
               Modelo
            </TableHeadCell>
            <TableHeadCell className={CELL}>
               {/* O rótulo inteiro é o que estoura 360px: no celular vai a
                   forma curta, e o nome completo segue para o leitor. */}
               <span aria-hidden className="sm:hidden">
                  Orgs
               </span>
               <span className="sr-only sm:not-sr-only">Organizações</span>
            </TableHeadCell>
            <TableHeadCell className={clsx(CELL, "sm:w-25")}>
               <span className="sr-only">Ações</span>
            </TableHeadCell>
         </TableRow>
      </TableHead>
   );
}

const ACAO_CLASS =
   "inline-flex items-center justify-center rounded p-1.5 text-gray-400 transition-colors disabled:cursor-not-allowed disabled:opacity-50";

export function ProjetosTable({
   projetos,
   tenantsById,
   isBusy,
   onTenants,
   onEdit,
   onDelete,
}: ProjetosTableProps) {
   return (
      <div className="overflow-x-auto rounded border border-slate-200 bg-white shadow-sm">
         <Table theme={ADMIN_TABLE_THEME} hoverable>
            <ProjetosTableHead />
            <TableBody className="divide-y">
               {projetos.map((projeto) => {
                  const visiveis = projeto.tenants.slice(0, MAX_CHIPS);
                  const resto = projeto.tenants.length - visiveis.length;
                  const restoMobile = projeto.tenants.length - MAX_CHIPS_MOBILE;
                  const todas = projeto.tenants
                     .map((id) => tenantSigla(id, tenantsById.get(id)))
                     .join(", ");
                  return (
                     <TableRow key={projeto.id_projeto} className="bg-white">
                        <TableCell className={CELL}>
                           <span className="inline-grid size-8 place-items-center rounded-md bg-slate-100 font-mono text-xs font-bold text-slate-700 uppercase">
                              {projeto.id_projeto}
                           </span>
                        </TableCell>
                        <TableCell
                           className={clsx(
                              CELL,
                              // `max-w-0`: quem dá a largura é a classe, não o
                              // texto — o nome trunca. No celular esta é a
                              // coluna elástica (fica com a sobra, para as
                              // ações não irem para trás do scroll lateral);
                              // no desktop vale o `sm:w-56` do cabeçalho.
                              "max-w-0 font-semibold whitespace-nowrap text-slate-800 max-sm:w-full"
                           )}
                        >
                           <div className="flex items-center">
                              <span
                                 className="min-w-0 truncate"
                                 title={projeto.modelo}
                              >
                                 {projeto.modelo}
                              </span>
                              {projeto.is_sim && (
                                 // Dentro da célula do modelo, sem coluna nova. No
                                 // celular a forma curta, como no cabeçalho, e
                                 // fora do truncamento: é o que identifica o
                                 // simulador quando o nome é cortado.
                                 <span className="ml-1.5 inline-flex shrink-0 items-center rounded bg-slate-100 px-1.5 py-0.5 align-middle text-[10px] font-semibold tracking-wide text-slate-700 uppercase ring-1 ring-slate-200 ring-inset">
                                    <span aria-hidden className="sm:hidden">
                                       Sim
                                    </span>
                                    <span className="sr-only sm:not-sr-only">
                                       Simulador
                                    </span>
                                 </span>
                              )}
                           </div>
                        </TableCell>
                        <TableCell className={CELL}>
                           {projeto.tenants.length > 0 ? (
                              // Uma linha só: o excedente vira o botão "+N"
                              // (abre as organizações); a lista completa vai no
                              // `title` e, para o leitor de tela, no `sr-only`
                              // — os chips visuais são `aria-hidden`.
                              <div
                                 className="flex flex-nowrap items-center gap-1 overflow-hidden"
                                 title={todas}
                              >
                                 <span className="sr-only">{todas}</span>
                                 {visiveis.map((id, i) => (
                                    <TenantChip
                                       key={id}
                                       id={id}
                                       tenant={tenantsById.get(id)}
                                       soDesktop={i >= MAX_CHIPS_MOBILE}
                                       decorativo
                                    />
                                 ))}
                                 {restoMobile > 0 && (
                                    <button
                                       type="button"
                                       disabled={isBusy}
                                       onClick={() => onTenants(projeto)}
                                       aria-label={`Ver as ${projeto.tenants.length} organizações de ${projeto.modelo}`}
                                       className={clsx(
                                          MAIS_CLASS,
                                          "inline-flex sm:hidden"
                                       )}
                                    >
                                       +{restoMobile}
                                    </button>
                                 )}
                                 {resto > 0 && (
                                    <button
                                       type="button"
                                       disabled={isBusy}
                                       onClick={() => onTenants(projeto)}
                                       aria-label={`Ver as ${projeto.tenants.length} organizações de ${projeto.modelo}`}
                                       className={clsx(
                                          MAIS_CLASS,
                                          "hidden sm:inline-flex"
                                       )}
                                    >
                                       +{resto}
                                    </button>
                                 )}
                              </div>
                           ) : (
                              <span className="text-xs whitespace-nowrap text-slate-500 italic">
                                 nenhuma
                              </span>
                           )}
                        </TableCell>
                        <TableCell className={CELL}>
                           <div className="flex items-center justify-end gap-1">
                              <Tooltip content="Organizações que operam">
                                 <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => onTenants(projeto)}
                                    className={clsx(
                                       ACAO_CLASS,
                                       "hover:bg-slate-100 hover:text-slate-600"
                                    )}
                                    aria-label={`Organizações que operam o ${projeto.modelo}`}
                                 >
                                    <FaSitemap className="h-3.5 w-3.5" />
                                 </button>
                              </Tooltip>
                              <Tooltip content="Editar projeto">
                                 <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => onEdit(projeto)}
                                    className={clsx(
                                       ACAO_CLASS,
                                       "hover:bg-slate-100 hover:text-slate-600"
                                    )}
                                    aria-label={`Editar projeto ${projeto.modelo}`}
                                 >
                                    <FaPenToSquare className="h-3.5 w-3.5" />
                                 </button>
                              </Tooltip>
                              <Tooltip content="Excluir projeto">
                                 <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => onDelete(projeto)}
                                    className={clsx(
                                       ACAO_CLASS,
                                       "hover:bg-red-50 hover:text-red-600"
                                    )}
                                    aria-label={`Excluir projeto ${projeto.modelo}`}
                                 >
                                    <FaTrashCan className="h-3.5 w-3.5" />
                                 </button>
                              </Tooltip>
                           </div>
                        </TableCell>
                     </TableRow>
                  );
               })}
            </TableBody>
         </Table>
      </div>
   );
}

/** Quantidade de chips por linha do skeleton: padrão fixo, nunca aleatório. */
const CHIPS_SKELETON = [2, 1, 3, 0];

export function ProjetosTableSkeleton({ rows = 4 }: { rows?: number }) {
   return (
      <div
         role="status"
         className="overflow-x-auto rounded border border-slate-200 bg-white shadow-sm"
      >
         <span className="sr-only">Carregando projetos…</span>
         <Table theme={ADMIN_TABLE_THEME} hoverable aria-hidden>
            <ProjetosTableHead />
            <TableBody className="divide-y">
               {Array.from({ length: rows }).map((_, i) => {
                  const chips = CHIPS_SKELETON[i % CHIPS_SKELETON.length];
                  return (
                     <TableRow key={i} className="bg-white">
                        <TableCell className={CELL}>
                           <Skeleton className="size-8 rounded-md" />
                        </TableCell>
                        <TableCell
                           className={clsx(CELL, "max-w-0 max-sm:w-full")}
                        >
                           <Skeleton className="h-4 w-18 sm:w-25" />
                        </TableCell>
                        <TableCell className={CELL}>
                           <div className="flex flex-nowrap items-center gap-1">
                              {chips === 0 ? (
                                 <Skeleton className="h-4 w-14 bg-slate-100" />
                              ) : (
                                 Array.from({ length: chips }).map((_, j) => (
                                    // Espelha a célula real: no celular só o
                                    // primeiro chip aparece.
                                    <Skeleton
                                       key={j}
                                       className={clsx(
                                          "h-5 w-14",
                                          j >= MAX_CHIPS_MOBILE &&
                                             "hidden sm:block"
                                       )}
                                    />
                                 ))
                              )}
                           </div>
                        </TableCell>
                        <TableCell className={CELL}>
                           <div className="flex items-center justify-end gap-1">
                              <Skeleton className="h-8 w-8" />
                              <Skeleton className="h-8 w-8" />
                              <Skeleton className="h-8 w-8" />
                           </div>
                        </TableCell>
                     </TableRow>
                  );
               })}
            </TableBody>
         </Table>
      </div>
   );
}
