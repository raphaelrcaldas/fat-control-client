"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import {
   Button,
   Checkbox,
   Modal,
   ModalBody,
   ModalFooter,
   ModalHeader,
   Spinner,
   Table,
   TableBody,
   TableCell,
   TableHead,
   TableHeadCell,
   TableRow,
} from "flowbite-react";
import { HiTrash } from "react-icons/hi";
import clsx from "clsx";
import { useToast } from "@/app/context/toast";
import { plural } from "utils/plural";

export interface OrfaosColumn<T> {
   header: string;
   /**
    * Conteúdo da célula. Deve ser inline (texto, `span`, `Badge`): no celular
    * vai dentro de um `span` do cartão, e `div` ali é HTML inválido. Para
    * truncar, o próprio conteúdo traz o `truncate` e o `title`.
    */
   cell: (item: T) => ReactNode;
   /** Valor numérico: alinhado à direita, com algarismos tabulares. */
   numeric?: boolean;
}

interface OrfaosCleanupModalProps<T, R> {
   show: boolean;
   onClose: () => void;
   /**
    * Registros pendentes, **na ordem recebida**: a API os devolve por
    * antiguidade militar e o modal não reordena (nem os wrappers).
    */
   itens: T[];
   getId: (item: T) => number;
   /**
    * Rótulo do militar em texto completo (ex.: "2S NOME"); sempre exibido em
    * caixa alta. Vira o `title` e o `aria-label` do checkbox, e a célula
    * padrão quando não há `renderLabel`.
    */
   getLabel: (item: T) => string;
   /**
    * Conteúdo da célula/cartão do rótulo quando precisa de mais que texto
    * (ex.: nome truncável e sigla fixa). `title` e `aria-label` seguem
    * vindo de `getLabel`.
    */
   renderLabel?: (item: T) => ReactNode;
   /** Cabeçalho da coluna do rótulo. */
   labelHeader?: string;
   /** Colunas extras, depois da do militar. */
   columns?: OrfaosColumn<T>[];
   title: string;
   description: ReactNode;
   /** Normalmente `mutation.mutateAsync`; deve rejeitar em caso de erro. */
   onDelete: (ids: number[]) => Promise<R>;
   /** Normalmente `mutation.isPending`. */
   isDeleting: boolean;
   /** Quantidade removida e texto do toast de sucesso. */
   resultMessage: (result: R) => { count: number; message: string };
   errorFallback: string;
   /** Resumo do impacto dos selecionados; no rodapé, junto do "X de Y". */
   summary?: (selecionados: T[]) => ReactNode;
}

const SELECIONADO = ["selecionado", "selecionados"] as const;

const MARCADA = "bg-primary-100 dark:bg-gray-700";

/**
 * Modal comum de limpeza de órfãos: tabela com seleção, exclusão em lote e
 * toast do resultado. A seleção é por pertença a `itens` e zera ao fechar;
 * durante a exclusão o modal não fecha.
 */
export default function OrfaosCleanupModal<T, R>({
   show,
   onClose,
   itens,
   getId,
   getLabel,
   renderLabel,
   labelHeader = "Militar",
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
   const descId = useId();
   const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());

   // Pertença, não tamanho: um refetch pode tirar da lista um id selecionado.
   const selecionados = itens.filter((i) => selectedIds.has(getId(i)));
   const selectedCount = selecionados.length;
   const vazio = itens.length === 0;
   const allSelected = itens.length > 0 && selectedCount === itens.length;

   // Esvaziar a lista desmonta o checkbox focado e o foco cairia no `body`,
   // fora do diálogo (o leitor de tela perde a posição). `autoFocus` não
   // basta: ao esvaziar, o gerenciador de foco do modal reenfileira o foco
   // inicial e o leva ao botão de fechar do cabeçalho. Por isso o "Fechar" é
   // o `initialFocus` no estado vazio, e o efeito move o foco já.
   const fecharRef = useRef<HTMLButtonElement>(null);
   useEffect(() => {
      if (vazio) fecharRef.current?.focus();
   }, [vazio]);

   const toggleAll = () => {
      setSelectedIds(allSelected ? new Set() : new Set(itens.map(getId)));
   };

   const toggleOne = (id: number) => {
      setSelectedIds((prev) => {
         const next = new Set(prev);
         if (next.has(id)) next.delete(id);
         else next.add(id);
         return next;
      });
   };

   // A seleção zera no fechamento: reabrir começa vazio.
   const fechar = () => {
      setSelectedIds(new Set());
      onClose();
   };

   // Esc, clique fora e o X não fecham com a exclusão em andamento.
   const handleClose = () => {
      if (!isDeleting) fechar();
   };

   const handleCleanup = async () => {
      // Só o que ainda está na lista: um refetch pode ter tirado algum id.
      const ids = selecionados.map(getId);
      if (ids.length === 0) return;

      try {
         const result = await onDelete(ids);
         const { count, message } = resultMessage(result);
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
            title: "Erro",
            message: err instanceof Error ? err.message : errorFallback,
            type: "error",
         });
      }
   };

   // Estado parcial: parte da lista marcada.
   const marcarIndeterminado = (el: HTMLInputElement | null) => {
      if (el) el.indeterminate = selectedCount > 0 && !allSelected;
   };

   return (
      <Modal
         show={show}
         onClose={handleClose}
         size="3xl"
         dismissible={!isDeleting}
         initialFocus={vazio ? fecharRef : undefined}
         aria-describedby={descId}
      >
         <ModalHeader>
            <span className="block text-base sm:text-lg">{title}</span>
         </ModalHeader>
         {/* `scroll-pt-12`: o foco por teclado não fica sob o cabeçalho fixo
             (tabela e "Selecionar todos" do celular). */}
         <ModalBody className="scroll-pt-12 space-y-4">
            {/* Vazio: sem pedido de ação; o diálogo é descrito pelo próprio
                estado vazio. */}
            {!vazio && (
               <div
                  id={descId}
                  className="space-y-2 text-xs text-gray-600 dark:text-gray-400"
               >
                  <div>{description}</div>
                  <p className="font-medium">
                     Esta ação não pode ser desfeita.
                  </p>
               </div>
            )}

            {vazio ? (
               // Um refetch pode esvaziar a lista com o modal aberto.
               <p
                  id={descId}
                  role="status"
                  className="rounded border border-slate-200 px-3 py-6 text-center text-xs text-gray-600 dark:border-gray-700 dark:text-gray-400"
               >
                  Nenhum registro pendente.
               </p>
            ) : (
               <>
                  {/* Celular: um cartão selecionável por item (display none a
                      partir do sm, para o leitor de tela não ler a lista duas
                      vezes). */}
                  <div className="overflow-clip rounded border border-slate-200 shadow-sm sm:hidden">
                     <label
                        className={clsx(
                           "sticky -top-6 z-10 flex min-h-[24px] items-center gap-3 border-b border-slate-200 bg-gray-50 px-3 py-2 text-xs font-medium text-gray-700 uppercase dark:border-gray-700 dark:bg-gray-700 dark:text-gray-400",
                           isDeleting ? "cursor-not-allowed" : "cursor-pointer"
                        )}
                     >
                        <Checkbox
                           ref={marcarIndeterminado}
                           checked={allSelected}
                           onChange={toggleAll}
                           disabled={isDeleting}
                           aria-label="Selecionar todos"
                        />
                        Selecionar todos
                     </label>
                     <ul className="divide-y divide-slate-200 dark:divide-gray-700">
                        {itens.map((item) => {
                           const id = getId(item);
                           const marcado = selectedIds.has(id);
                           return (
                              <li key={id}>
                                 <label
                                    className={clsx(
                                       "flex min-h-[24px] items-start gap-3 px-3 py-2",
                                       marcado
                                          ? MARCADA
                                          : "bg-white dark:bg-gray-800",
                                       isDeleting
                                          ? "cursor-not-allowed"
                                          : "cursor-pointer"
                                    )}
                                 >
                                    <Checkbox
                                       className="mt-px shrink-0"
                                       checked={marcado}
                                       onChange={() => toggleOne(id)}
                                       disabled={isDeleting}
                                       aria-label={`Selecionar ${getLabel(item)}`}
                                    />
                                    <span className="min-w-0 space-y-0.5">
                                       {/* Cartão: nome sem espaço quebra em qualquer ponto em vez de
                                           estourar (`overflow-clip`); a tabela trunca. */}
                                       <span className="block text-xs font-medium [overflow-wrap:anywhere] text-gray-900 uppercase sm:[overflow-wrap:normal] dark:text-white">
                                          {renderLabel
                                             ? renderLabel(item)
                                             : getLabel(item)}
                                       </span>
                                       {columns.length > 0 && (
                                          <span className="flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-gray-600 dark:text-gray-400">
                                             {columns.map((col) => (
                                                <span
                                                   key={col.header}
                                                   className="min-w-0"
                                                >
                                                   {col.header}:{" "}
                                                   {col.cell(item)}
                                                </span>
                                             ))}
                                          </span>
                                       )}
                                    </span>
                                 </label>
                              </li>
                           );
                        })}
                     </ul>
                  </div>

                  {/* sm+: tabela. `overflow-clip` (e não `overflow-x-auto`) para o
                cabeçalho `sticky` seguir o rolar do corpo do modal. */}
                  <div className="hidden overflow-clip rounded border border-slate-200 shadow-sm sm:block">
                     <Table hoverable>
                        {/* `-top-6` compensa o `p-6` do corpo do modal: com `top-0`
                      as linhas passam por cima do cabeçalho. */}
                        <TableHead className="sticky -top-6 z-10 shadow-[0_1px_0_0] shadow-slate-200 dark:shadow-gray-700">
                           <TableRow>
                              <TableHeadCell className="w-px px-3">
                                 <Checkbox
                                    ref={marcarIndeterminado}
                                    checked={allSelected}
                                    onChange={toggleAll}
                                    disabled={isDeleting}
                                    aria-label="Selecionar todos"
                                 />
                              </TableHeadCell>
                              <TableHeadCell className="w-full max-w-0 px-3">
                                 {labelHeader}
                              </TableHeadCell>
                              {columns.map((col) => (
                                 <TableHeadCell
                                    key={col.header}
                                    className={clsx(
                                       "px-3 whitespace-nowrap",
                                       col.numeric && "text-right"
                                    )}
                                 >
                                    {col.header}
                                 </TableHeadCell>
                              ))}
                           </TableRow>
                        </TableHead>
                        <TableBody>
                           {itens.map((item) => {
                              const id = getId(item);
                              const rotulo = getLabel(item);
                              return (
                                 <TableRow
                                    key={id}
                                    className={clsx(
                                       "dark:border-gray-700",
                                       selectedIds.has(id)
                                          ? `${MARCADA} hover:bg-primary-100 dark:hover:bg-gray-600`
                                          : "bg-white dark:bg-gray-800",
                                       isDeleting
                                          ? "cursor-not-allowed"
                                          : "cursor-pointer"
                                    )}
                                    onClick={() => !isDeleting && toggleOne(id)}
                                 >
                                    <TableCell
                                       className="w-px px-3"
                                       onClick={(e) => e.stopPropagation()}
                                    >
                                       <Checkbox
                                          checked={selectedIds.has(id)}
                                          onChange={() => toggleOne(id)}
                                          disabled={isDeleting}
                                          aria-label={`Selecionar ${rotulo}`}
                                       />
                                    </TableCell>
                                    <TableCell className="w-full max-w-0 px-3 font-medium whitespace-nowrap text-gray-900 uppercase dark:text-white">
                                       <span
                                          className="block truncate"
                                          title={rotulo}
                                       >
                                          {renderLabel
                                             ? renderLabel(item)
                                             : rotulo}
                                       </span>
                                    </TableCell>
                                    {columns.map((col) => (
                                       <TableCell
                                          key={col.header}
                                          className={clsx(
                                             "px-3 whitespace-nowrap text-gray-700 dark:text-gray-300",
                                             col.numeric &&
                                                "text-right tabular-nums"
                                          )}
                                       >
                                          {col.cell(item)}
                                       </TableCell>
                                    ))}
                                 </TableRow>
                              );
                           })}
                        </TableBody>
                     </Table>
                  </div>
               </>
            )}
         </ModalBody>
         <ModalFooter>
            {/* Vazio: o `span` live (sem texto) fica montado, mas sem `gap`, para
                não somar espaço acima do "Fechar". */}
            <div
               className={clsx(
                  "flex w-full flex-col sm:flex-row sm:items-center sm:justify-between",
                  vazio ? "gap-0" : "gap-2"
               )}
            >
               <span
                  aria-live="polite"
                  className="text-xs text-gray-600 dark:text-gray-400"
               >
                  {vazio ? null : summary && selectedCount > 0 ? (
                     <>
                        {summary(selecionados)}
                        <span className="sr-only">
                           {" "}
                           ({selectedCount} de {itens.length}{" "}
                           {plural(selectedCount, SELECIONADO)})
                        </span>
                     </>
                  ) : (
                     `${selectedCount} de ${itens.length} ${plural(selectedCount, SELECIONADO)}`
                  )}
               </span>
               <div className="flex gap-2 [&>button]:flex-1 sm:[&>button]:flex-none">
                  {vazio ? (
                     <Button
                        size="sm"
                        className="text-xs"
                        ref={fecharRef}
                        color="gray"
                        onClick={handleClose}
                        disabled={isDeleting}
                     >
                        Fechar
                     </Button>
                  ) : (
                     <>
                        <Button
                           size="sm"
                           className="text-xs"
                           color="gray"
                           onClick={handleClose}
                           disabled={isDeleting}
                        >
                           Cancelar
                        </Button>
                        <Button
                           size="sm"
                           className="text-xs"
                           color="red"
                           onClick={handleCleanup}
                           disabled={selectedCount === 0 || isDeleting}
                           aria-busy={isDeleting}
                        >
                           {isDeleting ? (
                              <Spinner
                                 size="sm"
                                 color="white"
                                 className="mr-2"
                              />
                           ) : (
                              <HiTrash className="mr-2 h-4 w-4" />
                           )}
                           {isDeleting
                              ? "Excluindo…"
                              : selectedCount > 0
                                ? `Excluir (${selectedCount})`
                                : "Excluir"}
                        </Button>
                     </>
                  )}
               </div>
            </div>
         </ModalFooter>
      </Modal>
   );
}
