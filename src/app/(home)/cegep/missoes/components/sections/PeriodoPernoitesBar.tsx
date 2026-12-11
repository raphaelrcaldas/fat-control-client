import { useRef, useState } from "react";
import clsx from "clsx";
import { Button } from "flowbite-react";
import {
   HiCheckCircle,
   HiExclamation,
   HiInformationCircle,
   HiPlus,
} from "react-icons/hi";
import { Pernoite } from "services/routes/cegep/missoes";
import {
   extractDate,
   formatDayMonthShort,
   isoStrToDate,
} from "@/../utils/dateHandler";
import {
   lacunas,
   resumoTrechos,
   type Dia,
   type EstadoDia,
} from "../../periodoPernoites";

/**
 * Faixa do período da missão: um quadrado por data, do afastamento ao
 * regresso, pintado com a cor da cidade do pernoite (a lista abaixo é a
 * legenda). A classificação dos dias
 * fica em `periodoPernoites.ts`; o selo conta os mesmos ajustes que bloqueiam
 * o envio.
 *
 * Interação: passar o mouse, focar (setas movem entre os dias) ou tocar num
 * dia destaca o pernoite dele na lista e mostra "dia · cidade" na linha sob
 * a faixa; o toque/clique fixa o dia até o próximo toque — no celular não há
 * hover. Missão com mais de duas semanas vira calendário por semana.
 */

const HACHURA = {
   erro: {
      backgroundImage:
         "repeating-linear-gradient(135deg, rgb(220 38 38 / 0.3) 0 3px, transparent 3px 7px)",
   },
   neutra: {
      backgroundImage:
         "repeating-linear-gradient(135deg, rgb(100 116 139 / 0.35) 0 3px, transparent 3px 7px)",
   },
};
// Nacional: dia sem pernoite é erro. Internacional: é permitido, só informa.
const LACUNA = {
   erro: "font-medium text-red-800 ring-1 ring-red-500 ring-inset",
   neutra: "font-medium text-slate-700 ring-1 ring-slate-500 ring-inset",
};
const LEGENDA_LACUNA = {
   erro: { texto: "text-red-800", marca: "ring-red-500" },
   neutra: { texto: "text-slate-700", marca: "ring-slate-500" },
};

const ESTILO: Record<EstadoDia, (d: Dia) => string> = {
   pago: (d) => clsx(d.cor?.fundo, "font-medium text-white shadow-sm"),
   meia: (d) =>
      clsx("border-2 bg-white font-semibold", d.cor?.borda, d.cor?.texto),
   regresso: () =>
      "border border-dashed border-slate-500 bg-slate-50 font-medium text-slate-700",
   lacuna: () => "",
};

const SEMANA = ["D", "S", "T", "Q", "Q", "S", "S"];
const DIA_SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];
const MODO_SEMANA = 14;

const mes = (iso: string) => formatDayMonthShort(iso).split(" ")[1] ?? "";

interface Props {
   afast: string;
   regres: string;
   dias: Dia<Pernoite>[];
   /** Quando não há faixa (sem datas, invertida ou longa demais). */
   motivoSemFaixa: string | null;
   temPernoites: boolean;
   /** Quantos ajustes bloqueiam o envio (a lista fica logo abaixo). */
   nAjustes: number;
   internacional: boolean;
   /** Em edição: cada lacuna ganha um botão que abre o formulário. */
   onPreencherLacuna?: (datas: { data_ini: string; data_fim: string }) => void;
   destaque: Pernoite[];
   onDestacar: (pnts: Pernoite[]) => void;
   diaFixado: string | null;
   setDiaFixado: (iso: string | null) => void;
}

export function PeriodoPernoitesBar({
   afast,
   regres,
   dias,
   motivoSemFaixa,
   temPernoites,
   nAjustes,
   internacional,
   onPreencherLacuna,
   destaque,
   onDestacar,
   diaFixado,
   setDiaFixado,
}: Props) {
   const [hover, setHover] = useState<string | null>(null);
   const [foco, setFoco] = useState(0);
   const botoes = useRef<(HTMLButtonElement | null)[]>([]);

   if (motivoSemFaixa || dias.length === 0) {
      return (
         <div className="flex items-center gap-2 rounded border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 shadow-sm">
            <HiInformationCircle
               className="h-4 w-4 shrink-0 text-slate-500"
               aria-hidden
            />
            {motivoSemFaixa ?? "Sem período para desenhar."}
         </div>
      );
   }

   const inicio = extractDate(afast);
   const fim = extractDate(regres);
   const noites = dias.length - 1;
   const tom = internacional ? "neutra" : "erro";
   const buracos = lacunas(dias);
   const diasSemPernoite = dias.filter((d) => d.estado === "lacuna").length;
   const tem = (estado: EstadoDia) => dias.some((d) => d.estado === estado);
   const temAlerta = dias.some((d) => d.alerta);
   const semana = dias.length > MODO_SEMANA;
   const offset = semana ? isoStrToDate(inicio).getDay() : 0;
   const pernoitesDe = (iso: string | null) =>
      dias.find((d) => d.iso === iso)?.pernoites ?? [];
   const ativo = dias.find((d) => d.iso === (hover ?? diaFixado));
   // A faixa pode encolher (datas editadas): o foco nunca aponta para fora.
   const focoAtual = Math.min(foco, dias.length - 1);

   function mostrar(d: Dia<Pernoite>) {
      setHover(d.iso);
      onDestacar(d.pernoites);
   }
   function soltar() {
      setHover(null);
      onDestacar(pernoitesDe(diaFixado));
   }
   function alternarFixo(d: Dia<Pernoite>) {
      const novo = diaFixado === d.iso ? null : d.iso;
      setDiaFixado(novo);
      onDestacar(novo ? d.pernoites : []);
   }
   function mover(e: React.KeyboardEvent) {
      const passo: Record<string, number> = {
         ArrowRight: 1,
         ArrowLeft: -1,
         ArrowDown: semana ? 7 : 1,
         ArrowUp: semana ? -7 : -1,
      };
      let alvo: number | null = null;
      if (e.key in passo) alvo = focoAtual + passo[e.key];
      else if (e.key === "Home") alvo = 0;
      else if (e.key === "End") alvo = dias.length - 1;
      else if (e.key === "Escape") {
         setDiaFixado(null);
         onDestacar([]);
         return;
      }
      if (alvo === null) return;
      e.preventDefault();
      const i = Math.max(0, Math.min(dias.length - 1, alvo));
      setFoco(i);
      botoes.current[i]?.focus();
   }

   const quadrado = (d: Dia<Pernoite>, i: number) => {
      const viraMes = i > 0 && d.iso.endsWith("-01");
      const destacado =
         destaque.length > 0 && d.pernoites.some((p) => destaque.includes(p));
      const fixo = diaFixado === d.iso;
      return (
         <div
            key={d.iso}
            className={clsx(
               "relative",
               // Virada de mês: um traço antes do dia 1.
               viraMes &&
                  "before:absolute before:top-0 before:-left-[3px] before:h-7 before:w-0.5 before:rounded-full before:bg-slate-600"
            )}
         >
            <button
               ref={(el) => {
                  botoes.current[i] = el;
               }}
               type="button"
               tabIndex={i === focoAtual ? 0 : -1}
               aria-pressed={fixo}
               aria-label={`${formatDayMonthShort(d.iso)} · ${d.rotulo}${d.alerta ? " · conflito" : ""}`}
               title={`${formatDayMonthShort(d.iso)} · ${d.rotulo}`}
               onMouseEnter={() => mostrar(d)}
               onFocus={() => {
                  setFoco(i);
                  mostrar(d);
               }}
               onClick={() => alternarFixo(d)}
               className={clsx(
                  "grid size-7 cursor-pointer place-items-center rounded-sm font-mono text-[11px] leading-none tabular-nums transition duration-150",
                  ESTILO[d.estado](d),
                  d.estado === "lacuna" && LACUNA[tom],
                  d.alerta && "ring-2 ring-red-500 ring-offset-1",
                  destaque.length > 0 &&
                     !destacado &&
                     !d.alerta &&
                     "opacity-35",
                  fixo && "outline-2 outline-offset-2 outline-slate-900",
                  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
               )}
               style={d.estado === "lacuna" ? HACHURA[tom] : undefined}
            >
               {Number(d.iso.slice(8, 10))}
            </button>
         </div>
      );
   };

   // Calendário por semana: célula vazia antes do 1º dia e o mês à esquerda
   // da semana em que ele começa (ou vira).
   const linhas: (Dia<Pernoite> | null)[][] = [];
   if (semana) {
      const celulas = [...Array<null>(offset).fill(null), ...dias];
      for (let i = 0; i < celulas.length; i += 7)
         linhas.push(celulas.slice(i, i + 7));
   }

   return (
      <figure className="rounded border border-slate-200 bg-white px-3 py-2 shadow-sm">
         <figcaption className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5 text-sm">
            <span className="font-medium whitespace-nowrap text-slate-700">
               {formatDayMonthShort(inicio)} → {formatDayMonthShort(fim)}
               <span
                  className="ml-1.5 font-normal text-slate-600"
                  title="Cada quadrado é uma data; a noite que começa nela é paga pelo pernoite daquela cor. O último é o dia do regresso."
               >
                  ·{" "}
                  {noites === 0
                     ? "mesmo dia"
                     : noites === 1
                       ? "1 noite"
                       : `${noites} noites`}
               </span>
            </span>
            <span aria-live="polite" className="whitespace-nowrap">
               {!temPernoites || nAjustes > 0 ? (
                  <span className="flex items-center gap-1 font-medium text-amber-700">
                     <HiExclamation className="h-4 w-4" aria-hidden />
                     {!temPernoites
                        ? "Sem pernoites"
                        : `${nAjustes} ${nAjustes === 1 ? "ajuste" : "ajustes"}`}
                  </span>
               ) : internacional && diasSemPernoite > 0 ? (
                  <span
                     className="flex items-center gap-1 font-medium text-slate-600"
                     title="Permitido em missão internacional; esses dias não recebem diária."
                  >
                     <HiInformationCircle className="h-4 w-4" aria-hidden />
                     {diasSemPernoite} {diasSemPernoite === 1 ? "dia" : "dias"}{" "}
                     sem pernoite
                  </span>
               ) : (
                  <span className="flex items-center gap-1 font-medium text-emerald-700">
                     <HiCheckCircle className="h-4 w-4" aria-hidden />
                     Período coberto
                  </span>
               )}
            </span>
         </figcaption>

         <p id="faixa-periodo-resumo" className="sr-only">
            {resumoTrechos(dias)}
         </p>
         <div
            role="group"
            aria-label={`Período de ${formatDayMonthShort(inicio)} a ${formatDayMonthShort(fim)}, um botão por dia`}
            aria-describedby="faixa-periodo-resumo"
            className="mt-2"
            onMouseLeave={soltar}
            onBlur={(e) => {
               if (!e.currentTarget.contains(e.relatedTarget as Node)) soltar();
            }}
            onKeyDown={mover}
         >
            {semana ? (
               <div className="grid w-fit grid-cols-[2rem_repeat(7,1.75rem)] gap-x-1 gap-y-0.5">
                  <span />
                  {SEMANA.map((s, i) => (
                     <span
                        key={i}
                        aria-hidden
                        className="text-center text-xs text-slate-500"
                     >
                        {s}
                     </span>
                  ))}
                  {linhas.map((linha, r) => {
                     // Mês do 1º dia da semana, só quando muda; a virada no
                     // meio da semana fica com o traço antes do dia 1.
                     const primeiro = linha.find((c) => c !== null);
                     const anterior = linhas[r - 1]?.find((c) => c !== null);
                     const rotuloMes =
                        primeiro &&
                        (!anterior ||
                           mes(anterior.iso) !== mes(primeiro.iso) ||
                           r === 0)
                           ? mes(primeiro.iso)
                           : "";
                     return [
                        <span
                           key={`m${r}`}
                           aria-hidden
                           className="pt-1.5 text-xs font-medium text-slate-600"
                        >
                           {rotuloMes}
                        </span>,
                        ...linha.map((c, k) =>
                           c ? (
                              quadrado(c, dias.indexOf(c))
                           ) : (
                              <span key={`v${r}-${k}`} />
                           )
                        ),
                     ];
                  })}
               </div>
            ) : (
               <div className="flex flex-wrap gap-1">
                  {dias.map((d, i) => quadrado(d, i))}
               </div>
            )}
         </div>

         <p className="mt-1 min-h-[20px] text-sm text-slate-700">
            {ativo ? (
               <>
                  <span className="font-medium">
                     {DIA_SEMANA[isoStrToDate(ativo.iso).getDay()]},{" "}
                     {formatDayMonthShort(ativo.iso)}
                  </span>{" "}
                  · {ativo.rotulo}
                  {ativo.alerta && (
                     <span className="text-red-800"> · conflito</span>
                  )}
               </>
            ) : (
               <span className="text-slate-500">
                  Selecione um dia para ver o pernoite.
               </span>
            )}
         </p>

         {(tem("lacuna") || tem("meia") || tem("regresso") || temAlerta) && (
            <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-600">
               {tem("meia") && (
                  <span className="flex items-center gap-1">
                     <span className="size-2.5 rounded-sm border-2 border-slate-600 bg-white" />
                     Meia diária
                  </span>
               )}
               {tem("regresso") && (
                  <span className="flex items-center gap-1">
                     <span className="size-2.5 rounded-sm border border-dashed border-slate-500 bg-slate-50" />
                     Regresso
                  </span>
               )}
               {tem("lacuna") && (
                  <span
                     className={clsx(
                        "flex items-center gap-1",
                        LEGENDA_LACUNA[tom].texto
                     )}
                  >
                     <span
                        className={clsx(
                           "size-2.5 rounded-sm ring-1 ring-inset",
                           LEGENDA_LACUNA[tom].marca
                        )}
                        style={HACHURA[tom]}
                     />
                     Sem pernoite
                  </span>
               )}
               {temAlerta && (
                  <span className="flex items-center gap-1 text-red-800">
                     <span className="size-2.5 rounded-sm bg-white ring-2 ring-red-500" />
                     Conflito
                  </span>
               )}
            </div>
         )}

         {onPreencherLacuna && buracos.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
               {buracos.map((b) => (
                  <Button
                     key={b.de}
                     size="xs"
                     color="alternative"
                     onClick={() =>
                        onPreencherLacuna({
                           data_ini: b.data_ini,
                           data_fim: b.data_fim,
                        })
                     }
                  >
                     <HiPlus className="mr-1 h-3.5 w-3.5" aria-hidden />
                     Adicionar pernoite ·{" "}
                     {b.de === b.ate
                        ? formatDayMonthShort(b.de)
                        : `${formatDayMonthShort(b.de)} a ${formatDayMonthShort(b.ate)}`}
                  </Button>
               ))}
            </div>
         )}
      </figure>
   );
}
