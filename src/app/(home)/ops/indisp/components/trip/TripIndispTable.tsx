"use client";

import clsx from "clsx";
import { HiChevronRight } from "react-icons/hi";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { getIndispOption } from "@/constants/ops/indisponibilidades";
import type { CrewIndisp, IndispType } from "services/routes/indisps";
import { isoDateToString } from "utils/dateHandler";
import { useIndispModalActions } from "../../context/indispModalContext";

// O `thead` fixo não leva a borda consigo: o traço é da célula.
const CABECALHO =
   "sticky top-0 z-10 font-bold shadow-[inset_0_-1px_0_var(--color-slate-200)]";

/** Sem `indisps` é o skeleton, com as mesmas colunas. */
export function TripIndispTable({
   indisps,
   trip,
}: {
   indisps?: IndispType[];
   trip: CrewIndisp;
}) {
   const { openForm } = useIndispModalActions();

   return (
      <div
         role={indisps ? undefined : "status"}
         className="flex min-h-0 flex-col overflow-hidden rounded border border-slate-200"
      >
         {!indisps && <span className="sr-only">Carregando registros…</span>}
         <Table
            aria-hidden={!indisps || undefined}
            containerClassName="min-h-0 overflow-auto"
            className="text-center uppercase [--cell-px:--spacing(2)]"
         >
            <TableHeader>
               <TableRow>
                  <TableHead className={CABECALHO}>Motivo</TableHead>
                  <TableHead
                     className={clsx(CABECALHO, "hidden md:table-cell")}
                  >
                     Obs
                  </TableHead>
                  <TableHead className={CABECALHO}>Início</TableHead>
                  <TableHead className={CABECALHO}>Fim</TableHead>
                  <TableHead className={CABECALHO}>
                     <span className="sr-only">Ações</span>
                  </TableHead>
               </TableRow>
            </TableHeader>
            <TableBody className={clsx(!indisps && "animate-pulse")}>
               {!indisps &&
                  Array.from({ length: 4 }, (_, i) => (
                     <TableRow key={i}>
                        <TableCell className="w-px">
                           <div className="mx-auto h-6 w-10 rounded bg-slate-200" />
                        </TableCell>
                        <TableCell className="hidden w-1/2 md:table-cell">
                           <div className="mx-auto h-4 w-32 rounded bg-slate-100" />
                        </TableCell>
                        <TableCell>
                           <div className="mx-auto h-4 w-14 rounded bg-slate-100" />
                        </TableCell>
                        <TableCell>
                           <div className="mx-auto h-4 w-14 rounded bg-slate-100" />
                        </TableCell>
                        <TableCell className="w-px">
                           <div className="size-6 rounded bg-slate-100" />
                        </TableCell>
                     </TableRow>
                  ))}
               {indisps?.map((indisp) => {
                  const opcao = getIndispOption(indisp.mtv);
                  const inicio = isoDateToString(indisp.date_start);
                  const fim = isoDateToString(indisp.date_end);
                  return (
                     <TableRow
                        key={indisp.id}
                        className="hover:bg-muted relative font-medium text-slate-900"
                     >
                        <TableCell className="w-px font-semibold">
                           <span
                              className={clsx(
                                 "inline-block rounded px-2 py-0.5",
                                 opcao?.bar
                              )}
                           >
                              {opcao?.value ?? indisp.mtv}
                           </span>
                        </TableCell>
                        <TableCell className="hidden w-1/2 max-w-0 md:table-cell">
                           <span className="block truncate">
                              {indisp.obs || "—"}
                           </span>
                        </TableCell>
                        <TableCell className="whitespace-nowrap tabular-nums">
                           {inicio}
                        </TableCell>
                        <TableCell className="whitespace-nowrap tabular-nums">
                           {fim}
                        </TableCell>
                        <TableCell className="w-px">
                           {/* Sem gate aqui de propósito: quem decide entre
                               editar e apenas consultar é o formulário, que
                               conhece dono e permissão POR AÇÃO. Este botão
                               pedia `create` para uma edição — ação errada —
                               e, escondido, tirava também o histórico de quem
                               tem direito de ler o registro sem poder
                               alterá-lo. */}
                           <button
                              type="button"
                              aria-label={`Abrir ${opcao?.label ?? indisp.mtv}, ${inicio} a ${fim}`}
                              // A dica é daqui: a área do botão cobre a linha.
                              title={[opcao?.label, indisp.obs]
                                 .filter(Boolean)
                                 .join(": ")}
                              onClick={() => openForm({ trip, indisp })}
                              className="focus-visible:after:ring-primary flex size-6 items-center justify-center text-slate-400 outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-inset"
                           >
                              <HiChevronRight aria-hidden className="size-4" />
                           </button>
                        </TableCell>
                     </TableRow>
                  );
               })}
            </TableBody>
         </Table>
      </div>
   );
}
