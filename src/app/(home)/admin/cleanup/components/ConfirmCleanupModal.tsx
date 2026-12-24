"use client";

import { Badge } from "flowbite-react";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import type { CleanupTaskPreview } from "services/routes/cleanup";

interface ConfirmCleanupModalProps {
   show: boolean;
   total: number;
   tasks: CleanupTaskPreview[];
   /** Recontando antes de confirmar: o número na tela ainda pode mudar. */
   isCounting: boolean;
   isPending: boolean;
   onConfirm: () => void;
   onClose: () => void;
}

export function ConfirmCleanupModal({
   show,
   total,
   tasks,
   isCounting,
   isPending,
   onConfirm,
   onClose,
}: ConfirmCleanupModalProps) {
   return (
      <ConfirmModal
         show={show}
         title="Confirmar limpeza"
         confirmButtonText="Confirmar"
         isLoading={isPending}
         confirmDisabled={isCounting || total === 0}
         onClose={onClose}
         onConfirm={onConfirm}
         description={
            <div className="space-y-3.5">
               <p>
                  Esta ação removerá permanentemente{" "}
                  <span className="font-bold text-red-700 tabular-nums">
                     {isCounting ? "…" : total.toLocaleString("pt-BR")}
                  </span>{" "}
                  {total === 1 ? "registro" : "registros"} do banco de dados.
                  Não é possível desfazer esta operação.
               </p>
               {/* Só o que será de fato apagado: tarefa zerada na lista era
                   ruído num aviso de exclusão */}
               <div className="space-y-2 rounded border border-slate-200 bg-slate-50 p-3 text-left">
                  {tasks
                     .filter((task) => task.count > 0)
                     .map((task) => (
                        <div
                           key={task.task_name}
                           className="flex items-center justify-between gap-3"
                        >
                           <span>{task.description}</span>
                           <Badge color="red" className="shrink-0">
                              {task.count.toLocaleString("pt-BR")}{" "}
                              {task.count === 1 ? "registro" : "registros"}
                           </Badge>
                        </div>
                     ))}
               </div>
            </div>
         }
      />
   );
}
