import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
   useCreateOrganizacao,
   useDeleteOrganizacao,
   useUpdateOrganizacao,
} from "@/hooks/queries";
import type { Organizacao } from "services/routes/organizacoes";
import {
   makeDefaultOrganizacaoValues,
   organizacaoFormSchema,
   toOrganizacaoPayload,
} from "./schemas/organizacaoSchema";

export function OrganizacaoModal({
   org,
   onClose,
}: {
   org: Organizacao | null;
   onClose: () => void;
}) {
   const criacao = useCreateOrganizacao();
   const edicao = useUpdateOrganizacao();
   const exclusao = useDeleteOrganizacao();
   const form = useForm({
      resolver: zodResolver(organizacaoFormSchema),
      defaultValues: makeDefaultOrganizacaoValues(org),
   });
   const { errors } = form.formState;
   const sigla = org?.sigla.toUpperCase();

   return (
      <JanelaCadastro
         titulo={org ? `Editar organização ${sigla}` : "Nova organização"}
         form={form}
         novo={!org}
         rotulos={{
            sigla: "Sigla",
            sigla_2: "Sigla 2",
            sigla_3: "Sigla 3",
            nome: "Nome",
            alias: "Codinome",
         }}
         salvar={(form, soAlterados) => {
            const { sigla, ...dados } = toOrganizacaoPayload(form);
            return org
               ? edicao.mutateAsync({
                    sigla: org.sigla,
                    data: soAlterados(dados),
                 })
               : criacao.mutateAsync({ sigla, ...dados });
         }}
         salvo={`Organização ${org ? "atualizada" : "cadastrada"}`}
         exclusao={
            org
               ? {
                    titulo: `Excluir a organização ${sigla}?`,
                    descricao: `${org.nome} sai do diretório. Esta ação não pode ser desfeita.`,
                    excluir: () => exclusao.mutateAsync(org.sigla),
                    excluido: "Organização excluída",
                 }
               : undefined
         }
         onClose={onClose}
      >
         <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3">
            <Field
               id="org-sigla"
               label="Sigla"
               required
               error={errors.sigla}
               hint={
                  org ? "Não muda depois de criada." : "Sem espaço ou acento."
               }
               className="max-sm:col-span-2"
            >
               <Input
                  className="uppercase placeholder:normal-case read-only:bg-gray-50"
                  placeholder="Ex.: 11gt"
                  autoComplete="off"
                  // `readOnly`, e não `disabled`: o campo desabilitado sai do
                  // formulário e a validação o acusaria de vazio.
                  readOnly={!!org}
                  {...form.register("sigla")}
               />
            </Field>
            <Field id="org-sigla-2" label="Sigla 2" error={errors.sigla_2}>
               <Input
                  placeholder="Ex.: 1gt1"
                  autoComplete="off"
                  {...form.register("sigla_2")}
               />
            </Field>
            <Field id="org-sigla-3" label="Sigla 3" error={errors.sigla_3}>
               <Input
                  placeholder="Ex.: 1º/1º GT"
                  autoComplete="off"
                  {...form.register("sigla_3")}
               />
            </Field>
         </div>
         <Field id="org-nome" label="Nome" required error={errors.nome}>
            <Input
               placeholder="Nome completo da organização"
               autoComplete="off"
               {...form.register("nome")}
            />
         </Field>
         <Field id="org-alias" label="Codinome" error={errors.alias}>
            <Input
               placeholder="Ex.: Esquadrão Pelicano"
               autoComplete="off"
               {...form.register("alias")}
            />
         </Field>
      </JanelaCadastro>
   );
}
