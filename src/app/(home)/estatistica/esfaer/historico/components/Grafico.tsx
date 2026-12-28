import {
   useRef,
   useState,
   type KeyboardEvent,
   type PointerEvent,
   type Ref,
} from "react";
import {
   formatDateFull,
   MESES_ABREV,
   minutesToTime,
} from "@/../utils/dateHandler";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { formatSignedMinutes } from "../../utils";
import {
   COR_TOTAL,
   corDoGrupo,
   marcasDoEixo,
   posicaoNoEixo,
   type Serie,
} from "../utils";

// Altura do desenho em px; a largura é esticada (`non-scaling-stroke`).
const TOPO = 8;
const BASE = 200;
const ALTURA = BASE + 6;

function Chave({
   nome,
   cor,
   ligada,
   tracejada,
   onClick,
   ref,
}: {
   ref?: Ref<HTMLButtonElement>;
   nome: string;
   cor: string;
   ligada: boolean;
   tracejada?: boolean;
   onClick: () => void;
}) {
   return (
      <Button
         ref={ref}
         variant="outline"
         size="sm"
         aria-pressed={ligada}
         onClick={onClick}
         className={cn(
            "h-[34px] px-2.5",
            ligada
               ? "border-slate-400 bg-slate-100 font-semibold text-slate-900"
               : "text-slate-600"
         )}
      >
         <span
            aria-hidden
            className={cn("w-4 border-t-[3px]", tracejada && "border-dashed")}
            style={{ borderColor: ligada ? cor : "#cbd5e1" }}
         />
         {nome}
      </Button>
   );
}

export function Grafico({
   ano,
   datas,
   series,
   total,
   onTotal,
   grupos,
   gruposLigados,
   onGrupo,
   onLimpar,
}: {
   ano: number;
   datas: string[];
   series: Serie[];
   total: boolean;
   onTotal: () => void;
   grupos: string[];
   gruposLigados: Set<string>;
   onGrupo: (grupo: string) => void;
   /** `undefined`: a seleção é a padrão. */
   onLimpar: (() => void) | undefined;
}) {
   const [dia, setDia] = useState<string | null>(null);
   const totalRef = useRef<HTMLButtonElement>(null);
   const ultimo = datas.length - 1;
   const indice = datas.includes(dia) ? datas.indexOf(dia) : ultimo;
   const fimDoAno = `${ano}-12-31`;
   const fim = datas[ultimo] > fimDoAno ? datas[ultimo] : fimDoAno;
   const posicao = (data: string) => posicaoNoEixo(data, ano, fim);
   // Eixo além do ano: os meses não cabem, ficam só as viradas de ano.
   const anos = fim > fimDoAno ? Number(fim.slice(0, 4)) - ano + 1 : 0;
   const rotulos = anos
      ? Array.from({ length: anos }, (_, i) => ano + i)
           .filter((_, i) => i % Math.ceil(anos / 6) === 0)
           .map((a) => ({
              texto: anos > 2 ? String(a) : `jan/${String(a).slice(2)}`,
              em: posicao(`${a}-01-01`),
              // 0 no começo e 100% no fim: não sai do eixo.
              recuo: posicao(`${a}-01-01`),
           }))
      : MESES_ABREV.map((mes, i) => ({
           texto: mes,
           em: posicao(`${ano}-${String(i + 1).padStart(2, "0")}-15`),
           recuo: 0.5,
        }));
   const marcas = marcasDoEixo(
      Math.max(0, ...series.flatMap((s) => s.valores))
   );
   const y = (valor: number) =>
      BASE - (valor / marcas[marcas.length - 1]) * (BASE - TOPO);

   const variacao = (s: Serie) =>
      s.valores[indice] - (indice ? s.valores[indice - 1] : s.inicial);
   const texto = [
      formatDateFull(datas[indice]),
      ...series.map((s) => {
         const v = variacao(s);
         const sufixo = v ? `, variação ${formatSignedMinutes(v)}` : "";
         return `${s.nome} ${minutesToTime(s.valores[indice])}${sufixo}`;
      }),
   ].join("; ");

   const apontar = (e: PointerEvent<HTMLDivElement>) => {
      const area = e.currentTarget.getBoundingClientRect();
      const alvo = (e.clientX - area.left) / area.width;
      const distancia = (data: string) => Math.abs(posicao(data) - alvo);
      setDia(
         datas.reduce((a, b) => (distancia(b) < distancia(a) ? b : a), datas[0])
      );
   };

   const teclar = (e: KeyboardEvent) => {
      const destino = {
         ArrowLeft: indice - 1,
         ArrowDown: indice - 1,
         ArrowRight: indice + 1,
         ArrowUp: indice + 1,
         Home: 0,
         End: ultimo,
      }[e.key];
      if (destino === undefined) return;
      e.preventDefault();
      setDia(datas[Math.min(ultimo, Math.max(0, destino))]);
   };

   return (
      <section
         aria-label="Gráfico"
         className="rounded border border-slate-200 bg-white shadow-sm max-md:hidden"
      >
         <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-200 px-3.5 py-2 xl:gap-2">
            <Chave
               ref={totalRef}
               nome="Total"
               cor={COR_TOTAL}
               ligada={total}
               onClick={onTotal}
            />
            {grupos.map((grupo) => (
               <Chave
                  key={grupo}
                  nome={grupo}
                  cor={corDoGrupo(grupo)}
                  ligada={gruposLigados.has(grupo)}
                  tracejada
                  onClick={() => onGrupo(grupo)}
               />
            ))}
            {onLimpar && (
               <Button
                  variant="outline"
                  size="sm"
                  className="ml-auto h-[34px] px-2.5"
                  onClick={() => {
                     onLimpar();
                     // O botão some: o foco vai para o Total.
                     totalRef.current.focus();
                  }}
               >
                  {/* Curto na coluna estreita, para não quebrar a linha. */}
                  <span>
                     Limpar <span className="max-xl:sr-only">seleção</span>
                  </span>
               </Button>
            )}
         </div>

         {series.length === 0 ? (
            <p className="grid h-66 place-items-center px-3.5 text-center text-xs text-slate-600">
               Nenhuma série ligada. Ligue o Total, um grupo ou marque um
               esforço na lista.
            </p>
         ) : (
            <div className="px-3.5 pt-2 pb-1 text-xs tabular-nums">
               {/* Valor e variação com largura reservada: a leitura não muda
                   de altura de uma data para outra. */}
               <ul
                  data-leitura
                  className="flex min-h-6 flex-wrap items-center gap-x-3 gap-y-1"
               >
                  <li className="font-semibold text-slate-900">
                     {formatDateFull(datas[indice])}
                  </li>
                  {series.map((s) => {
                     const v = variacao(s);
                     return (
                        <li
                           key={s.chave}
                           className="flex items-center gap-1.5 text-slate-700"
                        >
                           <span
                              aria-hidden
                              className="size-2 rounded-full"
                              style={{ backgroundColor: s.cor }}
                           />
                           {s.nome}
                           <b className="min-w-[7ch] font-semibold text-slate-900">
                              {minutesToTime(s.valores[indice])}
                           </b>
                           <span
                              className={cn(
                                 "min-w-[8ch] font-semibold",
                                 v > 0 ? "text-green-800" : "text-red-800"
                              )}
                           >
                              {v !== 0 && formatSignedMinutes(v)}
                           </span>
                        </li>
                     );
                  })}
               </ul>

               <div className="mt-1 flex">
                  <div
                     aria-hidden
                     data-eixo="y"
                     className="relative w-16 shrink-0 text-slate-600"
                  >
                     {marcas.map((m) => (
                        <span
                           key={m}
                           className="absolute right-2 -translate-y-1/2 leading-4"
                           style={{ top: y(m) }}
                        >
                           {minutesToTime(m)}
                        </span>
                     ))}
                  </div>
                  <div
                     role="slider"
                     tabIndex={0}
                     aria-label="Data lida no gráfico"
                     aria-valuemin={0}
                     aria-valuemax={ultimo}
                     aria-valuenow={indice}
                     aria-valuetext={texto}
                     onKeyDown={teclar}
                     onPointerMove={apontar}
                     onPointerDown={apontar}
                     // No toque, o dedo sai ao soltar: a data tocada fica.
                     onPointerLeave={(e) =>
                        e.pointerType !== "touch" && setDia(null)
                     }
                     onBlur={() => setDia(null)}
                     className="focus-visible:ring-primary min-w-0 flex-1 touch-pan-y rounded outline-hidden focus-visible:ring-2"
                  >
                     <svg
                        aria-hidden
                        viewBox={`0 0 1000 ${ALTURA}`}
                        preserveAspectRatio="none"
                        className="block w-full overflow-visible"
                        style={{ height: ALTURA }}
                     >
                        {marcas.map((m) => (
                           <line
                              key={m}
                              x1={0}
                              x2={1000}
                              y1={y(m)}
                              y2={y(m)}
                              vectorEffect="non-scaling-stroke"
                              className={
                                 m ? "stroke-slate-200" : "stroke-slate-400"
                              }
                           />
                        ))}
                        {dia && (
                           <line
                              data-guia
                              x1={posicao(datas[indice]) * 1000}
                              x2={posicao(datas[indice]) * 1000}
                              y1={TOPO}
                              y2={BASE}
                              vectorEffect="non-scaling-stroke"
                              className="stroke-slate-500 [stroke-dasharray:3_3]"
                           />
                        )}
                        {series.map((s) => (
                           <path
                              key={s.chave}
                              data-serie={s.chave}
                              // Só com o valor inicial, a linha vai reta
                              // até o fim: um ponto pareceria vazio.
                              d={
                                 ultimo === 0
                                    ? `M0 ${+y(s.valores[0]).toFixed(1)}H1000`
                                    : `M${s.valores
                                         .map(
                                            (v, i) =>
                                               `${+(posicao(datas[i]) * 1000).toFixed(1)} ${+y(v).toFixed(1)}`
                                         )
                                         .join("L")}`
                              }
                              fill="none"
                              stroke={s.cor}
                              strokeWidth={s.chave === "total" ? 2.5 : 2}
                              strokeDasharray={s.tracejada ? "6 4" : undefined}
                              strokeLinejoin="round"
                              vectorEffect="non-scaling-stroke"
                           />
                        ))}
                     </svg>
                  </div>
               </div>
               <div aria-hidden className="relative ml-16 h-5 text-slate-600">
                  {rotulos.map((r) => (
                     <span
                        key={r.texto}
                        data-mes
                        className="absolute uppercase"
                        style={{
                           left: `${r.em * 100}%`,
                           transform: `translateX(${-r.recuo * 100}%)`,
                        }}
                     >
                        {r.texto}
                     </span>
                  ))}
               </div>
            </div>
         )}
      </section>
   );
}
