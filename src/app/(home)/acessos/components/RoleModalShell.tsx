"use client";

import type { ReactNode } from "react";
import {
   Alert,
   Button,
   Modal,
   ModalBody,
   ModalFooter,
   ModalHeader,
   Spinner,
} from "flowbite-react";
import type { IconType } from "react-icons";
import { FaExclamationTriangle } from "react-icons/fa";
import { FaUserPen } from "react-icons/fa6";

interface RoleModalShellProps {
   onClose: () => void;
   icon: IconType;
   title: ReactNode;
   error?: string;
   /** Saída para o erro (ex.: recarregar após conflito) */
   errorAction?: ReactNode;
   isSaving: boolean;
   confirmDisabled?: boolean;
   onConfirm: () => void;
   children: ReactNode;
}

/** Casca do modal de acesso. */
export function RoleModalShell({
   onClose,
   icon: Icon,
   title,
   error,
   errorAction,
   isSaving,
   confirmDisabled,
   onConfirm,
   children,
}: RoleModalShellProps) {
   return (
      <Modal
         show
         size="md"
         onClose={() => {
            if (!isSaving) onClose();
         }}
         dismissible={!isSaving}
      >
         <ModalHeader as="div" className="border-b">
            <div className="flex min-w-0 items-center gap-3">
               <div className="bg-primary-100 flex h-9 w-9 shrink-0 items-center justify-center rounded-full">
                  <Icon className="text-primary-600" />
               </div>
               <h3 className="min-w-0 truncate text-base font-semibold sm:text-lg">
                  {title}
               </h3>
            </div>
         </ModalHeader>

         <ModalBody>
            <div className="flex flex-col gap-3">{children}</div>
         </ModalBody>

         {/* Fora do ModalBody (que rola): com a lista de perfis longa o erro ficaria
             fora da vista ao tocar em Salvar; aqui o body encolhe e o alerta
             fica sempre visível. `px-6` alinha com o padding do body. */}
         {error && (
            <div className="px-6 pb-3.5">
               <Alert color="failure" icon={FaExclamationTriangle}>
                  <span className="text-xs">
                     <span className="font-medium">Erro:</span> {error}
                     {errorAction}
                  </span>
               </Alert>
            </div>
         )}

         <ModalFooter className="border-t">
            <div className="flex w-full gap-2 sm:ml-auto sm:w-auto">
               <Button
                  color="light"
                  size="sm"
                  onClick={onClose}
                  disabled={isSaving}
                  className="flex-1 text-xs sm:flex-none"
               >
                  Cancelar
               </Button>
               <Button
                  color="primary"
                  size="sm"
                  onClick={onConfirm}
                  disabled={isSaving || confirmDisabled}
                  aria-busy={isSaving}
                  className="flex-1 text-xs sm:flex-none"
               >
                  {isSaving ? (
                     <div className="flex items-center gap-2">
                        <Spinner color="white" size="sm" />
                        <span>Salvando…</span>
                     </div>
                  ) : (
                     <div className="flex items-center gap-2">
                        <FaUserPen />
                        <span>Salvar</span>
                     </div>
                  )}
               </Button>
            </div>
         </ModalFooter>
      </Modal>
   );
}
