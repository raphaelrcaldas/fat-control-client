"use client";

import { useState } from "react";
import { MESES_ABREV, minutesToTime } from "@/../utils/dateHandler";
import { NativeSelect } from "@/components/ui/native-select";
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
   AnvHorasResponse,
   AnvMesData,
} from "services/routes/estatistica/horasAnv";
import { Barras } from "../../components/Barras";
import { SecaoCard } from "../../components/SecaoCard";
import { num } from "../../utils";

/** Horas e pousos de um mês ou de um total: empilhados na tabela, lado a lado
 *  nas barras. Sem nenhum dos dois, só o traço. */
function Numeros({ tvoo, pousos, barra }: AnvMesData & { barra?: boolean }) {
   const horasCls = barra ? "w-16 text-right" : "block";
   const pousosCls = cn(
      "font-normal text-slate-600",
      barra ? "w-14 text-right" : "block"
   );

   if (!tvoo && !pousos) {
      return (
         <>
            <span className="sr-only">sem voo nem pouso</span>
            <span aria-hidden className={cn(horasCls, "font-normal")}>
               –
            </span>
            {barra && (
               <span aria-hidden className={pousosCls}>
                  –
               </span>
            )}
         </>
      );
   }

   return (
      <>
         <span className={horasCls}>
            {minutesToTime(tvoo)}
            <span className="sr-only"> de voo, </span>
         </span>
         <span className={pousosCls}>
            {num(pousos)}
            <span className="sr-only">
               {pousos === 1 ? " pouso" : " pousos"}
            </span>
         </span>
      </>
   );
}

/** Frota em tabela; no celular, uma aeronave (ou a frota) por vez, em barras. */
export function MesAMes({
   dados: { items, total_meses, total_tvoo, total_pousos, ano_ref },
}: {
   dados: AnvHorasResponse & { ano_ref: number };
}) {
   const [matricula, setMatricula] = useState("");
   const frota = {
      matricula: "",
      meses: total_meses,
      total_tvoo,
      total_pousos,
   };
   // Aeronave que não existe no ano exibido volta para a frota.
   const escolhida = items.find((a) => a.matricula === matricula) ?? frota;
   const maior = Math.max(...escolhida.meses.map((m) => m.tvoo), 1);
   const hoje = new Date();
   const mesAtual = ano_ref === hoje.getFullYear() ? hoje.getMonth() : -1;

   return (
      <SecaoCard
         titulo="Mês a mês"
         controle={
            <div className="w-44 md:hidden">
               <NativeSelect
                  aria-label="Aeronave"
                  value={escolhida.matricula}
                  onChange={(e) => setMatricula(e.target.value)}
               >
                  <option value="">Toda a frota</option>
                  {items.map((a) => (
                     <option key={a.matricula} value={a.matricula}>
                        {a.matricula} ({minutesToTime(a.total_tvoo)})
                     </option>
                  ))}
               </NativeSelect>
            </div>
         }
      >
         <div className="text-xs md:hidden">
            <div
               aria-hidden
               className="flex justify-end px-3.5 pt-3 text-slate-600"
            >
               <span className="w-16 text-right">Horas</span>
               <span className="w-14 text-right">Pousos</span>
            </div>
            <Barras
               className="gap-y-2 pt-2 [--nome:--spacing(7)] [--valor:--spacing(30)]"
               itens={escolhida.meses.map((m, i) => ({
                  nome: MESES_ABREV[i],
                  valor: <Numeros {...m} barra />,
                  largura: (m.tvoo / maior) * 100,
               }))}
            />
            <p className="mx-3.5 flex justify-between border-t border-slate-200 py-2.5 font-semibold text-slate-900 tabular-nums">
               <span>Total</span>
               <span className="flex">
                  <Numeros
                     tvoo={escolhida.total_tvoo}
                     pousos={escolhida.total_pousos}
                     barra
                  />
               </span>
            </p>
         </div>
         {/* `tabIndex`: sem ele o teclado não rola a tabela. */}
         <div
            role="region"
            aria-label="Horas de voo por aeronave e mês"
            tabIndex={0}
            className="focus-visible:outline-primary-600 max-h-[70vh] overflow-auto focus-visible:outline-2 max-md:hidden"
         >
            <Table
               containerClassName="overflow-x-visible"
               className="text-right whitespace-nowrap text-slate-700 tabular-nums [--cell-px:--spacing(1.5)] lg:[--cell-px:--spacing(2.25)]"
            >
               <caption className="sr-only">
                  Horas de voo e pousos por aeronave, por mês, em {ano_ref}
               </caption>
               <TableHeader className="sticky top-0 z-10 [&_th]:shadow-[inset_0_-1px_0_var(--color-slate-200)]">
                  <TableRow>
                     <TableHead className="sticky left-0 pl-4 text-left">
                        Aeronave
                     </TableHead>
                     {MESES_ABREV.map((mes, i) => (
                        <TableHead
                           key={mes}
                           className={cn(
                              i === mesAtual && "bg-primary-50 text-primary-700"
                           )}
                        >
                           {mes}
                        </TableHead>
                     ))}
                     <TableHead className="border-l border-slate-300 pr-4">
                        Total
                     </TableHead>
                  </TableRow>
               </TableHeader>
               <TableBody>
                  {[...items, frota].map((a, linha) => (
                     <TableRow
                        key={a.matricula}
                        className={cn(
                           a.matricula ? "font-medium" : "bg-gray-50 font-bold",
                           linha === items.length - 1 && "border-slate-300"
                        )}
                     >
                        <th
                           scope="row"
                           className={cn(
                              "sticky left-0 py-2 pr-2 pl-4 text-left font-medium text-slate-900",
                              a.matricula ? "bg-background" : "bg-gray-50"
                           )}
                        >
                           {a.matricula || "Total"}
                        </th>
                        {a.meses.map((m, i) => (
                           <TableCell
                              key={i}
                              className={cn(
                                 i === mesAtual && "bg-primary-50",
                                 !m.tvoo && !m.pousos && "text-slate-500"
                              )}
                           >
                              <Numeros {...m} />
                           </TableCell>
                        ))}
                        <TableCell className="border-l border-slate-300 pr-4 font-bold text-slate-900">
                           <Numeros
                              tvoo={a.total_tvoo}
                              pousos={a.total_pousos}
                           />
                        </TableCell>
                     </TableRow>
                  ))}
               </TableBody>
            </Table>
         </div>
         <p className="border-t border-slate-200 px-3.5 py-2.5 text-xs text-slate-600 md:px-4">
            <span className="max-md:hidden">
               Em cima, horas voadas; embaixo, pousos.{" "}
            </span>
            Só entram voos com esforço aéreo lançado.
         </p>
      </SecaoCard>
   );
}
