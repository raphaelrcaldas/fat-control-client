import { minutesToTime } from "@/../utils/dateHandler";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { IndicadoresResponse } from "services/routes/estatistica/indicadores";
import { type Barra, Barras } from "../../components/Barras";
import { SecaoCard } from "../../components/SecaoCard";
import { COLUNA_FIXA, num, pct } from "../../utils";

const REGIMES = { d: "Diurno", n: "Noturno", v: "NVG" };

/** Itens em Tipo de missão: 3 linhas em 2 colunas, a altura do Regime. */
const MAX_TIPOS = 6;

/** Horas do ano por regime, tipo de missão e aeronave. */
export function Producao({
   dados: { totais, por_regime, por_tipo_missao, por_aeronave },
}: {
   dados: IndicadoresResponse;
}) {
   const horas = (nome: string, tvoo: number): Barra => ({
      nome,
      valor: minutesToTime(tvoo),
      largura: pct(tvoo, totais.tvoo),
      percentual: true,
   });

   const tipos = por_tipo_missao.map((t) =>
      horas(`${t.cod} ${t.desc}`, t.tvoo)
   );
   if (tipos.length > MAX_TIPOS) {
      const resto = por_tipo_missao.slice(MAX_TIPOS - 1);
      const tvoo = resto.reduce((soma, t) => soma + t.tvoo, 0);
      tipos.splice(MAX_TIPOS - 1, resto.length, {
         ...horas(`Outros (${resto.length})`, tvoo),
         neutra: true,
      });
   }

   return (
      <>
         <div className="grid gap-2 xl:grid-cols-[3fr_7fr]">
            <SecaoCard titulo="Regime de voo">
               <Barras
                  className="[--nome:--spacing(13)]"
                  itens={Object.entries(REGIMES).map(([reg, nome]) =>
                     horas(
                        nome,
                        por_regime.find((r) => r.reg === reg)?.tvoo ?? 0
                     )
                  )}
               />
            </SecaoCard>
            <SecaoCard titulo="Tipo de missão">
               <Barras
                  className="[--nome:--spacing(36)] md:auto-cols-fr md:grid-flow-col md:grid-rows-3"
                  itens={tipos}
               />
            </SecaoCard>
         </div>

         <SecaoCard titulo="Produção por aeronave">
            {/* `tabIndex`: sem ele o teclado não rola a tabela. */}
            <div
               role="region"
               aria-label="Produção por aeronave"
               tabIndex={0}
               className="focus-visible:outline-primary-600 overflow-x-auto focus-visible:outline-2"
            >
               <Table
                  containerClassName="overflow-x-visible"
                  className="text-right whitespace-nowrap text-slate-700 tabular-nums [--cell-px:--spacing(3)] md:[--cell-px:--spacing(4)]"
               >
                  <TableHeader>
                     <TableRow>
                        <TableHead className={cn(COLUNA_FIXA, "text-left")}>
                           Anv
                        </TableHead>
                        <TableHead className="text-left">Proj.</TableHead>
                        <TableHead>Etapas</TableHead>
                        <TableHead>Horas</TableHead>
                        <TableHead>Pousos</TableHead>
                        <TableHead>Carga kg</TableHead>
                        <TableHead>PAX</TableHead>
                        <TableHead>Part.</TableHead>
                     </TableRow>
                  </TableHeader>
                  <TableBody>
                     {por_aeronave.map((a) => (
                        <TableRow key={a.anv}>
                           <TableCell
                              className={cn(
                                 COLUNA_FIXA,
                                 "bg-background text-left font-bold text-slate-900"
                              )}
                           >
                              {a.anv}
                           </TableCell>
                           <TableCell className="text-left">
                              {a.projeto}
                           </TableCell>
                           <TableCell>{num(a.etapas)}</TableCell>
                           <TableCell>{minutesToTime(a.tvoo)}</TableCell>
                           <TableCell>{num(a.pousos)}</TableCell>
                           <TableCell>{num(a.carga)}</TableCell>
                           <TableCell>{num(a.pax)}</TableCell>
                           <TableCell>
                              {num(pct(a.tvoo, totais.tvoo), 1)}%
                           </TableCell>
                        </TableRow>
                     ))}
                  </TableBody>
               </Table>
            </div>
         </SecaoCard>
      </>
   );
}
