"use client";

import { HiChevronRight } from "react-icons/hi";

import { DataList, DetailSection } from "@/components/detalhe/DetailSection";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/Skeleton";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { OperacaoDetail } from "services/routes/ops/operacoes";
import { formatNaiveDate, minutesToTime } from "utils/dateHandler";
import { realCurrency } from "utils/financeiro";
import { contar, type Termo } from "utils/plural";
import { SeboTabela } from "./SeboAba";

const nf = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });
const lista = new Intl.ListFormat("pt-BR");

interface Indicador {
   label: string;
   /** `null`: o dado não veio. Diferente de zero. */
   valor: number | null | undefined;
   texto?: string;
   unidade?: string;
   apoio?: string;
   carregando?: boolean;
}

const termo = (n: number, t: Termo) => (n > 0 ? contar(n, t) : undefined);

/** Zero sai da grade para a frase "Sem registro"; o que não veio fica nela
 *  como "Indisponível", porque dizer que não houve seria outra coisa. */
function Indicadores({
   kpis,
   comEfetivo,
   efetivo,
   efetivoCarregando,
}: {
   kpis: OperacaoDetail["kpis"];
   comEfetivo: boolean;
   efetivo: number | undefined;
   efetivoCarregando: boolean;
}) {
   const lancadas =
      kpis.heavy_qtd == null || kpis.cds_qtd == null
         ? null
         : kpis.heavy_qtd + kpis.cds_qtd;

   const todos: Indicador[] = [
      {
         label: "Horas voadas",
         valor: kpis.horas,
         texto: minutesToTime(kpis.horas),
      },
      {
         label: "Etapas",
         valor: kpis.etapas,
         apoio: termo(kpis.missoes, ["missão", "missões"]),
      },
      {
         label: "Aeronaves",
         valor: kpis.anv,
         apoio: termo(kpis.modelos, ["modelo", "modelos"]),
      },
      ...(comEfetivo
         ? [
              {
                 label: "Efetivo",
                 valor: efetivo,
                 apoio: efetivo === 1 ? "militar" : "militares",
                 carregando: efetivoCarregando,
              },
           ]
         : []),
      { label: "Pax transportados", valor: kpis.pax },
      { label: "Carga transportada", valor: kpis.carga, unidade: "kg" },
      { label: "Combustível consumido", valor: kpis.comb, unidade: "L" },
      { label: "Lubrificante consumido", valor: kpis.lub, unidade: "L" },
      { label: "PQDs lançados", valor: kpis.pqd },
      {
         label: "Cargas lançadas",
         valor: lancadas,
         apoio:
            lancadas && kpis.peso_lancado != null
               ? `${nf.format(kpis.heavy_qtd)} Heavy / ${nf.format(kpis.cds_qtd)} CDS · ${nf.format(kpis.peso_lancado)} kg`
               : undefined,
      },
      {
         label: "Combustível transferido",
         valor: kpis.comb_transf,
         unidade: "L",
      },
   ];
   const zerados = todos.filter((i) => !i.carregando && i.valor === 0);
   const naGrade = todos.filter((i) => !zerados.includes(i));
   // Sem o efetivo falta um indicador: o último ocupa o resto da linha.
   const resto = comEfetivo
      ? undefined
      : cn(
           naGrade.length % 2 === 1 && "col-span-2",
           ["md:col-span-1", "md:col-span-4", "md:col-span-3", "md:col-span-2"][
              naGrade.length % 4
           ]
        );

   return (
      <>
         {efetivoCarregando && (
            <span role="status" className="sr-only">
               Carregando o efetivo…
            </span>
         )}
         <dl className="grid grid-cols-2 overflow-hidden rounded border-t border-l border-slate-200 text-xs empty:hidden md:grid-cols-4">
            {naGrade.map((i, n) => (
               <div
                  key={i.label}
                  className={cn(
                     "min-w-0 border-r border-b border-slate-200 px-3 py-2",
                     n === naGrade.length - 1 && resto
                  )}
               >
                  <dt className="text-slate-500">{i.label}</dt>
                  <dd className="flex flex-wrap items-baseline gap-x-1.5 text-slate-500">
                     {i.carregando ? (
                        <Skeleton className="my-1 h-5 w-10" />
                     ) : i.valor == null ? (
                        <span className="text-sm leading-7 font-medium text-amber-700">
                           Indisponível
                        </span>
                     ) : (
                        <>
                           <b className="text-lg text-slate-900 tabular-nums">
                              {i.texto ?? nf.format(i.valor)}
                              {i.unidade && ` ${i.unidade}`}
                           </b>
                           {i.apoio}
                        </>
                     )}
                  </dd>
               </div>
            ))}
         </dl>
         {zerados.length > 0 && (
            <p className="text-xs text-slate-500">
               Sem registro:{" "}
               {lista.format(
                  zerados.map((i, n) =>
                     // Sigla (PQDs) não perde a maiúscula no meio da frase.
                     n === 0 || /^[A-Z]{2}/.test(i.label)
                        ? i.label
                        : i.label.toLowerCase()
                  )
               )}
               .
            </p>
         )}
      </>
   );
}

/** A barra compara as categorias entre si: a maior é 100%, não o total. */
function Esforco({ esforco }: { esforco: OperacaoDetail["esforco"] }) {
   const { rows, total_etapas, total_horas } = esforco;
   const maior = Math.max(...rows.map((r) => r.horas));

   return (
      <Table className="text-slate-700 [--cell-px:--spacing(2)] sm:[--cell-px:--spacing(3.5)]">
         <TableHeader>
            <TableRow>
               <TableHead>Categoria</TableHead>
               <TableHead className="text-right">Etapas</TableHead>
               <TableHead className="text-right">Horas</TableHead>
            </TableRow>
         </TableHeader>
         <TableBody>
            {rows.map((r) => (
               <TableRow key={r.esf_aer_id}>
                  <TableCell className="w-full max-w-0">
                     <span className="block truncate" title={r.descricao}>
                        {r.descricao}
                     </span>
                     <span
                        aria-hidden
                        className="bg-primary-400 mt-1 block h-[3px] rounded-full"
                        style={{
                           width: `${maior > 0 ? (r.horas / maior) * 100 : 0}%`,
                        }}
                     />
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                     {r.etapas}
                  </TableCell>
                  <TableCell className="text-right font-bold text-slate-900 tabular-nums">
                     {minutesToTime(r.horas)}
                  </TableCell>
               </TableRow>
            ))}
            <TableRow className="bg-slate-50 font-bold text-slate-900">
               <TableCell>Total</TableCell>
               <TableCell className="text-right tabular-nums">
                  {total_etapas}
               </TableCell>
               <TableCell className="text-right tabular-nums">
                  {minutesToTime(total_horas)}
               </TableCell>
            </TableRow>
         </TableBody>
      </Table>
   );
}

export function ResumoAba({
   op,
   comEfetivo,
   efetivo,
   efetivoCarregando,
   onVerSebo,
}: {
   op: OperacaoDetail;
   /** Pode ver o efetivo. */
   comEfetivo: boolean;
   /** Militares na operação; ausente se não veio. */
   efetivo: number | undefined;
   efetivoCarregando: boolean;
   onVerSebo: () => void;
}) {
   const { sebo } = op;
   const caixa = "overflow-hidden rounded border border-slate-200";

   return (
      <>
         <DetailSection title="Dados">
            <DataList
               items={[
                  {
                     label: "Período",
                     value: `${formatNaiveDate(op.data_inicio)} – ${formatNaiveDate(op.data_fim)} · ${contar(op.dias, ["dia", "dias"])}`,
                  },
                  {
                     label: "Cidade-sede",
                     value: op.cidade && `${op.cidade.nome} - ${op.cidade.uf}`,
                  },
                  { label: "Documento", value: op.documento_referencia },
                  {
                     label: "Valor para diárias",
                     value:
                        op.valor_diarias != null &&
                        realCurrency(op.valor_diarias),
                  },
                  {
                     label: "Aberta em",
                     value: formatNaiveDate(op.created_at),
                  },
               ]}
            />
            {op.obs && (
               <div className="text-xs">
                  <p className="text-slate-500">Observações</p>
                  <p className="mt-0.5 max-w-[82ch] wrap-anywhere whitespace-pre-line text-slate-900">
                     {op.obs}
                  </p>
               </div>
            )}
         </DetailSection>
         <DetailSection title="Indicadores">
            <Indicadores
               kpis={op.kpis}
               comEfetivo={comEfetivo}
               efetivo={efetivo}
               efetivoCarregando={efetivoCarregando}
            />
         </DetailSection>
         <div
            className={cn(
               "border-border grid border-t lg:items-start lg:[&>section]:border-t-0!",
               sebo && "lg:grid-cols-2"
            )}
         >
            <DetailSection
               title="Esforço aéreo"
               description="de onde vieram as horas"
            >
               {op.esforco.rows.length === 0 ? (
                  <p className="text-xs text-slate-500">
                     Nenhum esforço aéreo registrado nas etapas associadas.
                  </p>
               ) : (
                  <div className={caixa}>
                     <Esforco esforco={op.esforco} />
                  </div>
               )}
            </DetailSection>
            {sebo && (
               <DetailSection
                  title="Pau de sebo"
                  description={
                     sebo.length > 5 ? "5 primeiros" : "por horas voadas"
                  }
                  actions={
                     sebo.length > 0 && (
                        <Button
                           variant="ghost"
                           size="xs"
                           className="text-primary-700"
                           onClick={onVerSebo}
                        >
                           Ver todos
                           <HiChevronRight aria-hidden />
                        </Button>
                     )
                  }
               >
                  {sebo.length === 0 ? (
                     <p className="text-xs text-slate-500">
                        Nenhuma tripulação registrada nas etapas associadas.
                     </p>
                  ) : (
                     <div className={caixa}>
                        <SeboTabela rows={sebo.slice(0, 5)} comFuncao />
                     </div>
                  )}
               </DetailSection>
            )}
         </div>
      </>
   );
}
