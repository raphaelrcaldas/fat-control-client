import { ConfirmModal } from "@/components/ui/ConfirmModal";

interface DeleteUserModalProps {
   show: boolean;
   onClose: () => void;
   onConfirm: () => void;
   isPending: boolean;
   userName: string;
   userId: number;
}

export function DeleteUserModal({
   show,
   onClose,
   onConfirm,
   isPending,
   userName,
   userId,
}: DeleteUserModalProps) {
   return (
      <ConfirmModal
         show={show}
         title="Excluir usuário"
         confirmButtonText="Excluir"
         isLoading={isPending}
         onClose={onClose}
         onConfirm={onConfirm}
         description={
            <div className="space-y-4">
               <p>
                  Esta ação não pode ser desfeita. Todos os dados do usuário
                  serão removidos permanentemente.
               </p>
               <dl className="space-y-1.5 rounded border border-slate-200 bg-slate-50 p-3">
                  <div className="flex items-center gap-2">
                     <dt className="shrink-0">Nome:</dt>
                     <dd className="font-semibold text-gray-800 uppercase">
                        {userName}
                     </dd>
                  </div>
                  <div className="flex items-center gap-2">
                     <dt className="shrink-0">ID:</dt>
                     <dd className="font-semibold text-gray-800">#{userId}</dd>
                  </div>
               </dl>
            </div>
         }
      />
   );
}
