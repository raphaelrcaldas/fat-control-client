import { Table, TableBody, TableCell, TableRow } from "@/components/ui/table";
import { CabecalhoComiss, RECUO_CELULAS } from "./tableComiss";

const Bar = ({ className = "" }: { className?: string }) => (
   <div className={`animate-pulse rounded bg-slate-200 ${className}`} />
);

interface TableComissSkeletonProps {
   rows?: number;
}

/**
 * Skeleton fiel à `TableComiss`: mesmo cabeçalho (9 colunas), mesmo recuo
 * e a MESMA troca de layout no `md` — lista no mobile,
 * tabela no desktop. Espelhar só a tabela faria o celular carregar com uma
 * grade que nunca chega.
 */
export function TableComissSkeleton({ rows = 18 }: TableComissSkeletonProps) {
   return (
      <div role="status">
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

         {/* `inert`: o cabeçalho tem botões, que não podem receber foco. */}
         <div aria-hidden inert className="hidden md:block">
            <Table
               className={RECUO_CELULAS}
               containerClassName="overflow-x-visible"
            >
               <CabecalhoComiss />
               <TableBody className="divide-gray-200">
                  {Array.from({ length: rows }).map((_, i) => (
                     <TableRow key={i} className="even:bg-gray-50">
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
