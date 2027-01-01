"use client";

import {
   Controller,
   useForm,
   useWatch,
   type UseFormReturn,
} from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
   useRemovePessoal,
   useUpdatePessoal,
} from "@/hooks/queries/useOperacoes";
import type {
   OperacaoDetail,
   OperacaoPessoalOut,
} from "services/routes/ops/operacoes";
import { daysInclusive } from "utils/dateHandler";
import { contar } from "utils/plural";
import {
   FUNC_VALUES,
   SIT_VALUES,
   pessoalFormSchema,
   type PessoalFormData,
} from "../schemas/operacaoSchema";
import { nomeDoMilitar } from "@/components/busca/CampoMilitar";
import { SIT_LABEL } from "./operacaoUi";

export const ROTULOS = {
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

/** Função, situação e período, na edição e na associação em lote. */
export function CamposPeriodo({
   form,
   porMilitar = false,
}: {
   form: UseFormReturn<PessoalFormData>;
   /** Vale para vários: o erro do período aparece já na escolha. */
   porMilitar?: boolean;
}) {
   const { errors } = form.formState;
   const [ingresso, regresso] = useWatch({
      control: form.control,
      name: ["data_ingresso", "data_regresso"],
   });
   const dias = daysInclusive(ingresso, regresso);

   return (
      <>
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
            <Field
               id="regresso"
               label="Regresso"
               error={
                  porMilitar && ingresso && regresso && dias === null
                     ? {
                          message:
                             "O regresso deve ser igual ou posterior ao ingresso",
                       }
                     : errors.data_regresso
               }
            >
               <Input type="date" {...form.register("data_regresso")} />
            </Field>
         </div>
         <p className="text-xs text-slate-600 tabular-nums">
            {dias !== null &&
               `${contar(dias, ["dia", "dias"])} ${porMilitar ? "para cada um" : "na operação"}`}
         </p>
      </>
   );
}

export function PessoalFormModal({
   op,
   editing,
   podeEditar,
   podeRemover,
   onRemovido,
   onClose,
}: {
   op: OperacaoDetail;
   editing: OperacaoPessoalOut;
   podeEditar: boolean;
   podeRemover: boolean;
   /** A linha que abriu a janela vai sumir. */
   onRemovido: () => void;
   onClose: () => void;
}) {
   const atualizar = useUpdatePessoal(op.id);
   const remover = useRemovePessoal(op.id);

   const form = useForm<PessoalFormData>({
      resolver: zodResolver(pessoalFormSchema),
      defaultValues: {
         user_id: editing.user.id,
         func: editing.func,
         sit: editing.sit,
         data_ingresso: editing.data_ingresso,
         data_regresso: editing.data_regresso,
      },
   });

   return (
      <JanelaCadastro
         titulo={
            <>
               <span className="uppercase">{editing.user.p_g}</span>{" "}
               <span className="capitalize">{editing.user.nome_guerra}</span>
            </>
         }
         form={form}
         novo={false}
         rotulos={ROTULOS}
         readOnly={!podeEditar}
         // O PUT também pede o corpo inteiro.
         salvar={(dados) =>
            atualizar.mutateAsync({ pessoalId: editing.id, data: dados })
         }
         salvo="Militar atualizado"
         exclusao={
            podeRemover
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
         <CamposPeriodo form={form} />
      </JanelaCadastro>
   );
}
