import { HiChevronRight } from "react-icons/hi";
import { Missao } from "services/routes/cegep/missoes";
import { ComissWithMiss } from "services/routes/cegep/comiss";
import { formatNaiveDate } from "utils/dateHandler";
import { realCurrency, umaCasa } from "utils/financeiro";
import { contar } from "utils/plural";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { SectionWrapper } from "../../../components/SectionWrapper";
import {
   SituacaoCustoAviso,
   textoSituacaoCusto,
} from "../../../components/SituacaoCustoAviso";

const DESTAQUE = "font-semibold text-slate-900";
const DISCRETO = "text-slate-500";
// O `after` cobre a linha (`relative`), que assim é toda ela o botão.
const LINHA =
   "cursor-pointer text-left uppercase outline-none after:absolute after:inset-0 focus-visible:after:ring-2 focus-visible:after:ring-primary focus-visible:after:ring-inset";
const SETA = <HiChevronRight aria-hidden className="size-4 text-slate-400" />;

export function ComissMissoesList({
   comiss,
   onShowDetail,
}: {
   comiss: ComissWithMiss;
   onShowDetail: (mis: Missao) => void;
}) {
   const periodo = !!comiss.dias_cumprir;
   const linhas = (comiss.missoes ?? []).map((m) => {
      const documento = `${m.tipo_doc} ${m.n_doc}`.toUpperCase();
      return {
         id: m.id,
         documento,
         desc: m.desc,
         afast: formatNaiveDate(m.afast),
         regres: formatNaiveDate(m.regres),
         dias: m.dias ?? 0,
         diarias: umaCasa(m.diarias ?? 0),
         valor: realCurrency(m.valor_total ?? 0),
         aviso: (
            <SituacaoCustoAviso
               situacao={m.situacao_custo}
               variant="icone"
               className="mr-1 align-text-bottom"
            />
         ),
         botao: {
            type: "button" as const,
            onClick: () => onShowDetail(m),
            "aria-label": `Ver custo da ${documento}`,
            // O `after` cobre a linha: o texto do mouse tem de vir daqui.
            title: [m.desc?.toUpperCase(), textoSituacaoCusto(m.situacao_custo)]
               .filter(Boolean)
               .join(" · "),
         },
      };
   });

   return (
      <SectionWrapper
         title="Missões Relacionadas"
         semRecuo
         action={
            <span className="text-xs text-slate-500">
               {contar(linhas.length, ["missão", "missões"])}
            </span>
         }
      >
         {linhas.length === 0 ? (
            <div className="border-t border-slate-200 p-6 text-center text-xs text-gray-500">
               Nenhuma missão adicionada
            </div>
         ) : (
            <>
               <Table
                  containerClassName="hidden border-t border-slate-200 md:block"
                  className="[--cell-px:--spacing(3)] [&_td:first-child]:pl-3.5 [&_th:first-child]:pl-3.5"
               >
                  <TableHeader className="border-b border-slate-200 normal-case">
                     <TableRow>
                        <TableHead>Documento</TableHead>
                        <TableHead>Descrição</TableHead>
                        <TableHead className="text-center">
                           Afastamento
                        </TableHead>
                        <TableHead className="text-center">Regresso</TableHead>
                        <TableHead className="text-right">Dias</TableHead>
                        <TableHead className="text-right">Diárias</TableHead>
                        <TableHead className="text-right">Valor</TableHead>
                        <TableHead />
                     </TableRow>
                  </TableHeader>
                  <TableBody className="tabular-nums">
                     {linhas.map((l) => (
                        <TableRow
                           key={l.id}
                           className="relative hover:bg-slate-50"
                        >
                           <TableCell className="py-2.5 whitespace-nowrap">
                              <button
                                 {...l.botao}
                                 className={`${LINHA} ${DESTAQUE}`}
                              >
                                 {l.documento}
                              </button>
                           </TableCell>
                           <TableCell className="w-full max-w-0 truncate text-slate-700 uppercase">
                              {l.desc}
                           </TableCell>
                           <TableCell className="text-center text-slate-600">
                              {l.afast}
                           </TableCell>
                           <TableCell className="text-center text-slate-600">
                              {l.regres}
                           </TableCell>
                           <TableCell
                              className={`text-right whitespace-nowrap ${periodo ? DESTAQUE : DISCRETO}`}
                           >
                              {periodo && l.aviso}
                              {l.dias}
                           </TableCell>
                           <TableCell className="text-right text-slate-500">
                              {l.diarias}
                           </TableCell>
                           <TableCell
                              className={`text-right whitespace-nowrap ${periodo ? DISCRETO : DESTAQUE}`}
                           >
                              {!periodo && l.aviso}
                              {l.valor}
                           </TableCell>
                           <TableCell>{SETA}</TableCell>
                        </TableRow>
                     ))}
                  </TableBody>
               </Table>

               <ul className="divide-y divide-slate-200 border-t border-slate-200 text-xs tabular-nums md:hidden">
                  {linhas.map((l) => {
                     const dias = contar(l.dias, ["dia", "dias"]);
                     return (
                        <li
                           key={l.id}
                           className="relative flex items-center gap-2 px-3 py-2.5 hover:bg-slate-50"
                        >
                           <div className="min-w-0 flex-1">
                              <button
                                 {...l.botao}
                                 className={`${LINHA} block w-full truncate`}
                              >
                                 <span className={`mr-2 ${DESTAQUE}`}>
                                    {l.documento}
                                 </span>
                                 <span className="text-slate-600">
                                    {l.desc}
                                 </span>
                              </button>
                              <div className="mt-1 flex justify-between gap-2">
                                 <span className="text-slate-600">
                                    {l.afast} a {l.regres}
                                 </span>
                                 <span className="whitespace-nowrap">
                                    {l.aviso}
                                    <span
                                       className={periodo ? DISCRETO : DESTAQUE}
                                    >
                                       {l.valor}
                                    </span>{" "}
                                    <span
                                       className={periodo ? DESTAQUE : DISCRETO}
                                    >
                                       ({dias})
                                    </span>
                                 </span>
                              </div>
                           </div>
                           {SETA}
                        </li>
                     );
                  })}
               </ul>
            </>
         )}
      </SectionWrapper>
   );
}
