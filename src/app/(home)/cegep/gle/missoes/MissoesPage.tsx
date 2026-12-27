"use client";

import Link from "next/link";
import { HiChevronRight } from "react-icons/hi";
import { TbClipboardList } from "react-icons/tb";

import { LinhaLista } from "@/components/lista/MilitarRow";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import type { useMissoesGle } from "@/hooks/queries/useGle";
import type { MissaoGleResumo } from "services/routes/cegep/gleMissoes";
import { formatNaiveDate } from "utils/dateHandler";
import { contar } from "utils/plural";

import { EsqueletoLista } from "@/components/lista/EsqueletoLista";

const COLUNAS = [
   "Descrição",
   "Período",
   "Localidades",
   "Militares",
   "% do soldo",
];

const periodo = (m: MissaoGleResumo) =>
   `${formatNaiveDate(m.primeira_data)} – ${formatNaiveDate(m.ultima_data)}`;

/** As apurações salvas da unidade: reconhecer e reabrir. */
export function MissoesPage({
   consulta,
}: {
   consulta: ReturnType<typeof useMissoesGle>;
}) {
   const { data, isError, isFetching, error, refetch } = consulta;

   return (
      <div className="space-y-2 pt-2">
         {isError && data && (
            <StaleNotice onRetry={refetch} retrying={isFetching} />
         )}
         {isError && !data ? (
            <ErrorState
               title="Não foi possível carregar as missões"
               error={error}
               onRetry={refetch}
               retrying={isFetching}
            />
         ) : !data ? (
            <EsqueletoLista nome="as missões" colunas={COLUNAS} />
         ) : data.length === 0 ? (
            <EmptyState
               icon={TbClipboardList}
               title="Nenhuma missão salva"
               description="Crie uma missão para registrar os períodos em localidade especial e apurar o valor devido a cada militar."
            />
         ) : (
            <div className="overflow-clip rounded border border-slate-200 bg-white shadow-sm">
               <ul className="divide-y divide-slate-100 md:hidden">
                  {data.map((m) => (
                     <li key={m.id}>
                        <Link
                           href={`/cegep/gle/missoes/${m.id}`}
                           className="focus-visible:ring-primary flex items-center gap-2 px-3.5 py-2 text-xs text-slate-600 outline-hidden focus-visible:ring-2 focus-visible:ring-inset active:bg-slate-50"
                        >
                           <span className="min-w-0 flex-1">
                              <span className="flex gap-2 font-bold text-slate-900">
                                 <span
                                    className="min-w-0 flex-1 truncate"
                                    title={m.descricao}
                                 >
                                    {m.descricao}
                                 </span>
                                 <span>{m.percentual}</span>
                              </span>
                              <span className="block">
                                 {periodo(m)} ·{" "}
                                 {contar(m.total_militares, [
                                    "militar",
                                    "militares",
                                 ])}
                              </span>
                              <span
                                 className="block truncate"
                                 title={m.localidades.join(", ")}
                              >
                                 {m.localidades.join(", ")}
                              </span>
                           </span>
                           <HiChevronRight
                              aria-hidden
                              className="size-4 shrink-0 text-slate-400"
                           />
                        </Link>
                     </li>
                  ))}
               </ul>
               <Table
                  containerClassName="max-md:hidden"
                  className="text-slate-700 [--cell-px:--spacing(3.5)]"
               >
                  <TableHeader>
                     <TableRow>
                        {COLUNAS.map((coluna) => (
                           <TableHead key={coluna}>{coluna}</TableHead>
                        ))}
                        <TableHead className="w-16">
                           <span className="sr-only">Detalhes</span>
                        </TableHead>
                     </TableRow>
                  </TableHeader>
                  <TableBody>
                     {data.map((m) => (
                        <LinhaLista
                           key={m.id}
                           nome={m.descricao}
                           href={`/cegep/gle/missoes/${m.id}`}
                        >
                           <TableCell className="w-1/4 max-w-0">
                              <span
                                 className="block truncate font-bold text-slate-900"
                                 title={m.descricao}
                              >
                                 {m.descricao}
                              </span>
                           </TableCell>
                           <TableCell className="whitespace-nowrap">
                              {periodo(m)}
                           </TableCell>
                           <TableCell className="w-1/3 max-w-0">
                              <span
                                 className="block truncate"
                                 title={m.localidades.join(", ")}
                              >
                                 {m.localidades.join(", ")}
                              </span>
                           </TableCell>
                           <TableCell className="tabular-nums">
                              {m.total_militares}
                           </TableCell>
                           <TableCell className="font-bold text-slate-900 tabular-nums">
                              {m.percentual}
                           </TableCell>
                        </LinhaLista>
                     ))}
                  </TableBody>
               </Table>
            </div>
         )}
      </div>
   );
}
