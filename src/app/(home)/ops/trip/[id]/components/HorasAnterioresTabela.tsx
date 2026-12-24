/** Saldo por projeto; com permissão de editar, ações por linha. */

import {
   Button,
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeadCell,
   TableRow,
} from "flowbite-react";
import { HiPencil, HiTrash } from "react-icons/hi";
import type { HorasAntLinha } from "services/routes/ops/horasAnteriores";
import {
   formatDateFull,
   isoDateToString,
   minutesToTime,
} from "utils/dateHandler";

export const idEditarLinha = (projeto: string) => `horas-ant-editar-${projeto}`;
export const idRemoverLinha = (projeto: string) =>
   `horas-ant-remover-${projeto}`;

/** Colunas numéricas: largura do conteúdo, sem quebrar. */
const COL_FIXA = "w-px px-0.5 text-right whitespace-nowrap sm:px-4";
/** O selo só desce para baixo do nome quando não cabe ao lado. */
const COL_PROJETO = "pr-0 pl-2.5 sm:px-4";
const COL_ACOES = "w-px pr-2 pl-1 sm:px-4";
/** Alvo de 24×24px. */
const BOTAO_ACAO = "h-[24px] w-[24px] p-0";

interface HorasAnterioresTabelaProps {
   linhas: HorasAntLinha[];
   podeEditar: boolean;
   /** Gravação em voo: as ações ficam travadas. */
   ocupado: boolean;
   onEditar: (linha: HorasAntLinha) => void;
   onRemover: (linha: HorasAntLinha) => void;
}

export function HorasAnterioresTabela({
   linhas,
   podeEditar,
   ocupado,
   onEditar,
   onRemover,
}: HorasAnterioresTabelaProps) {
   return (
      <Table
         aria-label="Horas anteriores por projeto"
         theme={{ root: { base: "text-xs" } }}
      >
         <TableHead>
            <TableRow>
               <TableHeadCell className={`${COL_PROJETO} normal-case`}>
                  Projeto
               </TableHeadCell>
               <TableHeadCell className={`${COL_FIXA} normal-case`}>
                  <span className="sm:hidden">Totais</span>
                  <span className="hidden sm:inline">Horas totais</span>
               </TableHeadCell>
               <TableHeadCell className={`${COL_FIXA} normal-case`}>
                  <span className="sm:hidden">No ano</span>
                  <span className="hidden sm:inline">Horas no ano</span>
               </TableHeadCell>
               <TableHeadCell className={`${COL_FIXA} normal-case`}>
                  Último voo
               </TableHeadCell>
               {podeEditar && (
                  <TableHeadCell className={COL_ACOES}>
                     <span className="sr-only">Ações</span>
                  </TableHeadCell>
               )}
            </TableRow>
         </TableHead>
         <TableBody className="divide-y divide-slate-100">
            {linhas.map((linha) => {
               const modelo = linha.modelo.toUpperCase();
               return (
                  <TableRow key={linha.projeto}>
                     <TableCell className={`max-w-0 ${COL_PROJETO}`}>
                        <span className="flex flex-wrap items-center gap-x-0.5 gap-y-0.5 sm:gap-x-2">
                           <span
                              className="max-w-full truncate font-semibold text-gray-900"
                              title={modelo}
                           >
                              {modelo}
                           </span>
                           {linha.is_sim && (
                              <span
                                 title="Simulador"
                                 className="shrink-0 rounded bg-slate-100 px-1 py-0.5 text-[10px] font-semibold tracking-wide text-slate-700 ring-1 ring-slate-200 ring-inset sm:px-1.5"
                              >
                                 SIM
                              </span>
                           )}
                        </span>
                     </TableCell>
                     <TableCell
                        className={`${COL_FIXA} font-semibold text-gray-900 tabular-nums`}
                     >
                        {minutesToTime(linha.min_total)}
                     </TableCell>
                     <TableCell
                        className={`${COL_FIXA} text-gray-700 tabular-nums`}
                     >
                        {minutesToTime(linha.min_ano)}
                     </TableCell>
                     <TableCell
                        className={`${COL_FIXA} text-gray-700 tabular-nums`}
                     >
                        {linha.ultimo_voo ? (
                           <>
                              <span className="sm:hidden">
                                 {isoDateToString(linha.ultimo_voo)}
                              </span>
                              <span className="hidden sm:inline">
                                 {formatDateFull(linha.ultimo_voo)}
                              </span>
                           </>
                        ) : (
                           "—"
                        )}
                     </TableCell>
                     {podeEditar && (
                        <TableCell className={COL_ACOES}>
                           <span className="flex gap-1">
                              <Button
                                 id={idEditarLinha(linha.projeto)}
                                 color="light"
                                 size="xs"
                                 className={BOTAO_ACAO}
                                 aria-label={`Editar ${modelo}`}
                                 title={`Editar ${modelo}`}
                                 disabled={ocupado}
                                 onClick={() => onEditar(linha)}
                              >
                                 <HiPencil className="h-4 w-4 text-gray-600" />
                              </Button>
                              <Button
                                 color="light"
                                 size="xs"
                                 className={BOTAO_ACAO}
                                 id={idRemoverLinha(linha.projeto)}
                                 aria-label={`Remover ${modelo}`}
                                 title={`Remover ${modelo}`}
                                 disabled={ocupado}
                                 onClick={() => onRemover(linha)}
                              >
                                 <HiTrash className="h-4 w-4 text-red-600" />
                              </Button>
                           </span>
                        </TableCell>
                     )}
                  </TableRow>
               );
            })}
         </TableBody>
      </Table>
   );
}
