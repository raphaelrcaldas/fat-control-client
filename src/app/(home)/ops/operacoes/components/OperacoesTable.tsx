import Link from "next/link";
import { HiChevronRight } from "react-icons/hi";

import { LinhaLista } from "@/components/lista/MilitarRow";
import { Badge } from "@/components/ui/badge";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import type {
   OperStatus,
   OperacaoListItem,
} from "services/routes/ops/operacoes";
import { formatNaiveDate, minutesToTime } from "utils/dateHandler";
import { contar } from "utils/plural";
import { STATUS_BADGE, STATUS_LABEL, TIPO_LABEL } from "./operacaoUi";

export const COLUNAS = [
   "Operação",
   "Tipo",
   "Local",
   "Situação",
   "Início",
   "Fim",
   "Dias",
   "Horas",
   "Etapas",
   "Anv",
];
const NUMERICAS = ["Dias", "Horas", "Etapas", "Anv"];

const local = (op: OperacaoListItem) =>
   op.cidade ? `${op.cidade.nome} - ${op.cidade.uf}` : "";

const Situacao = ({ status }: { status: OperStatus }) => (
   <Badge className={STATUS_BADGE[status]}>{STATUS_LABEL[status]}</Badge>
);

/** Lista no celular, tabela a partir de `md`. A ordem é a da API. */
export function OperacoesTable({ items }: { items: OperacaoListItem[] }) {
   return (
      <>
         <ul className="divide-y divide-slate-100 md:hidden">
            {items.map((op) => (
               <li key={op.id}>
                  <Link
                     href={`/ops/operacoes/${op.id}`}
                     className="focus-visible:ring-primary flex items-center gap-2 px-3.5 py-2 text-xs text-slate-600 outline-hidden focus-visible:ring-2 focus-visible:ring-inset active:bg-slate-50"
                  >
                     <span className="min-w-0 flex-1 space-y-0.5">
                        <span className="flex items-center gap-2">
                           <span
                              className="min-w-0 flex-1 truncate font-bold text-slate-900 uppercase"
                              title={op.nome}
                           >
                              {op.nome}
                           </span>
                           <Situacao status={op.status} />
                        </span>
                        <span
                           className="block truncate"
                           title={local(op) || undefined}
                        >
                           {[TIPO_LABEL[op.tipo], local(op)]
                              .filter(Boolean)
                              .join(" · ")}
                        </span>
                        <span className="flex flex-wrap justify-between gap-x-2 tabular-nums">
                           <span>
                              {formatNaiveDate(op.data_inicio)} –{" "}
                              {formatNaiveDate(op.data_fim)} ·{" "}
                              {contar(op.dias, ["dia", "dias"])}
                           </span>
                           {op.etapas > 0 ? (
                              <span className="ml-auto">
                                 <b className="text-slate-900">
                                    {minutesToTime(op.horas)}
                                 </b>{" "}
                                 · {contar(op.etapas, ["etapa", "etapas"])}
                              </span>
                           ) : (
                              <span className="ml-auto">sem voo lançado</span>
                           )}
                        </span>
                     </span>
                     <HiChevronRight
                        aria-hidden
                        className="size-4 shrink-0 text-slate-400"
                     />
                  </Link>
               </li>
            ))}
         </ul>
         <Table
            containerClassName="max-md:hidden"
            className="text-slate-700 [--cell-px:--spacing(2)] xl:[--cell-px:--spacing(3.5)]"
         >
            <TableHeader>
               <TableRow>
                  {COLUNAS.map((coluna) => (
                     <TableHead
                        key={coluna}
                        className={
                           coluna === "Local"
                              ? "max-lg:hidden"
                              : NUMERICAS.includes(coluna)
                                ? "text-right"
                                : undefined
                        }
                     >
                        {coluna}
                     </TableHead>
                  ))}
                  <TableHead>
                     <span className="sr-only">Detalhes</span>
                  </TableHead>
               </TableRow>
            </TableHeader>
            <TableBody>
               {items.map((op) => (
                  <LinhaLista
                     key={op.id}
                     nome={op.nome}
                     href={`/ops/operacoes/${op.id}`}
                  >
                     <TableCell className="w-1/3 max-w-0">
                        <span
                           className="block truncate font-bold text-slate-900 uppercase"
                           title={op.nome}
                        >
                           {op.nome}
                        </span>
                     </TableCell>
                     <TableCell>{TIPO_LABEL[op.tipo]}</TableCell>
                     <TableCell className="w-1/4 max-w-0 max-lg:hidden">
                        <span
                           className="block truncate"
                           title={local(op) || undefined}
                        >
                           {local(op) || "—"}
                        </span>
                     </TableCell>
                     <TableCell className="whitespace-nowrap">
                        <Situacao status={op.status} />
                     </TableCell>
                     <TableCell className="tabular-nums">
                        {formatNaiveDate(op.data_inicio)}
                     </TableCell>
                     <TableCell className="tabular-nums">
                        {formatNaiveDate(op.data_fim)}
                     </TableCell>
                     <TableCell className="text-right tabular-nums">
                        {op.dias}
                     </TableCell>
                     {/* Sem etapa, travessão: "nada lançado" não é "voou 00:00". */}
                     <TableCell className="text-right font-bold text-slate-900 tabular-nums">
                        {op.etapas > 0 ? minutesToTime(op.horas) : "—"}
                     </TableCell>
                     <TableCell className="text-right tabular-nums">
                        {op.etapas > 0 ? op.etapas : "—"}
                     </TableCell>
                     <TableCell className="text-right tabular-nums">
                        {op.etapas > 0 ? op.anv : "—"}
                     </TableCell>
                  </LinhaLista>
               ))}
            </TableBody>
         </Table>
      </>
   );
}
