"use client";

import {
   createContext,
   useContext,
   type ComponentProps,
   type ReactNode,
} from "react";
import { Dialog as DialogPrimitive } from "@base-ui/react/dialog";
import { HiX } from "react-icons/hi";
import { cn } from "@/lib/utils";

const DismissibleContext = createContext<boolean | null>(null);

/** Verdadeiro dentro de um `Dialog`: lista aberta ali precisa de um fundo
 *  próprio, senão o toque fora fecha a lista e a janela juntas. */
export const useDentroDeDialog = () => useContext(DismissibleContext) !== null;

type DialogProps = {
   open: boolean;
   onOpenChange: (
      open: boolean,
      detalhes: DialogPrimitive.Root.ChangeEventDetails
   ) => void;
   /** `false` (envio em andamento): Esc e clique fora não fecham, e o X some. */
   dismissible?: boolean;
   /** `false` (há algo digitado): só o clique fora deixa de fechar. */
   closeOnOutsideClick?: boolean;
   children: React.ReactNode;
};

function Dialog({
   open,
   onOpenChange,
   dismissible = true,
   closeOnOutsideClick = true,
   children,
}: DialogProps) {
   return (
      <DismissibleContext value={dismissible}>
         <DialogPrimitive.Root
            open={open}
            disablePointerDismissal={!dismissible || !closeOnOutsideClick}
            onOpenChange={(aberto, detalhes) => {
               if (!aberto && !dismissible) {
                  detalhes.cancel();
                  return;
               }
               onOpenChange(aberto, detalhes);
            }}
         >
            {children}
         </DialogPrimitive.Root>
      </DismissibleContext>
   );
}

const TAMANHOS = {
   md: "max-w-md",
   xl: "max-w-xl",
   "2xl": "max-w-2xl",
   "3xl": "max-w-3xl",
   "4xl": "max-w-4xl",
   "7xl": "max-w-7xl",
};

const LADOS = {
   center: {
      viewport: "items-end justify-center pt-4 md:items-center md:p-4",
      popup: "max-h-[90dvh] rounded data-starting-style:opacity-0 max-md:max-w-none max-md:rounded-b-none max-md:data-starting-style:translate-y-full md:data-starting-style:scale-95",
   },
   left: {
      viewport: "justify-start",
      popup: "h-full data-ending-style:-translate-x-full data-starting-style:-translate-x-full",
   },
   right: {
      viewport: "justify-end",
      popup: "h-full data-ending-style:translate-x-full data-starting-style:translate-x-full",
   },
};

/** Janela no meio da tela; abaixo de `md`, painel preso embaixo, na largura toda.
 *
 *  `side="left"` ou `"right"`: gaveta de altura inteira, que anima também a saída. A do
 *  centro não anima: telas que zeram o dado ao fechar piscariam vazias.
 *  Centraliza por flex, nunca por `translate`: `transform` deslocaria as listas
 *  em `position: fixed`. */
function DialogContent({
   size = "md",
   side = "center",
   className,
   children,
   ...props
}: Omit<DialogPrimitive.Popup.Props, "className"> & {
   size?: keyof typeof TAMANHOS;
   side?: keyof typeof LADOS;
   className?: string;
}) {
   return (
      <DialogPrimitive.Portal>
         {/* `forceRender`: sem ele, o fundo de janela sobre janela não aparece. */}
         <DialogPrimitive.Backdrop
            forceRender
            className={cn(
               "fixed inset-0 z-50 bg-gray-900/50 backdrop-blur-xs transition-opacity duration-200 data-starting-style:opacity-0 motion-reduce:transition-none",
               side !== "center" && "data-ending-style:opacity-0"
            )}
         />
         <DialogPrimitive.Viewport
            className={cn("fixed inset-0 z-50 flex", LADOS[side].viewport)}
         >
            <DialogPrimitive.Popup
               data-slot="dialog-content"
               className={cn(
                  "bg-popover text-popover-foreground flex w-full flex-col pb-[env(safe-area-inset-bottom)] shadow outline-hidden transition-[opacity,translate,scale] duration-200 ease-out motion-reduce:transition-none",
                  LADOS[side].popup,
                  TAMANHOS[size],
                  className
               )}
               {...props}
            >
               {children}
            </DialogPrimitive.Popup>
         </DialogPrimitive.Viewport>
      </DialogPrimitive.Portal>
   );
}

/** Título e X. A altura mínima é a do X, que some durante o envio. */
function DialogHeader({
   className,
   actions,
   children,
   ...props
}: ComponentProps<"div"> & {
   /** Botões ao lado do X. */
   actions?: ReactNode;
}) {
   const dismissible = useContext(DismissibleContext);
   return (
      <div
         data-slot="dialog-header"
         className={cn(
            "flex items-start justify-between gap-2 border-b border-gray-300 p-5",
            className
         )}
         {...props}
      >
         <div className="min-h-8 min-w-0 flex-1">{children}</div>
         {actions}
         {dismissible && (
            <DialogPrimitive.Close
               aria-label="Fechar"
               className="focus-visible:ring-primary rounded p-1.5 text-gray-400 outline-hidden hover:bg-gray-200 hover:text-gray-900 focus-visible:ring-2"
            >
               <HiX aria-hidden className="size-5" />
            </DialogPrimitive.Close>
         )}
      </div>
   );
}

function DialogTitle({
   className,
   ...props
}: Omit<DialogPrimitive.Title.Props, "className"> & { className?: string }) {
   return (
      <DialogPrimitive.Title
         data-slot="dialog-title"
         className={cn(
            "text-base font-medium wrap-anywhere sm:text-lg",
            className
         )}
         {...props}
      />
   );
}

/** Explica a janela e é lida junto com o título. `div`: aceita blocos dentro. */
function DialogDescription({
   className,
   ...props
}: Omit<DialogPrimitive.Description.Props, "className"> & {
   className?: string;
}) {
   return (
      <DialogPrimitive.Description
         data-slot="dialog-description"
         render={<div />}
         className={cn("text-xs wrap-anywhere text-slate-600", className)}
         {...props}
      />
   );
}

/** Conteúdo; é ele que rola, com o título parado. */
function DialogBody({ className, ...props }: ComponentProps<"div">) {
   return (
      <div
         data-slot="dialog-body"
         className={cn("min-h-0 flex-1 overflow-auto p-6", className)}
         {...props}
      />
   );
}

/** Ações, sempre à vista: o `DialogBody` rola acima delas. */
function DialogFooter({ className, ...props }: ComponentProps<"div">) {
   return (
      <div
         data-slot="dialog-footer"
         className={cn(
            "border-border flex justify-end gap-3 border-t px-5 py-3 max-md:*:flex-1",
            className
         )}
         {...props}
      />
   );
}

export {
   Dialog,
   DialogBody,
   DialogContent,
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
};
