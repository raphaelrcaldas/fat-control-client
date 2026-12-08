import { useRef, useState } from "react";
import { useToast } from "@/app/context/toast";
import { useUpsertCartao, useDeleteCartao } from "@/hooks/queries";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { formatSaveError, type ApiErrorLabels } from "@/../utils/apiErrors";
import type {
   TripCartoesOut,
   CartoesUpsert,
} from "services/routes/instrucao/cartoes";
import { LANG_FIELDS, PROVA_FIELDS } from "../cartoes.config";
import { dataIncompleta } from "../utils/dataIncompleta";

export interface CartaoFormState {
   ptai_validade: string;
   tai_s_validade: string;
   tai_s1_validade: string;
   cvi_validade: string;
   hab_espanhol: string;
   val_espanhol: string;
   hab_ingles: string;
   val_ingles: string;
}

export type CartaoFormErrors = Partial<Record<keyof CartaoFormState, string>>;

// Rótulos do 422 (`body.val_espanhol` → "Validade do Espanhol"), derivados das
// mesmas fontes do formulário.
const ERROR_LABELS: ApiErrorLabels = {
   fields: Object.fromEntries([
      ...PROVA_FIELDS.map((f) => [`${f.key}_validade`, f.label]),
      ...LANG_FIELDS.flatMap((f) => [
         [f.levelName, `Nível de ${f.lang}`],
         [f.validadeName, `Validade de ${f.lang}`],
      ]),
   ]),
};

function buildFormState(item: TripCartoesOut): CartaoFormState {
   return {
      ptai_validade: item.cartao?.ptai_validade ?? "",
      tai_s_validade: item.cartao?.tai_s_validade ?? "",
      tai_s1_validade: item.cartao?.tai_s1_validade ?? "",
      cvi_validade: item.cartao?.cvi_validade ?? "",
      hab_espanhol: item.cartao?.hab_espanhol ?? "",
      val_espanhol: item.cartao?.val_espanhol ?? "",
      hab_ingles: item.cartao?.hab_ingles ?? "",
      val_ingles: item.cartao?.val_ingles ?? "",
   };
}

const DATE_NAMES: Array<keyof CartaoFormState> = [
   ...PROVA_FIELDS.map((f) => `${f.key}_validade` as keyof CartaoFormState),
   ...LANG_FIELDS.map((f) => f.validadeName),
];

// Ordem de leitura do formulário, de cima para baixo: o foco vai ao primeiro
// campo inválido nessa ordem.
const FORM_ORDER: Array<keyof CartaoFormState> = [
   ...PROVA_FIELDS.map((f) => `${f.key}_validade` as keyof CartaoFormState),
   ...LANG_FIELDS.flatMap((f) => [f.levelName, f.validadeName]),
];

function validate(form: CartaoFormState): CartaoFormErrors {
   const errors: CartaoFormErrors = {};
   // Ano digitado pela metade (`0026-06-01`) seria gravado como está.
   for (const name of DATE_NAMES) {
      if (dataIncompleta(form[name])) {
         errors[name] = "Data incompleta: informe o ano com 4 dígitos.";
      }
   }
   // Espelha o `validade_requer_habilitacao` do backend: validade de idioma
   // sem nível é recusada lá, então barra aqui com o erro no próprio campo em
   // vez de um 422 depois do clique.
   for (const f of LANG_FIELDS) {
      if (form[f.validadeName] && !form[f.levelName]) {
         errors[f.levelName] = "Informe o nível para registrar a validade.";
      }
   }
   return errors;
}

function resumoDosErros(errors: CartaoFormErrors): string {
   const partes: string[] = [];
   const datas = DATE_NAMES.filter((k) => errors[k]);
   if (datas.length > 0) {
      partes.push(
         `Confira o ano de ${datas.map((k) => ERROR_LABELS.fields[k]).join(", ")}.`
      );
   }
   const niveis = LANG_FIELDS.filter((f) => errors[f.levelName]);
   if (niveis.length > 0) {
      partes.push(
         `Informe o nível de ${niveis.map((f) => f.lang).join(" e ")} para registrar a validade.`
      );
   }
   return partes.join(" ");
}

// Encapsula estado do form + mutations + toast. O modal fica só com
// apresentação. O componente remonta a cada novo `item` (page usa
// `editItem && <Modal item={editItem}>`), então o initializer do useState
// basta — sem necessidade de useEffect de reset.
export function useCartaoForm(item: TripCartoesOut, onClose: () => void) {
   const { push } = useToast();
   const { hasPerm } = usePermBased();
   const isEdit = !!item.cartao;

   const upsertMutation = useUpsertCartao();
   const deleteMutation = useDeleteCartao();

   // Snapshot do que veio do servidor: `isDirty` compara com ele. Não muda
   // depois do mount — salvar fecha o modal, e a page o remonta por item.
   const [initial] = useState<CartaoFormState>(() => buildFormState(item));
   const [formData, setFormData] = useState<CartaoFormState>(initial);
   const [errors, setErrors] = useState<CartaoFormErrors>({});
   // Trava síncrona: o `isPending` da mutation só chega no próximo render, e
   // um Enter repetido no campo entraria duas vezes no submit.
   const savingRef = useRef(false);

   // Na ordem do formulário: o modal marca cada um e o Salvar mostra a soma.
   const changedFields = FORM_ORDER.filter((k) => formData[k] !== initial[k]);
   const isDirty = changedFields.length > 0;

   const setField = (name: keyof CartaoFormState, value: string) => {
      setFormData((prev) => ({ ...prev, [name]: value }));
      // Editar o campo resolve o próprio erro; qualquer edição no par do
      // idioma também pode resolver o erro do nível.
      const lang = LANG_FIELDS.find(
         (f) => f.levelName === name || f.validadeName === name
      );
      const limpar = [name, lang?.levelName].filter(
         (k): k is keyof CartaoFormState => !!k && !!errors[k]
      );
      if (limpar.length > 0) {
         setErrors((prev) => {
            const next = { ...prev };
            for (const k of limpar) delete next[k];
            return next;
         });
      }
   };

   const handleInput = (
      e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
   ) => setField(e.target.name as keyof CartaoFormState, e.target.value);

   const handleSave = async () => {
      if (savingRef.current || !isDirty) return;
      const found = validate(formData);
      const primeiro = FORM_ORDER.find((k) => found[k]);
      if (primeiro) {
         setErrors(found);
         // O erro no campo pode estar abaixo da dobra do modal e só é lido
         // pelo leitor de tela com foco no campo: foca o primeiro e resume
         // no toast.
         document.getElementById(primeiro)?.focus();
         push({
            title: "Atenção",
            message: resumoDosErros(found),
            type: "error",
         });
         return;
      }

      const data: CartoesUpsert = {
         ptai_validade: formData.ptai_validade || null,
         tai_s_validade: formData.tai_s_validade || null,
         tai_s1_validade: formData.tai_s1_validade || null,
         cvi_validade: formData.cvi_validade || null,
         hab_espanhol: formData.hab_espanhol || null,
         val_espanhol: formData.val_espanhol || null,
         hab_ingles: formData.hab_ingles || null,
         val_ingles: formData.val_ingles || null,
      };
      // Evita persistir um cartão totalmente vazio (todos os campos null),
      // que criaria um registro sem conteúdo mas marcado como cadastrado.
      const hasAnyValue = Object.values(data).some((v) => v !== null);
      if (!hasAnyValue) {
         push({
            title: "Atenção",
            // O "Remover" só existe para quem tem `delete`.
            message:
               isEdit && hasPerm("instrucao.cartoes", "delete")
                  ? "Todos os campos estão vazios. Para apagar o cartão, use “Remover”."
                  : "Preencha ao menos um campo para salvar.",
            type: "error",
         });
         return;
      }

      savingRef.current = true;
      try {
         await upsertMutation.mutateAsync({ trip_id: item.trip_id, data });
         push({
            message: isEdit
               ? "Cartão atualizado com sucesso"
               : "Cartão cadastrado com sucesso",
            type: "success",
         });
         onClose();
      } catch (err: unknown) {
         // Só o erro libera a trava: no sucesso o modal fecha.
         savingRef.current = false;
         push({
            title: "Erro",
            message: formatSaveError(
               err,
               "Erro ao salvar cartão",
               ERROR_LABELS
            ),
            type: "error",
         });
      }
   };

   const handleDelete = async () => {
      try {
         await deleteMutation.mutateAsync(item.trip_id);
         push({ message: "Cartão removido com sucesso", type: "success" });
         onClose();
      } catch (err: unknown) {
         const message =
            err instanceof Error ? err.message : "Erro ao remover cartão";
         push({ title: "Erro", message, type: "error" });
      }
   };

   return {
      formData,
      errors,
      isDirty,
      changedFields,
      setField,
      handleInput,
      handleSave,
      handleDelete,
      isEdit,
      isSaving: upsertMutation.isPending,
      isDeleting: deleteMutation.isPending,
   };
}
