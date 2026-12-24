"use client";

/**
 * Modal simplificado para criação de novo usuário
 */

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
   const handleClose = () => {
      setShow(false);
   };

   return (
      <Modal
         theme={{ body: { base: "p-3 md:p-4" } }}
         show={show}
         size="2xl"
         onClose={handleClose}
         dismissible
      >
         <ModalHeader>
            <span className="block text-base sm:text-lg">
               Cadastrar novo usuário
            </span>
         </ModalHeader>
         <ModalBody>
            <UserForm userId={null} onSuccess={handleClose} />
         </ModalBody>
      </Modal>
   );
}
