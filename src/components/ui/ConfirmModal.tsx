"use client";

import {
   useEffect,
   useRef,
   type ComponentProps,
   type MouseEvent,
   type ReactNode,
} from "react";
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
   /** Quem grava devolve a promessa: novos cliques são ignorados até ela
    *  terminar. */
   onConfirm: () => void | Promise<unknown>;
   confirmButtonText?: string;
   cancelButtonText?: string;
   /** Para onde vai o foco ao fechar, quando a ação tira da tela o botão que
    *  abriu a janela. */
   finalFocus?: ComponentProps<typeof DialogContent>["finalFocus"];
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
   finalFocus,
}: ConfirmModalProps) {
   // Foco inicial no Cancelar: Enter logo após abrir não pode disparar a ação.
   const cancelRef = useRef<HTMLButtonElement>(null);
   const perigo = tone === "danger";
   // O `isLoading` só chega no render seguinte; até lá, um clique duplo
   // enviaria duas vezes.
   const emCurso = useRef(false);

   // Segundo toque de um toque duplo: o primeiro abriu esta janela, e no celular
   // o Confirmar nasce sob o dedo.
   const abertaEm = useRef(0);
   useEffect(() => {
      if (show) abertaEm.current = performance.now();
   }, [show]);

   async function confirmar({ detail }: MouseEvent) {
      // `detail` 0 é teclado: não há dedo para cair aqui sem querer.
      const recemAberta =
         detail > 0 && performance.now() - abertaEm.current < 400;
      if (recemAberta || emCurso.current) return;
      emCurso.current = true;
      try {
         await onConfirm();
      } finally {
         emCurso.current = false;
      }
   }

   return (
      <Dialog open={show} onOpenChange={onClose} dismissible={!isLoading}>
         <DialogContent initialFocus={cancelRef} finalFocus={finalFocus}>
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
                  onClick={confirmar}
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
