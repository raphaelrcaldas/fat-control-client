import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";

const Bar = ({ className = "" }: { className?: string }) => (
   <div className={`animate-pulse rounded bg-slate-200 ${className}`} />
);

const COLUMNS = ["Proposta", "Exercício", "Cenários", "Atualizado em"] as const;

/** Espelha a `PropostasList` nas duas formas: lista no celular, tabela de `md:`
 *  para cima. */
export function PropostasListSkeleton({ rows = 4 }: { rows?: number }) {
   return (
      <div role="status">
         <span className="sr-only">Carregando propostas…</span>

         <ul
            aria-hidden
            className="divide-y divide-slate-100 border-b border-slate-100 md:hidden"
         >
            {Array.from({ length: rows }).map((_, i) => (
               <li key={i} className="flex items-center gap-2 py-2 pr-1.5 pl-3">
                  <div className="min-w-0 flex-1">
                     <div className="flex h-5 items-center">
                        <Bar className="h-4 w-40" />
                     </div>
                     <div className="flex h-4 items-center">
                        <Bar className="h-3 w-44" />
                     </div>
                  </div>
                  <div className="grid size-9 place-items-center">
                     <Bar className="size-4" />
                  </div>
               </li>
            ))}
         </ul>

         <div aria-hidden className="hidden md:block">
            <Table className="border-b border-gray-200">
               <TableHeader>
                  <TableRow className="border-b border-gray-200">
                     {COLUMNS.map((label, i) => (
                        <TableHead
                           key={label}
                           className={i ? "w-px text-center" : undefined}
                        >
                           {label}
                        </TableHead>
                     ))}
                     <TableHead className="w-px" />
                  </TableRow>
               </TableHeader>
               <TableBody className="divide-gray-200">
                  {Array.from({ length: rows }).map((_, i) => (
                     <TableRow key={i}>
                        <TableCell className="w-full py-1.5">
                           <Bar className="h-4 w-48" />
                        </TableCell>
                        <TableCell className="py-1.5">
                           <Bar className="mx-auto h-4 w-9" />
                        </TableCell>
                        <TableCell className="py-1.5">
                           <Bar className="mx-auto h-4 w-4" />
                        </TableCell>
                        <TableCell className="py-1.5">
                           <Bar className="mx-auto h-4 w-24" />
                        </TableCell>
                        <TableCell className="py-1.5">
                           <div className="grid size-7 place-items-center">
                              <Bar className="size-4" />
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
