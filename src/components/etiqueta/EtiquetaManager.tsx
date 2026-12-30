"use client";

import { useEffect, useRef, useState } from "react";
import { HiPlus, HiTrash, HiPencil, HiCheck } from "react-icons/hi";
import clsx from "clsx";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { useToast } from "@/app/context/toast";
import { EtiquetaChip } from "@/components/etiqueta/EtiquetaChip";
import { ErrorState } from "@/components/ui/ErrorState";

/** Etiqueta já gravada, de qualquer catálogo (ordem ou missão). */
export interface EtiquetaDoCatalogo {
   id: number;
   nome: string;
   cor: string;
   descricao?: string | null;
}

export interface EtiquetaDados {
   nome: string;
   cor: string;
   descricao: string | null;
}

type EtiquetaManagerProps = {
   onClose: () => void;
   labels: EtiquetaDoCatalogo[];
   /** Estado da consulta do catálogo: sem ele, "0 etiquetas" é mentira. */
   labelsLoading?: boolean;
   labelsError?: boolean;
   onRetry: () => void;
   podeCriar: boolean;
   podeEditar: boolean;
   podeExcluir: boolean;
   /** As gravações rejeitam na falha; a janela avisa. */
   criar: (dados: EtiquetaDados) => Promise<unknown>;
   atualizar: (id: number, dados: EtiquetaDados) => Promise<unknown>;
   excluir: (id: number) => Promise<unknown>;
   salvando: boolean;
   excluindo: boolean;
   onLabelDeleted?: (id: number) => void;
   /** Onde a etiqueta excluída deixa de aparecer. */
   avisoExclusao: string;
};

const COR_PADRAO = "#ef4444";
const FORM_VAZIO = { nome: "", cor: COR_PADRAO, descricao: "" };

// Montado só enquanto aberto: o formulário morre ao fechar
export function EtiquetaManager({
   onClose,
   labels,
   labelsLoading = false,
   labelsError = false,
   onRetry,
   podeCriar,
   podeEditar,
   podeExcluir,
   criar,
   atualizar,
   excluir,
   salvando: isSaving,
   excluindo,
   onLabelDeleted,
   avisoExclusao,
}: EtiquetaManagerProps) {
   const { push: pushToast } = useToast();

   const [editingId, setEditingId] = useState<number | null>(null);
   const [deleting, setDeleting] = useState<EtiquetaDoCatalogo | null>(null);
   const [formData, setFormData] = useState(FORM_VAZIO);
   const formRef = useRef<HTMLFormElement>(null);
   const nomeRef = useRef<HTMLInputElement>(null);

   const isLoading = isSaving || excluindo;

   const editing = labels.find((l) => l.id === editingId) ?? null;
   const nome = formData.nome.trim();
   // O backend não recusa nome repetido; duas etiquetas iguais seriam
   // indistinguíveis no filtro e no documento
   // Só acusa o nome que mudou: repetidas de antes continuam editáveis.
   const nomeMudou =
      nome.toLowerCase() !==
      labels
         .find((l) => l.id === editingId)
         ?.nome.trim()
         .toLowerCase();
   const nomeDuplicado =
      nomeMudou &&
      labels.some(
         (l) =>
            l.id !== editingId &&
            l.nome.trim().toLowerCase() === nome.toLowerCase()
      );
   const mostraForm = editing ? podeEditar : podeCriar;
   const inicial = editing
      ? {
           nome: editing.nome,
           cor: editing.cor,
           descricao: editing.descricao || "",
        }
      : FORM_VAZIO;
   const alterado =
      mostraForm && JSON.stringify(formData) !== JSON.stringify(inicial);
   const podeSalvar =
      !!nome && !nomeDuplicado && !isLoading && (!editing || alterado);
   // O que fazer se a pessoa aceitar descartar: fechar ou editar outra
   const [descarte, setDescarte] = useState<{
      alvo?: EtiquetaDoCatalogo;
   } | null>(null);
   const fechar = () => (alterado ? setDescarte({}) : onClose());

   const resetForm = () => {
      setFormData(FORM_VAZIO);
      setEditingId(null);
   };

   const handleSave = async () => {
      if (!podeSalvar) return;
      const data = {
         nome,
         cor: formData.cor,
         // Opcional em branco viaja como null, nunca ""
         descricao: formData.descricao.trim() || null,
      };

      try {
         if (editingId) {
            await atualizar(editingId, data);
         } else {
            await criar(data);
         }
         pushToast({
            type: "success",
            title: "Sucesso",
            message: editingId ? "Etiqueta atualizada" : "Etiqueta criada",
         });
         resetForm();
         nomeRef.current?.focus();
      } catch (error) {
         console.error("Erro ao salvar etiqueta:", error);
         pushToast({
            type: "error",
            title: "Erro",
            message:
               error instanceof Error
                  ? error.message
                  : "Erro ao salvar etiqueta. Tente novamente.",
         });
      }
   };

   const handleEdit = (label: EtiquetaDoCatalogo) => {
      setEditingId(label.id);
      setFormData({
         nome: label.nome,
         cor: label.cor,
         descricao: label.descricao || "",
      });
   };

   // O formulário fica no topo e a etiqueta pode estar no fim da lista:
   // sem trazê-lo para a tela, a pessoa não percebe que entrou em edição.
   // Em efeito, e não no `handleEdit`: sem permissão de criar, o <form> só
   // monta depois do `setEditingId`, e ali os refs ainda seriam null
   useEffect(() => {
      if (editingId === null) return;
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      nomeRef.current?.focus({ preventScroll: true });
   }, [editingId]);

   // A linha excluída some com o botão que abriu a pergunta: o foco vai à
   // vizinha, ou ao nome quando não sobra nenhuma
   const listRef = useRef<HTMLUListElement>(null);
   const vizinhaRef = useRef<number>(undefined);
   const excluiuRef = useRef(false);
   const focoAposExcluir = () => {
      if (!excluiuRef.current) return true;
      excluiuRef.current = false;
      return (
         listRef.current?.querySelector<HTMLElement>(
            `[data-etiqueta="${vizinhaRef.current}"] button:enabled`
         ) ??
         nomeRef.current ??
         true
      );
   };

   const handleConfirmDelete = async () => {
      if (!deleting) return;
      const id = deleting.id;
      const posicao = labels.findIndex((l) => l.id === id);

      try {
         await excluir(id);
         vizinhaRef.current = (labels[posicao + 1] ?? labels[posicao - 1])?.id;
         excluiuRef.current = true;
         onLabelDeleted?.(id);
         // Etiqueta excluída era a que estava em edição: o form ficaria
         // editando um id que não existe mais e salvar daria erro
         if (id === editingId) resetForm();
         pushToast({
            type: "success",
            title: "Sucesso",
            message: "Etiqueta excluída",
         });
      } catch (error) {
         console.error("Erro ao excluir etiqueta:", error);
         pushToast({
            type: "error",
            title: "Erro",
            message:
               error instanceof Error
                  ? error.message
                  : "Erro ao excluir etiqueta. Tente novamente.",
         });
      } finally {
         setDeleting(null);
      }
   };

   return (
      <Dialog
         open
         onOpenChange={fechar}
         dismissible={!isLoading}
         closeOnOutsideClick={!alterado}
      >
         {/* Sem formulário (só exclusão), vale o foco padrão */}
         <DialogContent initialFocus={() => nomeRef.current ?? true}>
            <DialogHeader className="px-4 py-3">
               <DialogTitle>Gerenciar etiquetas</DialogTitle>
            </DialogHeader>
            {/* Uma rolagem só — a do próprio DialogBody. A lista tinha altura
                travada e rolagem própria, mostrando 4 etiquetas por vez */}
            <DialogBody className="p-4">
               <div className="space-y-4">
                  {mostraForm && (
                     <form
                        ref={formRef}
                        className="space-y-3 rounded border border-slate-200 bg-slate-50 p-3.5"
                        noValidate
                        onSubmit={(e) => {
                           e.preventDefault();
                           // O portal propaga o submit pela árvore do React
                           e.stopPropagation();
                           handleSave();
                        }}
                     >
                        <div className="flex items-center justify-between gap-3">
                           <h3 className="min-w-0 truncate text-xs font-semibold text-slate-700">
                              {editing
                                 ? `Editando: ${editing.nome}`
                                 : "Nova etiqueta"}
                           </h3>
                           {/* Prévia fiel: o mesmo chip das telas */}
                           <EtiquetaChip
                              etiqueta={{
                                 nome: nome || "Prévia",
                                 cor: formData.cor,
                              }}
                              className="shrink-0"
                           />
                        </div>

                        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
                           <Field
                              id="etiqueta-nome"
                              label="Nome"
                              className="gap-1"
                              error={
                                 nomeDuplicado
                                    ? {
                                         message:
                                            "Já existe uma etiqueta com esse nome.",
                                      }
                                    : undefined
                              }
                           >
                              <Input
                                 ref={nomeRef}
                                 placeholder="LOCAL, NACIONAL, REVO…"
                                 value={formData.nome}
                                 maxLength={100}
                                 onChange={(e) =>
                                    setFormData({
                                       ...formData,
                                       nome: e.target.value.toUpperCase(),
                                    })
                                 }
                              />
                           </Field>
                           <div className="flex flex-col gap-1">
                              <Label
                                 htmlFor="etiqueta-cor"
                                 className="font-semibold"
                              >
                                 Cor
                              </Label>
                              {/* Cor livre, como antes (decisão do usuário):
                                  o nome sai sempre escuro no chip, então a
                                  cor não compromete a leitura. Caixa com o
                                  mesmo p-2 + borda do Input ao lado, para as
                                  duas alturas baterem; o seletor tem 24px
                                  (régua de alvo) e o -my devolve a sobra ao
                                  padding, sem engordar a caixa */}
                              <label className="focus-within:ring-primary border-input bg-background flex cursor-pointer items-center gap-2 rounded border p-2 focus-within:ring-1">
                                 <input
                                    type="color"
                                    id="etiqueta-cor"
                                    value={formData.cor}
                                    onChange={(e) =>
                                       setFormData({
                                          ...formData,
                                          cor: e.target.value,
                                       })
                                    }
                                    className="-my-1 size-[24px] cursor-pointer rounded border-0 bg-transparent p-0"
                                 />
                                 <span className="font-mono text-xs text-slate-600 uppercase">
                                    {formData.cor}
                                 </span>
                              </label>
                           </div>
                        </div>

                        <Field
                           id="etiqueta-descricao"
                           className="gap-1"
                           label={
                              <>
                                 Descrição{" "}
                                 <span className="font-normal text-slate-500">
                                    (opcional)
                                 </span>
                              </>
                           }
                        >
                           <Input
                              placeholder="Aparece ao passar o mouse na etiqueta"
                              value={formData.descricao}
                              maxLength={255}
                              onChange={(e) =>
                                 setFormData({
                                    ...formData,
                                    descricao: e.target.value,
                                 })
                              }
                           />
                        </Field>

                        <div className="flex justify-end gap-2">
                           {editing && (
                              <Button
                                 variant="outline"
                                 size="xs"
                                 onClick={() => {
                                    resetForm();
                                    nomeRef.current?.focus();
                                 }}
                                 disabled={isSaving}
                              >
                                 Cancelar edição
                              </Button>
                           )}
                           <Button
                              type="submit"
                              size="xs"
                              disabled={!podeSalvar}
                              aria-busy={isSaving}
                           >
                              {isSaving ? (
                                 <Spinner />
                              ) : editing ? (
                                 <HiCheck />
                              ) : (
                                 <HiPlus />
                              )}
                              {isSaving
                                 ? "Salvando…"
                                 : editing
                                   ? "Salvar"
                                   : "Adicionar"}
                           </Button>
                        </div>
                     </form>
                  )}

                  <div className="space-y-2">
                     <h3 className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                        {labelsLoading || (labelsError && labels.length === 0)
                           ? "Etiquetas"
                           : `${labels.length} ${
                                labels.length === 1 ? "etiqueta" : "etiquetas"
                             }`}
                     </h3>
                     {labelsLoading ? (
                        <div role="status">
                           <span className="sr-only">
                              Carregando etiquetas…
                           </span>
                           <ul
                              aria-hidden
                              className="animate-pulse divide-y divide-slate-200 rounded border border-slate-200 bg-white"
                           >
                              {[0, 1, 2].map((i) => (
                                 <li
                                    key={i}
                                    className="flex items-center gap-3 px-3 py-2"
                                 >
                                    <div className="size-3 shrink-0 rounded-full bg-slate-200" />
                                    <div className="h-8 flex-1 space-y-1.5 py-0.5">
                                       <div className="h-3.5 w-32 rounded bg-slate-200" />
                                       <div className="h-3 w-48 rounded bg-slate-100" />
                                    </div>
                                 </li>
                              ))}
                           </ul>
                        </div>
                     ) : labelsError && labels.length === 0 ? (
                        <ErrorState
                           embedded
                           compact
                           title="Não foi possível carregar as etiquetas"
                           onRetry={onRetry}
                        />
                     ) : labels.length === 0 ? (
                        <p className="py-4 text-center text-xs text-slate-500">
                           Nenhuma etiqueta cadastrada.
                        </p>
                     ) : (
                        // Lista densa: linhas com divisória, não cartões
                        <ul
                           ref={listRef}
                           className="divide-y divide-slate-200 rounded border border-slate-200 bg-white"
                        >
                           {labels.map((label) => {
                              const isEditing = label.id === editingId;
                              return (
                                 <li
                                    key={label.id}
                                    data-etiqueta={label.id}
                                    className={clsx(
                                       "flex items-center gap-3 px-3 py-2",
                                       isEditing && "bg-primary-50"
                                    )}
                                 >
                                    <span
                                       aria-hidden
                                       className="size-3 shrink-0 rounded-full"
                                       style={{ backgroundColor: label.cor }}
                                    />
                                    <div className="min-w-0 flex-1">
                                       <p className="truncate text-xs font-medium text-slate-800">
                                          {label.nome}
                                       </p>
                                       {label.descricao && (
                                          <p
                                             className="truncate text-xs text-slate-500"
                                             title={label.descricao}
                                          >
                                             {label.descricao}
                                          </p>
                                       )}
                                    </div>
                                    {podeEditar && (
                                       <button
                                          type="button"
                                          onClick={() =>
                                             alterado
                                                ? setDescarte({ alvo: label })
                                                : handleEdit(label)
                                          }
                                          disabled={isEditing}
                                          className="hover:text-primary-600 grid size-[28px] place-items-center rounded text-slate-500 transition-colors hover:bg-slate-100 disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent"
                                          title="Editar"
                                          aria-label={`Editar etiqueta ${label.nome}`}
                                       >
                                          <HiPencil className="h-4 w-4" />
                                       </button>
                                    )}
                                    {podeExcluir && (
                                       <button
                                          type="button"
                                          onClick={() => setDeleting(label)}
                                          className="grid size-[28px] place-items-center rounded text-slate-500 transition-colors hover:bg-red-50 hover:text-red-600"
                                          title="Excluir"
                                          aria-label={`Excluir etiqueta ${label.nome}`}
                                       >
                                          <HiTrash className="h-4 w-4" />
                                       </button>
                                    )}
                                 </li>
                              );
                           })}
                        </ul>
                     )}
                  </div>
               </div>
            </DialogBody>
            <DialogFooter className="px-4 max-md:*:flex-none">
               <Button
                  variant="outline"
                  size="sm"
                  disabled={isLoading}
                  onClick={fechar}
               >
                  Fechar
               </Button>
            </DialogFooter>

            <ConfirmModal
               show={deleting !== null}
               onClose={() => setDeleting(null)}
               onConfirm={handleConfirmDelete}
               title="Excluir etiqueta"
               confirmButtonText="Sim, excluir"
               isLoading={excluindo}
               finalFocus={focoAposExcluir}
               description={
                  <>
                     {deleting && (
                        <span className="mb-3 flex">
                           <EtiquetaChip etiqueta={deleting} />
                        </span>
                     )}
                     {avisoExclusao}
                  </>
               }
            />
            <ConfirmModal
               show={descarte !== null}
               title="Descartar alterações?"
               description={
                  editing
                     ? "O que você mudou será perdido."
                     : "O que você preencheu será perdido."
               }
               onClose={() => setDescarte(null)}
               onConfirm={() => {
                  if (!descarte?.alvo) return onClose();
                  handleEdit(descarte.alvo);
                  setDescarte(null);
               }}
               finalFocus={nomeRef}
               confirmButtonText="Descartar"
               cancelButtonText="Continuar editando"
            />
         </DialogContent>
      </Dialog>
   );
}
