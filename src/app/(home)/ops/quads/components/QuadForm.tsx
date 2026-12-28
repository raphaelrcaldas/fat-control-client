"use client";
import type { ReactNode } from "react";
import { useRef } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useCreateQuad, useUpdateQuad } from "@/hooks/queries";
import type { Quad } from "services/routes/quads";
import { contar } from "utils/plural";
import {
   datasDoPeriodo,
   quadFormSchema,
   type QuadFormData,
} from "../schemas/quadSchema";

/** Lança quadrinhos (um por dia do período, ou lastros) ou corrige um. */
export function QuadForm({
   tripId,
   tipoId,
   quad,
   descricao,
   onClose,
}: {
   tripId: number;
   tipoId: number;
   quad?: Quad;
   /** De quem é e qual o quadrinho. */
   descricao: ReactNode;
   onClose: () => void;
}) {
   const criacao = useCreateQuad();
   const edicao = useUpdateQuad();
   const form = useForm<QuadFormData>({
      resolver: zodResolver(quadFormSchema),
      defaultValues: {
         tipo: "data",
         inicio: quad?.value ?? "",
         fim: quad?.value ?? "",
         quantidade: "1",
         description: quad?.description ?? "",
      },
   });
   const { errors, isSubmitted } = form.formState;
   const [tipo, inicio, fim, quantidade] = form.watch([
      "tipo",
      "inicio",
      "fim",
      "quantidade",
   ]);
   const lastro = tipo === "lastro";
   const total = lastro
      ? Number(quantidade) || 0
      : datasDoPeriodo(inicio, fim).length;

   // Quem lança um dia só não digita a data duas vezes: o fim acompanha o
   // início enquanto não for mexido, e nunca fica antes dele.
   const inicioAnterior = useRef(inicio);
   const levarFim = (novo: string) => {
      const atual = form.getValues("fim");
      if (atual === inicioAnterior.current || !atual || atual < novo)
         form.setValue("fim", novo, {
            shouldDirty: true,
            shouldValidate: isSubmitted,
         });
      inicioAnterior.current = novo;
   };

   return (
      <JanelaCadastro
         titulo={quad ? "Editar quadrinho" : "Adicionar quadrinho"}
         descricao={descricao}
         form={form}
         novo={!quad}
         rotulos={{ value: "Data", description: "Observações" }}
         salvar={(dados) => {
            const comum = {
               trip_id: tripId,
               type_id: tipoId,
               description: dados.description || null,
            };
            if (quad)
               return edicao.mutateAsync({
                  ...comum,
                  id: quad.id,
                  value: dados.inicio,
               });
            const valores: (string | null)[] = lastro
               ? Array(Number(dados.quantidade)).fill(null)
               : datasDoPeriodo(dados.inicio, dados.fim);
            return criacao.mutateAsync(
               valores.map((value) => ({ ...comum, value }))
            );
         }}
         salvo={
            quad
               ? "Quadrinho atualizado"
               : `${contar(total, ["quadrinho adicionado", "quadrinhos adicionados"])}`
         }
         textoSalvar={
            quad ? undefined : total > 1 ? `Adicionar (${total})` : "Adicionar"
         }
         onClose={onClose}
      >
         {!quad && (
            <Controller
               control={form.control}
               name="tipo"
               render={({ field: { value, onChange, ref } }) => (
                  <div className="space-y-2">
                     <span
                        aria-hidden
                        className="text-foreground block text-xs leading-4 font-semibold"
                     >
                        Tipo
                     </span>
                     <SegmentedControl
                        ref={ref}
                        sizing="sm"
                        ariaLabel="Tipo"
                        options={[
                           { label: "Data", value: "data" },
                           { label: "Lastro", value: "lastro" },
                        ]}
                        value={value}
                        onChange={onChange}
                     />
                  </div>
               )}
            />
         )}

         {lastro ? (
            <Field
               id="quad-quantidade"
               label="Quantidade"
               required
               error={errors.quantidade}
            >
               <Input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  autoComplete="off"
                  {...form.register("quantidade")}
               />
            </Field>
         ) : quad ? (
            <Field id="quad-inicio" label="Data" required error={errors.inicio}>
               <Input
                  type="date"
                  {...form.register("inicio", {
                     onChange: (e) => levarFim(e.target.value),
                  })}
               />
            </Field>
         ) : (
            <div className="space-y-2">
               <div className="grid grid-cols-2 gap-3">
                  <Field
                     id="quad-inicio"
                     label="Início"
                     required
                     error={errors.inicio}
                  >
                     <Input
                        type="date"
                        {...form.register("inicio", {
                           onChange: (e) => levarFim(e.target.value),
                        })}
                     />
                  </Field>
                  <Field id="quad-fim" label="Fim" required error={errors.fim}>
                     <Input
                        type="date"
                        min={inicio || undefined}
                        {...form.register("fim")}
                     />
                  </Field>
               </div>
               {total > 1 && (
                  <p aria-live="polite" className="text-xs text-slate-600">
                     Serão adicionados <strong>{total} quadrinhos</strong>, um
                     por dia.
                  </p>
               )}
            </div>
         )}

         <Field id="quad-obs" label="Observações" error={errors.description}>
            <Textarea
               rows={3}
               placeholder="Opcional"
               {...form.register("description", {
                  setValueAs: (texto: string) => texto.trim(),
               })}
            />
         </Field>
      </JanelaCadastro>
   );
}
