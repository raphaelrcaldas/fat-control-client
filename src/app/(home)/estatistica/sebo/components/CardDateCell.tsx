"use client";
import { Tooltip, TableCell } from "flowbite-react";
import { isoDateToString } from "@/../utils/dateHandler";
import { getDateBadgeClasses, getDateTooltip } from "../utils";

interface CardDateCellProps {
   iso: string | null;
   label: string;
   /** Tripulante inativo: a validade não é mais acompanhada. */
   neutro?: boolean;
}

/**
 * Célula de validade de cartão: badge colorido por proximidade do vencimento +
 * tooltip. Inativo (`neutro`): mesma caixa, sem cor e sem tooltip — o
 * acompanhamento acabou.
 */
export function CardDateCell({
   iso,
   label,
   neutro = false,
}: CardDateCellProps) {
   const badge = (
      <span className={getDateBadgeClasses(iso, neutro)}>
         {iso ? isoDateToString(iso) : "NIL"}
      </span>
   );
   return (
      <TableCell className="px-0.5 text-center">
         {/* Inativo: sem "vence em N dias", que só faz sentido sob acompanhamento. */}
         {neutro ? (
            badge
         ) : (
            <Tooltip
               content={getDateTooltip(iso, label)}
               theme={{ target: "mx-auto w-fit" }}
            >
               {badge}
            </Tooltip>
         )}
      </TableCell>
   );
}
