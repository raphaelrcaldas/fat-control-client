"use client";

import {
   memo,
   useLayoutEffect,
   useRef,
   useState,
   type MouseEvent,
   type ReactNode,
} from "react";
import Link from "next/link";
import { HiOutlinePencil } from "react-icons/hi";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { buttonVariants } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { useFuncoes } from "@/hooks/queries";
import { useMissaoCompleta } from "@/hooks/queries/useEtapas";
import { cn } from "@/lib/utils";
import {
   formatTime,
   isoDateToString,
   minutesToTime,
} from "@/../utils/dateHandler";
import type {
   EtapaItem,
   MissaoComEtapas,
} from "services/routes/estatistica/etapas";
import { corEsfAer, ordenarTripulantes, REGIMES } from "./etapaVisual";
import { EtapaDialog } from "./EtapaDialog";
import { nomeMissao } from "./itemLabel";

const COLUNAS = [
   "Data",
   "Origem",
   "Destino",
   "Dep (Z)",
   "Pso (Z)",
   "TV",
   "ANV",
   "Pousos",
   "Esforço aéreo",
   "Reg.",
   "OI",
   "Tripulação",
];
const A_ESQUERDA = ["Esforço aéreo", "Tripulação"];

// Caixa e data ficam fixas na rolagem lateral; o fundo vem da linha.
const CAIXA = "sticky left-0 z-10 bg-inherit py-0 pr-0 pl-0";
const DATA = "sticky left-9 z-10 border-r border-r-slate-200 bg-inherit";
const CENTRO_CAIXA = "flex w-9 justify-center";
// O controle focado não pode parar atrás do cabeçalho e da linha da missão
// (em cima) nem da barra de seleção (embaixo): WCAG 2.4.11. Em janela baixa, a
// folga cheia não caberia na área rolável.
const FOLGA_BARRA =
   "scroll-mb-20 max-lg:[@media(min-height:400px)]:scroll-mb-32";
const FOLGA_FOCO = `scroll-mt-18 ${FOLGA_BARRA}`;
const TABELA =
   "border-separate border-spacing-0 text-center whitespace-nowrap text-slate-700 tabular-nums [--cell-px:--spacing(1.25)] lg:max-xl:[--cell-px:--spacing(1)] [&_td]:border-b [&_td]:border-b-slate-100 [&_td]:py-1";

/** Cor de sempre: sem SAGEM âmbar; com SAGEM e sem Parte 1, verde. */
function situacao({ sagem, parte1 }: EtapaItem) {
   if (!sagem) {
      return {
         cor: "bg-amber-50 hover:bg-amber-100",
         texto: parte1 ? "Falta SAGEM" : "Falta SAGEM e Parte 1",
      };
   }
   if (!parte1) {
      return {
         // Meio tom no mouse: sobre o `emerald-100`, o âmbar do texto reprova AA.
         cor: "bg-emerald-50 hover:bg-[color-mix(in_oklab,var(--color-emerald-100)_60%,var(--color-emerald-50))]",
         texto: "Falta Parte 1",
      };
   }
   return { cor: "bg-white hover:bg-slate-50", texto: undefined };
}

const Linha = memo(function Linha({
   etapa,
   missaoId,
   checked,
   podeEditar,
   catalogo,
   onToggle,
   onAbrir,
}: {
   etapa: EtapaItem;
   missaoId: number;
   checked: boolean;
   podeEditar: boolean;
   catalogo: ReturnType<typeof useFuncoes>;
   onToggle: (id: number) => void;
   onAbrir: (missaoId: number, etapaId: number) => void;
}) {
   const { cor, texto } = situacao(etapa);
   const data = isoDateToString(etapa.data);
   const trecho = `${etapa.origem}-${etapa.destino} de ${data}`;
   const ois = etapa.oi_etapas;
   const vazio = <span className="text-slate-600">–</span>;

   // A linha inteira abre o detalhe, menos quando o clique é num controle ou
   // termina uma seleção de texto. Pelo teclado, o botão da data.
   const abrirPelaLinha = (e: MouseEvent) => {
      const controle = "button, a, input, label, [data-sem-detalhe]";
      if ((e.target as Element).closest(controle)) return;
      if (window.getSelection()?.toString()) return;
      onAbrir(missaoId, etapa.id);
   };

   return (
      <TableRow
         title={texto}
         onClick={abrirPelaLinha}
         className={cn("cursor-pointer", cor)}
      >
         <TableCell className={cn(CAIXA, FOLGA_FOCO)} data-sem-detalhe>
            <div className={CENTRO_CAIXA}>
               <Checkbox
                  className={FOLGA_FOCO}
                  checked={checked}
                  onCheckedChange={() => onToggle(etapa.id)}
                  aria-label={`Selecionar etapa ${trecho}`}
               />
            </div>
         </TableCell>
         <TableCell className={DATA}>
            <button
               type="button"
               onClick={() => onAbrir(missaoId, etapa.id)}
               aria-label={`Ver detalhes da etapa ${trecho}`}
               className={cn(
                  "focus-visible:outline-primary-600 min-h-6 cursor-pointer rounded text-slate-700 focus-visible:outline-2",
                  FOLGA_FOCO
               )}
            >
               {data}
            </button>
            {texto && <span className="sr-only">{texto}</span>}
         </TableCell>
         <TableCell className="font-semibold text-slate-900 uppercase">
            {etapa.origem}
         </TableCell>
         <TableCell className="font-semibold text-slate-900 uppercase">
            {etapa.destino}
         </TableCell>
         <TableCell>{formatTime(etapa.dep)}</TableCell>
         <TableCell>{formatTime(etapa.arr)}</TableCell>
         <TableCell className="font-semibold text-slate-900">
            {minutesToTime(etapa.tvoo)}
         </TableCell>
         <TableCell>{etapa.anv}</TableCell>
         <TableCell>{etapa.pousos}</TableCell>
         <TableCell className="text-left font-medium">
            {ois.length === 0
               ? vazio
               : ois.map((oi, i) => {
                    // A cor já diz o grupo (1ª palavra): à vista, só o resto.
                    const [grupo, ...resto] = oi.esf_aer.trim().split(/\s+/);
                    return (
                       <div
                          key={i}
                          title={oi.esf_aer}
                          className={cn(
                             "relative h-5 max-w-34 min-w-full truncate leading-5 lg:max-xl:max-w-26",
                             corEsfAer(oi.esf_aer)
                          )}
                       >
                          {resto.length > 0 ? (
                             <>
                                <span className="sr-only">{grupo} </span>
                                {resto.join(" ")}
                             </>
                          ) : (
                             grupo
                          )}
                       </div>
                    );
                 })}
         </TableCell>
         <TableCell>
            {ois.length === 0
               ? vazio
               : ois.map((oi, i) => (
                    <div
                       key={i}
                       title={REGIMES[oi.reg].nome}
                       className="h-5 leading-5"
                    >
                       <span
                          aria-hidden
                          className={cn("font-bold", REGIMES[oi.reg].cor)}
                       >
                          {oi.reg.toUpperCase()}
                       </span>
                       <span className="sr-only">{REGIMES[oi.reg].nome}</span>
                       {ois.length > 1 && ` ${minutesToTime(oi.tvoo)}`}
                    </div>
                 ))}
         </TableCell>
         <TableCell>
            {ois.length === 0
               ? vazio
               : ois.map((oi, i) => (
                    <div key={i} className="h-5 leading-5 uppercase">
                       {oi.tipo_missao_cod}
                    </div>
                 ))}
         </TableCell>
         <TableCell className="w-2/5 text-left">
            <div className="flex gap-x-1.5 gap-y-0.5 lg:min-w-32 lg:flex-wrap">
               {etapa.tripulantes.length === 0
                  ? vazio
                  : ordenarTripulantes(etapa.tripulantes, catalogo.codigos).map(
                       (t) => (
                          <span
                             key={`${t.func}-${t.trig}`}
                             title={`[${t.func_bordo}]  ${t.p_g} ${t.nome_guerra}`.toUpperCase()}
                             className={cn(
                                "font-mono text-xs leading-4 font-semibold uppercase",
                                catalogo.colors(t.func).text
                             )}
                          >
                             {t.trig}
                          </span>
                       )
                    )}
            </div>
         </TableCell>
         {podeEditar && (
            <TableCell>
               {/* Editar etapa existente = `update` no backend. */}
               <Link
                  href={`/estatistica/etapas/missao/${missaoId}?etapa=${etapa.id}`}
                  prefetch={false}
                  title="Editar etapa"
                  aria-label="Editar etapa"
                  className={buttonVariants({
                     variant: "outline",
                     // A margem da esquerda é a das colunas fixas.
                     className: cn("size-[26px] scroll-ml-28 p-0", FOLGA_FOCO),
                  })}
               >
                  <HiOutlinePencil aria-hidden className="size-3.5" />
               </Link>
            </TableCell>
         )}
      </TableRow>
   );
});

/** Linha da missão: caixa, nome e observação, fixa sob o cabeçalho. */
const Faixa = memo(function Faixa({
   missao,
   marcadas,
   colunas,
   onToggle,
}: {
   missao: MissaoComEtapas;
   marcadas: number;
   colunas: number;
   onToggle: (etapaIds: number[]) => void;
}) {
   const total = missao.etapas.length;
   const nome = nomeMissao(missao.id, missao.titulo);
   const fixa =
      "sticky top-(--topo-grupo) z-20 h-8 border-b border-b-slate-300! bg-slate-200 py-0";

   return (
      <TableRow>
         <TableCell className={cn(fixa, "left-0 z-21 px-0 py-0!")}>
            <div className={CENTRO_CAIXA}>
               <Checkbox
                  className={FOLGA_BARRA}
                  // As linhas de missão se empilham sob o cabeçalho: presa ali,
                  // a caixa conta como visível mesmo coberta pela seguinte. Pelo
                  // teclado, quem rola é a primeira etapa da missão.
                  onFocus={(e) => {
                     if (!e.currentTarget.matches(":focus-visible")) return;
                     e.currentTarget
                        .closest("tbody")
                        .rows[1]?.cells[0].scrollIntoView({ block: "nearest" });
                  }}
                  checked={marcadas === total}
                  indeterminate={marcadas > 0 && marcadas < total}
                  onCheckedChange={() =>
                     onToggle(missao.etapas.map((e) => e.id))
                  }
                  aria-label={`Selecionar todas as etapas de ${nome}`}
               />
            </div>
         </TableCell>
         <th
            scope="rowgroup"
            colSpan={colunas}
            className={cn(fixa, "text-left")}
         >
            <div className="sticky left-10 flex w-max max-w-[calc(100cqw-(--spacing(14)))] items-center gap-3">
               <span
                  title={nome}
                  className={cn(
                     "shrink-0 truncate text-[13px] font-bold text-slate-900",
                     missao.obs ? "max-w-[55cqw]" : "max-w-full"
                  )}
               >
                  {nome}
               </span>
               {missao.obs && (
                  <span
                     title={missao.obs}
                     className="min-w-0 truncate rounded border border-slate-300 bg-white px-1.5 font-normal text-slate-700"
                  >
                     {missao.obs}
                  </span>
               )}
            </div>
         </th>
      </TableRow>
   );
});

/** Cabeçalho das colunas, comum à tabela e ao esqueleto. */
function Cabecalho({
   caixa,
   titulo,
   podeEditar,
}: {
   caixa: ReactNode;
   titulo: string;
   podeEditar: boolean;
}) {
   const th = cn(
      "h-8 border-b border-b-slate-300 bg-slate-50 py-0 font-semibold text-slate-600",
      titulo
   );
   return (
      <TableHeader className="normal-case">
         <TableRow>
            <TableHead className={cn(th, "left-0 z-40 px-0")}>
               <div className={CENTRO_CAIXA}>{caixa}</div>
            </TableHead>
            {COLUNAS.map((coluna) => (
               <TableHead
                  key={coluna}
                  scope="col"
                  className={cn(
                     th,
                     A_ESQUERDA.includes(coluna) ? "text-left" : "text-center",
                     coluna === "Data" &&
                        "left-9 z-40 border-r border-r-slate-200"
                  )}
               >
                  {coluna}
               </TableHead>
            ))}
            {podeEditar && (
               <TableHead scope="col" className={th}>
                  <span className="sr-only">Editar</span>
               </TableHead>
            )}
         </TableRow>
      </TableHeader>
   );
}

export function EtapasTable({
   missoes,
   selectedIds,
   onToggleEtapa,
   onToggleMissao,
   onToggleAll,
}: {
   missoes: MissaoComEtapas[];
   selectedIds: Set<number>;
   onToggleEtapa: (id: number) => void;
   onToggleMissao: (etapaIds: number[]) => void;
   onToggleAll: () => void;
}) {
   const catalogo = useFuncoes();
   const podeEditar = usePermBased().hasPerm("estatistica.etapas", "update");
   const [detalhe, setDetalhe] = useState<{
      missaoId: number;
      etapaId: number;
   } | null>(null);
   const abrirRef = useRef((missaoId: number, etapaId: number) =>
      setDetalhe({ missaoId, etapaId })
   );
   const areaRef = useRef<HTMLDivElement>(null);
   // Com rolagem lateral, o contêiner rola nos dois eixos (e é nele que o
   // cabeçalho e a missão se fixam); sem ela, quem rola é a página.
   const [rola, setRola] = useState(false);

   useLayoutEffect(() => {
      const area = areaRef.current;
      if (!area || typeof ResizeObserver === "undefined") return;
      const tabela = area.querySelector("table");
      const medidor = new ResizeObserver(() => {
         // `offsetWidth`: não desconta a barra vertical, que só existe num dos
         // modos.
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

   const ids = missoes.flatMap((m) => m.etapas.map((e) => e.id));
   const marcadas = ids.filter((id) => selectedIds.has(id)).length;
   const aberta = missoes.find((m) => m.id === detalhe?.missaoId);
   const consulta = useMissaoCompleta(detalhe?.missaoId);
   const tem = (missao?: MissaoComEtapas) =>
      missao?.etapas.some((e) => e.id === detalhe?.etapaId);
   // A lista traz só as etapas do filtro: serve até a missão inteira chegar.
   const inteira =
      consulta.data && tem(consulta.data) ? consulta.data : undefined;
   // A missão saiu da lista, ou a etapa deixou de existir: o detalhe fecha de
   // vez, sem trocar de etapa nem reabrir quando ela voltar.
   const presente = aberta && (inteira || tem(aberta));
   if (detalhe && !presente) setDetalhe(null);

   return (
      // `@container` por fora: a barra vertical da área rolável não pode mudar
      // a largura do nome da missão, senão o modo de rolagem alternaria.
      <div className="@container">
         <div
            ref={areaRef}
            role="region"
            aria-label="Etapas por missão"
            tabIndex={0}
            className={cn(
               "focus-visible:outline-primary-600 isolate rounded-b [--cabecalho:--spacing(8)] focus-visible:outline-2 focus-visible:-outline-offset-2",
               // A folga de baixo é a da barra de seleção: rolada a página até
               // o fim, o topo da área continua à vista.
               rola
                  ? "max-h-[calc(100dvh-var(--altura-topo)-(--spacing(30)))] overflow-auto [--topo-grupo:calc(var(--cabecalho)-1px)]"
                  : "[--topo-grupo:calc(var(--cabecalho)-1px-(--spacing(1)))] md:[--topo-grupo:calc(var(--cabecalho)-1px-(--spacing(2)))]"
            )}
         >
            {/* `border-separate`: a borda acompanha a célula fixa. */}
            <Table containerClassName="overflow-visible" className={TABELA}>
               <Cabecalho
                  titulo={cn(
                     "sticky z-30",
                     rola ? "top-0" : "-top-1 md:-top-2"
                  )}
                  podeEditar={podeEditar}
                  caixa={
                     <Checkbox
                        checked={ids.length > 0 && marcadas === ids.length}
                        indeterminate={marcadas > 0 && marcadas < ids.length}
                        onCheckedChange={onToggleAll}
                        aria-label="Selecionar todas as etapas exibidas"
                     />
                  }
               />
               {missoes.map((missao) => (
                  <TableBody key={missao.id} className="divide-y-0">
                     <Faixa
                        missao={missao}
                        marcadas={
                           missao.etapas.filter((e) => selectedIds.has(e.id))
                              .length
                        }
                        colunas={COLUNAS.length + (podeEditar ? 1 : 0)}
                        onToggle={onToggleMissao}
                     />
                     {missao.etapas.map((etapa) => (
                        <Linha
                           key={etapa.id}
                           etapa={etapa}
                           missaoId={missao.id}
                           checked={selectedIds.has(etapa.id)}
                           podeEditar={podeEditar}
                           catalogo={catalogo}
                           onToggle={onToggleEtapa}
                           onAbrir={abrirRef.current}
                        />
                     ))}
                  </TableBody>
               ))}
            </Table>
         </div>

         {presente && (
            <EtapaDialog
               missao={inteira ?? aberta}
               completa={!!inteira}
               consulta={consulta}
               etapaId={detalhe.etapaId}
               podeEditar={podeEditar}
               onTrocar={(etapaId) =>
                  setDetalhe({ missaoId: aberta.id, etapaId })
               }
               onClose={() => setDetalhe(null)}
            />
         )}
      </div>
   );
}

/** Espelha a tabela: cabeçalho, faixas de missão e linhas. */
export function EtapasTableSkeleton() {
   const bloco = (largura: string) => (
      <span className={cn("mx-auto block h-4 rounded bg-slate-200", largura)} />
   );
   return (
      <div role="status">
         <span className="sr-only">Carregando etapas…</span>
         <div aria-hidden className="animate-pulse overflow-hidden rounded-b">
            <Table containerClassName="overflow-hidden" className={TABELA}>
               <Cabecalho
                  titulo=""
                  podeEditar={false}
                  caixa={bloco("size-5")}
               />
               {[6, 8, 4].map((linhas, m) => (
                  <TableBody key={m} className="divide-y-0">
                     <TableRow className="bg-slate-200">
                        <TableCell colSpan={COLUNAS.length + 1} className="h-8">
                           <span className="ml-10 block h-4 w-20 rounded bg-slate-300" />
                        </TableCell>
                     </TableRow>
                     {Array.from({ length: linhas }, (_, i) => (
                        <TableRow key={i}>
                           <TableCell className={CAIXA}>
                              <div className={CENTRO_CAIXA}>
                                 {bloco("size-5")}
                              </div>
                           </TableCell>
                           {COLUNAS.map((coluna) => (
                              <TableCell key={coluna} className="h-[35px]">
                                 {bloco(
                                    A_ESQUERDA.includes(coluna) ? "w-32" : "w-9"
                                 )}
                              </TableCell>
                           ))}
                        </TableRow>
                     ))}
                  </TableBody>
               ))}
            </Table>
         </div>
      </div>
   );
}
