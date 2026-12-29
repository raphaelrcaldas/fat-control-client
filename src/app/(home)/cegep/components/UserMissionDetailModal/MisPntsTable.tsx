import { isoDateToString } from "utils/dateHandler";
import { realCurrency, umaCasa } from "utils/financeiro";
import { contar } from "utils/plural";
import { Pernoite } from "services/routes/cegep/missoes";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";

export function MisPntsTable({
   pernoites,
   semCusto,
}: {
   pernoites: Pernoite[];
   /** Cache inválido: os zeros da API não são valores. */
   semCusto: boolean;
}) {
   const linhas = pernoites.map((pnt) => {
      const custo = semCusto ? undefined : pnt.custo;
      return {
         id: pnt.id,
         local: `${pnt.cidade.nome}-${pnt.cidade.uf}`,
         ini: isoDateToString(pnt.data_ini),
         fim: isoDateToString(pnt.data_fim),
         dias: custo?.dias,
         diarias: custo?.vals.map(
            (v) => `${umaCasa(v.qtd)} × ${realCurrency(v.valor)}`
         ),
         desloc: custo?.ac_desloc ? realCurrency(custo.ac_desloc) : null,
         subtotal: custo ? realCurrency(custo.subtotal) : "–",
      };
   });

   return (
      <>
         <Table
            containerClassName="hidden md:block"
            className="tabular-nums [--cell-px:--spacing(3.5)]"
         >
            <TableHeader className="border-b border-slate-200 normal-case">
               <TableRow>
                  <TableHead>Localidade</TableHead>
                  <TableHead className="text-center">Chegada</TableHead>
                  <TableHead className="text-center">Saída</TableHead>
                  <TableHead className="text-right">Dias</TableHead>
                  <TableHead>Diárias</TableHead>
                  <TableHead className="text-right">Deslocamento</TableHead>
                  <TableHead className="text-right">Subtotal</TableHead>
               </TableRow>
            </TableHeader>
            <TableBody>
               {linhas.map((l) => (
                  <TableRow key={l.id}>
                     <TableCell className="font-semibold text-slate-900">
                        {l.local}
                     </TableCell>
                     <TableCell className="text-center">{l.ini}</TableCell>
                     <TableCell className="text-center">{l.fim}</TableCell>
                     <TableCell className="text-right">
                        {l.dias ?? "–"}
                     </TableCell>
                     <TableCell className="whitespace-nowrap text-slate-700">
                        {l.diarias?.length
                           ? l.diarias.map((d) => <div key={d}>{d}</div>)
                           : "–"}
                     </TableCell>
                     <TableCell className="text-right">
                        {l.desloc ?? "–"}
                     </TableCell>
                     <TableCell className="text-right font-semibold whitespace-nowrap text-green-700">
                        {l.subtotal}
                     </TableCell>
                  </TableRow>
               ))}
            </TableBody>
         </Table>

         <ul className="divide-y divide-slate-200 text-xs tabular-nums md:hidden">
            {linhas.map((l) => (
               <li key={l.id} className="space-y-1 px-3 py-2.5">
                  <div className="flex justify-between gap-2 font-semibold">
                     <span className="min-w-0 text-slate-900">{l.local}</span>
                     <span className="whitespace-nowrap text-green-700">
                        {l.subtotal}
                     </span>
                  </div>
                  <div className="text-slate-500">
                     {l.ini} a {l.fim}
                     {l.dias !== undefined &&
                        ` · ${contar(l.dias, ["dia", "dias"])}`}
                  </div>
                  <div className="flex flex-wrap gap-x-2 text-slate-700">
                     {l.diarias?.map((d) => (
                        <span key={d} className="font-medium">
                           {d}
                        </span>
                     ))}
                     {l.desloc && (
                        <span className="text-slate-500">
                           + {l.desloc} de deslocamento
                        </span>
                     )}
                  </div>
               </li>
            ))}
         </ul>
      </>
   );
}
