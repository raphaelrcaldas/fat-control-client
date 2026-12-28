import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useFuncoes } from "@/hooks/queries/useFuncoes";
import {
   useCreateSubprograma,
   useDeleteSubprograma,
   useUpdateSubprograma,
} from "@/hooks/queries/useSubprogramas";
import {
   TIPOS_SUBPROGRAMA,
   type Subprograma,
} from "services/routes/instrucao/subprogramas";
import {
   subprogramaSchema,
   type SubprogramaFormData,
} from "../schemas/subprogramaSchema";

export function SubprogramaModal({
   subprograma,
   readOnly,
   podeExcluir,
   onClose,
}: {
   subprograma: Subprograma | null;
   readOnly: boolean;
   podeExcluir: boolean;
   onClose: () => void;
}) {
   const criacao = useCreateSubprograma();
   const edicao = useUpdateSubprograma();
   const exclusao = useDeleteSubprograma();
   // Só as não esporádicas: a API recusa as demais.
   const { principais, label, isLoading, isError } = useFuncoes();
   const form = useForm<SubprogramaFormData>({
      resolver: zodResolver(subprogramaSchema(principais.map((f) => f.cod))),
      defaultValues: {
         codigo: subprograma?.codigo ?? "",
         descricao: subprograma?.descricao ?? "",
         tipo: subprograma?.tipo ?? "Formação",
         func: subprograma?.func ?? "",
         observacoes: subprograma?.observacoes ?? "",
      },
   });
   const { errors } = form.formState;
   // Travado, o campo mostra a função gravada, esteja ou não no catálogo.
   const funcaoTravada = readOnly || isLoading || isError;

   return (
      <JanelaCadastro
         titulo={
            readOnly
               ? "Subprograma"
               : subprograma
                 ? "Editar subprograma"
                 : "Novo subprograma"
         }
         form={form}
         novo={!subprograma}
         readOnly={readOnly}
         rotulos={{
            codigo: "Código",
            descricao: "Descrição",
            tipo: "Tipo",
            func: "Função",
            observacoes: "Observações",
         }}
         // O PUT exige o corpo completo.
         salvar={({ observacoes, ...dados }) => {
            const data = { ...dados, observacoes: observacoes || null };
            return subprograma
               ? edicao.mutateAsync({ id: subprograma.id, data })
               : criacao.mutateAsync(data);
         }}
         salvo={`Subprograma ${subprograma ? "atualizado" : "cadastrado"}`}
         exclusao={
            subprograma && podeExcluir
               ? {
                    titulo: `Remover o subprograma ${subprograma.codigo}?`,
                    descricao: `${subprograma.descricao}. Subprograma já incluído em algum PAOP não é removido.`,
                    botao: "Remover",
                    excluir: () => exclusao.mutateAsync(subprograma.id),
                    excluido: "Subprograma removido",
                 }
               : undefined
         }
         onClose={onClose}
      >
         <div className="grid grid-cols-2 gap-3">
            <Field
               id="sub-codigo"
               label="Código"
               required
               error={errors.codigo}
               hint="4 letras, hífen e 2 dígitos"
            >
               <Input
                  className="font-mono"
                  maxLength={7}
                  placeholder="SPFO-01"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                  // Antes do `onChange` do formulário, que lê o valor em caixa alta.
                  onInput={(e) => {
                     const campo = e.currentTarget;
                     const limpo = campo.value.toUpperCase();
                     if (limpo === campo.value) return;
                     const { selectionStart, selectionEnd } = campo;
                     campo.value = limpo;
                     campo.setSelectionRange(selectionStart, selectionEnd);
                  }}
                  {...form.register("codigo")}
               />
            </Field>
            <Field id="sub-tipo" label="Tipo" required error={errors.tipo}>
               <NativeSelect {...form.register("tipo")}>
                  {TIPOS_SUBPROGRAMA.map((tipo) => (
                     <option key={tipo}>{tipo}</option>
                  ))}
               </NativeSelect>
            </Field>
         </div>

         <Field
            id="sub-descricao"
            label="Descrição"
            required
            error={errors.descricao}
         >
            <Input
               maxLength={120}
               placeholder="Formação Piloto Operacional"
               autoComplete="off"
               {...form.register("descricao")}
            />
         </Field>

         {/* Controlado: o catálogo pode chegar depois da janela, e a função que
             saiu dele aparece como escolha pendente. */}
         <Controller
            control={form.control}
            name="func"
            render={({ field }) => (
               <Field
                  id="sub-func"
                  label="Função"
                  required
                  error={
                     isError
                        ? { message: "Não foi possível carregar as funções" }
                        : errors.func
                  }
                  hint="Só as funções que a unidade opera"
               >
                  <NativeSelect
                     {...field}
                     disabled={funcaoTravada}
                     value={
                        principais.some((f) => f.cod === field.value)
                           ? field.value
                           : ""
                     }
                  >
                     <option value="">
                        {funcaoTravada && field.value
                           ? label(field.value)
                           : isLoading
                             ? "Carregando…"
                             : "Selecione"}
                     </option>
                     {principais.map((f) => (
                        <option key={f.cod} value={f.cod}>
                           {f.nome}
                        </option>
                     ))}
                  </NativeSelect>
               </Field>
            )}
         />

         <Field
            id="sub-observacoes"
            label="Observações"
            error={errors.observacoes}
         >
            <Textarea
               rows={3}
               placeholder="Opcional"
               // Só espaços é o mesmo que vazia, também para o Salvar.
               {...form.register("observacoes", {
                  setValueAs: (texto: string) => texto.trim(),
               })}
            />
         </Field>
      </JanelaCadastro>
   );
}
