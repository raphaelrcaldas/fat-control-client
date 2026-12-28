import { memo } from "react";
import { MESES_ABREV, minutesToTime } from "@/../utils/dateHandler";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { partesDaLinha, type EsfAerImportRow } from "../../utils";

// `memo`: sem ele cada tecla no campo redesenhava até 500 linhas.
export const ImportPreviewTable = memo(function ImportPreviewTable({
   rows,
}: {
   rows: EsfAerImportRow[];
}) {
   return (
      <Table
         containerClassName="max-h-84 overflow-auto rounded border border-slate-200"
         className="text-right whitespace-nowrap text-slate-700 tabular-nums [--cell-px:--spacing(1.25)]"
      >
         <TableHeader className="sticky top-0 [&_th]:shadow-[inset_0_-1px_0_var(--color-slate-300)]">
            <TableRow>
               <TableHead scope="col" className="pl-2.5 text-left">
                  Esforço
               </TableHead>
               {["Alocadas", ...MESES_ABREV].map((coluna) => (
                  <TableHead key={coluna} scope="col" className="last:pr-2.5">
                     {coluna}
                  </TableHead>
               ))}
            </TableRow>
         </TableHeader>
         <TableBody>
            {rows.map((row) => {
               const { prefixo, destaque } = partesDaLinha(row);
               return (
                  <TableRow key={row.linha}>
                     <th scope="row" className="py-2 pl-2.5 text-left">
                        <span className="font-normal">{prefixo}</span>{" "}
                        <span className="font-medium text-slate-900">
                           {destaque}
                        </span>
                     </th>
                     <TableCell className="font-semibold text-slate-900">
                        {minutesToTime(row.horasAlocadas)}
                     </TableCell>
                     {row.meses.map((min, i) => (
                        <TableCell key={i} className="last:pr-2.5">
                           {min ? (
                              minutesToTime(min)
                           ) : (
                              <>
                                 <span aria-hidden className="text-slate-400">
                                    –
                                 </span>
                                 <span className="sr-only">00:00</span>
                              </>
                           )}
                        </TableCell>
                     ))}
                  </TableRow>
               );
            })}
         </TableBody>
      </Table>
   );
});
