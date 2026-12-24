/**
 * Campo com edição inline. Exibe o valor e, ao clicar no lápis (ou quando o
 * banner de cadastro incompleto solicita foco), abre o editor adequado ao
 * tipo (texto, data, número, telefone com máscara, select ou searchable).
 */

import { useContext, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { useMask } from "@react-input/mask";
import { TextInput, Select } from "flowbite-react";
import type { UserUpdate } from "services/routes/users";
import { formatPhone, phoneMaskConfig } from "@/constants/formats";
import { SearchableSelect } from "@/components/SearchableSelect";
import { useUpdateUser } from "@/hooks/queries";
import { useAuth } from "@/app/context/auth";
import { useToast } from "@/app/context/toast";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { FieldIconChip } from "./FieldIconChip";
import { formatUserSaveError } from "../../userErrors";
import { FieldFocusContext } from "./FieldFocusContext";
import { FieldEditButton, FieldSaveCancel } from "./FieldActions";
import { useReturnFocusOnClose } from "./useReturnFocusOnClose";
import { CONTROL_TEXT, EDITOR_W } from "./fieldStyles";
import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";

export type FieldType =
   "text" | "email" | "date" | "number" | "select" | "searchable" | "phone";

export interface FieldConfig {
   icon: React.ComponentType<{ className?: string }>;
   label: string;
   fieldName: keyof UserUpdate;
   value: string | null | undefined;
   rawValue: string;
   type?: FieldType;
   options?: { value: string; label: string }[];
   maxLength?: number;
}

export function EditableField({
   icon: Icon,
   label,
   value,
   rawValue,
   fieldName,
   userId,
   type = "text",
   options,
   maxLength,
}: FieldConfig & { userId: number }) {
   const [editing, setEditing] = useState(false);
   const [localValue, setLocalValue] = useState(rawValue);
   const updateMutation = useUpdateUser();
   const { userId: meuId } = useAuth();
   const { hasPerm } = usePermBased();
   // Mesma regra do PUT /users/{id}: a permissão ou o próprio cadastro.
   const podeEditar = meuId === userId || hasPerm("users", "update");
   const { push } = useToast();
   const { focusReq } = useContext(FieldFocusContext);
   // Último nonce de foco já tratado — evita reabrir a edição quando o
   // efeito re-roda por mudança de `rawValue` (ex.: refetch após salvar).
   const lastFocusN = useRef(0);
   // Ao fechar a edição o foco volta ao lápis, se ficou órfão no `body`.
   const editBtnRef = useReturnFocusOnClose(editing);
   // Trava síncrona: `saving` só muda após o render, e dois Enter seguidos
   // poderiam passar pelo guard antes disso.
   const savingRef = useRef(false);

   // Wrapper do trilho do editor: dele se acha o gatilho do `searchable`.
   const editorRef = useRef<HTMLDivElement>(null);

   const saving = updateMutation.isPending;

   const phoneMaskRef = useMask(phoneMaskConfig);

   function startEdit() {
      setLocalValue(type === "phone" ? formatPhone(rawValue) : rawValue);
      setEditing(true);
   }

   // Abre a edição apenas quando o banner solicita um NOVO foco neste
   // campo (nonce inédito), não a cada mudança de valor.
   useEffect(() => {
      if (focusReq?.field === fieldName && focusReq.n !== lastFocusN.current) {
         lastFocusN.current = focusReq.n;
         if (!podeEditar) return;
         setLocalValue(type === "phone" ? formatPhone(rawValue) : rawValue);
         setEditing(true);
      }
   }, [focusReq, fieldName, rawValue, type, podeEditar]);

   // O gatilho do `SearchableSelect` não tem `autoFocus`: focá-lo ao abrir.
   useEffect(() => {
      if (editing && type === "searchable") {
         editorRef.current
            ?.querySelector<HTMLButtonElement>(
               'button[aria-haspopup="listbox"]'
            )
            ?.focus();
      }
   }, [editing, type]);

   function cancelEdit() {
      setLocalValue(rawValue);
      setEditing(false);
   }

   async function save() {
      if (savingRef.current) return;
      const stripped =
         type === "phone" ? localValue.replace(/\D/g, "") : localValue;
      const newVal =
         type === "number" ? Number(stripped) || null : stripped || null;
      if (
         String(newVal ?? "").toLowerCase() ===
         String(rawValue ?? "").toLowerCase()
      ) {
         setEditing(false);
         return;
      }

      savingRef.current = true;
      try {
         await updateMutation.mutateAsync({
            id: userId,
            data: { [fieldName]: newVal } as UserUpdate,
         });

         // "Campo …" concorda com qualquer rótulo ("Função", "Telefone").
         push({ message: `Campo ${label} atualizado`, type: "success" });
         setEditing(false);
      } catch (err: unknown) {
         push({
            message: formatUserSaveError(err, "Erro ao atualizar"),
            type: "error",
         });
      } finally {
         savingRef.current = false;
      }
   }

   function handleKeyDown(e: React.KeyboardEvent) {
      if (e.key === "Enter" || e.key === "Escape") {
         // Sem isto o keypress do Enter cai no lápis recém-focado
         // (useReturnFocusOnClose) e reabre o editor. Não remover.
         e.preventDefault();
         // Durante o PATCH, ou com a tecla segurada (repeat), nada age: Enter
         // repetido fecharia o editor recém-aberto ou repetiria o save.
         if (saving || e.repeat) return;
         if (e.key === "Enter") save();
         else cancelEdit();
      }
   }

   if (editing) {
      return (
         <div
            id={`field-${fieldName}`}
            className="flex items-center gap-3 px-4 py-2.5"
         >
            <FieldIconChip icon={Icon} tone="blue" />
            <div className="min-w-0 flex-1">
               <p className="mb-1 text-xs font-medium tracking-wide text-gray-500 uppercase">
                  {label}
               </p>
               <div className="flex items-center gap-1.5">
                  {/* Trilho único de largura para todo tipo de editor. */}
                  <div
                     ref={editorRef}
                     className={clsx(EDITOR_W, CONTROL_TEXT)}
                     // Esc com a lista fechada cancela a edição; com ela
                     // aberta o `SearchableSelect` o trata em `window`.
                     onKeyDown={
                        type === "searchable"
                           ? (e) => {
                                if (
                                   e.key === "Escape" &&
                                   !e.defaultPrevented &&
                                   !saving
                                ) {
                                   e.preventDefault();
                                   cancelEdit();
                                }
                             }
                           : undefined
                     }
                  >
                     {type === "phone" ? (
                        <TextInput
                           sizing="sm"
                           theme={CAMPO_COMPACTO}
                           ref={phoneMaskRef}
                           aria-label={label}
                           type="tel"
                           inputMode="numeric"
                           value={localValue}
                           onChange={(e) => setLocalValue(e.target.value)}
                           onKeyDown={handleKeyDown}
                           readOnly={saving}
                           placeholder="(__) _____-____"
                           autoFocus
                        />
                     ) : type === "select" && options ? (
                        <Select
                           sizing="sm"
                           theme={CAMPO_COMPACTO}
                           aria-label={label}
                           value={localValue}
                           aria-disabled={saving}
                           onChange={(e) => {
                              if (!saving) setLocalValue(e.target.value);
                           }}
                           onKeyDown={handleKeyDown}
                           autoFocus
                        >
                           <option value="" disabled>
                              Selecione...
                           </option>
                           {options.map((opt) => (
                              <option key={opt.value} value={opt.value}>
                                 {opt.label}
                              </option>
                           ))}
                        </Select>
                     ) : type === "searchable" && options ? (
                        <SearchableSelect
                           sizing="sm"
                           clearable
                           value={localValue}
                           onChange={(v) => {
                              if (!saving) setLocalValue(v);
                           }}
                           options={options}
                        />
                     ) : (
                        <TextInput
                           sizing="sm"
                           theme={CAMPO_COMPACTO}
                           aria-label={label}
                           type={type}
                           value={localValue}
                           onChange={(e) => setLocalValue(e.target.value)}
                           onKeyDown={handleKeyDown}
                           readOnly={saving}
                           maxLength={maxLength}
                           autoFocus
                        />
                     )}
                  </div>
                  <FieldSaveCancel
                     onSave={save}
                     onCancel={cancelEdit}
                     saving={saving}
                     enterSaves={type !== "searchable"}
                  />
               </div>
            </div>
         </div>
      );
   }

   return (
      <div
         id={`field-${fieldName}`}
         className="flex items-center gap-3 px-4 py-3"
      >
         <FieldIconChip icon={Icon} />
         <div className="min-w-0">
            <p className="mb-0.5 text-xs font-medium tracking-wide text-gray-500 uppercase">
               {label}
            </p>
            <div className="flex items-center gap-1.5">
               <p className="text-xs leading-tight font-semibold text-gray-900 select-all">
                  {value || "—"}
               </p>
               {podeEditar && (
                  <FieldEditButton
                     ref={editBtnRef}
                     label={label}
                     onClick={startEdit}
                  />
               )}
            </div>
         </div>
      </div>
   );
}
