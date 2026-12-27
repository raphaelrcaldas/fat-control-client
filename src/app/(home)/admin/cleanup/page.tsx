"use client";

import { useEffect, useRef, useState } from "react";
import { HiCheck, HiOutlineTrash, HiRefresh } from "react-icons/hi";
import { useToast } from "@/app/context/toast";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { Spinner } from "@/components/ui/spinner";
import { StaleNotice } from "@/components/ui/StaleNotice";
import {
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeader,
   TableRow,
} from "@/components/ui/table";
import { useCleanupPreview, useRunCleanup } from "@/hooks/queries";
import { cn } from "@/lib/utils";
import { formatHoraLocal } from "utils/dateHandler";
import type { CleanupTaskResult } from "services/routes/cleanup";

const numero = (n: number) => n.toLocaleString("pt-BR");
const registros = (n: number) => (n === 1 ? "registro" : "registros");

/** O que a última execução fez com a tarefa. */
function Resultado({ task, hora }: { task?: CleanupTaskResult; hora: string }) {
   if (!task || task.status === "skipped") return null;
   const removidos = `${numero(task.rows_affected)} ${task.rows_affected === 1 ? "removido" : "removidos"}`;
   if (task.status === "error") {
      return (
         <p className="mt-0.5 wrap-anywhere text-red-700">
            {task.rows_affected > 0 && `${removidos}. `}
            Não foi possível limpar: {task.errors.join(", ")}
         </p>
      );
   }
   const tempo = task.duration_seconds.toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
   });
   return (
      <p className="mt-0.5 text-green-700">
         {removidos} às {hora}, em {tempo} s
      </p>
   );
}

export default function CleanupPage() {
   const { push } = useToast();
   const [confirmando, setConfirmando] = useState(false);
   // `undefined`: todas as tarefas.
   const [escolhida, setEscolhida] = useState<string>();
   const listaRef = useRef<HTMLDivElement>(null);
   const focarLista = () => listaRef.current?.focus({ preventScroll: true });

   const {
      data: preview,
      isFetching,
      isError,
      error,
      refetch,
   } = useCleanupPreview();
   const execucao = useRunCleanup();
   const rodando = execucao.isPending;

   const alvos = (preview?.tasks ?? []).filter(
      (t) => escolhida === undefined || t.task_name === escolhida
   );
   const aApagar = alvos.reduce((soma, t) => soma + t.count, 0);

   // O "Limpar" fica desabilitado na execução e some quando a tarefa zera.
   const executou = useRef(false);
   useEffect(() => {
      if (rodando || !executou.current) return;
      executou.current = false;
      if (document.activeElement?.matches("body, :disabled")) focarLista();
   }, [rodando]);

   const perguntar = (tarefa?: string) => {
      setEscolhida(tarefa);
      setConfirmando(true);
      // A prévia pode ter até 60 s: o número que a janela promete apagar
      // precisa ser o de agora. Confirmar fica travado até a recontagem.
      refetch();
   };

   const executar = () => {
      if (rodando || isFetching || isError || aApagar === 0) return;
      setConfirmando(false);
      executou.current = true;
      execucao.mutate(escolhida, {
         onSuccess: ({ tasks, total_deleted }) => {
            const falhou = tasks.some((t) => t.status === "error");
            const removidos = `${numero(total_deleted)} ${total_deleted === 1 ? "registro removido" : "registros removidos"}.`;
            push({
               type: falhou ? "error" : "success",
               message: falhou
                  ? `Limpeza concluída com erros. ${removidos} Veja o motivo na lista.`
                  : `Limpeza concluída. ${removidos}`,
            });
         },
         onError: (err) => {
            push({
               type: "error",
               message: err.message || "Erro ao executar limpeza",
            });
         },
      });
   };

   const botaoLimpar = (tarefa: string | undefined) => {
      const emCurso = rodando && execucao.variables === tarefa;
      const tudo = tarefa === undefined;
      return {
         disabled: rodando || isFetching,
         "aria-busy": emCurso,
         onClick: () => perguntar(tarefa),
         children: (
            <>
               {emCurso ? <Spinner /> : <HiOutlineTrash />}
               {emCurso ? "Limpando…" : tudo ? "Limpar tudo" : "Limpar"}
            </>
         ),
      };
   };

   return (
      <div className="space-y-2">
         <PageHeader
            tone="system"
            icon={HiOutlineTrash}
            section="Administração"
            title="Limpeza de Dados"
         >
            <HeaderAction
               icon={HiRefresh}
               label="Atualizar"
               variant="outline"
               onClick={() => refetch()}
               disabled={isFetching}
               iconClassName={cn(isFetching && "animate-spin")}
            />
         </PageHeader>

         {isError && preview && (
            <StaleNotice
               message="Não foi possível atualizar a prévia"
               onRetry={refetch}
               retrying={isFetching}
            />
         )}

         {/* Falha sem contagem em tela: "0 registros" seria mentira. */}
         {isError && !preview ? (
            <ErrorState
               title="Não foi possível carregar a prévia da limpeza"
               error={error}
               onRetry={refetch}
               retrying={isFetching}
            />
         ) : (
            <div
               ref={listaRef}
               tabIndex={-1}
               role={preview ? undefined : "status"}
               className="overflow-clip rounded border border-slate-200 bg-white shadow-sm outline-none"
            >
               {!preview && (
                  <span className="sr-only">
                     Carregando tarefas de limpeza…
                  </span>
               )}
               <Table
                  className={cn(
                     "[--cell-px:--spacing(3.5)]",
                     preview && isFetching && "opacity-50 transition-opacity"
                  )}
               >
                  <TableHeader className="max-md:sr-only">
                     <TableRow>
                        <TableHead>Tarefa</TableHead>
                        <TableHead className="w-32 text-right max-md:hidden">
                           Registros
                        </TableHead>
                        <TableHead className="w-44">
                           <span className="sr-only">Ação</span>
                        </TableHead>
                     </TableRow>
                  </TableHeader>
                  <TableBody>
                     {preview
                        ? preview.tasks.map((task) => (
                             <TableRow key={task.task_name}>
                                <TableCell className="font-medium text-slate-800">
                                   {task.description}
                                   <p className="font-normal text-slate-600 md:hidden">
                                      <strong className="text-slate-900 tabular-nums">
                                         {numero(task.count)}
                                      </strong>{" "}
                                      {registros(task.count)}
                                   </p>
                                   <Resultado
                                      hora={formatHoraLocal(
                                         execucao.submittedAt
                                      )}
                                      task={execucao.data?.tasks.find(
                                         (r) => r.task_name === task.task_name
                                      )}
                                   />
                                </TableCell>
                                <TableCell className="text-right font-semibold text-slate-900 tabular-nums max-md:hidden">
                                   {numero(task.count)}
                                </TableCell>
                                <TableCell className="text-right whitespace-nowrap">
                                   {task.count === 0 ? (
                                      <span className="inline-flex min-h-8 items-center gap-1.5 text-green-700">
                                         <HiCheck
                                            aria-hidden
                                            className="size-4"
                                         />
                                         Nada a limpar
                                      </span>
                                   ) : (
                                      <Button
                                         variant="outline"
                                         size="xs"
                                         className="border-red-200 text-red-700 hover:bg-red-50"
                                         aria-label={`Limpar: ${task.description}`}
                                         {...botaoLimpar(task.task_name)}
                                      />
                                   )}
                                </TableCell>
                             </TableRow>
                          ))
                        : [0, 1, 2, 3].map((i) => (
                             <TableRow key={i} aria-hidden>
                                <TableCell className="w-full">
                                   <Skeleton className="h-4 w-full max-w-64 max-md:h-8" />
                                </TableCell>
                                <TableCell className="max-md:hidden">
                                   <Skeleton className="ml-auto h-4 w-12" />
                                </TableCell>
                                <TableCell>
                                   <Skeleton className="ml-auto h-8 w-20" />
                                </TableCell>
                             </TableRow>
                          ))}
                  </TableBody>
               </Table>
               <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600">
                  {preview ? (
                     <p>
                        Total:{" "}
                        <strong className="text-sm text-slate-900 tabular-nums">
                           {numero(preview.total_records)}
                        </strong>{" "}
                        {registros(preview.total_records)}
                     </p>
                  ) : (
                     <Skeleton className="h-5 w-32" />
                  )}
                  <Button
                     variant="destructive-solid"
                     size="sm"
                     {...botaoLimpar(undefined)}
                     disabled={rodando || isFetching || !preview?.total_records}
                  />
               </div>
            </div>
         )}

         <ConfirmModal
            show={confirmando}
            title={escolhida === undefined ? "Limpar tudo?" : "Limpar tarefa?"}
            icon={HiOutlineTrash}
            confirmButtonText={
               escolhida === undefined ? "Limpar tudo" : "Limpar"
            }
            isLoading={rodando}
            confirmDisabled={isFetching || isError || aApagar === 0}
            onClose={() => setConfirmando(false)}
            onConfirm={executar}
            // Recontando, o botão que abriu a janela está desabilitado; em zero,
            // ele some.
            finalFocus={() => {
               if (aApagar > 0 && !isFetching) return true;
               focarLista();
               return false;
            }}
            description={
               <div className="space-y-3">
                  {isError && (
                     <StaleNotice
                        message="Não foi possível recontar os registros"
                        onRetry={refetch}
                        retrying={isFetching}
                     />
                  )}
                  <p>
                     Serão apagados{" "}
                     <strong className="text-red-700 tabular-nums">
                        {isFetching ? "…" : numero(aApagar)}{" "}
                        {registros(aApagar)}
                     </strong>
                     . Não é possível desfazer.
                  </p>
                  {/* Só o que será de fato apagado. */}
                  <ul className="space-y-1.5 rounded border border-slate-200 bg-slate-50 p-3">
                     {alvos
                        .filter((t) => t.count > 0)
                        .map((t) => (
                           <li
                              key={t.task_name}
                              className="flex justify-between gap-3"
                           >
                              <span>{t.description}</span>
                              <strong className="shrink-0 text-slate-900 tabular-nums">
                                 {numero(t.count)}
                              </strong>
                           </li>
                        ))}
                  </ul>
               </div>
            }
         />
      </div>
   );
}
