"use client";

import { useRef, type ReactNode } from "react";
import type { IconType } from "react-icons";
import { FaTriangleExclamation } from "react-icons/fa6";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "./dialog";
import { Spinner } from "./spinner";

interface ConfirmModalProps {
   show: boolean;
   title: string;
   /** Texto ou JSX, para destacar o alvo ou listar os detalhes dele. */
   description?: ReactNode;
   /** `default`: ação que não apaga nem descarta nada. */
   tone?: "danger" | "default";
   icon?: IconType;
   /** Processando: a janela não fecha, e o botão mantém o foco. */
   isLoading?: boolean;
   /** Desabilita só o botão de confirmar (ex: sem nada a confirmar). */
   confirmDisabled?: boolean;
   onClose: () => void;
   onConfirm: () => void;
   confirmButtonText?: string;
   cancelButtonText?: string;
}

/** Pergunta antes de agir. É a única confirmação do sistema. */
export function ConfirmModal({
   show,
   title,
   description,
   tone = "danger",
   icon: Icon = FaTriangleExclamation,
   isLoading = false,
   confirmDisabled = false,
   onClose,
   onConfirm,
   confirmButtonText = "Confirmar",
   cancelButtonText = "Cancelar",
}: ConfirmModalProps) {
   // Foco inicial no Cancelar: Enter logo após abrir não pode disparar a ação.
   const cancelRef = useRef<HTMLButtonElement>(null);
   const perigo = tone === "danger";

   return (
      <Dialog open={show} onOpenChange={onClose} dismissible={!isLoading}>
         <DialogContent initialFocus={cancelRef}>
            <DialogHeader>
               <DialogTitle className="flex gap-2.5">
                  <Icon
                     aria-hidden
                     className={cn(
                        "mt-1 size-5 shrink-0",
                        perigo ? "text-destructive" : "text-primary"
                     )}
                  />
                  {title}
               </DialogTitle>
            </DialogHeader>
            {description && (
               <DialogBody>
                  <DialogDescription>{description}</DialogDescription>
               </DialogBody>
            )}
            <DialogFooter>
               <Button
                  ref={cancelRef}
                  variant="outline"
                  size="sm"
                  onClick={onClose}
                  disabled={isLoading}
               >
                  {cancelButtonText}
               </Button>
               <Button
                  variant={perigo ? "destructive-solid" : "default"}
                  size="sm"
                  onClick={onConfirm}
                  disabled={isLoading || confirmDisabled}
                  aria-busy={isLoading}
               >
                  {isLoading && <Spinner />}
                  {isLoading ? "Processando…" : confirmButtonText}
               </Button>
            </DialogFooter>
         </DialogContent>
      </Dialog>
   );
}
