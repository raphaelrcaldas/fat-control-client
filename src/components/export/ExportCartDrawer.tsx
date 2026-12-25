"use client";

import { useRef, type MouseEvent } from "react";
import { HiDownload, HiOutlineInbox, HiX } from "react-icons/hi";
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
import type { ExportCart } from "./useExportCart";
import { ClearCartButton } from "./ClearCartButton";

interface ExportCartDrawerProps<T> {
   show: boolean;
   onClose: () => void;
   cart: ExportCart<T>;
   getId: (item: T) => number;
   /** Linha do item: identificacao em cima, detalhe do dominio embaixo. */
   getLabel: (item: T) => { primary: string; secondary?: string };
   onExport: () => void;
   title?: string;
   /** Substantivo do dominio, para a confirmacao nao dizer "itens". */
   noun?: { one: string; many: string };
}

/**
 * Gaveta de revisao do carrinho.
 *
 * E a peca que a metafora do carrinho traz e que a barra sozinha nao
 * resolve: quando a selecao atravessa varias paginas e trocas de filtro,
 * nao existe nenhuma tela onde o usuario veja tudo o que juntou. Aqui ele
 * confere e remove o engano cometido quatro paginas atras sem precisar
 * caca-lo de volta na tabela.
 */
export function ExportCartDrawer<T>({
   show,
   onClose,
   cart,
   getId,
   getLabel,
   onExport,
   title = "Selecionados",
   noun = { one: "selecionado", many: "selecionados" },
}: ExportCartDrawerProps<T>) {
   const listaRef = useRef<HTMLUListElement>(null);
   const painelRef = useRef<HTMLDivElement>(null);

   // O botao clicado sai da tela junto com a linha: o foco vai antes para a
   // linha vizinha, ou para a gaveta quando era a ultima.
   const remover = (e: MouseEvent, id: number) => {
      const botoes = [...listaRef.current!.querySelectorAll("button")];
      const i = botoes.indexOf(e.currentTarget as HTMLButtonElement);
      (botoes[i + 1] ?? botoes[i - 1] ?? painelRef.current)?.focus();
      cart.remove(id);
   };

   return (
      <Dialog open={show} onOpenChange={onClose}>
         <DialogContent ref={painelRef} side="right" className="max-w-sm">
            <DialogHeader className="px-4 py-3">
               <DialogTitle>{title}</DialogTitle>
               <DialogDescription role="status">
                  {cart.count} {cart.count === 1 ? "registro" : "registros"} no
                  carrinho
               </DialogDescription>
            </DialogHeader>

            <DialogBody className="p-0">
               {cart.isEmpty ? (
                  <div className="flex h-full flex-col items-center justify-center gap-2 px-6 text-center">
                     <HiOutlineInbox className="h-10 w-10 text-slate-300" />
                     <p className="text-xs font-medium text-slate-600">
                        Carrinho vazio
                     </p>
                     <p className="text-xs text-slate-500">
                        Marque as linhas na tabela. A seleção acompanha você
                        entre as páginas e os filtros.
                     </p>
                  </div>
               ) : (
                  <ul ref={listaRef} className="divide-y divide-slate-100">
                     {cart.items.map((item) => {
                        const id = getId(item);
                        const { primary, secondary } = getLabel(item);
                        return (
                           <li
                              key={id}
                              className="flex items-center gap-2 px-4 py-1.5 pointer-fine:hover:bg-slate-50"
                           >
                              <div className="min-w-0 flex-1 text-xs uppercase">
                                 <p
                                    title={primary}
                                    className="truncate font-medium text-slate-800"
                                 >
                                    {primary}
                                 </p>
                                 {secondary && (
                                    <p
                                       title={secondary}
                                       className="truncate text-slate-500"
                                    >
                                       {secondary}
                                    </p>
                                 )}
                              </div>
                              {/* Discreto no repouso: numa lista de 40, quarenta
                                  X vermelhos gritariam mais que os nomes. */}
                              <button
                                 type="button"
                                 onClick={(e) => remover(e, id)}
                                 aria-label={`Remover ${primary}`}
                                 className="focus-visible:ring-primary grid size-7 shrink-0 place-items-center rounded text-slate-500 outline-hidden hover:bg-red-50 hover:text-red-600 focus-visible:ring-2"
                              >
                                 <HiX aria-hidden className="size-4" />
                              </button>
                           </li>
                        );
                     })}
                  </ul>
               )}
            </DialogBody>

            <DialogFooter className="px-4">
               <ClearCartButton
                  count={cart.count}
                  onConfirm={cart.clear}
                  label="Limpar tudo"
                  noun={noun}
               />
               <Button size="xs" onClick={onExport} disabled={cart.isEmpty}>
                  <HiDownload aria-hidden />
                  Exportar
               </Button>
            </DialogFooter>
         </DialogContent>
      </Dialog>
   );
}
