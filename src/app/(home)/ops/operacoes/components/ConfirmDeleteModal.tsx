"use client";

import { Modal, ModalHeader, ModalBody, Button, Spinner } from "flowbite-react";
import { HiExclamation } from "react-icons/hi";

interface ConfirmDeleteModalProps {
   show: boolean;
   message: string;
   confirmLabel?: string;
   isDeleting?: boolean;
   onClose: () => void;
   onConfirm: () => void;
}

export function ConfirmDeleteModal({
   show,
   message,
   confirmLabel = "Sim, excluir",
   isDeleting = false,
   onClose,
   onConfirm,
}: ConfirmDeleteModalProps) {
   return (
      <Modal
         show={show}
         onClose={isDeleting ? undefined : onClose}
         size="sm"
         popup
         dismissible={!isDeleting}
      >
         <ModalHeader />
         <ModalBody>
            <div className="space-y-4 text-center">
               <HiExclamation className="mx-auto h-12 w-12 text-gray-400" />
               <h3 className="text-base font-normal text-gray-500">
                  {message}
               </h3>
               <div className="flex justify-center gap-3">
                  <Button
                     size="sm"
                     className="text-xs"
                     color="red"
                     onClick={onConfirm}
                     disabled={isDeleting}
                     aria-busy={isDeleting}
                  >
                     {isDeleting ? (
                        <>
                           <Spinner size="sm" className="mr-2" color="white" />
                           Excluindo…
                        </>
                     ) : (
                        confirmLabel
                     )}
                  </Button>
                  <Button
                     size="sm"
                     className="text-xs"
                     color="gray"
                     onClick={onClose}
                     disabled={isDeleting}
                  >
                     Cancelar
                  </Button>
               </div>
            </div>
         </ModalBody>
      </Modal>
   );
}
