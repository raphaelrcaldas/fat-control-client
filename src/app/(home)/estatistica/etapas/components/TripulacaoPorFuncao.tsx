import { useFuncoes } from "@/hooks/queries";
import { cn } from "@/lib/utils";
import type { TripEtapaItem } from "services/routes/estatistica/etapas";
import { ordenarTripulantes } from "./etapaVisual";

/** Um bloco por função, na cor dela e na ordem da unidade. */
export function TripulacaoPorFuncao({
   tripulantes,
}: {
   tripulantes: TripEtapaItem[];
}) {
   const { codigos, colors, label } = useFuncoes();
   const funcoes = new Map<string, TripEtapaItem[]>();
   for (const t of ordenarTripulantes(tripulantes, codigos)) {
      const grupo = funcoes.get(t.func);
      if (grupo) grupo.push(t);
      else funcoes.set(t.func, [t]);
   }

   if (funcoes.size === 0)
      return <p className="text-slate-600">Sem tripulação lançada</p>;

   return (
      <div className="grid items-start gap-2 sm:grid-cols-2 lg:grid-cols-1">
         {[...funcoes].map(([func, militares]) => {
            const cor = colors(func);
            return (
               <section
                  key={func}
                  className={cn(
                     "overflow-hidden rounded border",
                     cor.border,
                     cor.bg
                  )}
               >
                  <div aria-hidden className={cn("h-1", cor.bar)} />
                  <h4
                     className={cn(
                        "flex items-center justify-between gap-2 px-2.5 py-1.5 font-bold",
                        cor.text
                     )}
                  >
                     <span className="truncate" title={label(func)}>
                        {label(func)}
                     </span>
                     <span>{militares.length}</span>
                  </h4>
                  <ul className="space-y-1 px-1.5 pb-1.5">
                     {militares.map((t, i) => (
                        <li
                           // Dado antigo repete o militar: só o id deixaria o
                           // da etapa anterior na tela.
                           key={`${t.trip_id}-${i}`}
                           className="flex items-center gap-2 rounded bg-white px-2 py-1.5"
                        >
                           <span
                              className={cn(
                                 "font-mono text-xs leading-4 font-semibold uppercase",
                                 cor.text
                              )}
                           >
                              {t.trig}
                           </span>
                           <span
                              title={`${t.p_g} ${t.nome_guerra}`.toUpperCase()}
                              className="min-w-0 truncate font-semibold text-slate-900"
                           >
                              <span className="uppercase">{t.p_g}</span>{" "}
                              <span className="capitalize">
                                 {t.nome_guerra}
                              </span>
                           </span>
                           <span
                              className={cn(
                                 "ml-auto shrink-0 font-semibold uppercase",
                                 cor.text
                              )}
                           >
                              {t.func_bordo || t.func}
                           </span>
                        </li>
                     ))}
                  </ul>
               </section>
            );
         })}
      </div>
   );
}
