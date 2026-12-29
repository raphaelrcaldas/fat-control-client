import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import type { ResumoMensal } from "services/routes/estatistica/relatorioMensal";
import { Tempo } from "./DataRelatorio";

export function TotaisMensais({
   resumo,
   titulo,
}: {
   resumo: ResumoMensal;
   titulo: string;
}) {
   return (
      <div
         role="region"
         aria-label={`${titulo}: totais por período`}
         tabIndex={0}
         className="focus-visible:outline-primary-600 overflow-x-auto focus-visible:relative focus-visible:z-20 focus-visible:outline-2"
      >
         <Table
            containerClassName="overflow-visible"
            className="text-center whitespace-nowrap text-slate-800 tabular-nums [--cell-px:--spacing(0.5)] sm:[--cell-px:--spacing(1.5)]"
         >
            <TableHeader className="border-b border-slate-200">
               <TableRow>
                  {[
                     "Período",
                     "Horas",
                     "Diurno",
                     "Noturno",
                     "NVG",
                     "Pousos",
                  ].map((nome) => (
                     <TableHead
                        key={nome}
                        title={
                           nome === "Noturno"
                              ? "Noturno (inclui NVG)"
                              : undefined
                        }
                     >
                        {nome}
                     </TableHead>
                  ))}
               </TableRow>
            </TableHeader>
            <TableBody className="divide-slate-200">
               {[
                  { periodo: "Mês", metricas: resumo.total },
                  { periodo: "Ano", metricas: resumo.acumulado_ano },
                  { periodo: "Geral", metricas: resumo.acumulado_geral },
               ].map(({ periodo, metricas }) => (
                  <TableRow key={periodo}>
                     <TableCell className="font-semibold text-slate-900">
                        {periodo}
                     </TableCell>
                     <TableCell className="font-bold text-slate-900">
                        <Tempo minutos={metricas.tvoo} />
                     </TableCell>
                     {[metricas.diurno, metricas.noturno, metricas.nvg].map(
                        (valor, i) => (
                           <TableCell key={i}>
                              <Tempo minutos={valor} />
                           </TableCell>
                        )
                     )}
                     <TableCell>{metricas.pousos}</TableCell>
                  </TableRow>
               ))}
            </TableBody>
         </Table>
      </div>
   );
}
