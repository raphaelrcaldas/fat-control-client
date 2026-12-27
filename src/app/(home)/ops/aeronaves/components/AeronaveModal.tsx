import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
   useCreateAeronave,
   useOrgProjetos,
   useUpdateAeronave,
} from "@/hooks/queries/useAeronaves";
import { cn } from "@/lib/utils";
import type { AeronavePublic } from "services/routes/aeronaves";
import {
   aeronaveFormSchema,
   SITUACOES,
   type AeronaveFormData,
} from "../schemas/aeronaveSchema";

export function AeronaveModal({
   aeronave,
   onClose,
}: {
   aeronave: AeronavePublic | null;
   onClose: () => void;
}) {
   const criacao = useCreateAeronave();
   const edicao = useUpdateAeronave();
   const projetos = useOrgProjetos();
   const form = useForm<AeronaveFormData>({
      resolver: zodResolver(aeronaveFormSchema),
      defaultValues: {
         matricula: aeronave?.matricula ?? "",
         projeto: aeronave?.projeto ?? "",
         // A API devolve `string`; valor fora da lista pede uma escolha.
         sit: (aeronave?.sit ?? "DI") as AeronaveFormData["sit"],
         obs: aeronave?.obs ?? "",
         active: aeronave?.active ?? true,
      },
   });
   const { errors } = form.formState;

   return (
      <JanelaCadastro
         titulo={aeronave ? "Editar aeronave" : "Nova aeronave"}
         form={form}
         novo={!aeronave}
         rotulos={{
            matricula: "Matrícula",
            projeto: "Projeto",
            sit: "Situação",
            obs: "Observação",
            active: "Aeronave ativa",
         }}
         salvar={({ matricula, projeto, sit, obs, active }, soAlterados) => {
            const dados = { sit, obs: obs || null, active };
            return aeronave
               ? edicao.mutateAsync({ matricula, data: soAlterados(dados) })
               : criacao.mutateAsync({ matricula, projeto, ...dados });
         }}
         salvo={`Aeronave ${aeronave ? "atualizada" : "cadastrada"}`}
         onClose={onClose}
      >
         <div className="grid grid-cols-2 gap-3">
            <Field id="matricula" label="Matrícula" error={errors.matricula}>
               <Input
                  inputMode="numeric"
                  placeholder="4 dígitos"
                  autoComplete="off"
                  readOnly={!!aeronave}
                  className="read-only:bg-gray-50"
                  // Antes do `onChange` do formulário, que lê o valor limpo.
                  onInput={(e) => {
                     const campo = e.currentTarget;
                     const limpo = campo.value.replace(/\D/g, "").slice(0, 4);
                     if (limpo !== campo.value) campo.value = limpo;
                  }}
                  {...form.register("matricula")}
               />
            </Field>
            {aeronave ? (
               <Field id="projeto" label="Projeto">
                  <Input
                     readOnly
                     className="read-only:bg-gray-50"
                     value={`${aeronave.proj.id_projeto} — ${aeronave.proj.modelo}`}
                  />
               </Field>
            ) : (
               <Field
                  id="projeto"
                  label="Projeto"
                  error={
                     projetos.isError && !projetos.data
                        ? { message: "Não foi possível carregar os projetos" }
                        : errors.projeto
                  }
               >
                  <NativeSelect
                     disabled={!projetos.data}
                     {...form.register("projeto")}
                  >
                     <option value="">
                        {projetos.isLoading ? "Carregando…" : "Selecione"}
                     </option>
                     {projetos.data?.map((p) => (
                        <option key={p.id_projeto} value={p.id_projeto}>
                           {p.id_projeto} — {p.modelo}
                           {p.is_sim && " (simulador)"}
                        </option>
                     ))}
                  </NativeSelect>
               </Field>
            )}
         </div>

         <fieldset
            aria-describedby={errors.sit ? "sit-erro" : undefined}
            className="grid min-w-0 grid-cols-2 gap-2 text-xs"
         >
            <legend className="mb-2 font-semibold text-slate-900">
               Situação
            </legend>
            {SITUACOES.map((s) => (
               <label
                  key={s.value}
                  className={cn(
                     "has-[:focus-visible]:outline-primary-600 relative flex cursor-pointer items-center gap-2 rounded border border-slate-300 px-3 py-2 has-[:focus-visible]:outline-[2px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:[outline-style:solid]",
                     form.watch("sit") === s.value
                        ? [s.badge, s.borda, "font-semibold"]
                        : "text-slate-700 hover:bg-slate-50"
                  )}
               >
                  <input
                     type="radio"
                     value={s.value}
                     className="sr-only"
                     {...form.register("sit")}
                  />
                  <span
                     aria-hidden
                     className={cn("size-2 shrink-0 rounded-full", s.ponto)}
                  />
                  {s.label}
               </label>
            ))}
            {errors.sit && (
               <p id="sit-erro" className="col-span-2 text-red-600">
                  {errors.sit.message}
               </p>
            )}
         </fieldset>

         <Field id="obs" label="Observação" error={errors.obs}>
            <Textarea
               rows={3}
               placeholder="Restrição ou observação"
               // Só espaços é o mesmo que vazia, também para o Salvar.
               {...form.register("obs", {
                  setValueAs: (texto: string) => texto.trim(),
               })}
            />
         </Field>

         <Controller
            control={form.control}
            name="active"
            render={({ field: { value, onChange, ref } }) => (
               <label className="flex w-fit cursor-pointer items-center gap-2.5 text-xs font-medium text-slate-900">
                  <Switch
                     ref={ref}
                     checked={value}
                     onCheckedChange={(ligado) => onChange(ligado)}
                  />
                  Aeronave ativa
               </label>
            )}
         />
      </JanelaCadastro>
   );
}
