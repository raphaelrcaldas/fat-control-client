import { MESES_ABREV, minutesToTime } from "@/../utils/dateHandler";
import { cn } from "@/lib/utils";
import { SecaoCard } from "../../components/SecaoCard";

// Os dois eixos têm 3 divisões: a mesma grade vale para ambos. Em px.
const DIVISOES = 3;
const TOPO = 8;
const BASE = 168;
const MARCAS = Array.from({ length: DIVISOES + 1 }, (_, i) => i);
const x = (mes: number) => `${((mes + 0.5) / 12) * 100}%`;
const y = (fracao: number) => BASE - fracao * (BASE - TOPO);

/** Menor passo "redondo", em minutos, que alcança `minimo`. */
function passoRedondo(minimo: number) {
   if (minimo <= 0) return 60;
   const curto = [5, 10, 15, 30, 60].find((p) => p >= minimo);
   if (curto) return curto;
   const base = 10 ** Math.floor(Math.log10(minimo / 60));
   return [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]
      .map((f) => Math.round(f * base * 60))
      .find((p) => p >= minimo);
}

function Eixo({
   nome,
   passo,
   className,
}: {
   nome: string;
   passo: number;
   className: string;
}) {
   return (
      <div data-eixo={nome} className={cn("relative shrink-0", className)}>
         {MARCAS.map((i) => (
            <span
               key={i}
               className="absolute inset-x-2.5 -translate-y-1/2 leading-4"
               style={{ top: y(i / DIVISOES) }}
            >
               {minutesToTime(i * passo)}
            </span>
         ))}
      </div>
   );
}

/** Voado no mês (eixo da direita) e acumulado x planejado (esquerda). */
export function EsfAerChart({
   totalAlocado,
   totalMeses,
}: {
   totalAlocado: number;
   totalMeses: number[];
}) {
   const ultimoVoado = totalMeses.reduce((u, v, i) => (v > 0 ? i : u), -1);
   let soma = 0;
   const acumulado = totalMeses.map((v, i) => {
      soma += v;
      return i <= ultimoVoado ? soma : null;
   });
   const planejado = totalMeses.map((_, i) =>
      Math.round((totalAlocado * (i + 1)) / 12)
   );
   const passo = passoRedondo(Math.max(totalAlocado, soma) / DIVISOES);
   // Escala ≈ 3x o maior mês: as barras ficam no terço de baixo.
   const passoMes = passoRedondo(Math.max(...totalMeses) * 0.95);
   const altura = (v: number) => y(v / (passo * DIVISOES));

   const linha = (valores: number[], className: string) =>
      valores
         .slice(1)
         .map(
            (v, i) =>
               v !== null && (
                  <line
                     key={i}
                     x1={x(i)}
                     y1={altura(valores[i])}
                     x2={x(i + 1)}
                     y2={altura(v)}
                     className={className}
                  />
               )
         );

   return (
      <div className="mx-auto w-full max-w-205 max-lg:hidden">
         <SecaoCard
            titulo="Evolução no ano"
            controle={
               <ul className="flex gap-4 text-xs text-slate-700">
                  {[
                     ["Planejado", "border-t-2 border-dashed border-slate-500"],
                     ["Acumulado", "border-t-2 border-slate-900"],
                     ["Voado no mês", "h-2.5 w-2.5 rounded-xs bg-red-400"],
                  ].map(([nome, marca]) => (
                     <li key={nome} className="flex items-center gap-1.5">
                        <span aria-hidden className={cn("w-5", marca)} />
                        {nome}
                     </li>
                  ))}
               </ul>
            }
         >
            <div aria-hidden className="text-xs tabular-nums">
               <div className="flex justify-between px-2.5 pt-1.5 font-semibold">
                  <span className="text-slate-900">Acumulado</span>
                  <span className="text-red-700">No mês</span>
               </div>
               <div className="flex h-44">
                  <Eixo
                     nome="acumulado"
                     passo={passo}
                     className="w-21.5 text-right text-slate-900"
                  />
                  <svg className="h-full min-w-0 flex-1 overflow-visible">
                     {MARCAS.map((i) => (
                        <line
                           key={i}
                           x1="0"
                           x2="100%"
                           y1={y(i / DIVISOES)}
                           y2={y(i / DIVISOES)}
                           className={
                              i ? "stroke-slate-200" : "stroke-slate-400"
                           }
                        />
                     ))}
                     {totalMeses.map(
                        (v, i) =>
                           v > 0 && (
                              <rect
                                 key={i}
                                 x={`${((i + 0.06) / 12) * 100}%`}
                                 width={`${88 / 12}%`}
                                 y={y(v / (passoMes * DIVISOES))}
                                 height={BASE - y(v / (passoMes * DIVISOES))}
                                 className="fill-red-400"
                              />
                           )
                     )}
                     {linha(
                        planejado,
                        "stroke-slate-500 stroke-2 [stroke-dasharray:6_5]"
                     )}
                     {linha(acumulado, "stroke-slate-900 stroke-[2.5]")}
                     {acumulado.map(
                        (v, i) =>
                           v !== null && (
                              <circle
                                 key={i}
                                 cx={x(i)}
                                 cy={altura(v)}
                                 r="3"
                                 className="fill-slate-900"
                              />
                           )
                     )}
                  </svg>
                  <Eixo
                     nome="mes"
                     passo={passoMes}
                     className="w-15.5 text-red-700"
                  />
               </div>
            </div>

            {/* As margens repetem a largura dos eixos: mês sob mês. */}
            <div className="pr-15.5 text-xs tabular-nums">
               <table className="w-full table-fixed text-center whitespace-nowrap text-slate-900">
                  <caption className="sr-only">
                     Horas voadas no mês, acumuladas e planejadas
                  </caption>
                  <colgroup>
                     <col className="w-21.5" />
                  </colgroup>
                  <thead>
                     <tr className="h-6 text-slate-600 uppercase">
                        <th scope="col">
                           <span className="sr-only">Série</span>
                        </th>
                        {MESES_ABREV.map((mes) => (
                           <th key={mes} scope="col" className="font-semibold">
                              {mes}
                           </th>
                        ))}
                     </tr>
                  </thead>
                  <tbody>
                     {(
                        [
                           ["No mês", totalMeses, "text-red-700", ""],
                           ["Acumulado", acumulado, "", "font-semibold"],
                           ["Planejado", planejado, "", "text-slate-500"],
                        ] as const
                     ).map(([nome, valores, corNome, cor]) => (
                        <tr
                           key={nome}
                           className="h-6 border-t border-slate-100"
                        >
                           <th
                              scope="row"
                              className={cn(
                                 "pl-3.5 text-left font-normal",
                                 corNome || "text-slate-600"
                              )}
                           >
                              {nome}
                           </th>
                           {valores.map((v, i) => (
                              <td key={i} className={cor}>
                                 {v ? (
                                    minutesToTime(v)
                                 ) : (
                                    <>
                                       <span
                                          aria-hidden
                                          className="text-slate-400"
                                       >
                                          –
                                       </span>
                                       <span className="sr-only">
                                          {v === null ? "sem voo" : "00:00"}
                                       </span>
                                    </>
                                 )}
                              </td>
                           ))}
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
         </SecaoCard>
      </div>
   );
}
