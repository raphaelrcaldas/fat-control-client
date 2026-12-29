"use client";

import { useEffect, useRef, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FaSave } from "react-icons/fa";
import { useToast } from "@/app/context/toast";
import { DetailHeader } from "@/components/header/DetailHeader";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PostoInsignia } from "@/components/posto/PostoInsignia";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Alert } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { NativeSelect } from "@/components/ui/native-select";
import {
   useComissAberto,
   useCreateComiss,
   useUpdateComiss,
} from "@/hooks/queries";
import {
   confirmarSaida,
   useUnsavedChangesGuard,
} from "@/hooks/useUnsavedChangesGuard";
import type { ComissList, ComissWithMiss } from "services/routes/cegep/comiss";
import { fieldErrorsFrom, translatePydanticMessage } from "utils/apiErrors";
import { formatComissSaveError } from "../comissErrors";
import {
   CAMPOS_TRAVAVEIS,
   QUANTIDADES,
   comissSchema,
   estaTravado,
   paraPedido,
   valoresIniciais,
   type ComissFormData,
} from "./comissFormSchema";
import { CampoMilitarComiss } from "./CampoMilitarComiss";

interface ComissFormProps {
   comiss?: ComissList | ComissWithMiss;
   onCancel: () => void;
   onSuccess?: () => void;
}

/** Onde há erro, na ordem da tela; o `id` de cada um é o nome. */
const ORDEM = [
   "regras",
   "militar",
   "dias_cumprir",
   "data_ab",
   "qtd_aj_ab",
   "valor_aj_ab",
   "data_fc",
   "qtd_aj_fc",
   "valor_aj_fc",
   "doc_prop",
   "doc_aut",
   "doc_enc",
] as const;

const LADOS = [
   {
      lado: "ab",
      titulo: "Abertura",
      borda: "border-emerald-200",
      texto: "text-emerald-800",
      ponto: "bg-emerald-500",
   },
   {
      lado: "fc",
      titulo: "Fechamento",
      borda: "border-orange-200",
      texto: "text-orange-800",
      ponto: "bg-orange-500",
   },
] as const;

const DOCUMENTOS = [
   { name: "doc_prop", label: "Proposta", exemplo: "OF-123/2026" },
   { name: "doc_aut", label: "Autorização", exemplo: "PORT-456/2026" },
   { name: "doc_enc", label: "Encerramento", exemplo: "OF-789/2026" },
] as const;

const CARTAO = "rounded border bg-white p-3.5 shadow-sm space-y-3";
const TITULO = "text-xs font-semibold tracking-wide text-gray-700 uppercase";

export function ComissForm({ comiss, onCancel, onSuccess }: ComissFormProps) {
   const { push } = useToast();
   const createMutation = useCreateComiss();
   const updateMutation = useUpdateComiss();
   const busy = createMutation.isPending || updateMutation.isPending;
   const enviando = useRef(false);

   // Como veio: a recarga em segundo plano não mexe no que está no formulário.
   const [original] = useState(comiss);
   const [inicial] = useState(() => valoresIniciais(original));
   const form = useForm<ComissFormData>({
      resolver: zodResolver(comissSchema(original, comiss)),
      defaultValues: inicial,
      // O foco segue a ordem da tela, não a de registro.
      shouldFocusError: false,
   });
   const { errors, isSubmitted, submitCount } = form.formState;
   const valores = useWatch({ control: form.control }) as ComissFormData;
   const travado = estaTravado(original, valores.status);
   const periodo = valores.tipo === "periodo";
   // Só no cadastro, e até criar: depois, o aberto é o próprio.
   const consultaAberto = useComissAberto(
      original || createMutation.isSuccess ? undefined : valores.militar?.id
   );
   const bloqueado = !!consultaAberto.aberto;

   const atual = JSON.stringify(paraPedido(valores, original));
   const [salvo, setSalvo] = useState(atual);
   const sujo = atual !== salvo;
   useUnsavedChangesGuard({ enabled: sujo });

   function handleBack() {
      if (!confirmarSaida()) return;
      onCancel();
   }

   function revalidar(...campos: (keyof ComissFormData)[]) {
      if (isSubmitted) form.trigger(campos);
   }

   function mudarStatus(status: ComissFormData["status"]) {
      form.setValue("status", status);
      if (estaTravado(original, status)) {
         for (const campo of CAMPOS_TRAVAVEIS)
            form.setValue(campo, inicial[campo]);
         form.clearErrors([...CAMPOS_TRAVAVEIS, "regras"]);
      } else revalidar("data_fc", "regras");
   }

   // Depois do envio recusado, e não no `onInvalid`: lá o aviso do topo ainda
   // não está na tela.
   useEffect(() => {
      const campo = ORDEM.find((nome) => errors[nome]);
      if (!campo) return;
      const alvo = document.getElementById(campo);
      alvo?.focus();
      alvo?.scrollIntoView?.({ block: "center" });
   }, [submitCount]);

   function salvar(dados: ComissFormData) {
      if (enviando.current) return;
      enviando.current = true;

      const pedido = paraPedido(dados, original);
      const mutation = original ? updateMutation : createMutation;
      mutation.mutate(pedido, {
         onSuccess: (result) => {
            setSalvo(JSON.stringify(pedido));
            push({
               message: result.message || "Salvo com sucesso",
               type: "success",
            });
            onSuccess?.();
         },
         onError: (err) => {
            const { title, message } = formatComissSaveError(
               err,
               "Erro ao salvar o comissionamento"
            );
            push({ title, message, type: "error", duration: 12000 });
            // Alguém pode ter aberto um depois da consulta.
            if (!original) consultaAberto.refetch();

            for (const [chave, detalhe] of Object.entries(
               fieldErrorsFrom(err) ?? {}
            )) {
               const nome = chave
                  .split(".")
                  .pop()
                  .replace("user_id", "militar");
               const campo = ORDEM.find((c) => c === nome);
               if (campo)
                  form.setError(campo, {
                     message: translatePydanticMessage(String(detalhe)),
                  });
            }
         },
         onSettled: () => {
            enviando.current = false;
         },
      });
   }

   return (
      <div className="mx-auto w-full max-w-7xl space-y-2">
         <DetailHeader
            backHref="/cegep/comiss"
            backLabel="Comissionamentos"
            onBack={handleBack}
            backTitle={comiss ? "Cancelar edição" : undefined}
            eyebrow="Comissionamentos"
            title={`${comiss ? "Editar" : "Adicionar"} Comissionamento`}
         >
            <HeaderAction
               type="submit"
               form="comiss-form"
               size="xs"
               icon={FaSave}
               label={comiss ? "Salvar" : "Adicionar"}
               busy={busy}
               busyLabel="Salvando…"
               disabled={busy || bloqueado || (!!original && !sujo)}
            />
         </DetailHeader>

         <form
            id="comiss-form"
            noValidate
            onSubmit={
               bloqueado ? (e) => e.preventDefault() : form.handleSubmit(salvar)
            }
         >
            {/* Travado no envio: o sucesso fecha o formulário e descartaria o
                que fosse digitado depois do clique. */}
            <fieldset disabled={busy} className="min-w-0 space-y-2">
               {errors.regras && (
                  <div id="regras" tabIndex={-1}>
                     <Alert tone="danger" className="whitespace-pre-line">
                        {errors.regras.message}
                     </Alert>
                  </div>
               )}
               {travado && (
                  <Alert tone="warning">
                     Comissionamento fechado: para alterar datas, valores ou
                     dias, mude a situação para Aberto.
                  </Alert>
               )}

               <div className={`${CARTAO} border-slate-200`}>
                  {original ? (
                     <div className="flex items-center gap-3">
                        <PostoInsignia
                           posto={original.user.p_g}
                           className="hidden w-9 sm:block"
                           decorativo
                        />
                        <div className="min-w-0">
                           <p className="truncate text-sm font-semibold text-slate-900 uppercase">
                              {original.user.p_g} {original.user.nome_guerra}
                           </p>
                           <p
                              title={original.user.nome_completo ?? undefined}
                              className="truncate text-xs text-slate-500 capitalize"
                           >
                              {original.user.nome_completo}
                           </p>
                        </div>
                     </div>
                  ) : (
                     <Field
                        id="militar"
                        label={<span className={TITULO}>Militar</span>}
                        error={errors.militar}
                        className="md:max-w-115"
                     >
                        <CampoMilitarComiss
                           consulta={consultaAberto}
                           value={valores.militar}
                           onChange={(user) =>
                              form.setValue("militar", user, {
                                 shouldValidate: isSubmitted,
                              })
                           }
                        />
                     </Field>
                  )}
               </div>

               <div className={`${CARTAO} border-slate-200`}>
                  <h4 className={TITULO}>Comissionamento</h4>
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
                     <div className="space-y-2">
                        <span
                           aria-hidden
                           className="block text-xs font-semibold text-slate-900"
                        >
                           Situação<span className="text-red-500"> *</span>
                        </span>
                        <SegmentedControl<ComissFormData["status"]>
                           sizing="sm"
                           ariaLabel="Situação"
                           options={[
                              { value: "aberto", label: "Aberto" },
                              { value: "fechado", label: "Fechado" },
                           ]}
                           value={valores.status}
                           onChange={mudarStatus}
                           className="w-full"
                        />
                     </div>
                     <div className="space-y-2">
                        <span
                           aria-hidden
                           className="block text-xs font-semibold text-slate-900"
                        >
                           Tipo<span className="text-red-500"> *</span>
                        </span>
                        <SegmentedControl<ComissFormData["tipo"]>
                           sizing="sm"
                           ariaLabel="Tipo"
                           options={[
                              { value: "periodo", label: "Período" },
                              { value: "comparativo", label: "Comparativo" },
                           ]}
                           value={valores.tipo}
                           onChange={(tipo) => {
                              form.setValue("tipo", tipo);
                              revalidar("dias_cumprir");
                           }}
                           disabled={travado}
                           className="w-full"
                        />
                     </div>
                     <Field
                        id="dias_cumprir"
                        label="Dias a cumprir"
                        required={periodo}
                        error={errors.dias_cumprir}
                        className={periodo ? undefined : "max-md:hidden"}
                     >
                        {periodo ? (
                           <Input
                              key="periodo"
                              type="number"
                              min={1}
                              step={1}
                              disabled={travado}
                              {...form.register("dias_cumprir")}
                           />
                        ) : (
                           <Input
                              key="comparativo"
                              disabled
                              placeholder="Só no tipo Período"
                           />
                        )}
                     </Field>
                     <div className="space-y-2">
                        <span
                           aria-hidden
                           className="block text-xs font-semibold text-slate-900"
                        >
                           Dependente
                        </span>
                        <label className="flex min-h-[34px] cursor-pointer items-center gap-2 text-xs text-slate-900">
                           <Controller
                              control={form.control}
                              name="dep"
                              render={({ field }) => (
                                 <Checkbox
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                 />
                              )}
                           />
                           Possui dependente
                        </label>
                     </div>
                  </div>
               </div>

               <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
                  {LADOS.map(({ lado, titulo, borda, texto, ponto }) => (
                     <section
                        key={lado}
                        aria-label={titulo}
                        className={`${CARTAO} ${borda}`}
                     >
                        <h4
                           className={`flex items-center gap-2 text-xs font-semibold ${texto}`}
                        >
                           <span
                              aria-hidden
                              className={`size-2 rounded-full ${ponto}`}
                           />
                           {titulo}
                        </h4>
                        <div className="grid grid-cols-2 items-start gap-3 md:grid-cols-[4fr_3fr_4fr]">
                           <Field
                              id={`data_${lado}`}
                              label="Data"
                              required
                              error={errors[`data_${lado}`]}
                              className="col-span-2 md:col-span-1"
                           >
                              <Input
                                 type="date"
                                 disabled={travado}
                                 {...form.register(`data_${lado}`, {
                                    onChange: () =>
                                       lado === "ab" && revalidar("data_fc"),
                                 })}
                              />
                           </Field>
                           <Field
                              id={`qtd_aj_${lado}`}
                              label="Qtd. ajuda"
                              required
                              error={errors[`qtd_aj_${lado}`]}
                           >
                              <NativeSelect
                                 className="pr-6"
                                 disabled={travado}
                                 {...form.register(`qtd_aj_${lado}`)}
                              >
                                 <option value="" disabled>
                                    Selecione
                                 </option>
                                 {QUANTIDADES.map((qtd) => (
                                    <option key={qtd} value={String(qtd)}>
                                       {qtd.toFixed(1).replace(".", ",")}
                                    </option>
                                 ))}
                              </NativeSelect>
                           </Field>
                           <Controller
                              control={form.control}
                              name={`valor_aj_${lado}`}
                              render={({ field }) => (
                                 <Field
                                    id={`valor_aj_${lado}`}
                                    label="Valor"
                                    required
                                    error={errors[`valor_aj_${lado}`]}
                                 >
                                    <MoneyInput {...field} disabled={travado} />
                                 </Field>
                              )}
                           />
                        </div>
                     </section>
                  ))}
               </div>

               <div className={`${CARTAO} border-slate-200`}>
                  <h4 className={TITULO}>Documentos</h4>
                  <div className="grid grid-cols-1 items-start gap-3 md:grid-cols-3">
                     {DOCUMENTOS.map(({ name, label, exemplo }) => (
                        <Field
                           key={name}
                           id={name}
                           label={label}
                           required={name !== "doc_enc"}
                           error={errors[name]}
                        >
                           <Input
                              placeholder={`Ex.: ${exemplo}`}
                              {...form.register(name)}
                           />
                        </Field>
                     ))}
                  </div>
               </div>
            </fieldset>
         </form>
      </div>
   );
}
