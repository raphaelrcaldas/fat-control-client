"use client";

import { ADMIN_TABLE_THEME } from "../../tableTheme";
import {
   Table,
   TableHead,
   TableHeadCell,
   TableBody,
   TableRow,
   TableCell,
   Button,
   Badge,
   Tooltip,
} from "flowbite-react";
import { FaPenToSquare, FaTrashCan, FaListOl } from "react-icons/fa6";
import clsx from "clsx";
import { getFuncColors } from "@/constants/tripulantes/funcoes";
import { Skeleton } from "@/components/ui/Skeleton";
import type { Funcao } from "services/routes/funcs";

interface FuncoesTableProps {
   funcoes: Funcao[];
   isBusy: boolean;
   onEdit: (funcao: Funcao) => void;
   onPosicoes: (funcao: Funcao) => void;
   onDelete: (funcao: Funcao) => void;
}

/** Cabeçalho compartilhado pela tabela e pelo skeleton — as larguras precisam
 *  ser as mesmas nos dois para não haver salto quando os dados chegam. */
function FuncoesTableHead() {
   return (
      <TableHead>
         <TableRow>
            <TableHeadCell className="w-18">Código</TableHeadCell>
            <TableHeadCell className="w-42">Nome</TableHeadCell>
            <TableHeadCell className="w-25">Curto</TableHeadCell>
            <TableHeadCell className="w-18">Ordem</TableHeadCell>
            <TableHeadCell>Posições a bordo</TableHeadCell>
            <TableHeadCell className="w-28">Situação</TableHeadCell>
            <TableHeadCell className="w-35">
               <span className="sr-only">Ações</span>
            </TableHeadCell>
         </TableRow>
      </TableHead>
   );
}

export function FuncoesTable({
   funcoes,
   isBusy,
   onEdit,
   onPosicoes,
   onDelete,
}: FuncoesTableProps) {
   return (
      <div className="overflow-x-auto rounded border border-slate-200 bg-white shadow-sm">
         <Table theme={ADMIN_TABLE_THEME} hoverable>
            <FuncoesTableHead />
            <TableBody className="divide-y">
               {funcoes.map((funcao) => {
                  const colors = getFuncColors(funcao.cor);
                  return (
                     <TableRow key={funcao.cod} className="bg-white">
                        <TableCell>
                           <span
                              className={clsx(
                                 "inline-grid size-8 place-items-center rounded-md font-mono text-xs font-bold uppercase",
                                 colors.badge
                              )}
                           >
                              {funcao.cod}
                           </span>
                        </TableCell>
                        <TableCell className="font-semibold text-slate-800">
                           {funcao.nome}
                        </TableCell>
                        <TableCell className="text-slate-600">
                           {funcao.nome_curto}
                        </TableCell>
                        <TableCell className="text-slate-600 tabular-nums">
                           {funcao.ordem}
                        </TableCell>
                        <TableCell>
                           {funcao.posicoes.length > 0 ? (
                              <div className="flex flex-wrap gap-1">
                                 {funcao.posicoes.map((p) => (
                                    <Tooltip key={p.id} content={p.nome}>
                                       <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-600 uppercase">
                                          {p.cod}
                                       </span>
                                    </Tooltip>
                                 ))}
                              </div>
                           ) : (
                              <span className="text-xs text-slate-500 italic">
                                 {funcao.esporadica
                                    ? "esporádica — sem controle"
                                    : "nenhuma"}
                              </span>
                           )}
                        </TableCell>
                        <TableCell>
                           <Badge color={funcao.active ? "success" : "gray"}>
                              {funcao.active ? "Ativa" : "Inativa"}
                           </Badge>
                        </TableCell>
                        <TableCell>
                           <div className="flex items-center justify-end gap-1.5">
                              <Button
                                 size="xs"
                                 color="light"
                                 disabled={isBusy}
                                 onClick={() => onPosicoes(funcao)}
                                 title="Posições a bordo"
                              >
                                 <FaListOl className="size-3.5" />
                              </Button>
                              <Button
                                 size="xs"
                                 color="light"
                                 disabled={isBusy}
                                 onClick={() => onEdit(funcao)}
                                 title="Editar função"
                              >
                                 <FaPenToSquare className="size-3.5" />
                              </Button>
                              <Button
                                 size="xs"
                                 color="red"
                                 disabled={isBusy}
                                 onClick={() => onDelete(funcao)}
                                 title="Remover função"
                              >
                                 <FaTrashCan className="size-3.5" />
                              </Button>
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

export function FuncoesTableSkeleton({ rows = 8 }: { rows?: number }) {
   return (
      <div
         role="status"
         className="overflow-x-auto rounded border border-slate-200 bg-white shadow-sm"
      >
         <span className="sr-only">Carregando funções…</span>
         <Table theme={ADMIN_TABLE_THEME} hoverable aria-hidden>
            <FuncoesTableHead />
            <TableBody className="divide-y">
               {Array.from({ length: rows }).map((_, i) => (
                  <TableRow key={i} className="bg-white">
                     <TableCell>
                        <Skeleton className="size-8" />
                     </TableCell>
                     <TableCell>
                        <Skeleton className="h-4 w-28" />
                     </TableCell>
                     <TableCell>
                        <Skeleton className="h-4 w-14" />
                     </TableCell>
                     <TableCell>
                        <Skeleton className="h-4 w-6" />
                     </TableCell>
                     <TableCell>
                        <div className="flex flex-wrap gap-1">
                           <Skeleton className="h-5 w-9" />
                           <Skeleton className="h-5 w-9" />
                           <Skeleton className="h-5 w-9" />
                        </div>
                     </TableCell>
                     <TableCell>
                        <Skeleton className="h-5 w-14" />
                     </TableCell>
                     <TableCell>
                        <div className="flex items-center justify-end gap-1.5">
                           <Skeleton className="h-7 w-9" />
                           <Skeleton className="h-7 w-9" />
                           <Skeleton className="h-7 w-9" />
                        </div>
                     </TableCell>
                  </TableRow>
               ))}
            </TableBody>
         </Table>
      </div>
   );
}
