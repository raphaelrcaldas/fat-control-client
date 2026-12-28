"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { HiTrash } from "react-icons/hi";
import { useToast } from "@/app/context/toast";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { cn } from "@/lib/utils";
import { plural } from "utils/plural";

interface OrfaosColumn<T> {
   header: string;
   /** Conteúdo inline: fica dentro de um `label`. */
   cell: (item: T) => ReactNode;
   /** Valor numérico: alinhado à direita a partir de `sm`. */
   numeric?: boolean;
}

interface OrfaosCleanupModalProps<T, R> {
   show: boolean;
   onClose: () => void;
   /** Na ordem recebida: a API já os devolve por antiguidade. */
   itens: T[];
   getId: (item: T) => number;
   getMilitar: (item: T) => { pg: string; nome: string; trig?: string };
   /** Colunas extras, depois da do militar. */
   columns?: OrfaosColumn<T>[];
   title: string;
   description: ReactNode;
   /** Normalmente `mutation.mutateAsync`; rejeita em caso de erro. */
   onDelete: (ids: number[]) => Promise<R>;
   isDeleting: boolean;
   /** Quantidade removida e texto do aviso de sucesso. */
   resultMessage: (result: R) => { count: number; message: string };
   errorFallback: string;
   /** Impacto dos selecionados, no lugar do "X de Y". */
   summary?: (selecionados: T[]) => string;
}

const LINHA =
   "gap-x-3 px-5 py-2 sm:col-span-full sm:grid sm:grid-cols-subgrid sm:items-center sm:gap-x-6";

/**
 * Limpeza de registros de militares inativos: marcar e excluir em lote. A
 * seleção zera ao fechar, e a janela não fecha durante a exclusão.
 */
export default function OrfaosCleanupModal<T, R>({
   show,
   onClose,
   itens,
   getId,
   getMilitar,
   columns = [],
   title,
   description,
   onDelete,
   isDeleting,
   resultMessage,
   errorFallback,
   summary,
}: OrfaosCleanupModalProps<T, R>) {
   const { push } = useToast();
   const [ids, setIds] = useState<number[]>([]);
   const fecharRef = useRef<HTMLButtonElement>(null);
   // O `isDeleting` só chega no render seguinte; até lá, um clique duplo
   // enviaria duas vezes.
   const emCurso = useRef(false);

   // Só o que ainda está na lista: atualizar pode tirar dela um marcado.
   const selecionados = itens.filter((i) => ids.includes(getId(i)));
   const total = selecionados.length;
   const vazio = itens.length === 0;
   const todos = !vazio && total === itens.length;

   // Se a lista esvazia com a janela aberta, a caixa em foco some.
   useEffect(() => {
      if (show && vazio) fecharRef.current?.focus();
   }, [show, vazio]);

   function fechar() {
      setIds([]);
      onClose();
   }

   async function excluir() {
      if (emCurso.current) return;
      emCurso.current = true;
      try {
         const { count, message } = resultMessage(
            await onDelete(selecionados.map(getId))
         );
         if (count > 0) {
            push({ message, type: "success" });
            fechar();
         } else {
            push({
               message:
                  "Nada foi removido: os itens selecionados já não estavam pendentes. A lista foi atualizada.",
               type: "info",
            });
         }
      } catch (err: unknown) {
         push({
            message: err instanceof Error ? err.message : errorFallback,
            type: "error",
         });
      } finally {
         emCurso.current = false;
      }
   }

   const contagem = `${total} de ${itens.length} ${plural(total, ["selecionado", "selecionados"])}`;

   return (
      <Dialog open={show} onOpenChange={fechar} dismissible={!isDeleting}>
         <DialogContent size="2xl" initialFocus={fecharRef}>
            <DialogHeader>
               <DialogTitle>{title}</DialogTitle>
               {!vazio && (
                  <DialogDescription className="mt-1">
                     {description} Esta ação não pode ser desfeita.
                  </DialogDescription>
               )}
            </DialogHeader>
            {vazio ? (
               <DialogBody className="py-10 text-center">
                  <DialogDescription role="status">
                     Nenhum registro pendente.
                  </DialogDescription>
               </DialogBody>
            ) : (
               // Uma lista só: a partir de `sm` as linhas alinham em colunas;
               // no celular, o detalhe desce para baixo do nome.
               <DialogBody
                  // `scroll-pt`: o foco por teclado não para sob o cabeçalho fixo.
                  className="scroll-pt-12 p-0 text-xs text-gray-600 sm:grid sm:content-start"
                  style={{
                     gridTemplateColumns: `auto minmax(0, 1fr)${" auto".repeat(columns.length)}`,
                  }}
               >
                  <div
                     className={cn(
                        LINHA,
                        "border-border sticky top-0 z-10 flex border-b bg-gray-50 font-medium text-gray-700"
                     )}
                  >
                     <label className="-my-2 flex cursor-pointer items-center gap-3 py-2 sm:col-span-2 sm:grid sm:grid-cols-subgrid sm:gap-6">
                        <Checkbox
                           checked={todos}
                           indeterminate={total > 0 && !todos}
                           onCheckedChange={() =>
                              setIds(todos ? [] : itens.map(getId))
                           }
                           disabled={isDeleting}
                           aria-label="Selecionar todos"
                        />
                        Selecionar todos
                     </label>
                     {columns.map((c) => (
                        <span
                           key={c.header}
                           aria-hidden
                           className={cn(
                              "hidden whitespace-nowrap sm:block",
                              c.numeric && "text-right"
                           )}
                        >
                           {c.header}
                        </span>
                     ))}
                  </div>
                  <ul className="divide-border divide-y sm:col-span-full sm:grid sm:grid-cols-subgrid">
                     {itens.map((item) => {
                        const id = getId(item);
                        const { pg, nome, trig } = getMilitar(item);
                        const texto = `${pg} ${nome}${trig ? ` (${trig})` : ""}`;
                        return (
                           <li
                              key={id}
                              className="sm:col-span-full sm:grid sm:grid-cols-subgrid"
                           >
                              <label
                                 className={cn(
                                    LINHA,
                                    "has-data-checked:bg-primary-50 grid cursor-pointer grid-cols-[auto_minmax(0,1fr)] hover:bg-gray-50"
                                 )}
                              >
                                 <Checkbox
                                    checked={ids.includes(id)}
                                    onCheckedChange={(marcar) =>
                                       setIds((atuais) =>
                                          marcar
                                             ? [...atuais, id]
                                             : atuais.filter((x) => x !== id)
                                       )
                                    }
                                    disabled={isDeleting}
                                    aria-label={`Selecionar ${texto.toUpperCase()}`}
                                 />
                                 <span
                                    title={texto.toUpperCase()}
                                    className="self-center font-medium wrap-anywhere text-gray-900 sm:flex sm:gap-x-1"
                                 >
                                    <span className="sm:truncate">
                                       <span className="uppercase">{pg}</span>{" "}
                                       <span className="capitalize">
                                          {nome}
                                       </span>
                                    </span>
                                    {trig && (
                                       <span className="shrink-0 font-normal text-gray-600 uppercase">
                                          {" "}
                                          ({trig})
                                       </span>
                                    )}
                                 </span>
                                 <span className="col-start-2 flex flex-wrap gap-x-3 empty:hidden sm:contents">
                                    {columns.map((c) => (
                                       <span
                                          key={c.header}
                                          className={cn(
                                             "min-w-0 sm:whitespace-nowrap",
                                             c.numeric &&
                                                "tabular-nums sm:text-right"
                                          )}
                                       >
                                          <span className="sm:sr-only">
                                             {c.header}:{" "}
                                          </span>
                                          {c.cell(item)}
                                       </span>
                                    ))}
                                 </span>
                              </label>
                           </li>
                        );
                     })}
                  </ul>
               </DialogBody>
            )}
            <DialogFooter className="flex-wrap items-center">
               {!vazio && (
                  <span
                     aria-live="polite"
                     className="mr-auto text-xs text-gray-600 max-md:basis-full"
                  >
                     {summary && total > 0 ? summary(selecionados) : contagem}
                  </span>
               )}
               <Button
                  ref={fecharRef}
                  variant="outline"
                  size="sm"
                  disabled={isDeleting}
                  onClick={fechar}
               >
                  {vazio ? "Fechar" : "Cancelar"}
               </Button>
               {!vazio && (
                  <Button
                     variant="destructive-solid"
                     size="sm"
                     disabled={total === 0 || isDeleting}
                     aria-busy={isDeleting}
                     onClick={excluir}
                  >
                     {isDeleting ? <Spinner /> : <HiTrash />}
                     {isDeleting
                        ? "Excluindo…"
                        : total > 0
                          ? `Excluir (${total})`
                          : "Excluir"}
                  </Button>
               )}
            </DialogFooter>
         </DialogContent>
      </Dialog>
   );
}
