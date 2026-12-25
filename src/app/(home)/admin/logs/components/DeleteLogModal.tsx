"use client";

import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { UserActionLog } from "services/routes/logs";
import { formatDateTimeFull } from "@/../utils/dateHandler";

interface DeleteLogModalProps {
   log: UserActionLog;
   show: boolean;
   isPending: boolean;
   onClose: () => void;
   onConfirm: () => void;
}

export function DeleteLogModal({
   log,
   show,
   isPending,
   onClose,
   onConfirm,
}: DeleteLogModalProps) {
   const userName = `${log.user.p_g} ${log.user.nome_guerra}`;
   const timestamp = formatDateTimeFull(log.timestamp);

   return (
      <ConfirmModal
         show={show}
         title="Excluir log"
         confirmButtonText="Excluir"
         isLoading={isPending}
         onClose={onClose}
         onConfirm={onConfirm}
         description={
            <div className="space-y-3.5">
               <p>
                  Esta ação não pode ser desfeita. O registro será removido
                  permanentemente.
               </p>
               <dl className="space-y-1.5 rounded border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center gap-2">
                     <dt className="shrink-0">ID:</dt>
                     <dd className="font-semibold text-gray-800">#{log.id}</dd>
                  </div>
                  <div className="flex items-center gap-2">
                     <dt className="shrink-0">Usuário:</dt>
                     <dd className="font-semibold text-gray-800 uppercase">
                        {userName}
                     </dd>
                  </div>
                  <div className="flex items-center gap-2">
                     <dt className="shrink-0">Data/Hora:</dt>
                     <dd className="font-mono font-semibold text-gray-800">
                        {timestamp}
                     </dd>
                  </div>
               </dl>
            </div>
         }
      />
   );
}
