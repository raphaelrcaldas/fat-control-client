"use client";

import { HiOutlineTrash } from "react-icons/hi";
import { PermBased } from "@/app/(home)/hooks/usePermBased";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatDateTime } from "@/../utils/dateHandler";
import type { PropostaListItem } from "services/routes/cegep/propostas";

interface PropostasListProps {
   propostas: PropostaListItem[];
   onOpen: (id: number) => void;
   onDelete: (proposta: PropostaListItem) => void;
}

const FOCO =
   "focus-visible:ring-primary-500 rounded text-left focus:outline-none focus-visible:ring-2";

/**
 * Lista de propostas. Componente puro: só exibe e emite; quem carrega, cria e
 * exclui é a `PropostasTab`.
 *
 * Duas formas: lista no celular e tabela de `md:` para cima. Nas duas, o alvo
 * focável é o BOTÃO do nome: linha com `role="button"` embrulhando o botão de
 * excluir reprova `nested-interactive` no axe. O clique na linha fica só como
 * conforto de mouse.
 */
export function PropostasList({
   propostas,
   onOpen,
   onDelete,
}: PropostasListProps) {
   const nome = (p: PropostaListItem, className: string) => (
      <button
         type="button"
         aria-label={`Abrir proposta ${p.nome}`}
         title={p.nome}
         onClick={(e) => {
            e.stopPropagation();
            onOpen(p.id);
         }}
         className={cn(FOCO, "block max-w-full truncate", className)}
      >
         {p.nome}
      </button>
   );

   const excluir = (p: PropostaListItem, tamanho: string) => (
      <PermBased resource="cegep.comiss.propostas" requiredPerm="delete">
         <button
            type="button"
            title="Excluir proposta"
            aria-label={`Excluir proposta ${p.nome}`}
            onClick={(e) => {
               e.stopPropagation();
               onDelete(p);
            }}
            className={cn(
               "inline-flex shrink-0 items-center justify-center rounded align-middle text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-red-500",
               tamanho
            )}
         >
            <HiOutlineTrash aria-hidden className="size-4" />
         </button>
      </PermBased>
   );

   return (
      <>
         <ul className="divide-y divide-slate-100 border-b border-slate-100 md:hidden">
            {propostas.map((p) => (
               <li
                  key={p.id}
                  className="flex items-center gap-2 py-2 pr-1.5 pl-3"
                  onClick={() => onOpen(p.id)}
               >
                  <div className="min-w-0 flex-1">
                     {nome(p, "text-sm font-medium text-slate-900")}
                     <p className="truncate text-xs text-slate-500 tabular-nums">
                        {p.cenarios_count}{" "}
                        {p.cenarios_count === 1 ? "cenário" : "cenários"} ·{" "}
                        {formatDateTime(p.updated_at, true) ?? "—"}
                     </p>
                  </div>
                  {excluir(p, "size-9")}
               </li>
            ))}
         </ul>

         <div className="hidden md:block">
            <Table className="border-b border-gray-200">
               <TableHeader>
                  <TableRow className="border-b border-gray-200">
                     <TableHead>Proposta</TableHead>
                     <TableHead className="w-px text-center">
                        Exercício
                     </TableHead>
                     <TableHead className="w-px text-center">
                        Cenários
                     </TableHead>
                     <TableHead className="w-px text-center">
                        Atualizado em
                     </TableHead>
                     <TableHead className="w-px">
                        <span className="sr-only">Ações</span>
                     </TableHead>
                  </TableRow>
               </TableHeader>
               <TableBody className="divide-gray-200">
                  {propostas.map((p) => (
                     <TableRow
                        key={p.id}
                        className="cursor-pointer hover:bg-gray-50"
                        onClick={() => onOpen(p.id)}
                     >
                        <TableCell className="w-full max-w-0 py-1.5 font-medium text-gray-900">
                           {nome(p, "")}
                        </TableCell>
                        <TableCell className="py-1.5 text-center text-slate-700 tabular-nums">
                           {p.ano_ref}
                        </TableCell>
                        <TableCell className="py-1.5 text-center text-slate-700 tabular-nums">
                           {p.cenarios_count}
                        </TableCell>
                        <TableCell className="py-1.5 text-center whitespace-nowrap text-slate-500 tabular-nums">
                           {formatDateTime(p.updated_at) ?? "—"}
                        </TableCell>
                        <TableCell className="py-1.5 text-center">
                           {excluir(p, "size-7")}
                        </TableCell>
                     </TableRow>
                  ))}
               </TableBody>
            </Table>
         </div>
      </>
   );
}
