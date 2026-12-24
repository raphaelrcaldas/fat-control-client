import { Modal, ModalBody, ModalHeader, Button } from "flowbite-react";
import { MdWarning, MdDelete, MdClose } from "react-icons/md";

interface DeletePernoiteModalProps {
   show: boolean;
   onClose: () => void;
   onConfirm: () => void;
   pernoiteInfo: {
      cidade: string;
      dataIni: string;
      dataFim: string;
   };
}

export function DeletePernoiteModal({
   show,
   onClose,
   onConfirm,
   pernoiteInfo,
}: DeletePernoiteModalProps) {
   return (
      <Modal size="lg" show={show} onClose={onClose} dismissible>
         <ModalHeader className="border-b border-slate-200">
            <div className="flex items-center gap-3">
               <div className="rounded-md bg-red-100 p-2 shadow-sm">
                  <MdWarning className="size-6 text-red-600" />
               </div>
               <span className="text-lg font-bold text-gray-800">
                  Confirmar Exclusão
               </span>
            </div>
         </ModalHeader>
         <ModalBody className="p-4 sm:p-5">
            <div className="flex flex-col gap-6">
               {/* Mensagem de aviso */}
               <div className="rounded border-l-4 border-red-500 bg-red-50 p-4">
                  <p className="text-sm font-medium text-gray-800">
                     Tem certeza que deseja excluir este pernoite?
                  </p>
               </div>

               {/* Informações do pernoite */}
               <div className="rounded border border-slate-200 bg-gray-50 p-4">
                  <h4 className="mb-3 text-xs font-semibold text-gray-700">
                     Detalhes do Pernoite:
                  </h4>
                  <div className="space-y-2">
                     <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-600">Cidade:</span>
                        <span className="text-sm font-semibold text-gray-800">
                           {pernoiteInfo.cidade}
                        </span>
                     </div>
                     <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-600">Período:</span>
                        <span className="text-sm font-medium text-gray-800">
                           {pernoiteInfo.dataIni} → {pernoiteInfo.dataFim}
                        </span>
                     </div>
                  </div>
               </div>

               {/* Botões de ação */}
               <div className="flex justify-center gap-3 pt-2">
                  <Button
                     size="sm"
                     color="gray"
                     className="w-32 text-xs"
                     onClick={onClose}
                     type="button"
                  >
                     <div className="flex items-center gap-2">
                        <MdClose className="size-4" />
                        <span>Cancelar</span>
                     </div>
                  </Button>

                  <Button
                     size="sm"
                     color="red"
                     className="w-32 text-xs"
                     onClick={() => {
                        onConfirm();
                        onClose();
                     }}
                     type="button"
                  >
                     <div className="flex items-center gap-2">
                        <MdDelete className="size-4" />
                        <span>Excluir</span>
                     </div>
                  </Button>
               </div>
            </div>
         </ModalBody>
      </Modal>
   );
}
