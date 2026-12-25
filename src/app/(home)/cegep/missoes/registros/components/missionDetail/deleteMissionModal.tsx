import { ConfirmModal } from "@/components/ui/ConfirmModal";

interface DeleteMissionModalProps {
   show: boolean;
   onClose: () => void;
   onConfirm: () => void;
   /**
    * Exclusão em voo trava a janela: é irreversível, e fechar não cancelaria a
    * requisição. Quem fecha é o pai, no sucesso (navegação) ou no erro.
    */
   isDeleting?: boolean;
   missionInfo: {
      tipoDoc: string;
      nDoc: string;
      desc: string;
   };
}

export function DeleteMissionModal({
   show,
   onClose,
   onConfirm,
   isDeleting = false,
   missionInfo,
}: DeleteMissionModalProps) {
   return (
      <ConfirmModal
         show={show}
         title="Excluir missão"
         confirmButtonText="Excluir"
         isLoading={isDeleting}
         onClose={onClose}
         onConfirm={onConfirm}
         description={
            <div className="space-y-4">
               <p>
                  Esta ação não pode ser desfeita. Todos os pernoites e
                  militares associados serão removidos.
               </p>
               <dl className="space-y-1.5 rounded border border-slate-200 bg-slate-50 p-3">
                  <div className="flex gap-2">
                     <dt className="shrink-0">Tipo:</dt>
                     <dd className="min-w-0 font-semibold text-gray-800 uppercase">
                        {missionInfo.tipoDoc}
                     </dd>
                  </div>
                  <div className="flex gap-2">
                     <dt className="shrink-0">Nº Documento:</dt>
                     <dd className="min-w-0 font-semibold text-gray-800">
                        {missionInfo.nDoc}
                     </dd>
                  </div>
                  <div className="flex gap-2">
                     <dt className="shrink-0">Descrição:</dt>
                     <dd className="min-w-0 font-semibold text-gray-800 uppercase">
                        {missionInfo.desc}
                     </dd>
                  </div>
               </dl>
            </div>
         }
      />
   );
}
