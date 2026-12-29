import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { RECUO_CELULAS } from "./tableComiss";
import { CabecalhoFiscal } from "./tableGestaoFiscal";

const Bar = ({ className = "" }: { className?: string }) => (
   <div className={`animate-pulse rounded bg-slate-200 ${className}`} />
);

const FaintBar = ({ className = "" }: { className?: string }) => (
   <div className={`animate-pulse rounded bg-slate-100 ${className}`} />
);

interface GestaoFiscalSkeletonProps {
   rows?: number;
}

/**
 * Skeleton fiel ao corpo da `GestaoFiscalPage` (abaixo da faixa do exercício):
 * 3 indicadores, título da lista e a MESMA troca de layout no `md`.
 */
export function GestaoFiscalSkeleton({ rows = 8 }: GestaoFiscalSkeletonProps) {
   return (
      <div role="status">
         <span className="sr-only">Carregando gestão fiscal…</span>
         <div
            aria-hidden
            className="grid grid-cols-1 divide-y divide-slate-200 border-b border-slate-200 md:grid-cols-3 md:divide-x md:divide-y-0"
         >
            {Array.from({ length: 3 }).map((_, i) => (
               <div
                  key={i}
                  className="flex min-w-0 flex-wrap content-start items-center gap-x-2 p-3 md:px-4 md:py-3.5"
               >
                  <FaintBar className="h-3.5 w-4 md:order-2 md:h-4" />
                  <div className="md:order-1 md:flex-1">
                     <FaintBar className="h-4 w-32" />
                  </div>
                  <div className="ml-auto md:order-3 md:mt-2 md:mb-2.5 md:ml-0 md:basis-full">
                     <Bar className="h-6 w-32 md:h-7 md:w-40" />
                  </div>
                  <div className="order-4 mt-1.5 basis-full md:mt-0">
                     <div className="mb-1 flex justify-between">
                        <FaintBar className="h-4 w-28" />
                        <FaintBar className="h-4 w-12" />
                     </div>
                     <Bar className="h-2.5 w-full rounded-full" />
                     {/* Legenda: 3 colunas ou, em cartão estreito, uma linha por item */}
                     <div className="@container mt-2 md:mt-2.5">
                        <div className="grid gap-x-2 gap-y-1 @[290px]:grid-cols-3 @[290px]:gap-y-2">
                           {Array.from({ length: 3 }).map((_, j) => (
                              <div
                                 key={j}
                                 className="flex items-center justify-between gap-0.5 @[290px]:flex-col"
                              >
                                 <FaintBar className="h-4 w-16" />
                                 <FaintBar className="h-4 w-20" />
                              </div>
                           ))}
                        </div>
                     </div>
                  </div>
               </div>
            ))}
         </div>

         <div aria-hidden className="border-b border-slate-200 px-3 py-2.25">
            <FaintBar className="h-5 w-64" />
         </div>

         {/* Mobile: espelha o `GestaoFiscalRowCard` */}
         <ul aria-hidden className="divide-y divide-slate-100 md:hidden">
            {Array.from({ length: rows }).map((_, i) => (
               <li
                  key={i}
                  className="border-l-4 border-l-slate-200 px-2 py-2.5"
               >
                  <div className="flex h-5 items-center gap-2">
                     <Bar className="h-4 flex-1" />
                     <Bar className="h-4 w-11 shrink-0" />
                     <Bar className="h-4 w-4 shrink-0" />
                  </div>
                  <div className="mt-1.5 flex h-4.25 items-center gap-2">
                     <FaintBar className="h-4 w-20 shrink-0" />
                     <Bar className="h-4 w-24 shrink-0" />
                     <Bar className="ml-auto h-1.5 w-16 shrink-0" />
                     <FaintBar className="h-4 w-8 shrink-0" />
                  </div>
                  <div className="mt-1.5 flex h-4.25 items-center gap-2.5">
                     <FaintBar className="h-4 w-36" />
                     <FaintBar className="h-4 w-36" />
                  </div>
               </li>
            ))}
         </ul>

         {/* `inert`: o cabeçalho tem botões, que não podem receber foco. */}
         <div aria-hidden inert className="hidden md:block">
            <Table
               className={RECUO_CELULAS}
               containerClassName="overflow-x-visible"
            >
               <CabecalhoFiscal />
               <TableBody className="divide-gray-200">
                  {Array.from({ length: rows }).map((_, i) => (
                     <TableRow key={i} className="even:bg-gray-50">
                        {/* Militar — coluna elástica, com a espinha */}
                        <TableCell className="border-l-4 border-l-slate-200">
                           <Bar className="h-4.25 w-33 lg:w-40" />
                        </TableCell>
                        <TableCell className="w-px">
                           <Bar className="mx-auto h-4 w-14.5" />
                        </TableCell>
                        <TableCell className="w-px">
                           <Bar className="mx-auto h-4 w-14.5" />
                        </TableCell>
                        <TableCell className="w-px">
                           <Bar className="mx-auto h-4 w-17.5" />
                        </TableCell>
                        <TableCell className="w-px">
                           <Bar className="mx-auto h-4 w-17.5" />
                        </TableCell>
                        <TableCell className="w-px">
                           <Bar className="mx-auto h-4 w-17.5" />
                        </TableCell>
                        <TableCell className="w-px">
                           <Bar className="mx-auto h-4 w-11" />
                        </TableCell>
                        <TableCell className="w-px">
                           <div className="flex items-center justify-center gap-2">
                              <Bar className="hidden h-1.5 w-20 xl:block" />
                              <Bar className="h-3 w-9 shrink-0" />
                           </div>
                        </TableCell>
                     </TableRow>
                  ))}
               </TableBody>
            </Table>
         </div>
      </div>
   );
}
