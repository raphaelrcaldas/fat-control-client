"use client";

import { Button, Spinner } from "flowbite-react";

interface IndispDeleteConfirmProps {
   isDeleting: boolean;
   onConfirm: () => void;
   onCancel: () => void;
}

export function IndispDeleteConfirm({
   isDeleting,
   onConfirm,
   onCancel,
}: IndispDeleteConfirmProps) {
   return (
      <>
         <span
            role="status"
            className="w-full text-xs font-medium text-slate-700"
         >
            {isDeleting ? "Excluindo…" : "Confirmar exclusão?"}
         </span>
         <Button
            color="red"
            size="sm"
            className="text-xs"
            onClick={onConfirm}
            disabled={isDeleting}
            aria-busy={isDeleting}
         >
            {isDeleting ? (
               <>
                  <Spinner
                     size="sm"
                     color="white"
                     aria-hidden
                     className="mr-2"
                  />
                  Excluindo…
               </>
            ) : (
               "Excluir registro"
            )}
         </Button>
         <Button
            color="light"
            size="sm"
            className="text-xs"
            onClick={onCancel}
            disabled={isDeleting}
         >
            Cancelar
         </Button>
      </>
   );
}
