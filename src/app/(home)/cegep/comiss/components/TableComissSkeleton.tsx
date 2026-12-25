import clsx from "clsx";
import {
   Table,
   TableHead,
   TableHeadCell,
   TableBody,
   TableRow,
   TableCell,
} from "flowbite-react";
import { COMISS_TABLE_THEME } from "../comissTableTheme";
import { FOLGA_SETA, FOLGA_SETA_ESQUERDA, TituloCurto } from "./tableComiss";

const Bar = ({ className = "" }: { className?: string }) => (
   <div className={`animate-pulse rounded bg-slate-200 ${className}`} />
);

const COLUMNS = [
   { titulo: "Militar" },
   { titulo: "Abertura", classe: FOLGA_SETA },
   { titulo: "Fechamento", classe: FOLGA_SETA },
   { titulo: "Tipo" },
   { titulo: "Progresso" },
   {
      titulo: <TituloCurto curto="Mód." inteiro="Módulo" />,
      classe: FOLGA_SETA,
   },
   {
      titulo: <TituloCurto curto="Prev." inteiro="Previsto" />,
      classe: FOLGA_SETA,
   },
   {
      titulo: <TituloCurto curto="Comp." inteiro="Computado" />,
      classe: FOLGA_SETA,
   },
   {
      titulo: <TituloCurto curto="Rest." inteiro="Restante" />,
      classe: FOLGA_SETA_ESQUERDA,
   },
];

interface TableComissSkeletonProps {
   rows?: number;
}

/**
 * Skeleton fiel à `TableComiss`: mesma moldura, mesmo cabeçalho (9 colunas),
 * mesmo tema de padding e a MESMA troca de layout no `md` — lista no mobile,
 * tabela no desktop. Espelhar só a tabela faria o celular carregar com uma
 * grade que nunca chega.
 */
export function TableComissSkeleton({ rows = 18 }: TableComissSkeletonProps) {
   return (
      <div
         role="status"
         className="overflow-hidden rounded bg-white shadow ring-1 ring-slate-200"
      >
         <span className="sr-only">Carregando comissionamentos…</span>
         {/* Mobile: espelha o `ComissCard` */}
         <ul aria-hidden className="divide-y divide-slate-100 md:hidden">
            {Array.from({ length: rows }).map((_, i) => (
               <li
                  key={i}
                  className="border-l-4 border-l-slate-200 px-2 py-2.5"
               >
                  <div className="flex items-center gap-2">
                     <Bar className="h-4 flex-1" />
                     <Bar className="h-5.5 w-7 shrink-0" />
                     <Bar className="h-5.5 w-10 shrink-0" />
                     <Bar className="h-4 w-4 shrink-0" />
                  </div>
                  <div className="mt-1.5 flex items-center gap-2">
                     <Bar className="h-4 w-28 shrink-0" />
                     <Bar className="h-1.5 flex-1" />
                     <Bar className="h-4 w-8 shrink-0" />
                  </div>
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-1.5 gap-y-1">
                     <Bar className="h-4 w-16" />
                     <Bar className="h-4 w-20" />
                     <Bar className="h-4 w-16" />
                  </div>
               </li>
            ))}
         </ul>

         <div aria-hidden className="hidden overflow-x-auto md:block">
            <Table striped className="text-xs" theme={COMISS_TABLE_THEME}>
               <TableHead>
                  <TableRow>
                     {COLUMNS.map(({ titulo, classe }, i) => (
                        <TableHeadCell
                           key={i}
                           className={
                              i === 0
                                 ? "bg-slate-50"
                                 : clsx(
                                      "bg-slate-50 text-center whitespace-nowrap",
                                      classe
                                   )
                           }
                        >
                           {titulo}
                        </TableHeadCell>
                     ))}
                  </TableRow>
               </TableHead>
               <TableBody className="divide-y divide-gray-200">
                  {Array.from({ length: rows }).map((_, i) => (
                     <TableRow key={i} className="bg-white">
                        {/* Militar — única coluna elástica, com a espinha */}
                        <TableCell className="border-l-4 border-l-slate-200">
                           <Bar className="h-4 w-33 lg:w-40" />
                        </TableCell>
                        {/* Abertura */}
                        <TableCell className="w-px">
                           <Bar className="mx-auto h-4 w-12" />
                        </TableCell>
                        {/* Fechamento */}
                        <TableCell className="w-px">
                           <Bar className="mx-auto h-4 w-12" />
                        </TableCell>
                        {/* Tipo */}
                        <TableCell className="w-px">
                           <Bar className="mx-auto h-5.75 w-7" />
                        </TableCell>
                        {/* Progresso — barra e percentual lado a lado */}
                        <TableCell className="w-px">
                           <div className="flex items-center justify-center gap-2">
                              <Bar className="h-1.5 w-15 xl:w-24" />
                              <Bar className="h-3 w-9 shrink-0" />
                           </div>
                        </TableCell>
                        {/* Módulo */}
                        <TableCell className="w-px">
                           <Bar className="mx-auto h-5 w-7 xl:w-12" />
                        </TableCell>
                        {/* Previsto */}
                        <TableCell className="w-px">
                           <Bar className="mx-auto h-4 w-6" />
                        </TableCell>
                        {/* Computado */}
                        <TableCell className="w-px">
                           <Bar className="mx-auto h-4 w-6" />
                        </TableCell>
                        {/* Restante */}
                        <TableCell className="w-px">
                           <Bar className="mx-auto h-4 w-6" />
                        </TableCell>
                     </TableRow>
                  ))}
               </TableBody>
            </Table>
         </div>
      </div>
   );
}
