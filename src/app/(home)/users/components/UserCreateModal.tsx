"use client";

/**
 * Modal simplificado para criação de novo usuário
 */

import { useState } from "react";
import { Modal, ModalBody, ModalHeader } from "flowbite-react";
import { UserForm } from "./UserForm";

// ========================================
// Tipos
// ========================================

interface UserCreateModalProps {
   show: boolean;
   setShow: (v: boolean) => void;
}

// ========================================
// Componente Principal
// ========================================

export function UserCreateModal({ show, setShow }: UserCreateModalProps) {
   const [enviando, setEnviando] = useState(false);
   const handleClose = () => {
      setShow(false);
   };

   return (
      <Modal
         theme={{ body: { base: "p-3 md:p-4" } }}
         show={show}
         size="2xl"
         onClose={enviando ? undefined : handleClose}
         dismissible={!enviando}
      >
         <ModalHeader>
            <span className="block text-base sm:text-lg">
               Cadastrar novo usuário
            </span>
         </ModalHeader>
         <ModalBody>
            <UserForm
               userId={null}
               // O sucesso fecha antes de o envio constar como encerrado.
               onSuccess={() => {
                  setEnviando(false);
                  handleClose();
               }}
               onEnviando={setEnviando}
            />
         </ModalBody>
      </Modal>
   );
}
