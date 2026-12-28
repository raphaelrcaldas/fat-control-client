import {
   useEffect,
   useLayoutEffect,
   useRef,
   useState,
   type ReactNode,
} from "react";
import { MESES_ABREV, minutesToTime } from "@/../utils/dateHandler";
import {
   Popover,
   PopoverContent,
   PopoverTitle,
   PopoverTrigger,
} from "@/components/ui/popover";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type {
   EsfAerResumoItem,
   EsfAerResumoResponse,
} from "services/routes/estatistica/esfAer";
import { SecaoCard } from "../../components/SecaoCard";
import {
   formatMinutes,
   formatSignedMinutes,
   type FocoDivergencia,
} from "../utils";

const COR_GRUPO: Record<string, string> = {
   COMAE: "bg-blue-600",
   COMPREP: "bg-orange-600",
};

// Coluna do nome, fixa na rolagem lateral; o fundo vem da linha.
const NOME = "sticky left-0 z-10 bg-inherit py-1.5 pr-2 pl-3 text-left";
const SALDO = "border-r border-r-slate-300";

/* A linha do grupo fica sob o cabeçalho (1px por baixo dele, sem fresta) até
   o grupo seguinte cobri-la. */
const GRUPO_FIXO =
   "bg-slate-100 [&>td]:sticky [&>td]:z-20 [&>td]:bg-inherit [&>td]:top-(--topo-grupo) [&>th]:top-(--topo-grupo) [&>th]:z-21";

/* Destaque do mouse: linha e célula por CSS, coluna por `data-coluna`. A tinta
   é `background-image`, que soma ao fundo (âmbar, grupo, total) sem trocá-lo. */
const DESTAQUE =
   "[@media(hover:hover)]:[&_[data-coluna]]:bg-[linear-gradient(rgb(15_23_42/0.05),rgb(15_23_42/0.05))] [@media(hover:hover)]:[&_tr:hover>*]:bg-[linear-gradient(rgb(15_23_42/0.05),rgb(15_23_42/0.05))] [@media(hover:hover)]:[&_tr:hover>td:hover]:bg-[linear-gradient(rgb(15_23_42/0.11),rgb(15_23_42/0.11))] [@media(hover:hover)]:[&_tr:hover>td:hover]:shadow-[inset_0_0_0_1px_var(--color-slate-500)]";

/** Marca a coluna sob o mouse direto no DOM, sem redesenhar a tela. A do nome
 *  (0) não marca: ali só a linha. */
function destacarColuna(tabela: HTMLTableElement, coluna: number) {
   for (const linha of tabela.rows) {
      for (const celula of linha.cells) {
         celula.toggleAttribute(
            "data-coluna",
            coluna > 0 && celula.cellIndex === coluna
         );
      }
   }
}

const corSaldo = (saldo: number) =>
   saldo > 0 ? "text-green-800" : saldo < 0 ? "text-red-800" : "";

/** Minutos da célula; zero vira um traço apagado. */
function Horas({ min }: { min: number }) {
   if (min) return formatMinutes(min);
   return (
      <>
         <span aria-hidden className="font-normal text-slate-600">
            –
         </span>
         <span className="sr-only">00:00</span>
      </>
   );
}

/** Descrição sem o grupo, com o nome curto em destaque. */
function Nome({ item }: { item: EsfAerResumoItem }) {
   const semGrupo = item.descricao.startsWith(`${item.grupo} `)
      ? item.descricao.slice(item.grupo.length + 1)
      : item.descricao;
   const noFim = ` ${semGrupo}`.endsWith(` ${item.nome}`);
   const prefixo = noFim ? semGrupo.slice(0, -item.nome.length).trim() : "";

   return (
      <span className="block w-30 sm:w-auto sm:max-w-[clamp(--spacing(68),100cqw-(--spacing(184)),--spacing(80))] sm:truncate">
         {prefixo && (
            <span className="block truncate text-slate-600 sm:inline">
               {prefixo}{" "}
            </span>
         )}
         <span
            className={cn(
               "block truncate text-slate-900 sm:inline",
               item.descricao.includes("SESQAE") ? "font-bold" : "font-medium"
            )}
         >
            {noFim ? item.nome : semGrupo}
         </span>
      </span>
   );
}

/** Linha de soma: cabeçalho de um grupo ou o total. */
function Soma({
   rotulo,
   scope,
   alocado,
   voado,
   saldo,
   meses,
   className,
}: {
   rotulo: ReactNode;
   scope: "row" | "rowgroup";
   alocado: number;
   voado: number;
   saldo: number;
   meses: number[];
   className: string;
}) {
   return (
      <TableRow className={cn("font-bold text-slate-900", className)}>
         <TableHead scope={scope} className={cn(NOME, "font-bold")}>
            {rotulo}
         </TableHead>
         <TableCell>{minutesToTime(alocado)}</TableCell>
         <TableCell>
            <Horas min={voado} />
         </TableCell>
         <TableCell className={cn(SALDO, corSaldo(saldo))}>
            <Horas min={saldo} />
         </TableCell>
         {meses.map((min, i) => (
            <TableCell key={i}>
               <Horas min={min} />
            </TableCell>
         ))}
      </TableRow>
   );
}

export function EsfAerTable({
   data,
   controle,
   foco,
   onFecharFoco,
   destacarDivergencias,
}: {
   data: EsfAerResumoResponse;
   controle: ReactNode;
   foco: FocoDivergencia | null;
   /** `devolverFoco`: em todo fechamento que não é clique fora. */
   onFecharFoco: (devolverFoco: boolean) => void;
   destacarDivergencias: boolean;
}) {
   const areaRef = useRef<HTMLDivElement>(null);
   // Com rolagem lateral, o contêiner rola nos dois eixos (e é nele que
   // cabeçalho e grupos se fixam); sem ela, quem rola é a página.
   const [rola, setRola] = useState(false);

   useLayoutEffect(() => {
      const area = areaRef.current;
      if (!area || typeof ResizeObserver === "undefined") return;
      const tabela = area.querySelector("table");
      const medidor = new ResizeObserver(() => {
         // `offsetWidth`: não desconta a barra vertical, que só existe num dos modos.
         setRola(tabela.offsetWidth > area.offsetWidth);
         area.style.setProperty(
            "--cabecalho",
            `${tabela.tHead.offsetHeight}px`
         );
      });
      medidor.observe(area);
      medidor.observe(tabela);
      return () => medidor.disconnect();
   }, []);

   // `foco` é um objeto novo a cada pedido, então pedir de novo rola outra vez.
   useEffect(() => {
      if (!foco) return;
      areaRef.current
         ?.querySelector(`[data-divergencia="${foco.esfaerId}-${foco.mes}"]`)
         ?.scrollIntoView?.({
            behavior: window.matchMedia?.("(prefers-reduced-motion: reduce)")
               .matches
               ? "auto"
               : "smooth",
            block: "center",
            inline: "center",
         });
   }, [foco]);

   const grupos = [...new Set(data.items.map((item) => item.grupo))];
   // Sem contêiner rolável, o topo desconta o recuo do `main`.
   const titulo = cn(
      "sticky z-30 border-b border-b-slate-300 text-right text-slate-600",
      rola ? "top-0" : "-top-1 md:-top-2"
   );

   return (
      <SecaoCard titulo="Horas por esforço aéreo" controle={controle}>
         {/* `@container` por fora: a barra vertical da área rolável não pode
             mudar a largura do nome, senão o modo de rolagem alternaria. */}
         <div className="@container">
            <div
               ref={areaRef}
               role="region"
               aria-label="Horas por esforço aéreo e mês"
               tabIndex={0}
               // `isolate`: as camadas fixas não passam por cima de nada de fora.
               className={cn(
                  "focus-visible:outline-primary-600 isolate rounded-b [--cabecalho:--spacing(8)] focus-visible:outline-2 focus-visible:-outline-offset-2",
                  rola
                     ? "max-h-[calc(100dvh-var(--altura-topo)-(--spacing(16)))] overflow-auto [--topo-grupo:calc(var(--cabecalho)-1px)]"
                     : "[--topo-grupo:calc(var(--cabecalho)-1px-(--spacing(1)))] md:[--topo-grupo:calc(var(--cabecalho)-1px-(--spacing(2)))]"
               )}
            >
               {/* `border-separate`: a borda acompanha a célula fixa. */}
               <Table
                  onPointerOver={(e) => {
                     if (e.pointerType === "touch") return;
                     const celula = (
                        e.target as Element
                     ).closest<HTMLTableCellElement>("td, th");
                     destacarColuna(e.currentTarget, celula?.cellIndex ?? 0);
                  }}
                  onPointerLeave={(e) => destacarColuna(e.currentTarget, 0)}
                  containerClassName="overflow-visible"
                  className={cn(
                     DESTAQUE,
                     "[&_tbody_td]:scroll-mt-16 md:[&_tbody_td]:scroll-ml-70 [&_tbody_td_button]:scroll-mt-16 md:[&_tbody_td_button]:scroll-ml-70",
                     "border-separate border-spacing-0 text-right whitespace-nowrap text-slate-700 tabular-nums [--cell-px:--spacing(1.25)] [&_tbody_th]:border-b [&_tbody_th]:border-b-slate-100 [&_td]:border-b [&_td]:border-b-slate-100 [&_td]:py-1.5",
                     rola &&
                        "[&_tr>:first-child]:shadow-[4px_0_5px_-4px_rgb(0_0_0/0.25)]"
                  )}
               >
                  <TableHeader>
                     <TableRow>
                        <TableHead
                           scope="col"
                           className={cn(titulo, "left-0 z-40 pl-3 text-left")}
                        >
                           Esforço
                        </TableHead>
                        {["Alocado", "Voado", "Saldo", ...MESES_ABREV].map(
                           (coluna) => (
                              <TableHead
                                 key={coluna}
                                 scope="col"
                                 className={cn(
                                    titulo,
                                    coluna === "Saldo" && SALDO
                                 )}
                              >
                                 {coluna}
                              </TableHead>
                           )
                        )}
                     </TableRow>
                  </TableHeader>
                  {grupos.map((grupo) => {
                     const lista = data.items.filter((i) => i.grupo === grupo);
                     const soma = (valor: (item: EsfAerResumoItem) => number) =>
                        lista.reduce((total, item) => total + valor(item), 0);
                     return (
                        <TableBody key={grupo} className="divide-y-0">
                           <Soma
                              scope="rowgroup"
                              className={GRUPO_FIXO}
                              rotulo={
                                 <span className="flex items-center gap-1.5">
                                    <span
                                       aria-hidden
                                       className={cn(
                                          "size-2 shrink-0 rounded-full",
                                          COR_GRUPO[grupo] ?? "bg-slate-400"
                                       )}
                                    />
                                    {grupo}
                                 </span>
                              }
                              alocado={soma((i) => i.alocado)}
                              voado={soma((i) => i.voado)}
                              saldo={soma((i) => i.saldo)}
                              meses={MESES_ABREV.map((_, mes) =>
                                 soma((i) => i.meses_voados[mes])
                              )}
                           />
                           {lista.map((item) => (
                              <TableRow key={item.id}>
                                 <TableHead
                                    scope="row"
                                    title={item.descricao}
                                    className={cn(NOME, "font-normal")}
                                 >
                                    <Nome item={item} />
                                 </TableHead>
                                 <TableCell className="font-semibold text-slate-900">
                                    {minutesToTime(item.alocado)}
                                 </TableCell>
                                 <TableCell>
                                    <Horas min={item.voado} />
                                 </TableCell>
                                 <TableCell
                                    className={cn(
                                       SALDO,
                                       "font-semibold",
                                       corSaldo(item.saldo)
                                    )}
                                 >
                                    <Horas min={item.saldo} />
                                 </TableCell>
                                 {item.meses_voados.map((voado, mes) => {
                                    const sagem = item.meses_sagem[mes];
                                    const focada =
                                       foco?.esfaerId === item.id &&
                                       foco.mes === mes;
                                    return (
                                       <TableCell
                                          key={mes}
                                          data-divergencia={`${item.id}-${mes}`}
                                          className={cn(
                                             destacarDivergencias &&
                                                voado !== sagem &&
                                                "bg-amber-100",
                                             focada &&
                                                "bg-amber-200 outline-2 -outline-offset-2 outline-amber-600 outline-solid"
                                          )}
                                       >
                                          {focada ? (
                                             <Popover
                                                open
                                                onOpenChange={(
                                                   aberto,
                                                   detalhes
                                                ) => {
                                                   if (!aberto)
                                                      onFecharFoco(
                                                         detalhes.reason !==
                                                            "outside-press"
                                                      );
                                                }}
                                             >
                                                <PopoverTrigger className="-my-1 block min-h-6 w-full text-right">
                                                   <Horas min={voado} />
                                                </PopoverTrigger>
                                                <PopoverContent
                                                   finalFocus={false}
                                                   className="w-56 px-3 py-2.5 tabular-nums"
                                                >
                                                   <PopoverTitle>
                                                      {item.descricao} ·{" "}
                                                      {MESES_ABREV[
                                                         mes
                                                      ].toUpperCase()}
                                                   </PopoverTitle>
                                                   <dl className="mt-1 grid grid-cols-[1fr_auto] gap-x-3 gap-y-1">
                                                      <dt>SAGEM</dt>
                                                      <dd className="text-right font-semibold">
                                                         {minutesToTime(sagem)}
                                                      </dd>
                                                      <dt>FATCONTROL</dt>
                                                      <dd className="text-right font-semibold">
                                                         {minutesToTime(voado)}
                                                      </dd>
                                                      <dt>Diferença</dt>
                                                      <dd
                                                         className={cn(
                                                            "text-right font-semibold",
                                                            corSaldo(
                                                               voado - sagem
                                                            )
                                                         )}
                                                      >
                                                         {formatSignedMinutes(
                                                            voado - sagem
                                                         )}
                                                      </dd>
                                                   </dl>
                                                </PopoverContent>
                                             </Popover>
                                          ) : (
                                             <Horas min={voado} />
                                          )}
                                       </TableCell>
                                    );
                                 })}
                              </TableRow>
                           ))}
                        </TableBody>
                     );
                  })}
                  <tfoot>
                     <Soma
                        scope="row"
                        className="bg-slate-200"
                        rotulo="Total"
                        alocado={data.total_alocado}
                        voado={data.total_voado}
                        saldo={data.total_saldo}
                        meses={data.total_meses_voados}
                     />
                  </tfoot>
               </Table>
            </div>
         </div>
      </SecaoCard>
   );
}
