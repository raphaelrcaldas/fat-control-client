"use client";

import type { AriaAttributes, ReactNode } from "react";
import { Combobox } from "@base-ui/react/combobox";
import type { IconType } from "react-icons";

import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { cn } from "@/lib/utils";

export interface GrupoBusca<T> {
   /** Vazio: sem cabeçalho. */
   rotulo: string;
   items: T[];
}

export type CampoBuscaProps<T> = AriaAttributes & {
   id?: string;
   placeholder?: string;
   value: T | null;
   /** Só com um item escolhido: sair sem escolher mantém o atual. */
   onChange: (item: T) => void;
   aberto: boolean;
   onOpenChange: (
      aberto: boolean,
      detalhes: Combobox.Root.ChangeEventDetails
   ) => void;
   /** Só o que foi digitado: é a busca. */
   onTermoChange: (termo: string) => void;
   grupos: GrupoBusca<T>[];
   nomeDoItem: (item: T) => string;
   chaveDoItem: (item: T) => number;
   renderItem: (item: T) => ReactNode;
   classeDoItem?: (item: T) => string | undefined;
   itemDesabilitado?: (item: T) => boolean;
   classeDaLista?: string;
   isError: boolean;
   isFetching: boolean;
   /** A lista em tela (ou a falta dela) ainda é de outro termo. */
   desatualizada: boolean;
   onRetry: () => void;
   textoFalha: string;
   textoDesatualizado: string;
   /** Lista vazia sem busca em curso. */
   textoVazio: string;
   icon: IconType;
   /** Vai na caixa do campo; é por aqui que se dá a largura. */
   className?: string;
};

/** Escolha com a busca no próprio campo e o filtro no servidor. */
export function CampoBusca<T>({
   value,
   onChange,
   aberto,
   onOpenChange,
   onTermoChange,
   grupos,
   nomeDoItem,
   chaveDoItem,
   renderItem,
   classeDoItem,
   itemDesabilitado,
   classeDaLista,
   isError,
   isFetching,
   desatualizada,
   onRetry,
   textoFalha,
   textoDesatualizado,
   textoVazio,
   icon,
   className,
   ...props
}: CampoBuscaProps<T>) {
   const total = grupos.reduce((soma, g) => soma + g.items.length, 0);
   const falhou = isError && total === 0;

   return (
      <Combobox.Root
         items={grupos}
         filter={null}
         value={value}
         // Apagar o texto não apaga a escolha.
         onValueChange={(item: T | null) => item && onChange(item)}
         // O texto do campo também muda sozinho (volta ao atual): só o
         // digitado é busca.
         onInputValueChange={(texto, { reason }) =>
            onTermoChange(reason === "input-change" ? texto : "")
         }
         itemToStringLabel={nomeDoItem}
         isItemEqualToValue={(a: T, b: T) => chaveDoItem(a) === chaveDoItem(b)}
         open={aberto}
         onOpenChange={onOpenChange}
         // Depois de buscar, Enter escolhe o primeiro resultado.
         autoHighlight
      >
         <div className={cn("min-w-0", className)}>
            <Combobox.Input
               {...props}
               title={value ? nomeDoItem(value) : undefined}
               // Selecionado, o que se digita substitui o atual.
               onFocus={(e) => e.currentTarget.select()}
               // Clique em texto já selecionado desfaz a seleção só ao soltar,
               // depois do `onClick`: sem ela aqui, a do `onClick` fica.
               onMouseDown={(e) => {
                  if (e.button !== 0) return;
                  const fim = e.currentTarget.value.length;
                  e.currentTarget.setSelectionRange(fim, fim);
               }}
               onClick={(e) => {
                  const campo = e.currentTarget;
                  const selecionar = () => {
                     if (value && campo.value === nomeDoItem(value))
                        campo.select();
                  };
                  selecionar();
                  // No toque, o WebKit põe o cursor no fim depois do `click`.
                  setTimeout(selecionar);
               }}
               onKeyDown={(e) => {
                  if (e.key === "Escape" && !aberto) {
                     // O Base UI apagaria o texto; sem lista, o Esc é da janela.
                     e.preventBaseUIHandler();
                     return;
                  }
                  if (e.key !== "Enter" || !aberto) return;
                  // Com a lista aberta, Enter é dela e nunca envia o formulário.
                  e.preventDefault();
                  if (total > 0) return;
                  // Nada a escolher: a lista fica, com o que foi digitado.
                  e.preventBaseUIHandler();
                  if (falhou && !isFetching) onRetry();
               }}
               render={<Input icon={icon} />}
            />
         </div>
         <Combobox.Portal>
            <Combobox.Positioner sideOffset={4} align="start" className="z-50">
               <Combobox.Popup
                  className={cn(
                     "border-input bg-popover text-popover-foreground flex max-h-[min(var(--available-height),--spacing(72))] w-(--anchor-width) min-w-56 flex-col overflow-hidden rounded border text-xs shadow-xl outline-hidden",
                     classeDaLista
                  )}
               >
                  {falhou ? (
                     // Sem o `preventDefault`, o toque tiraria o foco do campo.
                     <div onMouseDown={(e) => e.preventDefault()}>
                        <ErrorState
                           embedded
                           compact
                           title={textoFalha}
                           onRetry={onRetry}
                           retrying={isFetching}
                        />
                     </div>
                  ) : (
                     isError && (
                        <div onMouseDown={(e) => e.preventDefault()}>
                           <StaleNotice
                              message={textoDesatualizado}
                              onRetry={onRetry}
                              retrying={isFetching}
                           />
                        </div>
                     )
                  )}
                  {/* Sempre montado: leitor de tela só anuncia o que muda, e sem
                      ele o Esc da lista vazia fecharia a janela em volta. */}
                  <Combobox.Empty className="text-muted-foreground">
                     {!falhou && (
                        <span className="flex items-center justify-center gap-2 px-3 py-4 text-center">
                           {isFetching || desatualizada ? (
                              <>
                                 <Spinner />
                                 Procurando…
                              </>
                           ) : (
                              textoVazio
                           )}
                        </span>
                     )}
                  </Combobox.Empty>
                  <Combobox.List
                     className={cn(
                        "min-h-0 overflow-y-auto outline-hidden empty:hidden",
                        desatualizada && "opacity-50"
                     )}
                  >
                     {(grupo: GrupoBusca<T>) => (
                        <Combobox.Group key={grupo.rotulo} items={grupo.items}>
                           {grupo.rotulo && (
                              <Combobox.GroupLabel className="bg-slate-100 px-3 py-1 font-bold text-slate-600 uppercase">
                                 {grupo.rotulo}
                              </Combobox.GroupLabel>
                           )}
                           <Combobox.Collection>
                              {(item: T) => (
                                 <Combobox.Item
                                    key={chaveDoItem(item)}
                                    value={item}
                                    // Item de outro termo não se escolhe.
                                    disabled={
                                       desatualizada || itemDesabilitado?.(item)
                                    }
                                    className={cn(
                                       "flex cursor-pointer items-center gap-2 px-3 py-2 outline-hidden select-none data-highlighted:bg-slate-100 data-highlighted:shadow-[inset_2px_0_0_var(--color-primary-600)]",
                                       classeDoItem?.(item)
                                    )}
                                 >
                                    {renderItem(item)}
                                 </Combobox.Item>
                              )}
                           </Combobox.Collection>
                        </Combobox.Group>
                     )}
                  </Combobox.List>
               </Combobox.Popup>
            </Combobox.Positioner>
         </Combobox.Portal>
      </Combobox.Root>
   );
}
