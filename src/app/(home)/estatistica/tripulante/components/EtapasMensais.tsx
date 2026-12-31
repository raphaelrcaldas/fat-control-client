import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { formatTime } from "utils/dateHandler";
import type { EtapaMensal } from "services/routes/estatistica/relatorioMensal";
import { DataRelatorio, Tempo } from "./DataRelatorio";

// Mesma ordem do relatório do SAGEM, para conferir um ao lado do outro. DEP e
// PSO não existem lá e ficam no fim.
const COLUNAS = [
   "Data",
   "Tipo",
   "Matrícula",
   "Origem",
   "Destino",
   "Função",
   "Diurno",
   "Noturno",
   "NVG",
   "Horas",
   "Pousos",
   "DEP",
   "PSO",
];

/* Colunas fixas da rolagem lateral, opacas sobre o miolo que passa por baixo.
   Data é a primeira e fica sempre à esquerda. Horas está no meio da tabela: fica
   à direita até a posição dela aparecer e, rolada além, para ao lado da Data
   (`left-20` é a largura da Data). */
const FIXAS: Record<string, string> = {
   Data: "sticky left-0 z-10 w-20 min-w-20 max-lg:shadow-[6px_0_6px_-6px_rgb(0_0_0/0.3)]",
   Horas: "sticky right-0 left-20 z-10 max-lg:shadow-[-6px_0_6px_-6px_rgb(0_0_0/0.3),6px_0_6px_-6px_rgb(0_0_0/0.3)]",
};

export function EtapasMensais({
   etapas,
   titulo,
}: {
   etapas: EtapaMensal[];
   titulo: string;
}) {
   return (
      <div
         role="region"
         aria-label={`${titulo}: etapas do mês`}
         tabIndex={0}
         className="focus-visible:outline-primary-600 overflow-x-auto focus-visible:relative focus-visible:z-20 focus-visible:outline-2"
      >
         {/* `border-separate`: exigido pelo WebKit nas células fixas. */}
         <Table
            containerClassName="overflow-visible"
            className="border-separate border-spacing-0 text-center whitespace-nowrap text-slate-800 tabular-nums [--cell-px:--spacing(2)] lg:[--cell-px:--spacing(1.5)] xl:[--cell-px:--spacing(2)]"
         >
            <TableHeader>
               <TableRow>
                  {COLUNAS.map((coluna) => (
                     <TableHead
                        key={coluna}
                        title={
                           coluna === "Noturno"
                              ? "Noturno (inclui NVG)"
                              : undefined
                        }
                        className={cn(
                           "border-b border-slate-200",
                           FIXAS[coluna]
                        )}
                     >
                        {coluna}
                     </TableHead>
                  ))}
               </TableRow>
            </TableHeader>
            <TableBody className="divide-y-0 [&_td]:border-b [&_td]:border-slate-200 [&_tr:last-child_td]:border-b-0">
               {etapas.map((etapa) => (
                  <TableRow key={etapa.id} className="hover:bg-gray-50">
                     <TableCell className={cn("bg-inherit", FIXAS.Data)}>
                        <DataRelatorio data={etapa.data} />
                     </TableCell>
                     <TableCell className="uppercase">{etapa.modelo}</TableCell>
                     <TableCell>{etapa.anv}</TableCell>
                     <TableCell className="uppercase">{etapa.origem}</TableCell>
                     <TableCell className="uppercase">
                        {etapa.destino}
                     </TableCell>
                     <TableCell className="font-semibold uppercase">
                        {etapa.funcoes
                           .map((funcao) => funcao.func_bordo)
                           .join(", ")}
                     </TableCell>
                     {[etapa.diurno, etapa.noturno, etapa.nvg].map(
                        (valor, i) => (
                           <TableCell key={i}>
                              <Tempo minutos={valor} />
                           </TableCell>
                        )
                     )}
                     <TableCell
                        className={cn(
                           "bg-inherit font-bold text-slate-900",
                           FIXAS.Horas
                        )}
                     >
                        <Tempo minutos={etapa.tvoo} />
                     </TableCell>
                     <TableCell>{etapa.pousos}</TableCell>
                     <TableCell>{formatTime(etapa.dep)}</TableCell>
                     <TableCell>{formatTime(etapa.arr)}</TableCell>
                  </TableRow>
               ))}
            </TableBody>
         </Table>
      </div>
   );
}
