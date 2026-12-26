import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
   useCreateTipoMissao,
   useDeleteTipoMissao,
   useUpdateTipoMissao,
} from "@/hooks/queries/useTiposMissao";
import type { TipoMissaoPublic } from "services/routes/estatistica/tiposMissao";

const COD = /^\d{2}[A-Z]{2}$/;

const schema = z.object({
   cod: z
      .string()
      .trim()
      .toUpperCase()
      .min(1, "Informe o código")
      .regex(COD, "Use 2 dígitos e 2 letras (ex.: 01AB)"),
   // O backend aceita qualquer string; espaço em branco puro não é descrição.
   desc: z.string().trim().min(1, "Informe a descrição"),
});

export function TipoMissaoModal({
   tipo,
   onClose,
}: {
   tipo: TipoMissaoPublic | null;
   onClose: () => void;
}) {
   const criacao = useCreateTipoMissao();
   const edicao = useUpdateTipoMissao();
   const exclusao = useDeleteTipoMissao();
   const form = useForm({
      resolver: zodResolver(schema),
      defaultValues: { cod: tipo?.cod ?? "", desc: tipo?.desc ?? "" },
   });
   const { errors } = form.formState;

   const cod = form.watch("cod").trim().toUpperCase();
   // A etapa guarda o id, e as telas mostram o código.
   const reclassifica = tipo && COD.test(cod) && cod !== tipo.cod;

   return (
      <JanelaCadastro
         titulo={tipo ? `Editar tipo ${tipo.cod}` : "Novo tipo de missão"}
         form={form}
         novo={!tipo}
         rotulos={{ cod: "Código", desc: "Descrição" }}
         salvar={(data, soAlterados) =>
            tipo
               ? edicao.mutateAsync({ id: tipo.id, data: soAlterados(data) })
               : criacao.mutateAsync(data)
         }
         salvo={`Tipo de missão ${tipo ? "atualizado" : "cadastrado"}`}
         exclusao={
            tipo
               ? {
                    titulo: `Excluir o tipo ${tipo.cod}?`,
                    descricao: `${tipo.desc}. Tipo em uso por etapas não é excluído.`,
                    excluir: () => exclusao.mutateAsync(tipo.id),
                    excluido: "Tipo de missão excluído",
                 }
               : undefined
         }
         onClose={onClose}
      >
         <div className="grid gap-3.5 sm:grid-cols-[--spacing(28)_1fr]">
            <Field
               id="tipo-cod"
               label="Código"
               required
               error={errors.cod}
               hint="2 dígitos + 2 letras"
            >
               <Input
                  className="uppercase"
                  maxLength={4}
                  placeholder="01AB"
                  autoComplete="off"
                  spellCheck={false}
                  {...form.register("cod")}
               />
            </Field>
            <Field
               id="tipo-desc"
               label="Descrição"
               required
               error={errors.desc}
            >
               <Input
                  placeholder="Ex.: Transporte aéreo logístico"
                  autoComplete="off"
                  {...form.register("desc")}
               />
            </Field>
         </div>
         {reclassifica && (
            <Alert tone="warning">
               As etapas já lançadas como <strong>{tipo.cod}</strong>, em todas
               as organizações, passam a aparecer como <strong>{cod}</strong>.
            </Alert>
         )}
      </JanelaCadastro>
   );
}
