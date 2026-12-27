"use client";

import { useState, type AriaAttributes } from "react";
import { Combobox } from "@base-ui/react/combobox";
import { FaMapMarkerAlt } from "react-icons/fa";
import { TbMapPin } from "react-icons/tb";

import { ErrorState } from "@/components/ui/ErrorState";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { cn } from "@/lib/utils";
import type { Cidade } from "services/routes/cities";
import {
   useCitySearch,
   type CityFetcher,
   type RankedCidade,
} from "./useCitySearch";

const nomeDaCidade = (c: Cidade) => `${c.nome} - ${c.uf}`;

type CampoCidadeProps = AriaAttributes & {
   id?: string;
   value: Cidade | null;
   /** Só com uma cidade escolhida: sair sem escolher mantém a atual. */
   onChange: (cidade: RankedCidade) => void;
   /** Fonte de dados; default = busca genérica. Pernoite usa a ranqueada. */
   fetcher?: CityFetcher;
   queryKey?: (term: string) => readonly unknown[];
   /** Busca já ao abrir, com termo vazio (mostra as mais usadas no topo). */
   allowEmpty?: boolean;
   placeholder?: string;
   /** Vai na caixa do campo; é por aqui que se dá a largura. */
   className?: string;
   /** Para a janela em volta saber que o Esc e o toque são da lista. */
   onOpenChange?: (aberto: boolean) => void;
};

/** Escolha de cidade: a busca é no próprio campo e o filtro, do servidor. */
export function CampoCidade({
   value,
   onChange,
   fetcher,
   queryKey,
   allowEmpty,
   placeholder = "Buscar cidade…",
   className,
   onOpenChange,
   ...props
}: CampoCidadeProps) {
   const [aberto, setAberto] = useState(false);
   const [termo, setTermo] = useState("");

   const {
      maisUsadas,
      demais,
      total,
      hasRanking,
      isFetching,
      isError,
      refetch,
      canSearch,
      desatualizada,
   } = useCitySearch(termo, {
      fetcher,
      queryKey,
      allowEmpty,
      enabled: aberto,
   });

   const grupos = [
      { rotulo: "Mais usadas", items: maisUsadas },
      { rotulo: hasRanking ? "Demais cidades" : "", items: demais },
   ].filter((grupo) => grupo.items.length > 0);
   const falhou = isError && total === 0;

   return (
      <Combobox.Root
         items={grupos}
         filter={null}
         value={value}
         // Apagar o texto não apaga a escolha.
         onValueChange={(cidade: RankedCidade | null) =>
            cidade && onChange(cidade)
         }
         // O texto do campo também muda sozinho (volta à cidade atual): só o
         // digitado é busca.
         onInputValueChange={(texto, { reason }) =>
            setTermo(reason === "input-change" ? texto : "")
         }
         itemToStringLabel={nomeDaCidade}
         isItemEqualToValue={(a, b) => a.codigo === b.codigo}
         open={aberto}
         onOpenChange={(abrir) => {
            setAberto(abrir);
            onOpenChange?.(abrir);
         }}
         // Depois de buscar, Enter escolhe o primeiro resultado.
         autoHighlight
      >
         <div className={cn("min-w-0", className)}>
            <Combobox.Input
               {...props}
               placeholder={placeholder}
               title={value ? nomeDaCidade(value) : undefined}
               // Selecionado, o que se digita substitui a cidade atual.
               onFocus={(e) => e.currentTarget.select()}
               // Clique em texto já selecionado desfaz a seleção só ao soltar,
               // depois do `onClick`: sem ela aqui, a do `onClick` fica.
               onMouseDown={(e) => {
                  const fim = e.currentTarget.value.length;
                  e.currentTarget.setSelectionRange(fim, fim);
               }}
               onClick={(e) => {
                  if (value && e.currentTarget.value === nomeDaCidade(value))
                     e.currentTarget.select();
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
                  if (falhou && !isFetching) refetch();
               }}
               render={<Input icon={TbMapPin} />}
            />
         </div>
         <Combobox.Portal>
            <Combobox.Positioner sideOffset={4} align="start" className="z-50">
               <Combobox.Popup className="border-input bg-popover text-popover-foreground flex max-h-[min(var(--available-height),--spacing(72))] w-(--anchor-width) min-w-56 flex-col overflow-hidden rounded border text-xs shadow-xl outline-hidden">
                  {falhou ? (
                     // Sem o `preventDefault`, o toque tiraria o foco do campo.
                     <div onMouseDown={(e) => e.preventDefault()}>
                        <ErrorState
                           embedded
                           compact
                           title="Não foi possível buscar as cidades"
                           onRetry={refetch}
                           retrying={isFetching}
                        />
                     </div>
                  ) : (
                     isError && (
                        <div onMouseDown={(e) => e.preventDefault()}>
                           <StaleNotice
                              message="Não foi possível atualizar as cidades"
                              onRetry={refetch}
                              retrying={isFetching}
                           />
                        </div>
                     )
                  )}
                  {/* Sempre montado: leitor de tela só anuncia o que muda, e sem
                      ele o Esc da lista vazia fecharia a janela em volta. */}
                  <Combobox.Empty className="text-muted-foreground">
                     {!falhou && (
                        <span className="flex items-center justify-center gap-2 px-3 py-4">
                           {isFetching || desatualizada ? (
                              <>
                                 <Spinner />
                                 Procurando…
                              </>
                           ) : canSearch ? (
                              "Nenhuma cidade encontrada"
                           ) : (
                              "Digite para buscar"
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
                     {(grupo: (typeof grupos)[number]) => (
                        <Combobox.Group key={grupo.rotulo} items={grupo.items}>
                           {grupo.rotulo && (
                              <Combobox.GroupLabel className="bg-slate-100 px-3 py-1 font-bold text-slate-600 uppercase">
                                 {grupo.rotulo}
                              </Combobox.GroupLabel>
                           )}
                           <Combobox.Collection>
                              {(cidade: RankedCidade) => (
                                 <Combobox.Item
                                    key={cidade.codigo}
                                    value={cidade}
                                    // Cidade de outro termo não se escolhe.
                                    disabled={desatualizada}
                                    className={cn(
                                       "flex cursor-pointer items-center gap-2 px-3 py-2 outline-hidden select-none data-highlighted:bg-slate-100 data-highlighted:shadow-[inset_2px_0_0_var(--color-primary-600)]",
                                       cidade.mais_usada && "bg-amber-50"
                                    )}
                                 >
                                    <FaMapMarkerAlt
                                       aria-hidden
                                       className={cn(
                                          "size-3 shrink-0",
                                          cidade.mais_usada
                                             ? "text-amber-500"
                                             : "text-slate-400"
                                       )}
                                    />
                                    <span className="min-w-0 flex-1 truncate font-medium text-slate-800">
                                       {cidade.nome}
                                    </span>
                                    {cidade.mais_usada &&
                                       cidade.usos != null && (
                                          <span className="text-amber-800">
                                             {cidade.usos}× usada
                                          </span>
                                       )}
                                    <span className="rounded bg-slate-200 px-1.5 font-medium text-slate-700">
                                       {cidade.uf}
                                    </span>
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
