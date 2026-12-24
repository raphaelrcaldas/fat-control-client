/**
 * Campo com edição inline do tripulante. Exibe o valor e, ao clicar no
 * lápis, abre o editor adequado ao tipo (texto, data ou select), salvando
 * um único campo por PATCH. Irmão de `users/[id]/components/EditableField`:
 * compartilha com ele o chip, os botões (`FieldActions`) e as classes de
 * largura e texto do editor (`fieldStyles`), para as duas telas editarem
 * igual. Não tem `type="phone"` nem `FieldFocusContext` (não há banner de
 * pendências no tripulante, então não há consumidor do contexto de foco).
 */

import { useRef, useState } from "react";
import clsx from "clsx";
import { TextInput, Select } from "flowbite-react";
import type { UpdateTripData } from "services/routes/trips";
import { usePatchTrip } from "@/hooks/queries/useTrips";
import { useToast } from "@/app/context/toast";
import { formatSaveError } from "utils/apiErrors";
import { PermBased } from "@/app/(home)/hooks/usePermBased";
import { FieldIconChip } from "@/app/(home)/users/[id]/components/FieldIconChip";
import {
   FieldEditButton,
   FieldSaveCancel,
} from "@/app/(home)/users/[id]/components/FieldActions";
import { useReturnFocusOnClose } from "@/app/(home)/users/[id]/components/useReturnFocusOnClose";
import {
   CONTROL_TEXT,
   EDITOR_W,
} from "@/app/(home)/users/[id]/components/fieldStyles";
import { TRIP_FIELD_LABELS } from "./tripFieldLabels";
import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";

const ERROR_LABELS = { fields: TRIP_FIELD_LABELS };

export type TripFieldType = "text" | "date" | "select";

export interface TripFieldOption {
   value: string;
   label: string;
}

export interface TripFieldConfig {
   icon: React.ComponentType<{ className?: string }>;
   label: string;
   fieldName: keyof UpdateTripData;
   value: string | null | undefined;
   rawValue: string;
   type?: TripFieldType;
   options?: TripFieldOption[];
   maxLength?: number;
   /** Converte o valor digitado (e exibido) para maiúsculas — ex.: trig. */
   uppercase?: boolean;
   /** Filtro de tecla aplicado ao digitar (ex.: só letras no trigrama). */
   keyFilter?: (key: string) => boolean;
   /**
    * Bloqueia salvar o campo vazio, explicando o motivo em vez de deixar o
    * PATCH falhar no backend. Ex.: `data_op` é obrigatório para tripulante
    * não-aluno (`schemas/ops/tripulantes.py:28-33`).
    */
   blockClear?: boolean;
   blockClearMessage?: string;
}

export function EditableTripField({
   icon: Icon,
   label,
   value,
   rawValue,
   fieldName,
   tripId,
   type = "text",
   options,
   maxLength,
   uppercase,
   keyFilter,
   blockClear,
   blockClearMessage,
}: TripFieldConfig & { tripId: number }) {
   const [editing, setEditing] = useState(false);
   const [localValue, setLocalValue] = useState(rawValue);
   const [blockMsg, setBlockMsg] = useState<string | null>(null);
   const patchMutation = usePatchTrip();
   const { push } = useToast();
   // Ao fechar a edição o foco volta ao lápis, se ficou órfão no `body`.
   const editBtnRef = useReturnFocusOnClose(editing);
   // Trava síncrona: `saving` só muda após o render, e dois Enter seguidos
   // poderiam passar pelo guard antes disso.
   const savingRef = useRef(false);

   const saving = patchMutation.isPending;

   /** Forma canônica do valor no editor — ex.: trigrama é maiúsculo. */
   function normalize(v: string) {
      return uppercase ? v.toUpperCase() : v;
   }

   function startEdit() {
      setLocalValue(normalize(rawValue));
      setBlockMsg(null);
      setEditing(true);
   }

   function cancelEdit() {
      setLocalValue(normalize(rawValue));
      setBlockMsg(null);
      setEditing(false);
   }

   function changeValue(v: string) {
      setLocalValue(normalize(v));
   }

   async function save() {
      if (savingRef.current) return;
      const newVal = localValue.trim() || null;

      if (blockClear && newVal === null) {
         setBlockMsg(
            blockClearMessage ?? "Este campo não pode ficar em branco."
         );
         return;
      }

      if (
         String(newVal ?? "").toLowerCase() ===
         String(rawValue ?? "").toLowerCase()
      ) {
         setEditing(false);
         return;
      }

      savingRef.current = true;
      try {
         await patchMutation.mutateAsync({
            id: tripId,
            data: { [fieldName]: newVal } as Partial<UpdateTripData>,
         });

         // "Campo …" concorda com qualquer rótulo ("Função", "Trigrama").
         push({ message: `Campo ${label} atualizado`, type: "success" });
         setEditing(false);
      } catch (err: unknown) {
         push({
            message: formatSaveError(err, "Erro ao atualizar", ERROR_LABELS),
            type: "error",
         });
      } finally {
         savingRef.current = false;
      }
   }

   function handleKeyDown(e: React.KeyboardEvent) {
      // Enter/Esc antes do keyFilter: filtros como o do trigrama não os aceitam.
      if (e.key === "Enter" || e.key === "Escape") {
         // Sem isto o keypress do Enter cai no lápis recém-focado
         // (useReturnFocusOnClose) e reabre o editor. Não remover.
         e.preventDefault();
         // Durante o PATCH, ou com a tecla segurada (repeat), nada age: Enter
         // repetido fecharia o editor recém-aberto ou repetiria o save.
         if (saving || e.repeat) return;
         if (e.key === "Enter") save();
         else cancelEdit();
         return;
      }
      if (keyFilter && !keyFilter(e.key)) e.preventDefault();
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
                  <div className={clsx(EDITOR_W, CONTROL_TEXT)}>
                     {type === "select" && options ? (
                        <Select
                           sizing="sm"
                           theme={CAMPO_COMPACTO}
                           aria-label={label}
                           value={localValue}
                           aria-disabled={saving}
                           onChange={(e) => {
                              if (!saving) changeValue(e.target.value);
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
                     ) : (
                        <TextInput
                           sizing="sm"
                           theme={CAMPO_COMPACTO}
                           aria-label={label}
                           type={type}
                           value={localValue}
                           onChange={(e) => changeValue(e.target.value)}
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
                  />
               </div>
               {blockMsg && (
                  <p className="mt-1 text-xs text-red-600">{blockMsg}</p>
               )}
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
               <PermBased resource="ops.tripulantes" requiredPerm="update">
                  <FieldEditButton
                     ref={editBtnRef}
                     label={label}
                     onClick={startEdit}
                  />
               </PermBased>
            </div>
         </div>
      </div>
   );
}
