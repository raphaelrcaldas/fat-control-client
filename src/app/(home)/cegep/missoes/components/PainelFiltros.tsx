"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";

export const ROTULO = "block text-xs font-medium text-slate-700";

export function Campo({
   rotulo,
   htmlFor,
   className,
   children,
}: {
   rotulo: ReactNode;
   /** Sem ele o controle não é campo nativo e leva o próprio nome. */
   htmlFor?: string;
   className?: string;
   children: ReactNode;
}) {
   const Rotulo = htmlFor ? "label" : "span";
   return (
      <div className={clsx("min-w-0 space-y-1", className)}>
         <Rotulo
            htmlFor={htmlFor}
            aria-hidden={htmlFor ? undefined : true}
            className={ROTULO}
         >
            {rotulo}
         </Rotulo>
         {children}
      </div>
   );
}

/**
 * Abaixo de `lg` os filtros abrem numa janela, que começa sempre fechada.
 */
export function useJanelaFiltros() {
   const compacto = useAbaixoDe("lg");
   const [aberta, setAberta] = useState(false);
   const fechar = () => {
      // Desmontado sem `blur`, o campo perderia a data ainda em pausa.
      const foco = document.activeElement as HTMLInputElement | null;
      if (foco?.type === "date") foco.blur();
      setAberta(false);
   };
   // Alargada a tela, a janela fecha (e não reabre ao estreitar). Ela segue
   // montada até aqui para o campo de data ainda poder gravar.
   useLayoutEffect(() => {
      if (!compacto && aberta) fechar();
   }, [compacto, aberta]);

   return { compacto, aberta, abrir: () => setAberta(true), fechar };
}

type Props = {
   /** `id` do painel: o botão que o abre e fecha aponta para ele. */
   id: string;
   /** Painel recolhível aberto (telas largas). */
   show: boolean;
   /** Com ela, abaixo de `lg`, os campos vão para uma janela. */
   janela: ReturnType<typeof useJanelaFiltros> & {
      /** Botão que a fecha: "Ver 37 missões". */
      resultado: string;
   };
   hasActiveFilters: boolean;
   onClear: () => void;
   /** Os campos, montados num lugar só: painel ou janela. */
   children: ReactNode;
};

export function PainelFiltros({
   id,
   show,
   janela,
   hasActiveFilters,
   onClear,
   children,
}: Props) {
   const verRef = useRef<HTMLButtonElement>(null);

   if (janela.compacto || janela.aberta) {
      return (
         <Dialog
            open={janela.aberta}
            onOpenChange={(aberta) => !aberta && janela.fechar()}
         >
            <DialogContent>
               <DialogHeader>
                  <DialogTitle>Filtros</DialogTitle>
               </DialogHeader>
               <DialogBody>{children}</DialogBody>
               <DialogFooter>
                  <Button
                     variant="outline"
                     size="sm"
                     disabled={!hasActiveFilters}
                     onClick={() => {
                        onClear();
                        // O botão se desabilita: sem isto o foco cairia fora.
                        verRef.current?.focus();
                     }}
                  >
                     Limpar
                  </Button>
                  <Button ref={verRef} size="sm" onClick={janela.fechar}>
                     {janela.resultado}
                  </Button>
               </DialogFooter>
            </DialogContent>
         </Dialog>
      );
   }

   return (
      // Painel colapsável (transição grid-rows).
      <section
         id={id}
         inert={!show}
         className={clsx(
            "grid shrink-0 transition-[grid-template-rows] duration-300 ease-in-out",
            show ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
         )}
      >
         <div className="overflow-hidden">
            <div className="px-3 pt-3 pb-1">{children}</div>
         </div>
      </section>
   );
}
