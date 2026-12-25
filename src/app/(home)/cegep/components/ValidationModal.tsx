"use client";

import { useRef } from "react";
import { FaTriangleExclamation } from "react-icons/fa6";
import { Button } from "@/components/ui/button";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";

interface ValidationModalProps {
   show: boolean;
   errors: string[];
   onClose: () => void;
}

/** Resumo dos problemas do formulário. */
export function ValidationModal({
   show,
   errors,
   onClose,
}: ValidationModalProps) {
   const entendiRef = useRef<HTMLButtonElement>(null);

   return (
      <Dialog open={show} onOpenChange={onClose}>
         <DialogContent initialFocus={entendiRef}>
            <DialogHeader>
               <DialogTitle className="flex gap-2.5">
                  <FaTriangleExclamation
                     aria-hidden
                     className="mt-1 size-5 shrink-0 text-amber-500"
                  />
                  Corrija os campos abaixo
               </DialogTitle>
            </DialogHeader>
            <DialogBody>
               <DialogDescription>
                  <ul className="list-disc space-y-1 pl-4">
                     {errors.map((error, index) => (
                        <li key={`${error}-${index}`}>
                           {error.replace(/^- /, "")}
                        </li>
                     ))}
                  </ul>
               </DialogDescription>
            </DialogBody>
            <DialogFooter>
               <Button ref={entendiRef} size="sm" onClick={onClose}>
                  Entendi
               </Button>
            </DialogFooter>
         </DialogContent>
      </Dialog>
   );
}
