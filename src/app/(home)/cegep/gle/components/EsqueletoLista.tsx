import { Skeleton } from "@/components/ui/Skeleton";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";

/** Lista da GLE carregando: linhas no celular, tabela a partir de `md`. */
export function EsqueletoLista({
   nome,
   colunas,
}: {
   /** Do que é a lista, com artigo: "as missões". */
   nome: string;
   colunas: string[];
}) {
   return (
      <div
         role="status"
         className="overflow-clip rounded border border-slate-200 bg-white shadow-sm"
      >
         <span className="sr-only">Carregando {nome}…</span>
         <div aria-hidden>
            <ul className="divide-y divide-slate-100 md:hidden">
               {Array.from({ length: 5 }, (_, i) => (
                  <li key={i} className="space-y-1.5 px-3.5 py-2.5">
                     <Skeleton className="h-3.5 w-40" />
                     <Skeleton className="h-3.5 w-56" />
                  </li>
               ))}
            </ul>
            <Table
               containerClassName="max-md:hidden"
               className="[--cell-px:--spacing(3.5)]"
            >
               <TableHeader>
                  <TableRow>
                     {colunas.map((coluna) => (
                        <TableHead key={coluna}>{coluna}</TableHead>
                     ))}
                  </TableRow>
               </TableHeader>
               <TableBody>
                  {Array.from({ length: 6 }, (_, i) => (
                     <TableRow key={i}>
                        {colunas.map((coluna) => (
                           <TableCell key={coluna}>
                              <Skeleton className="h-3 w-20" />
                           </TableCell>
                        ))}
                     </TableRow>
                  ))}
               </TableBody>
            </Table>
         </div>
      </div>
   );
}
