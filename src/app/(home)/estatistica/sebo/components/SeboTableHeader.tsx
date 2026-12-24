import { TableHead, TableRow, TableHeadCell } from "flowbite-react";
import type { InfoColumnConfig } from "../types";

export function SeboTableHeader({
   visibleCols,
   anoAnterior,
}: {
   visibleCols: InfoColumnConfig[];
   anoAnterior: boolean;
}) {
   return (
      <TableHead>
         <TableRow>
            <TableHeadCell className="hidden px-3 text-center lg:table-cell">
               PG
            </TableHeadCell>
            <TableHeadCell className="hidden min-w-32 px-3 text-center lg:table-cell">
               NOME DE GUERRA
            </TableHeadCell>
            <TableHeadCell className="sticky left-0 z-20 bg-white px-3 text-center lg:hidden">
               TRIG
            </TableHeadCell>
            <TableHeadCell className="px-3 text-center">OP</TableHeadCell>
            <TableHeadCell className="px-3 text-center text-nowrap">
               {anoAnterior ? "ÚLT. VOO" : "DSV"}
            </TableHeadCell>
            {visibleCols.map((col) => (
               <TableHeadCell key={col.key} className="px-3 text-center">
                  {col.label}
               </TableHeadCell>
            ))}
            <TableHeadCell className="px-3 text-center">ANO</TableHeadCell>
         </TableRow>
      </TableHead>
   );
}
