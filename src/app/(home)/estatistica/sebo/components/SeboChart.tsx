"use client";
import { useState } from "react";
import { Tooltip } from "@/components/ui/tooltip";
import { getOperSigla } from "@/constants/tripulantes/operacionalidade";
import { cn } from "@/lib/utils";
import { minutesToTime } from "@/../utils/dateHandler";
import type { SeboTripItem } from "services/routes/estatistica/sebo";
import { compararComMedia, eixoHoras, type SeboStats } from "../utils";

export function Estatisticas({
   stats,
   className,
}: {
   stats: SeboStats;
   className?: string;
}) {
   return (
      <dl className={cn("flex items-start gap-8 px-4 py-3", className)}>
         {[
            ["Média", stats.media],
            ["Máximo", stats.max],
            ["Mínimo", stats.min],
         ].map(([rotulo, valor], i) => (
            <div key={rotulo}>
               <dt className="text-xs text-slate-500">{rotulo}</dt>
               <dd
                  className={cn(
                     "font-bold text-slate-900 tabular-nums",
                     i === 0 ? "text-2xl leading-7" : "text-base"
                  )}
               >
                  {valor}
               </dd>
            </div>
         ))}
      </dl>
   );
}

/**
 * Horas por tripulante. O desenho fica fora do leitor de tela e do Tab: a
 * alternativa textual é a própria tabela, ao lado.
 */
export function SeboChart({
   trips,
   activeTripId,
   onSelect,
   isPilot,
   stats,
}: {
   trips: SeboTripItem[];
   activeTripId: number | null;
   onSelect: (tripId: number) => void;
   isPilot: boolean;
   stats: SeboStats;
}) {
   // Faixa de tolerância (%) em torno da média, ajustável.
   const [margem, setMargem] = useState(25);
   const media = stats.mediaRaw;
   const { max, passo } = eixoHoras(
      trips.map((t) => t.voo.h_ano),
      media,
      margem
   );
   const altura = (minutos: number) => `${(minutos / max) * 100}%`;
   const piso = Math.max(media * (1 - margem / 100), 0);
   const teto = media * (1 + margem / 100);
   const marcas = Array.from({ length: max / passo + 1 }, (_, i) => i * passo);
   // Muitas barras: os trigramas se alternam em duas alturas para não encostar.
   const denso = trips.length > 26;
   const ativo = trips.find((t) => t.trip_id === activeTripId);

   return (
      <>
         <Estatisticas stats={stats} className="border-b border-slate-200" />
         <div className="flex items-center gap-3 px-4 pt-3 text-xs text-slate-700">
            <label htmlFor="sebo-tolerancia" className="font-medium">
               Tolerância
            </label>
            <input
               id="sebo-tolerancia"
               type="range"
               min={0}
               max={100}
               step={5}
               value={margem}
               onChange={(e) => setMargem(Number(e.target.value))}
               aria-valuetext={`Mais ou menos ${margem}%`}
               className="accent-primary-600 focus-visible:outline-primary-600 [&::-webkit-slider-thumb]:bg-primary-600 [&::-moz-range-thumb]:bg-primary-600 [&::-moz-range-progress]:bg-primary-600 h-6 min-w-0 flex-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 [&::-moz-range-progress]:h-1.5 [&::-moz-range-progress]:rounded-full [&::-moz-range-thumb]:size-5 [&::-moz-range-thumb]:appearance-none [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-slate-200 [&::-webkit-slider-thumb]:size-5 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-0"
            />
            <span className="w-11 text-right font-semibold tabular-nums">
               ±{margem}%
            </span>
         </div>

         <div aria-hidden className="flex px-2 pt-4 pb-2">
            <div className="relative h-72 w-8 shrink-0 text-xs text-slate-500 tabular-nums">
               {marcas.map((marca) => (
                  <span
                     key={marca}
                     className="absolute right-1 translate-y-1/2"
                     style={{ bottom: altura(marca) }}
                  >
                     {marca / 60}h
                  </span>
               ))}
            </div>
            <div className="relative min-w-0 flex-1">
               <div className="absolute inset-x-0 top-0 h-72">
                  {marcas.map((marca) => (
                     <div
                        key={marca}
                        className="absolute inset-x-0 border-t border-slate-200"
                        style={{ bottom: altura(marca) }}
                     />
                  ))}
                  <div
                     className="absolute inset-x-0 bg-amber-100"
                     style={{
                        bottom: altura(piso),
                        height: altura(teto - piso),
                     }}
                  />
               </div>
               <div className="relative flex">
                  {trips.map((trip, i) => {
                     const selecionado = trip.trip_id === activeTripId;
                     return (
                        <Tooltip
                           key={trip.trip_id}
                           content={
                              <>
                                 <span className="capitalize">
                                    {trip.nome_guerra}
                                 </span>
                                 {` · ${getOperSigla(trip.oper, isPilot)} · ${minutesToTime(trip.voo.h_ano)}`}
                              </>
                           }
                        >
                           <div
                              data-barra={trip.trip_id}
                              onClick={() => onSelect(trip.trip_id)}
                              className="group flex min-w-0 flex-1 cursor-pointer flex-col items-center"
                           >
                              <div className="flex h-72 w-full items-end justify-center px-px">
                                 <div
                                    className={cn(
                                       "w-full max-w-6 rounded-t-sm",
                                       selecionado
                                          ? "bg-primary-600"
                                          : "bg-slate-400 group-hover:bg-slate-500"
                                    )}
                                    style={{ height: altura(trip.voo.h_ano) }}
                                 />
                              </div>
                              <span
                                 className={cn(
                                    denso && i % 2 ? "mt-9" : "mt-1.5",
                                    denso && !(i % 2) && "mb-7.5",
                                    "h-7 rotate-180 text-xs leading-none uppercase [writing-mode:vertical-rl]",
                                    selecionado
                                       ? "text-primary-700 font-bold"
                                       : "text-slate-600"
                                 )}
                              >
                                 {trip.trig}
                              </span>
                           </div>
                        </Tooltip>
                     );
                  })}
               </div>
               <div className="pointer-events-none absolute inset-x-0 top-0 h-72">
                  <div
                     className="border-primary-600 absolute inset-x-0 border-t-2 border-dashed"
                     style={{ bottom: altura(media) }}
                  />
               </div>
            </div>
         </div>

         {ativo && (
            <p className="border-t border-slate-200 px-4 py-2 text-xs text-slate-700">
               <strong className="uppercase">{ativo.trig}</strong>{" "}
               {minutesToTime(ativo.voo.h_ano)},{" "}
               {compararComMedia(ativo.voo.h_ano, media)}
            </p>
         )}
      </>
   );
}
