"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import {
   Modal,
   ModalHeader,
   ModalBody,
   Button,
   Label,
   Select,
   TextInput,
   Textarea,
   ToggleSwitch,
   Spinner,
} from "flowbite-react";
import clsx from "clsx";
import { ApiError } from "services/Api";
import { useToast } from "@/app/context/toast";
import {
   useCreateAeronave,
   useUpdateAeronave,
   useOrgProjetos,
} from "@/hooks/queries/useAeronaves";
import {
   humanizeValidationErrors,
   translatePydanticMessage,
   type ApiErrorLabels,
} from "@/../utils/apiErrors";
import {
   aeronaveFormSchema,
   defaultAeronaveValues,
   SITUACOES,
   type AeronaveFormData,
} from "../schemas/aeronaveSchema";
import type { AeronavePublic, AeronaveUpdate } from "services/routes/aeronaves";

interface AeronaveFormModalProps {
   show: boolean;
   onClose: () => void;
   editingAeronave: AeronavePublic | null;
}

type FormErrors = Partial<Record<keyof AeronaveFormData, string>>;

/**
 * Rótulos dos erros de validação (422) vindos do backend, ex.:
 * `body.matricula` → "Matrícula". Só 6 campos — mapa local, sem arquivo
 * dedicado (ver `users/userErrors.ts` / `cegep/missoes/missaoErrors.ts` para
 * o padrão em features maiores).
 */
const AERONAVE_ERROR_LABELS: ApiErrorLabels = {
   fields: {
      matricula: "Matrícula",
      sit: "Situação",
      obs: "Observação",
      active: "Ativa",
      projeto: "Projeto",
   },
};

/**
 * `obs` vazia ou só com espaços vale `null` — o backend normaliza igual. Usada
 * no payload e no "mudou?", senão digitar só espaços conta como alteração.
 */
function normalizeObs(obs: string | null | undefined): string | null {
   return obs?.trim() || null;
}

export function AeronaveFormModal({
   show,
   onClose,
   editingAeronave,
}: AeronaveFormModalProps) {
   const isEditMode = !!editingAeronave;
   const { push } = useToast();
   const createMutation = useCreateAeronave();
   const updateMutation = useUpdateAeronave();
   const {
      data: projetosData,
      isLoading: projetosCarregando,
      isError: projetosFalhou,
   } = useOrgProjetos();
   const projetos = projetosData ?? [];
   const projetosErro = projetosFalhou && !projetosData;

   const [formData, setFormData] = useState<AeronaveFormData>(
      defaultAeronaveValues
   );
   const [errors, setErrors] = useState<FormErrors>({});

   useEffect(() => {
      if (show) {
         if (editingAeronave) {
            setFormData({
               matricula: editingAeronave.matricula,
               // `AeronavePublic.sit` é `string` livre no contrato da API
               // (backend sem enum no Pydantic — ver comentário em
               // `situacaoMeta` do schema); o form é mais estrito (enum do
               // Zod), daí o cast.
               sit: editingAeronave.sit as AeronaveFormData["sit"],
               obs: editingAeronave.obs || null,
               active: editingAeronave.active,
               projeto: editingAeronave.proj.id_projeto,
            });
         } else {
            setFormData(defaultAeronaveValues);
         }
         setErrors({});
      }
   }, [show, editingAeronave]);

   const isSubmitting = createMutation.isPending || updateMutation.isPending;

   // Escape, clique fora e o X do cabeçalho não fecham com o envio em voo.
   function handleClose() {
      if (isSubmitting) return;
      onClose();
   }

   // No modo criação o submit fica sempre habilitado — o Zod já valida em
   // handleSubmit e popula `errors`, então travar o botão só escondia a
   // mensagem do que faltava preencher. No modo edição mantém o guard de
   // "nada mudou" (intencional: não faz sentido salvar sem alteração). O
   // projeto não entra: é imutável depois do cadastro (o PUT não o aceita).
   const hasChanges = useMemo(() => {
      if (!isEditMode) return true;
      if (!editingAeronave) return false;
      return (
         formData.sit !== editingAeronave.sit ||
         normalizeObs(formData.obs) !== normalizeObs(editingAeronave.obs) ||
         formData.active !== editingAeronave.active
      );
   }, [formData, editingAeronave, isEditMode]);

   function updateField(
      field: keyof AeronaveFormData,
      value: string | boolean | null
   ) {
      setFormData((prev) => ({ ...prev, [field]: value }));
      setErrors((prev) => {
         const next = { ...prev };
         delete next[field];
         return next;
      });
   }

   function handleMatriculaChange(value: string) {
      const digitsOnly = value.replace(/\D/g, "").slice(0, 4);
      updateField("matricula", digitsOnly);
   }

   function handleSitChange(value: AeronaveFormData["sit"]) {
      setFormData((prev) => ({ ...prev, sit: value }));
      setErrors((prev) => {
         const next = { ...prev };
         delete next.sit;
         return next;
      });
   }

   // Roving tabindex do radiogroup "Situação" (ARIA APG): o grupo é uma
   // única parada de Tab — só o botão selecionado (ou o primeiro, se a
   // situação vier fora da lista, ex. valor legado) tem tabIndex 0.
   const sitButtonRefs = useRef<(HTMLButtonElement | null)[]>([]);
   // Alvo do foco inicial do modal (`initialFocus`): a Matrícula na criação,
   // o botão de situação selecionado na edição (matrícula ali é disabled).
   // `autoFocus` não serve: quebra a devolução de foco ao fechar.
   const initialFocusRef = useRef<HTMLElement | null>(null);
   const selectedSitIndex = SITUACOES.findIndex(
      (s) => s.value === formData.sit
   );
   const tabbableSitIndex = selectedSitIndex === -1 ? 0 : selectedSitIndex;

   function handleSitKeyDown(
      e: React.KeyboardEvent<HTMLButtonElement>,
      index: number
   ) {
      const total = SITUACOES.length;

      if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
         e.preventDefault();
         const nextIndex = (index - 1 + total) % total;
         handleSitChange(SITUACOES[nextIndex].value);
         sitButtonRefs.current[nextIndex]?.focus();
      } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
         e.preventDefault();
         const nextIndex = (index + 1) % total;
         handleSitChange(SITUACOES[nextIndex].value);
         sitButtonRefs.current[nextIndex]?.focus();
      } else if (e.key === " " || e.key === "Spacebar") {
         e.preventDefault();
         handleSitChange(SITUACOES[index].value);
      }
   }

   async function handleSubmit(e: React.FormEvent) {
      e.preventDefault();

      const result = aeronaveFormSchema.safeParse(formData);
      if (!result.success) {
         const fieldErrors: FormErrors = {};
         result.error.issues.forEach((issue) => {
            const field = issue.path[0] as keyof FormErrors;
            if (!fieldErrors[field]) {
               fieldErrors[field] = issue.message;
            }
         });
         setErrors(fieldErrors);
         return;
      }

      try {
         if (isEditMode) {
            const updateData: AeronaveUpdate = {};
            if (formData.sit !== editingAeronave!.sit)
               updateData.sit = formData.sit;
            const obs = normalizeObs(formData.obs);
            if (obs !== normalizeObs(editingAeronave!.obs))
               updateData.obs = obs;
            if (formData.active !== editingAeronave!.active)
               updateData.active = formData.active;

            const res = await updateMutation.mutateAsync({
               matricula: editingAeronave!.matricula,
               data: updateData,
            });

            push({
               title: "Sucesso!",
               message: res.message || "Aeronave atualizada com sucesso",
               type: "success",
            });

            onClose();
         } else {
            const res = await createMutation.mutateAsync({
               matricula: formData.matricula,
               active: formData.active,
               sit: formData.sit,
               obs: normalizeObs(formData.obs),
               projeto: formData.projeto,
            });

            push({
               title: "Sucesso!",
               message: res.message || "Aeronave cadastrada com sucesso",
               type: "success",
            });

            onClose();
         }
      } catch (err: unknown) {
         if (err instanceof ApiError && err.errors) {
            const fieldErrs: FormErrors = {};
            const formFields = Object.keys(
               aeronaveFormSchema.shape
            ) as (keyof AeronaveFormData)[];

            for (const [key, msg] of Object.entries(err.errors)) {
               const field = key.split(".").filter((s) => s !== "body")[0];
               if (formFields.includes(field as keyof AeronaveFormData)) {
                  fieldErrs[field as keyof AeronaveFormData] =
                     translatePydanticMessage(String(msg));
               }
            }
            setErrors(fieldErrs);

            const lines = humanizeValidationErrors(
               err.errors,
               AERONAVE_ERROR_LABELS
            );
            push({
               title: "Erro",
               message: [
                  err.message || "Erro de validação",
                  ...lines.map((l) => `• ${l}`),
               ].join("\n"),
               type: "error",
            });
            return;
         }

         push({
            title: "Erro",
            message:
               err instanceof Error ? err.message : "Erro ao salvar aeronave",
            type: "error",
         });
      }
   }

   return (
      <Modal
         show={show}
         size="md"
         onClose={handleClose}
         dismissible={!isSubmitting}
         initialFocus={initialFocusRef}
      >
         <ModalHeader as="h2">
            <span className="block text-base sm:text-lg">
               {isEditMode
                  ? `Editar Aeronave ${editingAeronave?.matricula}`
                  : "Cadastrar Nova Aeronave"}
            </span>
         </ModalHeader>
         <ModalBody>
            <form onSubmit={handleSubmit} className="space-y-4">
               {/* Matrícula */}
               <div>
                  <Label
                     htmlFor="matricula"
                     className="mb-1.5 block text-xs font-semibold"
                  >
                     Matrícula <span className="text-red-600">*</span>
                  </Label>
                  <TextInput
                     id="matricula"
                     type="text"
                     inputMode="numeric"
                     sizing="sm"
                     placeholder="0000"
                     maxLength={4}
                     value={formData.matricula}
                     onChange={(e) => handleMatriculaChange(e.target.value)}
                     disabled={isEditMode}
                     color={errors.matricula ? "failure" : "gray"}
                     ref={(el) => {
                        if (el && !isEditMode) initialFocusRef.current = el;
                     }}
                     aria-invalid={errors.matricula ? true : undefined}
                     aria-describedby={
                        errors.matricula ? "matricula-error" : undefined
                     }
                     theme={{
                        field: {
                           input: {
                              base: "font-mono tracking-widest",
                              sizes: { sm: "p-2 text-base/5 sm:text-base/5" },
                           },
                        },
                     }}
                  />
                  {errors.matricula ? (
                     <p
                        key="matricula-error"
                        id="matricula-error"
                        role="alert"
                        className="mt-1 text-xs text-red-600"
                     >
                        {errors.matricula}
                     </p>
                  ) : (
                     !isEditMode && (
                        <p
                           key="matricula-hint"
                           className="mt-1 text-xs text-gray-500"
                        >
                           {formData.matricula.length}/4 dígitos
                        </p>
                     )
                  )}
               </div>

               {/* Projeto / Modelo */}
               <div>
                  <Label
                     htmlFor="projeto"
                     className="mb-1.5 block text-xs font-semibold"
                  >
                     Projeto <span className="text-red-600">*</span>
                  </Label>
                  <Select
                     id="projeto"
                     sizing="sm"
                     theme={CAMPO_COMPACTO}
                     value={formData.projeto}
                     onChange={(e) => updateField("projeto", e.target.value)}
                     color={errors.projeto ? "failure" : "gray"}
                     aria-invalid={errors.projeto ? true : undefined}
                     aria-describedby={
                        errors.projeto ? "projeto-error" : undefined
                     }
                     disabled={isEditMode || projetosCarregando || projetosErro}
                  >
                     {/* Na edição o campo só exibe: a opção vem da própria
                         aeronave, sem depender da lista de projetos carregar. */}
                     {isEditMode && editingAeronave ? (
                        <option value={editingAeronave.proj.id_projeto}>
                           {editingAeronave.proj.id_projeto} —{" "}
                           {editingAeronave.proj.modelo}
                        </option>
                     ) : (
                        <>
                           <option value="">
                              {projetosCarregando
                                 ? "Carregando projetos…"
                                 : projetosErro
                                   ? "Não foi possível carregar os projetos"
                                   : "Selecione um projeto"}
                           </option>
                           {projetos.map((p) => (
                              <option key={p.id_projeto} value={p.id_projeto}>
                                 {p.id_projeto} — {p.modelo}
                                 {p.is_sim ? " (simulador)" : ""}
                              </option>
                           ))}
                        </>
                     )}
                  </Select>
                  {errors.projeto ? (
                     <p
                        id="projeto-error"
                        role="alert"
                        className="mt-1 text-xs text-red-600"
                     >
                        {errors.projeto}
                     </p>
                  ) : (
                     isEditMode && (
                        <p className="mt-1 text-xs text-gray-500">
                           O projeto não muda depois do cadastro.
                        </p>
                     )
                  )}
               </div>

               {/* Situação - visual selector */}
               <div>
                  <Label
                     id="sit-label"
                     className="mb-1.5 block text-xs font-semibold"
                  >
                     Situação <span className="text-red-600">*</span>
                  </Label>
                  <div
                     role="radiogroup"
                     aria-labelledby="sit-label"
                     aria-invalid={errors.sit ? true : undefined}
                     aria-describedby={errors.sit ? "sit-error" : undefined}
                     className="grid grid-cols-2 gap-2"
                  >
                     {SITUACOES.map((s, index) => {
                        const Icon = s.icon;
                        const isSelected = formData.sit === s.value;
                        return (
                           <button
                              key={s.value}
                              ref={(el) => {
                                 sitButtonRefs.current[index] = el;
                                 if (
                                    el &&
                                    isEditMode &&
                                    index === tabbableSitIndex
                                 )
                                    initialFocusRef.current = el;
                              }}
                              type="button"
                              role="radio"
                              aria-checked={isSelected}
                              tabIndex={index === tabbableSitIndex ? 0 : -1}
                              onClick={() => handleSitChange(s.value)}
                              onKeyDown={(e) => handleSitKeyDown(e, index)}
                              className={clsx(
                                 "flex items-center gap-2 rounded border-2 p-2 text-left transition-all sm:p-2.5",
                                 isSelected
                                    ? `${s.selected} shadow-sm`
                                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-gray-50"
                              )}
                           >
                              <div className="flex size-8 shrink-0 items-center justify-center rounded-md bg-white shadow">
                                 <Icon
                                    className={`h-4.5 w-4.5 ${s.iconColor}`}
                                 />
                              </div>
                              <div>
                                 <p
                                    className={`text-xs font-medium ${isSelected ? "text-gray-900" : "text-gray-700"}`}
                                 >
                                    {s.label}
                                 </p>
                              </div>
                           </button>
                        );
                     })}
                  </div>
                  {errors.sit && (
                     <p
                        id="sit-error"
                        role="alert"
                        className="mt-1 text-xs text-red-600"
                     >
                        {errors.sit}
                     </p>
                  )}

                  {/* Observação vale em qualquer situação, inclusive DI. */}
                  <div className="mt-3.5">
                     <Label
                        htmlFor="obs"
                        className="mb-1.5 block text-xs font-semibold"
                     >
                        Observação / Restrição
                     </Label>
                     <Textarea
                        id="obs"
                        className="text-xs placeholder:text-slate-400"
                        placeholder="Descreva a restrição ou observação..."
                        rows={3}
                        value={formData.obs || ""}
                        onChange={(e) =>
                           updateField("obs", e.target.value || null)
                        }
                     />
                  </div>
               </div>

               {/* Configurações */}
               <div className="space-y-3 rounded border border-slate-200 bg-gray-50 p-3">
                  <p className="text-xs font-semibold tracking-wide text-gray-500 uppercase">
                     Configurações
                  </p>
                  {/* O pill do Flowbite tem 24px, no limite do WCAG 2.5.8. O
                      padding dá folga à área clicável (o botão é o alvo
                      medido) sem mexer no desenho do pill. */}
                  <ToggleSwitch
                     label="Aeronave Ativa"
                     checked={formData.active}
                     color="green"
                     sizing="md"
                     theme={{ root: { label: "text-xs" } }}
                     className="py-1.5"
                     onChange={(val) => updateField("active", val)}
                  />
               </div>

               {/* Botões */}
               <div className="flex justify-end gap-2.5 border-t border-slate-200 pt-4">
                  <Button
                     size="sm"
                     className="text-xs"
                     color="gray"
                     onClick={onClose}
                     disabled={isSubmitting}
                  >
                     Cancelar
                  </Button>
                  <Button
                     size="sm"
                     className="text-xs"
                     type="submit"
                     color="primary"
                     disabled={!hasChanges || isSubmitting}
                     aria-busy={isSubmitting}
                  >
                     {isSubmitting ? (
                        <div className="flex items-center gap-2">
                           <Spinner size="sm" color="white" />
                           <span>Salvando…</span>
                        </div>
                     ) : isEditMode ? (
                        "Salvar Alterações"
                     ) : (
                        "Cadastrar"
                     )}
                  </Button>
               </div>
            </form>
         </ModalBody>
      </Modal>
   );
}
