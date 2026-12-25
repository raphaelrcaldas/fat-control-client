"use client";

import { useId, useState, type FormEvent } from "react";
import {
   Modal,
   ModalHeader,
   ModalBody,
   ModalFooter,
   Button,
   Spinner,
} from "flowbite-react";
import { HiTrash } from "react-icons/hi";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import type { TripCartoesOut } from "services/routes/instrucao/cartoes";
import { useCartaoForm, type CartaoFormState } from "../hooks/useCartaoForm";
import { LANG_FIELDS, PROVA_FIELDS } from "../cartoes.config";
import MilitarInfo from "./edit/MilitarInfo";
import FormSection from "./edit/FormSection";
import DateField from "./edit/DateField";
import IdiomaFields from "./edit/IdiomaFields";

interface EditCartoesModalProps {
   show: boolean;
   onClose: () => void;
   item: TripCartoesOut;
}

export default function EditCartoesModal({
   show,
   onClose,
   item,
}: EditCartoesModalProps) {
   const {
      formData,
      errors,
      isDirty,
      changedFields,
      setField,
      handleInput,
      handleSave,
      handleDelete,
      isEdit,
      isSaving,
      isDeleting,
   } = useCartaoForm(item, onClose);

   // O backend gateia cada escrita por ação de 'instrucao.cartoes'; aqui só
   // escondemos o que ele recusaria. Quem não pode gravar abre em leitura.
   const { hasPerm } = usePermBased();
   const canSave = hasPerm("instrucao.cartoes", isEdit ? "update" : "create");
   const canDelete = isEdit && hasPerm("instrucao.cartoes", "delete");

   const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
   const [showDiscard, setShowDiscard] = useState(false);
   const formId = useId();
   const busy = isSaving || isDeleting;
   const alterados = changedFields.length;
   const changed = (name: keyof CartaoFormState) =>
      changedFields.includes(name);
   const clear = (name: keyof CartaoFormState) =>
      canSave ? () => setField(name, "") : undefined;

   // Um só caminho para Cancelar, X, ESC e backdrop:
   // - em voo, nada fecha (fechar esconderia o resultado da mutation);
   // - com uma confirmação aberta, o ESC dela também chega aqui e é ignorado;
   // - com alteração, pergunta antes de descartar; sem, fecha direto.
   const handleClose = () => {
      if (busy || showDeleteConfirm || showDiscard) return;
      if (isDirty) setShowDiscard(true);
      else onClose();
   };

   // `<form>` de verdade: Enter num campo salva. O hook ignora o submit sem
   // alteração ou com um salvamento já em voo.
   const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      if (canSave && !busy) void handleSave();
   };

   const handleConfirmDelete = async () => {
      await handleDelete();
      setShowDeleteConfirm(false);
   };

   // Sem cartão e sem permissão de criar, um formulário inteiro desabilitado
   // não diz nada: o que há para saber é que o piloto não tem cartão.
   const semCartaoParaVer = !isEdit && !canSave;

   return (
      <>
         {/* Ancorado no topo (o default do Flowbite é centralizar): o erro do
             nível e a troca de dica mudam a altura do corpo, e centralizado o
             modal pulava sob o cursor. Preso no topo, só a borda de baixo se
             move. Ver `frontend-armadilhas.md`. */}
         <Modal
            show={show}
            onClose={busy ? undefined : handleClose}
            size="lg"
            dismissible={!busy && !showDeleteConfirm && !showDiscard}
            position="top-center"
            className="py-8"
         >
            <ModalHeader>
               <span className="block text-base sm:text-lg">
                  {!canSave
                     ? "Cartão de instrução"
                     : isEdit
                       ? "Editar cartão"
                       : "Cadastrar cartão"}
               </span>
            </ModalHeader>

            <ModalBody>
               <div className="space-y-3.5">
                  <MilitarInfo item={item} />

                  {semCartaoParaVer ? (
                     <div className="flex flex-col items-center rounded border border-dashed border-slate-300 px-4 py-8 text-center dark:border-gray-600">
                        <p className="font-medium text-gray-600 dark:text-gray-300">
                           Nenhum cartão de instrução cadastrado
                        </p>
                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                           Você não tem permissão para cadastrar cartões de
                           instrução.
                        </p>
                     </div>
                  ) : (
                     // O botão Salvar fica no rodapé, fora do `<form>`; o
                     // atributo `form` o associa (e mantém o Enter funcionando)
                     // sem quebrar o flex que faz só o corpo rolar.
                     <form
                        id={formId}
                        onSubmit={handleSubmit}
                        noValidate
                        className="space-y-3.5"
                     >
                        <FormSection
                           title="Provas e validações"
                           subtitle="Data de vencimento de cada prova"
                        >
                           <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                              {PROVA_FIELDS.map((f) => {
                                 const name =
                                    `${f.key}_validade` as keyof CartaoFormState;
                                 return (
                                    <DateField
                                       key={f.key}
                                       label={f.label}
                                       labelText={f.label}
                                       name={name}
                                       value={formData[name]}
                                       onChange={handleInput}
                                       onClear={clear(name)}
                                       disabled={!canSave}
                                       changed={changed(name)}
                                       error={errors[name]}
                                    />
                                 );
                              })}
                           </div>
                        </FormSection>

                        <FormSection
                           title="Idiomas"
                           subtitle="Nível de proficiência e vencimento"
                        >
                           <div className="space-y-3">
                              {LANG_FIELDS.map((f) => (
                                 <IdiomaFields
                                    key={f.key}
                                    field={f}
                                    nivel={formData[f.levelName]}
                                    validade={formData[f.validadeName]}
                                    nivelError={errors[f.levelName]}
                                    validadeError={errors[f.validadeName]}
                                    nivelChanged={changed(f.levelName)}
                                    validadeChanged={changed(f.validadeName)}
                                    onChange={handleInput}
                                    onClearValidade={clear(f.validadeName)}
                                    readOnly={!canSave}
                                 />
                              ))}
                           </div>
                        </FormSection>
                     </form>
                  )}
               </div>
            </ModalBody>

            <ModalFooter>
               <div className="flex w-full items-center justify-between gap-2">
                  <div>
                     {/* Destrutivo não precisa ser o botão mais chamativo: a
                         confirmação em modal já segura o gatilho. Abaixo de
                         `sm` fica só o ícone (px-3, 42×40px): com o rótulo,
                         Remover + Cancelar + Salvar passavam da borda a 360px.
                         O texto segue no nome acessível ("Remover cartão"). */}
                     {canDelete && (
                        <Button
                           color="light"
                           size="sm"
                           className="px-3 text-xs"
                           onClick={() => setShowDeleteConfirm(true)}
                           disabled={busy}
                        >
                           <span className="flex items-center text-red-700">
                              <HiTrash
                                 aria-hidden
                                 className="h-4 w-4 sm:mr-2"
                              />
                              <span className="sr-only sm:not-sr-only">
                                 Remover <span className="sr-only">cartão</span>
                              </span>
                           </span>
                        </Button>
                     )}
                  </div>
                  <div className="flex gap-2">
                     <Button
                        color="light"
                        size="sm"
                        className="text-xs"
                        onClick={handleClose}
                        disabled={busy}
                     >
                        {canSave ? "Cancelar" : "Fechar"}
                     </Button>
                     {canSave && (
                        // `disabled` só pela falta de alteração. Em voo fica
                        // `aria-disabled`: `disabled` no botão focado manda o
                        // foco para o <body> (regra "Botão durante envio").
                        <Button
                           type="submit"
                           form={formId}
                           color="primary"
                           size="sm"
                           className="text-xs"
                           disabled={!isDirty}
                           aria-disabled={busy || undefined}
                           aria-busy={isSaving}
                        >
                           {isSaving ? (
                              <>
                                 <Spinner
                                    size="sm"
                                    color="white"
                                    className="mr-2"
                                 />
                                 Salvando…
                              </>
                           ) : alterados > 1 ? (
                              // A soma só aparece quando passa de um: com
                              // uma alteração, o marcador no campo já basta.
                              <>
                                 Salvar{" "}
                                 <span aria-hidden className="ml-1">
                                    ({alterados})
                                 </span>
                                 <span className="sr-only">
                                    {alterados} alterações
                                 </span>
                              </>
                           ) : (
                              "Salvar"
                           )}
                        </Button>
                     )}
                  </div>
               </div>
            </ModalFooter>
         </Modal>

         {/* Sob o mesmo gate do gatilho: a exclusão não depende de invariante
             implícita do estado. */}
         {canDelete && (
            <ConfirmModal
               show={showDeleteConfirm}
               title="Confirmar exclusão"
               description={`Remover o cartão de ${item.p_g.toUpperCase()} ${item.nome_guerra.toUpperCase()}? Esta ação não pode ser desfeita.`}
               isLoading={isDeleting}
               onClose={() => setShowDeleteConfirm(false)}
               onConfirm={handleConfirmDelete}
               confirmButtonText="Remover"
               icon={HiTrash}
            />
         )}

         <ConfirmModal
            show={showDiscard}
            title="Descartar alterações?"
            description={
               alterados === 1
                  ? "A alteração feita neste cartão será perdida."
                  : `As ${alterados} alterações feitas neste cartão serão perdidas.`
            }
            onClose={() => setShowDiscard(false)}
            onConfirm={onClose}
            confirmButtonText="Descartar"
            cancelButtonText="Continuar editando"
         />
      </>
   );
}
