"use client";

import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
   useAddPessoal,
   useRemovePessoal,
   useUpdatePessoal,
} from "@/hooks/queries/useOperacoes";
import type {
   OperacaoDetail,
   OperacaoPessoalOut,
} from "services/routes/ops/operacoes";
import type { UserPublic } from "services/routes/users";
import { daysInclusive } from "utils/dateHandler";
import { contar } from "utils/plural";
import {
   FUNC_VALUES,
   SIT_VALUES,
   pessoalFormSchema,
   type PessoalFormData,
} from "../schemas/operacaoSchema";
import { CampoMilitar, nomeDoMilitar } from "@/components/busca/CampoMilitar";
import { SIT_LABEL } from "./operacaoUi";

const ROTULOS = {
   user_id: "Militar",
   func: "Função",
   sit: "Situação",
   data_ingresso: "Ingresso",
   data_regresso: "Regresso",
};

const ESCOLHAS = [
   {
      name: "func",
      opcoes: FUNC_VALUES.map((v) => ({ value: v, label: v })),
   },
   {
      name: "sit",
      opcoes: SIT_VALUES.map((v) => ({ value: v, label: SIT_LABEL[v] })),
   },
] as const;

export function PessoalFormModal({
   op,
   editing,
   podeGravar,
   podeRemover,
   onRemovido,
   onClose,
}: {
   op: OperacaoDetail;
   /** Ausente: associar. */
   editing?: OperacaoPessoalOut;
   /** Associar ou, com `editing`, editar o período. */
   podeGravar: boolean;
   podeRemover: boolean;
   /** A linha que abriu a janela vai sumir. */
   onRemovido: () => void;
   onClose: () => void;
}) {
   const associar = useAddPessoal(op.id);
   const atualizar = useUpdatePessoal(op.id);
   const remover = useRemovePessoal(op.id);
   const [militar, setMilitar] = useState<UserPublic | null>(null);

   const form = useForm<PessoalFormData>({
      resolver: zodResolver(pessoalFormSchema),
      defaultValues: editing
         ? {
              user_id: editing.user.id,
              func: editing.func,
              sit: editing.sit,
              data_ingresso: editing.data_ingresso,
              data_regresso: editing.data_regresso,
           }
         : {
              user_id: 0,
              data_ingresso: op.data_inicio,
              data_regresso: op.data_fim,
           },
   });
   const { errors, isSubmitted } = form.formState;
   const [ingresso, regresso] = useWatch({
      control: form.control,
      name: ["data_ingresso", "data_regresso"],
   });
   const dias = daysInclusive(ingresso, regresso);

   return (
      <JanelaCadastro
         titulo={
            !editing
               ? "Associar militar"
               : podeGravar
                 ? "Editar militar"
                 : "Militar na operação"
         }
         form={form}
         novo={!editing}
         rotulos={ROTULOS}
         readOnly={!podeGravar}
         textoSalvar={editing ? undefined : "Associar"}
         // O PUT também pede o corpo inteiro.
         salvar={(dados) =>
            editing
               ? atualizar.mutateAsync({ pessoalId: editing.id, data: dados })
               : associar.mutateAsync(dados)
         }
         salvo={editing ? "Militar atualizado" : "Militar associado"}
         exclusao={
            editing && podeRemover
               ? {
                    titulo: "Remover militar",
                    descricao: `${nomeDoMilitar(editing.user)} sairá desta operação neste período.`,
                    botao: "Remover",
                    excluir: async () => {
                       await remover.mutateAsync(editing.id);
                       onRemovido();
                    },
                    excluido: "Militar removido",
                 }
               : undefined
         }
         onClose={onClose}
      >
         <Field id="militar" label="Militar" error={errors.user_id}>
            {editing ? (
               <Input readOnly value={nomeDoMilitar(editing.user)} />
            ) : (
               <CampoMilitar
                  value={militar}
                  onChange={(user) => {
                     setMilitar(user);
                     form.setValue("user_id", user.id, {
                        shouldDirty: true,
                        shouldValidate: isSubmitted,
                     });
                  }}
               />
            )}
         </Field>

         {ESCOLHAS.map(({ name, opcoes }) => (
            <div key={name} className="space-y-2">
               <span
                  aria-hidden
                  className="block text-xs font-semibold text-slate-900"
               >
                  {ROTULOS[name]}
               </span>
               <Controller
                  control={form.control}
                  name={name}
                  render={({ field }) => (
                     <SegmentedControl<string>
                        ref={field.ref}
                        sizing="sm"
                        ariaLabel={ROTULOS[name]}
                        options={[...opcoes]}
                        value={field.value ?? ""}
                        onChange={field.onChange}
                        describedBy={errors[name] ? `${name}-erro` : undefined}
                        className="w-full"
                     />
                  )}
               />
               {errors[name] && (
                  <p id={`${name}-erro`} className="text-xs text-red-600">
                     {errors[name].message}
                  </p>
               )}
            </div>
         ))}

         <div className="grid grid-cols-2 gap-3">
            <Field id="ingresso" label="Ingresso" error={errors.data_ingresso}>
               <Input type="date" {...form.register("data_ingresso")} />
            </Field>
            <Field id="regresso" label="Regresso" error={errors.data_regresso}>
               <Input type="date" {...form.register("data_regresso")} />
            </Field>
         </div>
         <p className="text-xs text-slate-600 tabular-nums">
            {dias !== null && `${contar(dias, ["dia", "dias"])} na operação`}
         </p>
      </JanelaCadastro>
   );
}
