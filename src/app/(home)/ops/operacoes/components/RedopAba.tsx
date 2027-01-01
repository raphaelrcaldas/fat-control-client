"use client";

import { useState } from "react";

import { useToast } from "@/app/context/toast";
import { DateFilterInput } from "@/components/DateFilterInput";
import { Alert } from "@/components/ui/alert";
import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/Skeleton";
import { StaleNotice } from "@/components/ui/StaleNotice";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { useGravarHoraRedop } from "@/hooks/queries/useOperacoes";
import { useRedop } from "@/hooks/queries/useRedop";
import { cn } from "@/lib/utils";
import type { OperacaoDetail } from "services/routes/ops/operacoes";
import type {
   RedopReferencia,
   RedopTotais,
   RedopVoo,
} from "services/routes/ops/redop";
import {
   addDays,
   dateToIso,
   extractTime,
   isDataIsoValida,
   isoDateToShort,
   isoStrToDate,
   minutesToTime,
   todayUtcIso,
} from "utils/dateHandler";
import { contar } from "utils/plural";
import { Consumo } from "./Consumo";

const QUADRO = "overflow-hidden rounded border border-slate-200";
const TITULO = "px-3 py-2 text-xs font-semibold text-slate-900";
const TABELA =
   "table-fixed text-center text-slate-700 tabular-nums [--cell-px:--spacing(3)]";
const LINHA = "h-9 hover:bg-gray-50 [&>td]:py-0";

const nf = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

type Periodo = Pick<OperacaoDetail, "data_inicio" | "data_fim">;

/** O dia seguinte ao último: às 00:00Z dele o último dia se fecha. */
const ultimaData = (op: Periodo) =>
   dateToIso(addDays(isoStrToDate(op.data_fim), 1));

/** Hoje; da operação que já acabou, a última data. */
export function dataInicial(op: Periodo): string {
   const fim = ultimaData(op);
   const hoje = todayUtcIso();
   const data = hoje > fim ? fim : hoje;
   return data < op.data_inicio ? op.data_inicio : data;
}

const dataHora = (iso: string) =>
   `${isoDateToShort(iso.slice(0, 10))} ${extractTime(iso)}Z`;

/** As que costumam faltar só aparecem quando houve. */
const LINHAS: {
   label: string;
   valor: (t: RedopTotais) => number;
   horas?: boolean;
   seHouver?: boolean;
}[] = [
   { label: "Horas voadas", valor: (t) => t.horas, horas: true },
   { label: "Voos", valor: (t) => t.voos },
   { label: "Etapas", valor: (t) => t.etapas },
   { label: "Pax", valor: (t) => t.pax },
   { label: "Carga (kg)", valor: (t) => t.carga },
   { label: "Combustível (L)", valor: (t) => t.comb },
   { label: "Lubrificante (L)", valor: (t) => t.lub },
   { label: "PQDs lançados", valor: (t) => t.pqd, seHouver: true },
   {
      label: "Cargas lançadas",
      valor: (t) => t.cargas_lancadas,
      seHouver: true,
   },
   { label: "Peso lançado (kg)", valor: (t) => t.peso_lancado, seHouver: true },
   {
      label: "Comb. transf. (L)",
      valor: (t) => t.comb_transf,
      seHouver: true,
   },
];

const trecho = (v: RedopVoo) =>
   `${v.origem} → ${v.destino}, ${dataHora(v.inicio)} (${v.anv})`;

function Voos({ voos }: { voos: RedopVoo[] }) {
   return (
      <>
         <ul className="divide-y divide-slate-100 border-t border-slate-200 md:hidden">
            {voos.map((v) => (
               <li key={v.id} className="space-y-0.5 px-3 py-2 text-xs">
                  <p className="flex justify-between gap-2 font-bold text-slate-900">
                     <span>
                        {v.origem} → {v.destino}
                     </span>
                     <span className="tabular-nums">
                        {minutesToTime(v.tvoo)}
                     </span>
                  </p>
                  <p className="flex justify-between gap-2 text-slate-500 tabular-nums">
                     <span>
                        {isoDateToShort(v.inicio.slice(0, 10))} ·{" "}
                        {extractTime(v.inicio)} – {extractTime(v.fim)}
                     </span>
                     <span>{v.anv}</span>
                  </p>
                  <p className="text-slate-500 tabular-nums">
                     Comb <Consumo valor={v.comb} /> L · Lub{" "}
                     <Consumo valor={v.lub} /> L
                  </p>
               </li>
            ))}
         </ul>
         <Table containerClassName="max-md:hidden" className={TABELA}>
            <TableHeader>
               <TableRow>
                  {[
                     "Data",
                     "Origem",
                     "Destino",
                     "Dep",
                     "Pso",
                     "T. voo",
                     "Anv",
                     "Comb (L)",
                     "Lub (L)",
                  ].map((coluna) => (
                     <TableHead key={coluna}>{coluna}</TableHead>
                  ))}
               </TableRow>
            </TableHeader>
            <TableBody>
               {voos.map((v) => (
                  <TableRow key={v.id} className={LINHA}>
                     <TableCell>
                        {isoDateToShort(v.inicio.slice(0, 10))}
                     </TableCell>
                     <TableCell className="font-bold text-slate-900">
                        {v.origem}
                     </TableCell>
                     <TableCell className="font-bold text-slate-900">
                        {v.destino}
                     </TableCell>
                     <TableCell>{extractTime(v.inicio)}</TableCell>
                     <TableCell>{extractTime(v.fim)}</TableCell>
                     <TableCell className="font-bold text-slate-900">
                        {minutesToTime(v.tvoo)}
                     </TableCell>
                     <TableCell>{v.anv}</TableCell>
                     <TableCell>
                        <Consumo valor={v.comb} />
                     </TableCell>
                     <TableCell>
                        <Consumo valor={v.lub} />
                     </TableCell>
                  </TableRow>
               ))}
            </TableBody>
         </Table>
      </>
   );
}

export function RedopAba({
   op,
   data: dataEscolhida,
   onData,
   podeGravarHora,
}: {
   op: OperacaoDetail;
   /** `null`: a inicial da operação. */
   data: string | null;
   onData: (data: string) => void;
   /** Sem isso, a hora escolhida vale só nesta visita à aba. */
   podeGravarHora: boolean;
}) {
   const { push } = useToast();
   const gravarHora = useGravarHoraRedop(op.id, () =>
      push({ message: "A hora do REDOP não foi gravada", type: "error" })
   );
   const [horaLocal, setHoraLocal] = useState<string | null>(null);
   const fim = ultimaData(op);
   const naOperacao = (valor: string) =>
      isDataIsoValida(valor) && valor >= op.data_inicio && valor <= fim;
   const ref: RedopReferencia = {
      // O período da operação pode mudar depois da escolha.
      data:
         dataEscolhida && naOperacao(dataEscolhida)
            ? dataEscolhida
            : dataInicial(op),
      hora: horaLocal ?? op.redop_referencia?.slice(0, 5) ?? "00:00",
   };
   const { data, isError, isFetching, isPlaceholderData, error, refetch } =
      useRedop(op.id, ref);
   // Hora em digitação: consulta e grava só ao concluir.
   const [hora, setHora] = useState<string | null>(null);

   function concluirHora() {
      setHora(null);
      if (!hora) return;
      setHoraLocal(hora);
      // Igual à da tela, mas não à gravada: a gravação anterior falhou.
      const gravada = op.redop_referencia?.slice(0, 5) ?? "00:00";
      if (podeGravarHora && (hora !== ref.hora || hora !== gravada))
         gravarHora.mutate(hora);
   }

   return (
      <>
         <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-200 px-3 py-2.5">
            <Label htmlFor="redop-data">Referência (Z)</Label>
            <div className="flex gap-2">
               <div className="w-36">
                  <DateFilterInput
                     id="redop-data"
                     value={ref.data}
                     min={op.data_inicio}
                     max={fim}
                     aoConcluir
                     onCommit={(valor) => {
                        if (!naOperacao(valor)) return false;
                        onData(valor);
                        return true;
                     }}
                  />
               </div>
               <div className="w-24">
                  <Input
                     type="time"
                     className="h-8.5"
                     aria-label="Hora de referência, em Zulu"
                     value={hora ?? ref.hora}
                     onChange={(e) => setHora(e.target.value)}
                     onKeyDown={(e) => e.key === "Enter" && concluirHora()}
                     onBlur={concluirHora}
                  />
               </div>
            </div>
         </div>

         {!data ? (
            isError ? (
               <ErrorState
                  embedded
                  title="Não foi possível carregar o REDOP"
                  error={error}
                  onRetry={refetch}
                  retrying={isFetching}
               />
            ) : (
               <div role="status" className="space-y-3 p-3">
                  <span className="sr-only">Carregando o REDOP…</span>
                  <div aria-hidden className="space-y-3">
                     <Skeleton className="h-75 w-full" />
                     <Skeleton className="h-36 w-full" />
                  </div>
               </div>
            )
         ) : (
            <div
               aria-busy={isPlaceholderData}
               className={cn(
                  "space-y-3 p-3 transition-opacity",
                  isPlaceholderData && "opacity-50"
               )}
            >
               {isError && (
                  <StaleNotice
                     role={isPlaceholderData ? "alert" : "status"}
                     message="Não foi possível carregar esta referência"
                     onRetry={refetch}
                     retrying={isFetching}
                  />
               )}
               {data.incompletos.length > 0 && (
                  <Alert tone="warning">
                     {contar(data.incompletos.length, [
                        "voo ficou fora",
                        "voos ficaram fora",
                     ])}{" "}
                     das somas porque falta um trecho na operação:{" "}
                     {data.incompletos.map(trecho).join("; ")}.
                  </Alert>
               )}
               {data.acumulado.sem_comb > 0 && (
                  <Alert tone="warning">
                     {contar(data.acumulado.sem_comb, [
                        "voo do acumulado está",
                        "voos do acumulado estão",
                     ])}{" "}
                     sem combustível informado
                     {data.dia.sem_comb > 0 && ` (${data.dia.sem_comb} no dia)`}
                     : o total é parcial.
                  </Alert>
               )}

               <section className={QUADRO}>
                  <h3 className={TITULO}>Totais</h3>
                  <Table className={TABELA}>
                     <TableHeader>
                        <TableRow>
                           <TableHead className="w-34 text-left sm:w-auto">
                              <span className="sr-only">Indicador</span>
                           </TableHead>
                           <TableHead>No dia</TableHead>
                           <TableHead>Acumulado</TableHead>
                        </TableRow>
                     </TableHeader>
                     <TableBody>
                        {LINHAS.filter(
                           (l) => !l.seHouver || l.valor(data.acumulado) > 0
                        ).map(({ label, valor, horas }) => (
                           <TableRow key={label} className={LINHA}>
                              <TableCell className="text-left font-medium whitespace-nowrap">
                                 {label}
                              </TableCell>
                              {[data.dia, data.acumulado].map((t, i) => (
                                 <TableCell
                                    key={i}
                                    className="font-bold text-slate-900"
                                 >
                                    {horas
                                       ? minutesToTime(valor(t))
                                       : nf.format(valor(t))}
                                 </TableCell>
                              ))}
                           </TableRow>
                        ))}
                     </TableBody>
                  </Table>
               </section>

               <section className={QUADRO}>
                  <h3 className={TITULO}>Voos do dia</h3>
                  {data.voos_dia.length > 0 ? (
                     <Voos voos={data.voos_dia} />
                  ) : (
                     <p className="border-t border-slate-200 px-3 py-4 text-xs text-slate-500">
                        Nenhum voo pousou nas 24 horas até a referência.
                     </p>
                  )}
               </section>

               {data.em_andamento.length > 0 && (
                  <p className="text-xs text-slate-600">
                     Em andamento na referência, fora das somas:{" "}
                     {data.em_andamento.map(trecho).join("; ")}.
                  </p>
               )}
            </div>
         )}
      </>
   );
}
