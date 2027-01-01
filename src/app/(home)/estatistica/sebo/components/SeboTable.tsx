"use client";
import type { KeyboardEvent } from "react";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { Tooltip } from "@/components/ui/tooltip";
import {
   corOper,
   getOperSigla,
} from "@/constants/tripulantes/operacionalidade";
import { cn } from "@/lib/utils";
import { isoDateToString, minutesToTime } from "@/../utils/dateHandler";
import type { SeboTripItem } from "services/routes/estatistica/sebo";
import { colunasDaFuncao, type InfoColumn } from "../constants";
import {
   getDateBadgeClasses,
   getDateTooltip,
   getDsvBadgeClasses,
} from "../utils";

/* Colunas fixas da rolagem lateral: quem é à esquerda, Horas à direita. O fundo
   vem da linha, opaco em todos os estados; no celular, onde a rolagem é a regra,
   a sombra separa do miolo que passa por baixo. */
const FIXA_ESQUERDA =
   "sticky left-0 bg-inherit max-md:shadow-[6px_0_6px_-6px_rgb(0_0_0/0.3)]";
const FIXA_DIREITA =
   "sticky right-0 bg-inherit max-md:shadow-[-6px_0_6px_-6px_rgb(0_0_0/0.3)]";
/* O contorno do foco vai nas células: as fixas, opacas, cobririam o da linha. */
const FOCO =
   "outline-hidden focus-visible:[&>td]:shadow-[inset_0_2px_0_var(--primary-600),inset_0_-2px_0_var(--primary-600)] focus-visible:[&>td:first-child]:shadow-[inset_4px_0_0_var(--primary-600),inset_0_2px_0_var(--primary-600),inset_0_-2px_0_var(--primary-600)] focus-visible:[&>td:last-child]:shadow-[inset_-2px_0_0_var(--primary-600),inset_0_2px_0_var(--primary-600),inset_0_-2px_0_var(--primary-600)]";
const TITULO =
   "border-b border-slate-200 text-center max-md:sticky max-md:top-0 max-md:z-20";

/** Badge com dica: o mesmo texto vai, oculto, para o leitor de tela. */
function ComDica({
   dica,
   className,
   children,
}: {
   dica: string;
   className: string;
   children: React.ReactNode;
}) {
   return (
      <>
         <Tooltip content={dica}>
            <span aria-hidden className={className}>
               {children}
            </span>
         </Tooltip>
         <span className="sr-only">
            {children}. {dica}
         </span>
      </>
   );
}

/** Tripulante inativo que voltou ao ranking pelas horas do ano. */
function Inativo() {
   return (
      <span className="block text-xs font-medium text-slate-600 normal-case lg:ml-1.5 lg:inline-block lg:rounded lg:bg-slate-100 lg:px-1">
         inativo
      </span>
   );
}

export function SeboTable({
   trips,
   activeTripId,
   onSelect,
   infoCols,
   isPilot,
   anoAnterior,
}: {
   trips: SeboTripItem[];
   activeTripId: number | null;
   /** Sem ele (não há gráfico), a linha não é interativa. */
   onSelect?: (tripId: number) => void;
   infoCols: Record<InfoColumn, boolean>;
   isPilot: boolean;
   /** Ano anterior: último voo no lugar do DSV e nenhum cartão. */
   anoAnterior: boolean;
}) {
   const colunas = anoAnterior
      ? []
      : colunasDaFuncao(isPilot).filter((col) => infoCols[col.key]);

   // Roving tabindex: só a linha ativa entra no Tab; as setas movem a seleção.
   const teclado = (e: KeyboardEvent<HTMLTableRowElement>, index: number) => {
      if (e.target !== e.currentTarget) return;
      const passo = { ArrowDown: 1, ArrowUp: -1, Enter: 0, " ": 0 }[e.key];
      if (passo === undefined) return;
      const destino = trips[index + passo];
      if (!destino) return;
      e.preventDefault();
      onSelect(destino.trip_id);
      const linha = e.currentTarget;
      const vizinha =
         passo > 0
            ? linha.nextElementSibling
            : passo < 0
              ? linha.previousElementSibling
              : linha;
      (vizinha as HTMLElement | null)?.focus();
   };

   return (
      // Região rolável: nos dois eixos no celular (com os títulos fixos), só de
      // lado dali para cima. Sem linha focável, ela própria recebe o teclado.
      <div
         role="region"
         aria-label="Tabela do Pau de Sebo"
         tabIndex={onSelect ? undefined : 0}
         className="focus-visible:outline-primary-600 min-h-0 overflow-auto focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
         {/* `border-separate`: com borda colapsada o WebKit não leva a borda
             junto da célula fixa. */}
         <Table
            containerClassName="overflow-visible"
            className="border-separate border-spacing-0 whitespace-nowrap tabular-nums [--cell-px:--spacing(2)]"
         >
            <TableHeader>
               <TableRow>
                  <TableHead
                     className={cn(
                        TITULO,
                        FIXA_ESQUERDA,
                        "z-10 w-11 min-w-11 bg-gray-50 text-left max-lg:hidden"
                     )}
                  >
                     PG
                  </TableHead>
                  <TableHead
                     className={cn(
                        TITULO,
                        FIXA_ESQUERDA,
                        "left-11 z-10 bg-gray-50 text-left max-lg:hidden"
                     )}
                  >
                     Nome de guerra
                  </TableHead>
                  <TableHead
                     className={cn(
                        TITULO,
                        FIXA_ESQUERDA,
                        "z-10 bg-gray-50 text-left max-md:z-30 lg:hidden"
                     )}
                  >
                     TRIG
                  </TableHead>
                  <TableHead className={TITULO}>OP</TableHead>
                  <TableHead className={TITULO}>
                     {anoAnterior ? "ÚLT. VOO" : "DSV"}
                  </TableHead>
                  {colunas.map((col) => (
                     <TableHead key={col.key} className={TITULO}>
                        {col.label}
                     </TableHead>
                  ))}
                  <TableHead
                     className={cn(
                        TITULO,
                        FIXA_DIREITA,
                        "z-10 bg-gray-50 text-right max-md:z-30"
                     )}
                  >
                     Horas
                  </TableHead>
               </TableRow>
            </TableHeader>
            <TableBody className="divide-y-0 text-slate-700 [&_td]:border-b [&_td]:border-slate-200 [&_tr:last-child_td]:border-b-0">
               {trips.map((trip, index) => {
                  const ativa = !!onSelect && trip.trip_id === activeTripId;
                  const selo = !trip.active && !anoAnterior && <Inativo />;
                  return (
                     <TableRow
                        key={trip.trip_id}
                        data-trip={trip.trip_id}
                        {...(onSelect && {
                           onClick: () => onSelect(trip.trip_id),
                           onKeyDown: (e) => teclado(e, index),
                           tabIndex: ativa ? 0 : -1,
                        })}
                        aria-current={ativa || undefined}
                        className={cn(
                           "hover:bg-gray-50",
                           onSelect && ["cursor-pointer", FOCO],
                           ativa &&
                              "bg-primary-50 hover:bg-primary-100 [&>td:first-child]:shadow-[inset_4px_0_0_var(--primary-500)]"
                        )}
                     >
                        <TableCell
                           className={cn(
                              FIXA_ESQUERDA,
                              "z-10 font-semibold uppercase max-lg:hidden"
                           )}
                        >
                           {trip.p_g}
                        </TableCell>
                        <TableCell
                           className={cn(
                              FIXA_ESQUERDA,
                              "left-11 z-10 font-semibold text-slate-900 capitalize max-lg:hidden"
                           )}
                        >
                           {trip.nome_guerra}
                           {selo}
                        </TableCell>
                        <TableCell
                           className={cn(
                              FIXA_ESQUERDA,
                              "z-10 font-bold text-slate-900 uppercase lg:hidden"
                           )}
                        >
                           {trip.trig}
                           {selo}
                        </TableCell>
                        <TableCell className="text-center">
                           <span
                              className={cn(
                                 "inline-block rounded px-2 py-0.5 font-bold",
                                 corOper(trip.oper)
                              )}
                           >
                              {getOperSigla(trip.oper, isPilot)}
                           </span>
                        </TableCell>
                        <TableCell className="text-center">
                           {anoAnterior ? (
                              trip.voo.data_ult_voo ? (
                                 isoDateToString(trip.voo.data_ult_voo)
                              ) : (
                                 "—"
                              )
                           ) : (
                              <ComDica
                                 dica={
                                    trip.voo.data_ult_voo
                                       ? `Último voo em ${isoDateToString(trip.voo.data_ult_voo)}`
                                       : "Sem dados de voo"
                                 }
                                 className={getDsvBadgeClasses(
                                    trip.voo.dsv,
                                    !trip.active || !trip.elegivel_desadaptacao
                                 )}
                              >
                                 {trip.voo.dsv ?? "—"}
                              </ComDica>
                           )}
                        </TableCell>
                        {colunas.map((col) => {
                           const iso = trip.cartoes[col.key];
                           const data = iso ? isoDateToString(iso) : "NIL";
                           const classe = getDateBadgeClasses(
                              iso,
                              !trip.active
                           );
                           return (
                              <TableCell key={col.key} className="text-center">
                                 {/* Inativo: sem "vence em N dias", que só faz
                                     sentido sob acompanhamento. */}
                                 {trip.active ? (
                                    <ComDica
                                       dica={getDateTooltip(
                                          iso,
                                          col.tooltipLabel
                                       )}
                                       className={classe}
                                    >
                                       {data}
                                    </ComDica>
                                 ) : (
                                    <span className={classe}>{data}</span>
                                 )}
                              </TableCell>
                           );
                        })}
                        <TableCell
                           className={cn(
                              FIXA_DIREITA,
                              "z-10 text-right font-bold text-slate-900"
                           )}
                        >
                           {minutesToTime(trip.voo.h_ano)}
                        </TableCell>
                     </TableRow>
                  );
               })}
            </TableBody>
         </Table>
      </div>
   );
}
