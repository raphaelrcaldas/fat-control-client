import clsx from "clsx";
import { BlockReasonsList } from "./BlockReasonsList";
import { DesadaptadoBadge } from "./DesadaptadoBadge";
import { minutesToTime } from "@/../utils/dateHandler";
import type { TripStatus } from "../types";

interface TripCardProps {
   status: TripStatus;
   index: number;
}

export function TripCard({ status, index }: TripCardProps) {
   const { trip, isAvailable, isDesadaptado, dsvDias, reasons } = status;

   return (
      <article
         className={clsx(
            // O fundo é CONDICIONAL, não aditivo: `bg-white` na base convivia
            // com o `bg-slate-50` do ramo (clsx concatena, não faz merge de
            // Tailwind), e a cascata dava o branco aos dois estados — medido
            // no navegador, os cards bloqueados renderizavam brancos.
            "relative flex flex-col rounded border p-2.5 transition-shadow",
            isAvailable
               ? "border-slate-400 bg-white shadow-sm pointer-fine:hover:shadow-md"
               : // Sem `opacity-80`: opacidade no card inteiro derrubava junto
                 // o contraste do texto e dos motivos do bloqueio, que é
                 // justamente o que precisa ser lido aqui. A espinha rosa à
                 // esquerda repete a gramática da coluna e não deixa a
                 // distinção depender de 1px de borda.
                 "border-l-2 border-slate-300 border-l-rose-300 bg-slate-50"
         )}
      >
         <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-baseline gap-2">
               <span
                  // `slate-400` media 2,63:1. O índice é decorativo para o
                  // leitor de tela (`aria-hidden`), mas 1.4.3 vale para todo
                  // texto visível.
                  className="font-mono text-[10px] text-slate-500 tabular-nums"
                  aria-hidden="true"
               >
                  {String(index).padStart(2, "0")}
               </span>
               <div className="min-w-0">
                  <p className="truncate text-xs leading-tight font-extrabold tracking-wide text-slate-900 uppercase">
                     {trip.trig ?? "—"}
                  </p>
               </div>
            </div>
            <div className="flex shrink-0 items-center gap-1">
               <span
                  className={clsx(
                     "inline-flex w-9 items-center justify-center rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider uppercase tabular-nums",
                     isAvailable
                        ? "border-slate-200 bg-slate-50 text-slate-700"
                        : "border-slate-200 bg-white text-slate-500"
                  )}
                  title={`Total de ${trip.quads_count} quads neste tipo`}
               >
                  {trip.quads_count}
                  {/* O `title` só existe para o mouse. Sem isto, o leitor de
                      tela anuncia dois números soltos ("3", "02:15") sem dizer
                      o que cada um é. */}
                  <span className="sr-only">
                     {trip.quads_count === 1
                        ? " quadrinho neste tipo"
                        : " quadrinhos neste tipo"}
                  </span>
               </span>
               <span
                  className={clsx(
                     "inline-flex w-12 items-center justify-center rounded-md border px-1.5 py-0.5 font-mono text-[10px] font-bold tracking-wider tabular-nums",
                     isAvailable
                        ? "border-sky-200 bg-sky-50 text-sky-700"
                        : "border-slate-200 bg-white text-slate-500"
                  )}
                  title={`${minutesToTime(trip.tvoo_year)} de voo no ano`}
               >
                  {minutesToTime(trip.tvoo_year)}
                  <span className="sr-only"> de voo no ano</span>
               </span>
            </div>
         </div>

         {isAvailable && isDesadaptado && (
            <div className="mt-2">
               <DesadaptadoBadge dsvDias={dsvDias} />
            </div>
         )}

         {!isAvailable && <BlockReasonsList reasons={reasons} />}
      </article>
   );
}
