import { FaUserMinus } from "react-icons/fa6";

import { Militar } from "@/components/lista/MilitarRow";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/Skeleton";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import type { TripulanteMatriculado } from "services/routes/instrucao/paops";
import { formatDateFull } from "utils/dateHandler";

/**
 * Matriculados de um subprograma. No celular cada linha vira duas: trigrama,
 * posto e nome de guerra e, embaixo, desde quando. Sem `tripulantes`, é o
 * esqueleto.
 */
export function MatriculadosTable({
   tripulantes,
   isBusy,
   onRemover,
}: {
   tripulantes?: TripulanteMatriculado[];
   isBusy: boolean;
   /** Ausente para quem não pode desmatricular. */
   onRemover?: (tripulante: TripulanteMatriculado) => void;
}) {
   const tabela = (
      <Table className="[--cell-px:--spacing(3)]">
         <TableHeader className="max-md:sr-only">
            <TableRow>
               <TableHead className="w-px">#</TableHead>
               <TableHead className="w-px">Trigrama</TableHead>
               <TableHead className="w-px">Posto</TableHead>
               <TableHead>Nome</TableHead>
               <TableHead className="w-px">Inclusão</TableHead>
               <TableHead className="w-px">
                  <span className="sr-only">Ações</span>
               </TableHead>
            </TableRow>
         </TableHeader>
         <TableBody>
            {tripulantes
               ? tripulantes.map((trip, i) => (
                    <TableRow key={trip.id}>
                       <TableCell className="tabular-nums max-md:hidden">
                          {i + 1}
                       </TableCell>
                       <TableCell className="w-px font-mono font-bold text-slate-900 uppercase">
                          {trip.trig}
                       </TableCell>
                       <TableCell className="text-slate-700 uppercase max-md:hidden">
                          {trip.p_g}
                       </TableCell>
                       <TableCell className="w-full max-w-0">
                          <span className="flex min-w-0 items-baseline gap-2">
                             {/* A partir de `md` o posto tem coluna própria. */}
                             <span className="truncate font-semibold text-slate-800 md:[&>span:first-child]:hidden">
                                <Militar user={trip} />
                             </span>
                             {trip.nome_completo && (
                                <span
                                   className="min-w-0 flex-1 truncate text-slate-500 capitalize max-md:hidden"
                                   title={trip.nome_completo}
                                >
                                   {trip.nome_completo}
                                </span>
                             )}
                          </span>
                          <span className="block text-slate-500 tabular-nums md:hidden">
                             Desde {formatDateFull(trip.data_inclusao)}
                          </span>
                       </TableCell>
                       <TableCell className="text-slate-700 tabular-nums max-md:hidden">
                          {formatDateFull(trip.data_inclusao)}
                       </TableCell>
                       <TableCell>
                          {onRemover && (
                             <Button
                                variant="outline"
                                size="sm"
                                className="text-red-700"
                                disabled={isBusy}
                                onClick={() => onRemover(trip)}
                                title="Desmatricular"
                                aria-label={`Desmatricular ${trip.p_g.toUpperCase()} ${trip.nome_guerra}`}
                             >
                                <FaUserMinus aria-hidden />
                             </Button>
                          )}
                       </TableCell>
                    </TableRow>
                 ))
               : Array.from({ length: 5 }, (_, i) => (
                    <TableRow key={i}>
                       <TableCell className="max-md:hidden">
                          <Skeleton className="h-3 w-3" />
                       </TableCell>
                       <TableCell>
                          <Skeleton className="h-3 w-8" />
                       </TableCell>
                       <TableCell className="max-md:hidden">
                          <Skeleton className="h-3 w-6" />
                       </TableCell>
                       <TableCell className="w-full">
                          <Skeleton className="h-3 w-40" />
                          <Skeleton className="mt-1 h-3 w-24 md:hidden" />
                       </TableCell>
                       <TableCell className="max-md:hidden">
                          <Skeleton className="h-3 w-16" />
                       </TableCell>
                       <TableCell>
                          <Skeleton className="h-8 w-9" />
                       </TableCell>
                    </TableRow>
                 ))}
         </TableBody>
      </Table>
   );

   return (
      <div className="overflow-clip rounded border border-slate-200 bg-white shadow-sm">
         {tripulantes ? (
            tabela
         ) : (
            <div role="status">
               <span className="sr-only">Carregando matriculados…</span>
               <div inert>{tabela}</div>
            </div>
         )}
      </div>
   );
}
