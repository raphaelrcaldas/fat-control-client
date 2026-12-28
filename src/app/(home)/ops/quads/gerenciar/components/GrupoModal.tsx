import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useCreateQuadsGroup, useUpdateQuadsGroup } from "@/hooks/queries";
import type { QuadTypeGroup } from "services/routes/quads";
import { grupoFormSchema, type GrupoFormData } from "../../schemas/quadSchema";

export function GrupoModal({
   grupo,
   onClose,
}: {
   grupo?: QuadTypeGroup;
   onClose: () => void;
}) {
   const criacao = useCreateQuadsGroup();
   const edicao = useUpdateQuadsGroup();
   const form = useForm<GrupoFormData>({
      resolver: zodResolver(grupoFormSchema),
      defaultValues: { short: grupo?.short ?? "", long: grupo?.long ?? "" },
   });
   const { errors } = form.formState;

   return (
      <JanelaCadastro
         titulo={grupo ? "Editar grupo" : "Novo grupo"}
         form={form}
         novo={!grupo}
         rotulos={{ short: "Sigla", long: "Nome" }}
         salvar={(dados, soAlterados) =>
            grupo
               ? edicao.mutateAsync({ id: grupo.id, data: soAlterados(dados) })
               : criacao.mutateAsync(dados)
         }
         salvo={`Grupo ${grupo ? "atualizado" : "criado"}`}
         onClose={onClose}
      >
         <Field
            id="grupo-short"
            label="Sigla"
            required
            error={errors.short}
            hint="Curta, só para identificar. A Escala reconhece por ela os grupos SOBR, NASC, LOCAL e INTER: se mudar, o grupo sai de lá."
         >
            <Input
               autoComplete="off"
               maxLength={50}
               className="uppercase"
               {...form.register("short")}
            />
         </Field>
         <Field
            id="grupo-long"
            label="Nome"
            required
            error={errors.long}
            hint="É o título do grupo no seletor de quadrinhos."
         >
            <Input
               autoComplete="off"
               maxLength={150}
               {...form.register("long")}
            />
         </Field>
      </JanelaCadastro>
   );
}
