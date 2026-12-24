"use client";

import { useState, useEffect, useRef } from "react";
import {
   Modal,
   ModalHeader,
   ModalBody,
   ModalFooter,
   Button,
   Label,
} from "flowbite-react";
import { HiDocumentText } from "react-icons/hi";
import clsx from "clsx";
import type { CampoEspecial } from "services/routes/om/ordens";

interface OrdemEspecialModalProps {
   isOpen: boolean;
   onClose: () => void;
   onSave: (campo: CampoEspecial) => void;
   campo: CampoEspecial | null; // null = novo campo
   campoIndex: number | null; // null = adicionar, >= 0 = editar
}

export function OrdemEspecialModal({
   isOpen,
   onClose,
   onSave,
   campo,
   campoIndex,
}: OrdemEspecialModalProps) {
   const isEditing = campoIndex !== null && campo !== null;
   const modalTitle = isEditing
      ? `Editar Ordem Especial`
      : "Nova Ordem Especial";

   // Foco inicial via prop oficial do Modal — autoFocus nativo quebra a
   // devolução de foco ao fechar (ver notas de armadilhas do Flowbite)
   const labelInputRef = useRef<HTMLInputElement>(null);

   // Estado local do formulário
   const [formData, setFormData] = useState<CampoEspecial>({
      label: "",
      valor: "",
   });

   // Erro de obrigatório só aparece após o campo ser visitado (blur),
   // para o formulário não "nascer" vermelho — mesmo padrão do EtapaModal
   const [valorTouched, setValorTouched] = useState(false);

   // Inicializar formulário quando modal abre
   useEffect(() => {
      if (!isOpen) return;

      setValorTouched(false);

      if (isEditing && campo) {
         setFormData({ ...campo });
      } else {
         setFormData({ label: "", valor: "" });
      }
   }, [isOpen, isEditing, campo]);

   // Validação
   const isValorEmpty = !formData.valor.trim();
   const showValorError = valorTouched && isValorEmpty;
   const cannotSave = isValorEmpty;

   const handleSave = () => {
      if (cannotSave) return;
      onSave({
         label: formData.label.trim(),
         valor: formData.valor.trim(),
      });
      onClose();
   };

   const inputBaseClass =
      "w-full rounded border bg-white px-3 py-2 text-xs text-gray-900 focus:border-transparent focus:ring-2 disabled:cursor-not-allowed disabled:opacity-50";

   return (
      <Modal
         show={isOpen}
         onClose={onClose}
         dismissible
         size="md"
         initialFocus={labelInputRef}
      >
         <ModalHeader>
            <div className="flex items-center gap-2 text-base sm:text-lg">
               <HiDocumentText className="h-5 w-5 text-purple-500" />
               {modalTitle}
            </div>
         </ModalHeader>

         <ModalBody>
            <div className="space-y-3.5">
               {/* Campo: Label */}
               <div>
                  <Label
                     htmlFor="campo_label"
                     className="mb-1.5 block text-xs font-medium text-gray-700"
                  >
                     Nome do Campo
                  </Label>
                  <input
                     ref={labelInputRef}
                     type="text"
                     id="campo_label"
                     value={formData.label}
                     onChange={(e) =>
                        setFormData((prev) => ({
                           ...prev,
                           label: e.target.value,
                        }))
                     }
                     placeholder="Ex: Observação, Autorização, etc."
                     className={clsx(
                        inputBaseClass,
                        "border-gray-300 focus:ring-purple-500"
                     )}
                  />
               </div>

               {/* Campo: Valor */}
               <div>
                  <Label
                     htmlFor="campo_valor"
                     className="mb-1.5 block text-xs font-medium text-gray-700"
                  >
                     Valor <span className="text-red-500">*</span>
                  </Label>
                  <textarea
                     id="campo_valor"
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
                     className={clsx(
                        inputBaseClass,
                        "resize-none",
                        showValorError
                           ? "border-red-300 focus:ring-red-500"
                           : "border-gray-300 focus:ring-purple-500"
                     )}
                  />
                  {showValorError && (
                     <span className="mt-1 block text-xs text-red-500">
                        Obrigatório
                     </span>
                  )}
               </div>
            </div>
         </ModalBody>

         <ModalFooter>
            <div className="flex w-full justify-end gap-3">
               <Button
                  size="sm"
                  className="text-xs"
                  color="gray"
                  onClick={onClose}
               >
                  Cancelar
               </Button>
               <Button
                  size="sm"
                  className="text-xs"
                  color="purple"
                  onClick={handleSave}
                  disabled={cannotSave}
               >
                  {isEditing ? "Salvar Alterações" : "Adicionar"}
               </Button>
            </div>
         </ModalFooter>
      </Modal>
   );
}
