"use client";

import { LinhaLista } from "@/components/lista/MilitarRow";
import { Skeleton } from "@/components/ui/Skeleton";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import type { OrgTheme } from "@/lib/orgTheme";
import type { UserActionLog } from "services/routes/logs";
import { formatDateTimeFull, formatDateTimeShort } from "utils/dateHandler";
import {
   appDoLogin,
   EtiquetaAcao,
   Militar,
   Origem,
   PontoDeOrigem,
   Unidade,
} from "./acoes";

const COLUNAS = ["Data/Hora", "Usuário", "Unidade", "Ação", "Origem"];
const LINHAS_DO_ESQUELETO = Array.from({ length: 10 }, (_, i) => i);

/** Em linhas únicas no celular e em tabela a partir de `md`. Sem `logs`, o
 *  esqueleto das duas. */
export function LogsTable({
   logs,
   temas,
   onOpen,
}: {
   logs?: UserActionLog[];
   /** Tema de cada organização, pela sigla. */
   temas: Record<string, OrgTheme>;
   onOpen: (log: UserActionLog) => void;
}) {
   return (
      <div role={logs ? undefined : "status"}>
         {!logs && <span className="sr-only">Carregando logs…</span>}

         <ul className="divide-y divide-slate-100 md:hidden">
            {logs
               ? logs.map((log) => {
                    const app = appDoLogin(log);
                    const { p_g, nome_guerra, unidade } = log.user;
                    return (
                       <li key={log.id}>
                          <button
                             type="button"
                             aria-haspopup="dialog"
                             onClick={() => onOpen(log)}
                             className="focus-visible:outline-primary-600 flex w-full items-center gap-2 px-3 py-1.5 text-left text-xs leading-4 text-slate-700 outline-none focus-visible:outline-[2px] focus-visible:-outline-offset-2 focus-visible:[outline-style:solid] active:bg-slate-50"
                          >
                             <span className="shrink-0 font-mono text-slate-500 tabular-nums">
                                {formatDateTimeShort(log.timestamp)}
                             </span>
                             <span
                                className="min-w-0 flex-1 truncate font-medium"
                                title={`${p_g} ${nome_guerra}`.toUpperCase()}
                             >
                                <Militar user={log.user} />
                             </span>
                             <Unidade sigla={unidade} tema={temas[unidade]} />
                             <span className="flex w-2 shrink-0">
                                {app && (
                                   <>
                                      <PontoDeOrigem app={app} />
                                      <span className="sr-only">{app}</span>
                                   </>
                                )}
                             </span>
                          </button>
                       </li>
                    );
                 })
               : LINHAS_DO_ESQUELETO.map((i) => (
                    <li key={i} aria-hidden className="flex gap-2 px-3 py-1.5">
                       <Skeleton className="h-4 w-20" />
                       <Skeleton className="h-4 flex-1" />
                       <Skeleton className="h-4 w-14" />
                    </li>
                 ))}
         </ul>

         <div className="hidden md:block">
            <Table className="[--cell-px:--spacing(2)] xl:[--cell-px:--spacing(3.5)]">
               <TableHeader>
                  <TableRow>
                     {COLUNAS.map((coluna) => (
                        <TableHead key={coluna}>{coluna}</TableHead>
                     ))}
                     <TableHead className="w-12">
                        <span className="sr-only">Detalhes</span>
                     </TableHead>
                  </TableRow>
               </TableHeader>
               <TableBody>
                  {logs
                     ? logs.map((log) => {
                          const { p_g, nome_guerra, unidade } = log.user;
                          const quando = formatDateTimeFull(log.timestamp);
                          return (
                             <LinhaLista
                                key={log.id}
                                nome={`${p_g} ${nome_guerra} em ${quando}`}
                                onOpen={() => onOpen(log)}
                             >
                                <TableCell className="whitespace-nowrap tabular-nums">
                                   {quando}
                                </TableCell>
                                <TableCell
                                   className="w-1/4 max-w-0 truncate font-medium text-slate-900"
                                   title={`${p_g} ${nome_guerra}`.toUpperCase()}
                                >
                                   <Militar user={log.user} />
                                </TableCell>
                                <TableCell className="whitespace-nowrap text-slate-700">
                                   <Unidade
                                      sigla={unidade}
                                      tema={temas[unidade]}
                                   />
                                </TableCell>
                                <TableCell>
                                   <EtiquetaAcao acao={log.action} />
                                </TableCell>
                                <TableCell className="w-1/4 max-w-0 text-slate-700">
                                   <Origem log={log} />
                                </TableCell>
                             </LinhaLista>
                          );
                       })
                     : LINHAS_DO_ESQUELETO.map((i) => (
                          <TableRow key={i} aria-hidden>
                             {COLUNAS.map((coluna) => (
                                <TableCell key={coluna}>
                                   <Skeleton className="h-5 w-16" />
                                </TableCell>
                             ))}
                             <TableCell>
                                <Skeleton className="size-[26px]" />
                             </TableCell>
                          </TableRow>
                       ))}
               </TableBody>
            </Table>
         </div>
      </div>
   );
}
