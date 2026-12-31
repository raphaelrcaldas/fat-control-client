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
   IndicadoresResponse,
   Metricas,
} from "services/routes/estatistica/indicadores";
import { SecaoCard } from "../../components/SecaoCard";
import { COLUNA_FIXA, num } from "../../utils";

interface Linha {
   key: keyof Metricas;
   label: string;
   unidade?: string;
   fmt?: (n: number) => string;
   /** Último do grupo: linha divisória mais forte abaixo. */
   fimDoGrupo?: boolean;
}

const LINHAS: Linha[] = [
   { key: "tvoo", label: "Horas voadas", fmt: minutesToTime },
   { key: "etapas", label: "Etapas" },
   { key: "pousos", label: "Pousos", fimDoGrupo: true },
   { key: "pax", label: "Passageiros" },
   { key: "carga", label: "Carga", unidade: "kg", fimDoGrupo: true },
   { key: "comb", label: "Combustível", unidade: "L" },
   {
      key: "lub",
      label: "Lubrificante",
      unidade: "L",
      fmt: (n) => num(n, 1),
   },
   {
      key: "comb_transf",
      label: "Comb. transferido",
      unidade: "L",
      fimDoGrupo: true,
   },
   { key: "pqd", label: "PQD lançados" },
   { key: "heavy_qtd", label: "Heavy" },
   { key: "cds_qtd", label: "CDS" },
   { key: "peso_lancado", label: "Carga lançada", unidade: "kg" },
];

const texto = ({ fmt = num }: Linha, n: number) => (n > 0 ? fmt(n) : "–");

/** Todos os indicadores em tabela. Em tela estreita rola para o lado, com o nome
 *  do indicador fixo. */
export function MesAMes({
   dados: { mensal, totais, ano_ref },
}: {
   dados: IndicadoresResponse;
}) {
   const hoje = new Date();
   const mesAtual = ano_ref === hoje.getFullYear() ? hoje.getMonth() : -1;

   return (
      <SecaoCard titulo="Mês a mês">
         {/* `tabIndex`: sem ele o teclado não rola até os últimos meses. */}
         <div
            role="region"
            aria-label="Indicadores mês a mês"
            tabIndex={0}
            className="focus-visible:outline-primary-600 overflow-x-auto focus-visible:outline-2"
         >
            <Table
               containerClassName="overflow-x-visible"
               className="text-right whitespace-nowrap text-slate-700 tabular-nums [--cell-px:--spacing(2.25)]"
            >
               <TableHeader>
                  <TableRow>
                     <TableHead
                        className={cn(COLUNA_FIXA, "pl-3.5 text-left md:pl-4")}
                     >
                        Indicador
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
                  {LINHAS.map((l) => (
                     <TableRow
                        key={l.key}
                        className={cn(l.fimDoGrupo && "border-slate-300")}
                     >
                        <th
                           scope="row"
                           className={cn(
                              COLUNA_FIXA,
                              "bg-background py-2 pr-2 pl-3.5 text-left font-medium text-slate-900 md:pl-4"
                           )}
                        >
                           {l.label}{" "}
                           {l.unidade && (
                              <span className="font-normal text-slate-600">
                                 {l.unidade}
                              </span>
                           )}
                        </th>
                        {mensal.map((m, i) => (
                           <TableCell
                              key={m.mes}
                              className={cn(
                                 i === mesAtual && "bg-primary-50",
                                 !m[l.key] && "text-slate-500"
                              )}
                           >
                              {texto(l, m[l.key])}
                           </TableCell>
                        ))}
                        <TableCell className="border-l border-slate-300 pr-4 font-bold text-slate-900">
                           {texto(l, totais[l.key])}
                        </TableCell>
                     </TableRow>
                  ))}
               </TableBody>
            </Table>
         </div>
      </SecaoCard>
   );
}
