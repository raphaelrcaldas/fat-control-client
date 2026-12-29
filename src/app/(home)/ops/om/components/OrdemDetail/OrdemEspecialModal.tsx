"use client";

import { useId, useRef, useState, type ComponentProps } from "react";
import { HiDocumentText } from "react-icons/hi";
import { CadastroFooter } from "@/components/lista/CadastroDialog";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { CampoEspecial } from "services/routes/om/ordens";

interface OrdemEspecialModalProps {
   onClose: () => void;
   onSave: (campo: CampoEspecial) => void;
   campo: CampoEspecial | null; // null = novo campo
   /** Para onde o foco volta: o cartão salvo é outro nó. */
   finalFocus?: ComponentProps<typeof DialogContent>["finalFocus"];
}

const focoRoxo = "focus:border-purple-500 focus:ring-purple-500";

// Montado só enquanto aberto: o estado nasce do campo e morre ao fechar
export function OrdemEspecialModal({
   onClose,
   onSave,
   campo,
   finalFocus,
}: OrdemEspecialModalProps) {
   const isEditing = campo !== null;
   const formId = useId();
   const labelInputRef = useRef<HTMLInputElement>(null);

   const [inicial] = useState<CampoEspecial>(() =>
      campo ? { ...campo } : { label: "", valor: "" }
   );
   const [formData, setFormData] = useState(inicial);
   const alterado =
      formData.label !== inicial.label || formData.valor !== inicial.valor;
   const [descartando, setDescartando] = useState(false);
   const fechar = () => (alterado ? setDescartando(true) : onClose());

   // Erro de obrigatório só aparece após o campo ser visitado (blur),
   // para o formulário não "nascer" vermelho — mesmo padrão do EtapaModal
   const [valorTouched, setValorTouched] = useState(false);

   const isValorEmpty = !formData.valor.trim();
   const cannotSave = isValorEmpty || (isEditing && !alterado);

   const handleSave = (e: React.FormEvent) => {
      e.preventDefault();
      // O portal propaga o submit pela árvore do React: não é o da OM
      e.stopPropagation();
      if (cannotSave) return;
      onSave({
         label: formData.label.trim(),
         valor: formData.valor.trim(),
      });
      onClose();
   };

   return (
      <Dialog open onOpenChange={fechar} closeOnOutsideClick={!alterado}>
         <DialogContent initialFocus={labelInputRef} finalFocus={finalFocus}>
            <DialogHeader className="px-4 py-3">
               <DialogTitle className="flex items-center gap-2">
                  <HiDocumentText
                     aria-hidden
                     className="h-5 w-5 text-purple-500"
                  />
                  {isEditing ? "Editar Ordem Especial" : "Nova Ordem Especial"}
               </DialogTitle>
            </DialogHeader>

            <DialogBody className="p-4">
               <form
                  id={formId}
                  noValidate
                  onSubmit={handleSave}
                  className="space-y-3.5"
               >
                  <Field id="campo_label" label="Nome do Campo">
                     <Input
                        ref={labelInputRef}
                        type="text"
                        value={formData.label}
                        onChange={(e) =>
                           setFormData((prev) => ({
                              ...prev,
                              label: e.target.value,
                           }))
                        }
                        placeholder="Ex: Observação, Autorização, etc."
                        className={focoRoxo}
                     />
                  </Field>
                  <Field
                     id="campo_valor"
                     label="Valor"
                     required
                     error={
                        valorTouched && isValorEmpty
                           ? { message: "Obrigatório" }
                           : undefined
                     }
                  >
                     <Textarea
                        value={formData.valor}
                        onChange={(e) =>
                           setFormData((prev) => ({
                              ...prev,
                              valor: e.target.value,
                           }))
                        }
                        placeholder="Digite o valor do campo..."
                        rows={4}
                        onBlur={() => setValorTouched(true)}
                        className={`resize-none ${focoRoxo}`}
                     />
                  </Field>
               </form>
            </DialogBody>

            <CadastroFooter
               className="justify-between px-4 max-md:*:flex-none"
               form={formId}
               readOnly={false}
               ocupado={false}
               salvando={false}
               impedimento={
                  !cannotSave
                     ? undefined
                     : isValorEmpty
                       ? "Preencha o valor"
                       : "Nenhuma alteração para salvar"
               }
               textoSalvar={isEditing ? "Salvar" : "Adicionar"}
               onClose={fechar}
            />

            <ConfirmModal
               show={descartando}
               title="Descartar alterações?"
               description={
                  isEditing
                     ? "O que você mudou será perdido."
                     : "O que você preencheu será perdido."
               }
               onClose={() => setDescartando(false)}
               onConfirm={onClose}
               confirmButtonText="Descartar"
               cancelButtonText="Continuar editando"
            />
         </DialogContent>
      </Dialog>
   );
}
