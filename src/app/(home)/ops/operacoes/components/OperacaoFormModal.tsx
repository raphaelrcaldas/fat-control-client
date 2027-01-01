"use client";

import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { CampoCidade } from "@/components/location/CampoCidade";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { MoneyInput } from "@/components/ui/money-input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import {
   useCreateOperacao,
   useUpdateOperacao,
} from "@/hooks/queries/useOperacoes";
import type { OperacaoDetail } from "services/routes/ops/operacoes";
import {
   STATUS,
   TIPOS,
   defaultOperacaoValues,
   operacaoFormSchema,
   type OperacaoFormData,
} from "../schemas/operacaoSchema";

const ROTULOS = {
   nome: "Nome",
   tipo: "Tipo",
   status: "Situação",
   cidade_id: "Cidade-sede",
   data_inicio: "Início",
   data_fim: "Término",
   documento_referencia: "Documento de referência",
   valor_diarias: "Valor para diárias",
   obs: "Observações",
};

export function OperacaoFormModal({
   editing,
   onClose,
}: {
   /** Ausente: criação. */
   editing?: OperacaoDetail;
   onClose: () => void;
}) {
   const criar = useCreateOperacao();
   const atualizar = useUpdateOperacao(editing?.id ?? 0);
   const [cidade, setCidade] = useState(editing?.cidade ?? null);

   const form = useForm<OperacaoFormData>({
      resolver: zodResolver(operacaoFormSchema),
      defaultValues: editing
         ? {
              nome: editing.nome,
              tipo: editing.tipo,
              status: editing.status,
              cidade_id: editing.cidade?.codigo ?? 0,
              data_inicio: editing.data_inicio,
              data_fim: editing.data_fim,
              documento_referencia: editing.documento_referencia ?? "",
              obs: editing.obs ?? "",
              valor_diarias:
                 editing.valor_diarias == null
                    ? null
                    : Math.round(editing.valor_diarias * 100),
           }
         : defaultOperacaoValues,
   });
   const { errors, isSubmitted } = form.formState;

   const pedido = (dados: OperacaoFormData) => ({
      ...dados,
      documento_referencia: dados.documento_referencia || null,
      obs: dados.obs || null,
      valor_diarias:
         dados.valor_diarias === null ? null : dados.valor_diarias / 100,
   });

   return (
      <JanelaCadastro
         titulo={
            editing
               ? `Editar operação Nº ${String(editing.numero).padStart(3, "0")}`
               : "Nova operação"
         }
         size="xl"
         form={form}
         novo={!editing}
         rotulos={ROTULOS}
         textoSalvar={editing ? undefined : "Criar"}
         salvar={(dados, soAlterados) =>
            editing
               ? atualizar.mutateAsync(soAlterados(pedido(dados)))
               : criar.mutateAsync(pedido(dados))
         }
         salvo={editing ? "Operação atualizada" : "Operação criada"}
         onClose={onClose}
      >
         <Field id="oper-nome" label="Nome" error={errors.nome}>
            <Input
               placeholder="Ex.: EXERCÍCIO TÁPIO 2026"
               autoComplete="off"
               {...form.register("nome")}
            />
         </Field>

         <div className="grid grid-cols-2 gap-3">
            <Field id="oper-tipo" label="Tipo" error={errors.tipo}>
               <NativeSelect {...form.register("tipo")}>
                  {TIPOS.map((t) => (
                     <option key={t.value} value={t.value}>
                        {t.label}
                     </option>
                  ))}
               </NativeSelect>
            </Field>
            <Field id="oper-status" label="Situação" error={errors.status}>
               <NativeSelect {...form.register("status")}>
                  {STATUS.map((s) => (
                     <option key={s.value} value={s.value}>
                        {s.label}
                     </option>
                  ))}
               </NativeSelect>
            </Field>
         </div>

         <Field id="oper-cidade" label="Cidade-sede" error={errors.cidade_id}>
            <CampoCidade
               value={cidade}
               onChange={(escolhida) => {
                  setCidade(escolhida);
                  form.setValue("cidade_id", escolhida.codigo, {
                     shouldDirty: true,
                     shouldValidate: isSubmitted,
                  });
               }}
            />
         </Field>

         <div className="grid grid-cols-2 gap-3">
            <Field id="oper-inicio" label="Início" error={errors.data_inicio}>
               <Input type="date" {...form.register("data_inicio")} />
            </Field>
            <Field id="oper-fim" label="Término" error={errors.data_fim}>
               <Input type="date" {...form.register("data_fim")} />
            </Field>
         </div>

         <div className="grid grid-cols-2 gap-3">
            <Field
               id="oper-documento"
               label="Documento de referência"
               error={errors.documento_referencia}
            >
               <Input
                  placeholder="Ex.: ICA 55-87"
                  autoComplete="off"
                  {...form.register("documento_referencia")}
               />
            </Field>
            <Controller
               control={form.control}
               name="valor_diarias"
               render={({ field }) => (
                  <Field
                     id="oper-diarias"
                     label="Valor para diárias"
                     error={errors.valor_diarias}
                  >
                     <MoneyInput {...field} />
                  </Field>
               )}
            />
         </div>

         <Field id="oper-obs" label="Observações" error={errors.obs}>
            <Textarea
               rows={2}
               placeholder="Descrição ou objetivo da operação"
               {...form.register("obs")}
            />
         </Field>
      </JanelaCadastro>
   );
}
