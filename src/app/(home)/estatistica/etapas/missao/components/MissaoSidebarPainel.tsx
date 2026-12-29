"use client";

import { useEffect, type ReactNode } from "react";
import { HiMenuAlt2 } from "react-icons/hi";

import {
   Dialog,
   DialogContent,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";

/** A lateral do editor nas telas < lg (no desktop ela é fixa). */
export function MissaoSidebarPainel({
   open,
   onOpenChange,
   titulo,
   children,
}: {
   open: boolean;
   onOpenChange: (open: boolean) => void;
   titulo: string;
   children: ReactNode;
}) {
   // Janela que cresce para lg com o painel aberto: a coluna fixa assume
   const abaixoDeLg = useAbaixoDe("lg");
   useEffect(() => {
      if (!abaixoDeLg) onOpenChange(false);
   }, [abaixoDeLg, onOpenChange]);

   return (
      <Dialog open={open} onOpenChange={onOpenChange}>
         {/* Embaixo e na largura toda até lg; o `Dialog` só faz isso abaixo
             de md */}
         <DialogContent className="h-[78dvh] overflow-hidden rounded-b-none md:-mx-4 md:-mb-4 md:w-auto md:max-w-none md:flex-1 md:self-end md:data-starting-style:translate-y-full md:data-starting-style:scale-100">
            <DialogHeader className="items-center px-3.5 py-1.5">
               <DialogTitle className="flex h-8 items-center gap-2 text-xs font-semibold text-gray-700 sm:text-xs">
                  <HiMenuAlt2 aria-hidden className="size-4" />
                  {titulo}
               </DialogTitle>
            </DialogHeader>
            <div className="min-h-0 flex-1">{children}</div>
         </DialogContent>
      </Dialog>
   );
}
