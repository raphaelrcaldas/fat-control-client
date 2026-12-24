import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeadCell,
   TableRow,
   Badge,
} from "flowbite-react";
import { isoDateToString } from "utils/dateHandler";
import { MdCalendarToday, MdLocationOn, MdAttachMoney } from "react-icons/md";
import { FaBed } from "react-icons/fa";
import { Pernoite } from "services/routes/cegep/missoes";

interface MisPntsTableProps {
   pernoites: Pernoite[];
   acDeslocSede: boolean;
   total: number;
}

export function MisPntsTable({
   pernoites,
   acDeslocSede,
   total,
}: MisPntsTableProps) {
   return (
      <div>
         <div className="overflow-x-auto rounded border border-slate-200 shadow-md">
            <Table
               className="text-center"
               theme={{
                  root: { base: "text-xs" },
                  head: {
                     cell: {
                        base: "border-b border-slate-200 bg-white px-2 py-2.5 sm:px-4",
                     },
                  },
                  body: { cell: { base: "px-2 py-2.5 sm:px-4" } },
               }}
            >
               <TableHead>
                  <TableRow>
                     <TableHeadCell className="">
                        <div className="flex items-center justify-center gap-1.5">
                           <MdCalendarToday />
                           Chegada
                        </div>
                     </TableHeadCell>
                     <TableHeadCell className="">
                        <div className="flex items-center justify-center gap-1.5">
                           <MdCalendarToday />
                           Saída
                        </div>
                     </TableHeadCell>
                     <TableHeadCell className="">
                        <div className="flex items-center justify-center gap-1.5">
                           <MdLocationOn />
                           Localidade
                        </div>
                     </TableHeadCell>
                     <TableHeadCell className="">Dias</TableHeadCell>
                     <TableHeadCell className="">Diárias</TableHeadCell>
                     <TableHeadCell className="">Acrésc. Desloc</TableHeadCell>
                     <TableHeadCell className="">
                        <div className="flex items-center justify-center gap-1.5">
                           <MdAttachMoney />
                           SubTotal
                        </div>
                     </TableHeadCell>
                  </TableRow>
               </TableHead>
               <TableBody className="divide-y divide-slate-200">
                  {pernoites.map((pnt) => {
                     const ini = isoDateToString(pnt.data_ini);
                     const fim = isoDateToString(pnt.data_fim);
                     const ac_desloc = pnt.acrec_desloc ? 95 : 0;

                     return (
                        <TableRow key={pnt.id}>
                           <TableCell className="font-mono text-gray-700">
                              {ini}
                           </TableCell>
                           <TableCell className="font-mono text-gray-700">
                              {fim}
                           </TableCell>
                           <TableCell>
                              <div className="flex flex-col items-center">
                                 <span className="font-semibold text-gray-800">
                                    {pnt.cidade.nome}-{pnt.cidade.uf}
                                 </span>
                              </div>
                           </TableCell>
                           <TableCell className="font-mono">
                              {pnt.custo?.dias ?? 0}
                           </TableCell>
                           <TableCell>
                              <div className="flex flex-col items-center gap-1 font-mono">
                                 {(pnt.custo?.vals ?? []).map((val, i) => {
                                    const qtd = Number(val.qtd).toFixed(1);
                                    const valor = Number(
                                       val.valor
                                    ).toLocaleString("pt-BR", {
                                       style: "currency",
                                       currency: "BRL",
                                    });

                                    return (
                                       <div
                                          className="bg-primary-100 rounded border border-current/30 px-2 py-0.5 text-xs font-medium text-nowrap text-slate-600"
                                          key={i}
                                       >
                                          {qtd} × {valor}
                                       </div>
                                    );
                                 })}
                              </div>
                           </TableCell>
                           <TableCell>
                              <span className="font-mono text-gray-800">
                                 {ac_desloc > 0
                                    ? Number(ac_desloc).toLocaleString(
                                         "pt-BR",
                                         {
                                            style: "currency",
                                            currency: "BRL",
                                         }
                                      )
                                    : "-"}
                              </span>
                           </TableCell>
                           <TableCell>
                              <span className="rounded border border-current/30 bg-green-50 px-2 py-0.5 font-mono font-bold text-nowrap text-green-700">
                                 {Number(
                                    pnt.custo?.subtotal ?? 0
                                 ).toLocaleString("pt-BR", {
                                    style: "currency",
                                    currency: "BRL",
                                 })}
                              </span>
                           </TableCell>
                        </TableRow>
                     );
                  })}
               </TableBody>
            </Table>
         </div>

         {/* Footer com totais */}
         <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-3 md:gap-3">
            <div className="border-primary-200 bg-primary-100 rounded border px-3 py-2.5 shadow-sm">
               <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-600">
                     Total de Dias
                  </span>
                  <span className="text-primary-700 text-sm font-bold">
                     {pernoites.reduce(
                        (acc, pnt) => acc + (pnt.custo?.dias || 0),
                        0
                     )}{" "}
                     dias
                  </span>
               </div>
            </div>

            <div className="rounded border border-green-300 bg-emerald-100 px-3 py-2.5 shadow-sm">
               <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-gray-600">
                     Acresc. Desloc. Sede
                  </span>
                  <span className="font-mono text-sm text-green-700">
                     {acDeslocSede
                        ? Number(95).toLocaleString("pt-BR", {
                             style: "currency",
                             currency: "BRL",
                          })
                        : Number(0).toLocaleString("pt-BR", {
                             style: "currency",
                             currency: "BRL",
                          })}
                  </span>
               </div>
            </div>

            <div className="bg-primary-600 rounded px-3 py-2.5 shadow-md">
               <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-white uppercase">
                     Valor Total
                  </span>
                  <span className="font-mono text-sm text-white">
                     {Number(total).toLocaleString("pt-BR", {
                        style: "currency",
                        currency: "BRL",
                     })}
                  </span>
               </div>
            </div>
         </div>
      </div>
   );
}
