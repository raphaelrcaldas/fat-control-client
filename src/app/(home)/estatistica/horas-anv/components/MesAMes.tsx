import { MESES_ABREV, minutesToTime } from "@/../utils/dateHandler";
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
import { SecaoCard } from "../../components/SecaoCard";
import { COLUNA_FIXA, num } from "../../utils";

/** Horas e pousos de um mês ou de um total, empilhados. Sem nenhum dos dois, só
 *  o traço. */
function Numeros({ tvoo, pousos }: AnvMesData) {
   if (!tvoo && !pousos) {
      return (
         <>
            <span className="sr-only">sem voo nem pouso</span>
            <span aria-hidden className="block font-normal">
               –
            </span>
         </>
      );
   }

   return (
      <>
         <span className="block">
            {minutesToTime(tvoo)}
            <span className="sr-only"> de voo, </span>
         </span>
         <span className="block font-normal text-slate-600">
            {num(pousos)}
            <span className="sr-only">
               {pousos === 1 ? " pouso" : " pousos"}
            </span>
         </span>
      </>
   );
}

/** Frota em tabela. Em tela estreita rola para o lado, com a aeronave fixa. */
export function MesAMes({
   dados: { items, total_meses, total_tvoo, total_pousos, ano_ref },
}: {
   dados: AnvHorasResponse & { ano_ref: number };
}) {
   const frota = {
      matricula: "",
      meses: total_meses,
      total_tvoo,
      total_pousos,
   };
   // Dia Zulu, como a data da etapa.
   const hoje = new Date();
   const mesAtual = ano_ref === hoje.getUTCFullYear() ? hoje.getUTCMonth() : -1;

   return (
      <SecaoCard titulo="Mês a mês">
         {/* `tabIndex`: sem ele o teclado não rola a tabela. */}
         <div
            role="region"
            aria-label="Horas de voo por aeronave e mês"
            tabIndex={0}
            className="focus-visible:outline-primary-600 max-h-[70vh] overflow-auto focus-visible:outline-2"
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
                     <TableHead
                        className={cn(COLUNA_FIXA, "pl-3.5 text-left md:pl-4")}
                     >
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
                              COLUNA_FIXA,
                              "py-2 pr-2 pl-3.5 text-left font-medium text-slate-900 md:pl-4",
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
            Em cima, horas voadas; embaixo, pousos. Só entram voos com esforço
            aéreo lançado.
         </p>
      </SecaoCard>
   );
}
