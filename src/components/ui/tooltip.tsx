"use client";

import type { ReactElement, ReactNode } from "react";
import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip";

/** Dica ao passar o mouse ou focar. Não aparece no toque nem é lida pelo leitor
 *  de tela: `children`, que recebe o foco, precisa ter o próprio nome. */
export function Tooltip({
   content,
   side = "top",
   disabled,
   children,
}: {
   content: ReactNode;
   side?: TooltipPrimitive.Positioner.Props["side"];
   disabled?: boolean;
   children: ReactElement;
}) {
   return (
      <TooltipPrimitive.Root disabled={disabled}>
         <TooltipPrimitive.Trigger delay={200} render={children} />
         <TooltipPrimitive.Portal>
            <TooltipPrimitive.Positioner
               side={side}
               sideOffset={8}
               collisionPadding={8}
               className="z-50"
            >
               <TooltipPrimitive.Popup
                  data-slot="tooltip-content"
                  className="max-w-64 rounded bg-slate-800 px-2 py-1.5 text-xs text-white shadow transition-opacity duration-100 data-starting-style:opacity-0"
               >
                  {content}
               </TooltipPrimitive.Popup>
            </TooltipPrimitive.Positioner>
         </TooltipPrimitive.Portal>
      </TooltipPrimitive.Root>
   );
}
