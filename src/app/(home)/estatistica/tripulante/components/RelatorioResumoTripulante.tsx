import { PostoInsignia } from "@/components/posto/PostoInsignia";
import { cn } from "@/lib/utils";
import { minutesToTime } from "utils/dateHandler";
import type {
   RelatorioAnual,
   ResumoAnual,
} from "services/routes/estatistica/relatorioAnual";
import { DataRelatorio } from "./DataRelatorio";

export function RelatorioResumoTripulante({
   tripulante: trip,
   aeronaves,
   simuladores,
   periodo = "ano",
}: {
   tripulante: RelatorioAnual["tripulante"];
   aeronaves: Pick<ResumoAnual, "total">;
   simuladores: Pick<ResumoAnual, "total">;
   periodo?: "ano" | "mês";
}) {
   const anual = periodo === "ano";
   return (
      <div className="flex flex-col gap-2.5 rounded border border-slate-200 bg-white px-3.5 py-2.5 shadow-sm sm:flex-row sm:items-center sm:gap-3 md:px-4">
         <PostoInsignia
            posto={trip.p_g}
            decorativo
            className="w-11 max-sm:hidden"
         />
         <section
            className="min-w-0 flex-1"
            aria-label="Identificação do tripulante"
         >
            <div className="flex items-baseline gap-2.5">
               <p
                  className="min-w-0 truncate text-sm font-semibold text-slate-900"
                  title={`${trip.p_g} ${trip.nome_guerra}`.toUpperCase()}
               >
                  <span className="uppercase">{trip.p_g}</span>{" "}
                  <span className="capitalize">{trip.nome_guerra}</span>
               </p>
               <span className="shrink-0 text-xs font-semibold text-slate-600 uppercase">
                  {trip.trig}
               </span>
            </div>
            {trip.nome_completo && (
               <p
                  className="truncate text-xs text-slate-600 capitalize"
                  title={trip.nome_completo}
               >
                  {trip.nome_completo}
               </p>
            )}
         </section>
         <section
            aria-label={`Resumo do ${periodo}`}
            className="border-t border-slate-200 pt-2.5 sm:shrink-0 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5"
         >
            <dl
               className={cn(
                  "grid gap-2.5 sm:gap-7",
                  anual ? "grid-cols-3" : "grid-cols-2"
               )}
            >
               {[
                  {
                     titulo: "Aeronaves",
                     valor: minutesToTime(aeronaves.total.tvoo),
                  },
                  {
                     titulo: "Simuladores",
                     valor: minutesToTime(simuladores.total.tvoo),
                  },
                  ...(anual
                     ? [
                          {
                             titulo: "Último voo (ANV)",
                             valor: (
                                <DataRelatorio
                                   data={aeronaves.total.ultimo_voo}
                                />
                             ),
                             dica: "Último voo em aeronave; simulador não conta",
                          },
                       ]
                     : []),
               ].map(({ titulo, valor, dica }) => (
                  <div key={titulo}>
                     <dt className="text-xs text-slate-600" title={dica}>
                        {titulo}
                     </dt>
                     <dd className="text-lg font-semibold text-slate-900 tabular-nums">
                        {valor}
                     </dd>
                  </div>
               ))}
            </dl>
         </section>
      </div>
   );
}
