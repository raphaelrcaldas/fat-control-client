import { MilitarRow, Situacao } from "@/components/lista/MilitarRow";
import { TableCell } from "@/components/ui/table";
import { FuncBadge } from "@/components/lista/FuncBadge";
import type { Trip } from "../types/trip.types";

type TripRowProps = {
   trip: Trip;
   checked: boolean;
   onToggle: (trip: Trip) => void;
};

export function TripRow({ trip, checked, onToggle }: TripRowProps) {
   const user = trip.user;

   return (
      <MilitarRow
         militar={user}
         href={trip.id != null ? `/ops/trip/${trip.id}` : null}
         checked={checked}
         onToggle={() => onToggle(trip)}
      >
         <TableCell className="font-medium whitespace-nowrap text-slate-600 uppercase">
            {user.posto.short}
         </TableCell>

         <TableCell className="hidden whitespace-nowrap text-slate-600 uppercase @[960px]:table-cell">
            {user.quadro}
         </TableCell>

         <TableCell className="hidden whitespace-nowrap text-slate-600 uppercase @[960px]:table-cell">
            {user.esp}
         </TableCell>

         <TableCell className="font-medium text-slate-800 capitalize">
            {/* Truncar com `title` em vez de deixar quebrar: nome longo em duas
                linhas desalinhava a altura de uma linha em cada cinco. */}
            <span
               className="block max-w-32 truncate @[1080px]:max-w-40"
               title={user.nome_guerra.toUpperCase()}
            >
               {user.nome_guerra}
            </span>
         </TableCell>

         <TableCell className="text-slate-600 capitalize">
            <span
               className="block max-w-56 truncate @[1080px]:max-w-72"
               title={user.nome_completo ?? undefined}
            >
               {user.nome_completo}
            </span>
         </TableCell>

         {/* Identificador operacional: peso e mono dao o destaque que a cor de
             marca dava, sem pintar cinquenta acentos primary na coluna. */}
         <TableCell className="text-center font-mono font-semibold tracking-wider text-slate-900 uppercase">
            {trip.trig}
         </TableCell>

         <TableCell className="text-center">
            <FuncBadge func={trip.func} oper={trip.oper} />
         </TableCell>

         <TableCell className="hidden text-center lg:table-cell">
            <Situacao ativo={trip.active} />
         </TableCell>
      </MilitarRow>
   );
}
