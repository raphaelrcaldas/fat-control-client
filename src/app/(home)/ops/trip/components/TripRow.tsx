import { Checkbox, TableRow, TableCell } from "flowbite-react";
import Link from "next/link";
import clsx from "clsx";
import { HiChevronRight } from "react-icons/hi";
import { TripFuncBadge } from "./TripFuncBadge";
import type { Trip } from "../types/trip.types";

type TripRowProps = {
   trip: Trip;
   checked: boolean;
   onToggle: (trip: Trip) => void;
};

export function TripRow({ trip, checked, onToggle }: TripRowProps) {
   const user = trip.user;
   const href = trip.id != null ? `/ops/trip/${trip.id}` : null;

   return (
      <TableRow
         // O `hover:bg-gray-50` do `hoverable` apagaria o tom da selecao sob o
         // mouse; marcada, a linha escurece no proprio tom.
         className={clsx(
            "group",
            checked && "bg-primary-50/60 hover:bg-primary-50"
         )}
      >
         {/* A `<label>` ocupa a celula inteira, para a sobra em volta do
             quadrinho tambem marcar em vez de ser area morta. */}
         <TableCell className="w-10 p-0 2xl:p-0">
            <label className="flex cursor-pointer items-center py-2 pl-3 2xl:pl-5">
               <Checkbox
                  color="primary"
                  checked={checked}
                  onChange={() => onToggle(trip)}
                  aria-label={`Selecionar ${user.posto.short} ${user.nome_guerra}`}
               />
            </label>
         </TableCell>
         <TableCell className="font-medium whitespace-nowrap text-slate-600 uppercase">
            {user.posto.short}
         </TableCell>

         <TableCell className="hidden whitespace-nowrap text-slate-500 uppercase @[960px]:table-cell">
            {user.quadro}
         </TableCell>

         <TableCell className="hidden whitespace-nowrap text-slate-500 uppercase @[960px]:table-cell">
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
            <TripFuncBadge func={trip.func} oper={trip.oper} />
         </TableCell>

         <TableCell className="hidden text-center lg:table-cell">
            <span className="inline-flex items-center gap-1.5">
               <span
                  aria-hidden
                  className={clsx(
                     "size-1.5 rounded-full",
                     trip.active ? "bg-emerald-500" : "bg-slate-400"
                  )}
               />
               <span
                  className={clsx(
                     trip.active ? "text-slate-600" : "text-slate-500"
                  )}
               >
                  {trip.active ? "Ativo" : "Inativo"}
               </span>
            </span>
         </TableCell>

         <TableCell className="text-right">
            {href && (
               <Link
                  href={href}
                  aria-label={`Detalhes de ${user.nome_guerra}`}
                  title={`Detalhes de ${user.nome_guerra.toUpperCase()}`}
                  className="hover:border-primary-300 hover:text-primary-700 focus-visible:outline-primary-600 inline-flex items-center justify-center rounded border border-slate-200 p-1 text-[length:--spacing(2.8)] text-slate-500 uppercase transition-colors outline-none focus-visible:outline-[2px] focus-visible:outline-offset-[2px] focus-visible:[outline-style:solid]"
               >
                  <HiChevronRight className="h-4 w-4" />
               </Link>
            )}
         </TableCell>
      </TableRow>
   );
}
