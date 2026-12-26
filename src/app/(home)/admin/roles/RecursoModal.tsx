import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { Alert } from "@/components/ui/alert";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
   useCreateResource,
   useDeleteResource,
   useUpdateResource,
} from "@/hooks/queries";
import type { Resource } from "services/routes/security/resources";
import { contar } from "utils/plural";

export function RecursoModal({
   recurso,
   nomes,
   permissoes,
   onClose,
}: {
   recurso: Resource | null;
   /** Nomes já cadastrados. */
   nomes: string[];
   /** Quantas permissões o recurso tem. */
   permissoes: number;
   onClose: () => void;
}) {
   const criacao = useCreateResource();
   const edicao = useUpdateResource();
   const exclusao = useDeleteResource();
   const schema = z.object({
      name: z
         .string()
         .trim()
         .min(1, "Informe o nome")
         .regex(
            /^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)*$/,
            "Use minúsculas, números e _, com ponto entre os níveis"
         )
         .refine(
            (nome) => nome === recurso?.name || !nomes.includes(nome),
            "Já existe um recurso com este nome"
         ),
      description: z.string().trim().min(1, "Informe a descrição"),
   });
   const form = useForm({
      resolver: zodResolver(schema),
      defaultValues: {
         name: recurso?.name ?? "",
         description: recurso?.description ?? "",
      },
   });
   const { errors } = form.formState;

   return (
      <JanelaCadastro
         titulo={recurso ? "Editar recurso" : "Novo recurso"}
         form={form}
         novo={!recurso}
         rotulos={{ name: "Nome", description: "Descrição" }}
         salvar={(data, soAlterados) =>
            recurso
               ? edicao.mutateAsync({ id: recurso.id, data: soAlterados(data) })
               : criacao.mutateAsync(data)
         }
         salvo={`Recurso ${recurso ? "atualizado" : "criado"}`}
         exclusao={
            recurso
               ? {
                    titulo: `Excluir o recurso ${recurso.name}?`,
                    descricao: "Não é possível desfazer.",
                    impedimento:
                       permissoes > 0 &&
                       `Tem ${contar(permissoes, ["permissão", "permissões"])}. Para excluir o recurso, exclua antes as permissões dele.`,
                    excluir: () => exclusao.mutateAsync(recurso.id),
                    excluido: "Recurso excluído",
                 }
               : undefined
         }
         onClose={onClose}
      >
         <Field
            id="recurso-nome"
            label="Nome"
            required
            error={errors.name}
            hint="Ex.: cegep.comiss"
         >
            <Input
               className="font-mono"
               autoComplete="off"
               autoCapitalize="none"
               spellCheck={false}
               {...form.register("name")}
            />
         </Field>
         {recurso && (
            <Alert tone="warning">
               O sistema procura o recurso pelo nome exato. Se mudar só aqui,
               quem depende dele perde o acesso.
            </Alert>
         )}
         <Field
            id="recurso-descricao"
            label="Descrição"
            required
            error={errors.description}
         >
            <Input autoComplete="off" {...form.register("description")} />
         </Field>
      </JanelaCadastro>
   );
}
