"use client";

import { useState } from "react";
import clsx from "clsx";
import { HiRefresh } from "react-icons/hi";
import { MdAutoDelete } from "react-icons/md";
import { useCleanupPreview, useRunCleanup } from "@/hooks/queries";
import { useToast } from "@/app/context/toast";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import {
   CleanupTaskCard,
   CleanupTaskCardSkeleton,
} from "./components/CleanupTaskCard";
import { CleanupSummary } from "./components/CleanupSummary";
import { CleanupResultsTable } from "./components/CleanupResultsTable";
import { ConfirmCleanupModal } from "./components/ConfirmCleanupModal";

const SKELETON_CARDS = [0, 1, 2, 3];

export default function CleanupPage() {
   const { push } = useToast();
   const [showConfirm, setShowConfirm] = useState(false);
   const [selectedTaskName, setSelectedTaskName] = useState<string>();

   const {
      data: preview,
      isLoading: loadingPreview,
      isFetching,
      isError,
      refetch,
   } = useCleanupPreview();
   // Falha sem contagem em tela: "0 registros" / "banco sem pendências" seria
   // mentira, então cards e resumo dão lugar ao erro
   const semDado = isError && !preview;
   const runMutation = useRunCleanup();
   const running = runMutation.isPending;
   const results = runMutation.data ?? null;
   const totalRecords = preview?.total_records ?? 0;
   const selectedTasks = (preview?.tasks ?? []).filter(
      (task) =>
         selectedTaskName === undefined || task.task_name === selectedTaskName
   );
   const selectedTotal = selectedTasks.reduce(
      (total, task) => total + task.count,
      0
   );

   const descricoes = Object.fromEntries(
      (preview?.tasks ?? []).map((t) => [t.task_name, t.description])
   );

   const openConfirm = (taskName?: string) => {
      setSelectedTaskName(taskName);
      setShowConfirm(true);
      // O preview pode ter até 60 s: o número que o modal promete apagar
      // precisa ser o de agora. Confirmar fica travado até a recontagem.
      refetch();
   };

   const handleRun = () => {
      if (running || isFetching || selectedTotal === 0) return;
      setShowConfirm(false);
      runMutation.mutate(selectedTaskName, {
         onSuccess: (data) => {
            const hasErrors = data.tasks.some(
               (task) => task.status === "error"
            );
            push({
               type: hasErrors ? "error" : "success",
               message: hasErrors
                  ? `Limpeza concluída com erros. ${data.total_deleted.toLocaleString("pt-BR")} registros removidos. Consulte os detalhes abaixo.`
                  : `Limpeza concluída. ${data.total_deleted.toLocaleString("pt-BR")} registros removidos.`,
            });
         },
         onError: (err: unknown) => {
            push({
               type: "error",
               message:
                  err instanceof Error
                     ? err.message
                     : "Erro ao executar limpeza",
            });
         },
      });
   };

   return (
      <div className="space-y-2">
         <PageHeader
            tone="system"
            icon={MdAutoDelete}
            section="Administração"
            title="Limpeza de Dados"
         >
            <HeaderAction
               icon={HiRefresh}
               label="Atualizar"
               aria-label="Atualizar contagens"
               variant="outline"
               onClick={() => refetch()}
               disabled={isFetching}
               iconClassName={clsx(isFetching && "animate-spin")}
            />
         </PageHeader>

         {semDado && (
            <ErrorState
               title="Não foi possível carregar a prévia da limpeza"
               onRetry={refetch}
               retrying={isFetching}
            />
         )}

         {/* Refetch que falhou com a contagem anterior em tela: mantém e avisa */}
         {isError && preview && (
            <StaleNotice
               message="Não foi possível atualizar a prévia"
               onRetry={refetch}
               retrying={isFetching}
            />
         )}

         {!semDado && (
            <>
               <div
                  role={loadingPreview ? "status" : undefined}
                  className={clsx(
                     "grid grid-cols-1 gap-3.5 sm:grid-cols-2 xl:grid-cols-4",
                     isFetching &&
                        !loadingPreview &&
                        "opacity-50 transition-opacity"
                  )}
               >
                  {loadingPreview && (
                     <span className="sr-only">
                        Carregando tarefas de limpeza…
                     </span>
                  )}
                  {loadingPreview
                     ? SKELETON_CARDS.map((i) => (
                          <CleanupTaskCardSkeleton key={i} />
                       ))
                     : preview?.tasks.map((task) => (
                          <CleanupTaskCard
                             key={task.task_name}
                             task={task}
                             disabled={running || isFetching}
                             running={
                                running &&
                                (runMutation.variables === undefined ||
                                   runMutation.variables === task.task_name)
                             }
                             onRun={() => openConfirm(task.task_name)}
                          />
                       ))}
               </div>

               <CleanupSummary
                  totalRecords={totalRecords}
                  loading={loadingPreview || isFetching}
                  running={running}
                  onRun={() => openConfirm()}
               />
            </>
         )}

         {results && (
            <CleanupResultsTable results={results} descricoes={descricoes} />
         )}

         <ConfirmCleanupModal
            show={showConfirm}
            total={selectedTotal}
            tasks={selectedTasks}
            isCounting={isFetching}
            isPending={running}
            onConfirm={handleRun}
            onClose={() => setShowConfirm(false)}
         />
      </div>
   );
}
