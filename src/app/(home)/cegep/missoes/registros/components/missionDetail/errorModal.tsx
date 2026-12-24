import { Modal, ModalBody, ModalHeader, Button } from "flowbite-react";
import { MdError, MdClose } from "react-icons/md";

interface ErrorModalProps {
   show: boolean;
   onClose: () => void;
   errorMessage: string;
   errorTitle?: string;
}

export function ErrorModal({
   show,
   onClose,
   errorMessage,
   errorTitle = "Erro",
}: ErrorModalProps) {
   return (
      <Modal size="lg" show={show} onClose={onClose} dismissible>
         <ModalHeader className="border-b border-slate-200">
            <div className="flex items-center gap-3">
               <div className="rounded-md bg-red-100 p-2 shadow-sm">
                  <MdError className="size-6 text-red-600" />
               </div>
               <span className="text-lg font-bold text-gray-800">
                  {errorTitle}
               </span>
            </div>
         </ModalHeader>
         <ModalBody className="p-4 sm:p-5">
            <div className="flex flex-col gap-6">
               {/* Mensagem de erro */}
               <div className="rounded border-l-4 border-red-500 bg-red-50 p-4">
                  <p className="text-xs font-medium whitespace-pre-wrap text-gray-800">
                     {errorMessage}
                  </p>
               </div>

               {/* Botão de fechar */}
               <div className="flex justify-center pt-2">
                  <Button
                     size="sm"
                     color="gray"
                     className="w-32 text-xs"
                     onClick={onClose}
                     type="button"
                  >
                     <div className="flex items-center gap-2">
                        <MdClose className="size-4" />
                        <span>Fechar</span>
                     </div>
                  </Button>
               </div>
            </div>
         </ModalBody>
      </Modal>
   );
}
