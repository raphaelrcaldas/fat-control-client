import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { useDeleteRole, useSaveRole } from "@/hooks/queries/useRoles";
import type {
   PermissionDetail,
   RoleDetail,
} from "services/routes/security/roles";
import { isAdminRole, roleLabel } from "../../acessos/helpers/access";
import { GradePermissoes } from "./GradePermissoes";

const schema = z.object({
   name: z
      .string()
      .trim()
      .min(1, "Informe o nome do perfil")
      .max(50, "Use no máximo 50 caracteres")
      // O seletor de organização lista os perfis separados por vírgula
      .refine((name) => !name.includes(","), "O nome não pode ter vírgula"),
   description: z.string().trim(),
   permission_ids: z.array(z.number()),
});

export const idsDasPermissoes = (perfil: RoleDetail) =>
   [...new Set(perfil.permissions.map((p) => p.id))].sort((a, b) => a - b);

export function PerfilModal({
   perfil,
   perfis,
   permissoes,
   onClose,
}: {
   perfil: RoleDetail | null;
   perfis: RoleDetail[];
   permissoes: PermissionDetail[];
   onClose: () => void;
}) {
   const gravacao = useSaveRole();
   const exclusao = useDeleteRole();
   const atuais = perfil ? idsDasPermissoes(perfil) : [];
   const form = useForm({
      resolver: zodResolver(schema),
      defaultValues: {
         name: perfil?.name ?? "",
         description: perfil?.description ?? "",
         permission_ids: atuais,
      },
   });
   const { errors } = form.formState;

   return (
      <JanelaCadastro
         titulo={
            perfil ? `Editar perfil: ${roleLabel(perfil.name)}` : "Novo perfil"
         }
         form={form}
         novo={!perfil}
         rotulos={{
            name: "Nome",
            description: "Descrição",
            permission_ids: "Permissões",
         }}
         salvar={(payload) =>
            gravacao.mutateAsync({
               roleId: perfil?.id ?? null,
               permissionIdsAtuais: atuais,
               payload,
            })
         }
         salvo={`Perfil ${perfil ? "atualizado" : "criado"}`}
         exclusao={
            perfil
               ? {
                    titulo: `Excluir o perfil ${roleLabel(perfil.name)}?`,
                    descricao:
                       "Não é possível desfazer. Perfil em uso por militar não é excluído.",
                    excluir: () => exclusao.mutateAsync(perfil.id),
                    excluido: "Perfil excluído",
                 }
               : undefined
         }
         size="2xl"
         onClose={onClose}
      >
         {perfil && (
            <p className="rounded border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
               A mudança vale para todos que têm este perfil.
            </p>
         )}
         <div className="grid gap-3.5 sm:grid-cols-2">
            <Field id="perfil-nome" label="Nome" required error={errors.name}>
               <Input autoComplete="off" {...form.register("name")} />
            </Field>
            <Field
               id="perfil-descricao"
               label="Descrição"
               error={errors.description}
            >
               <Input autoComplete="off" {...form.register("description")} />
            </Field>
         </div>
         {!perfil && (
            <Field id="perfil-copiar" label="Copiar permissões de">
               <NativeSelect
                  defaultValue=""
                  onChange={(e) => {
                     const origem = perfis.find(
                        (p) => String(p.id) === e.target.value
                     );
                     if (origem)
                        form.setValue(
                           "permission_ids",
                           idsDasPermissoes(origem),
                           { shouldDirty: true }
                        );
                  }}
               >
                  <option value="">Selecione um perfil</option>
                  {perfis
                     .filter((p) => !isAdminRole(p))
                     .map((p) => (
                        <option key={p.id} value={p.id}>
                           {roleLabel(p.name)}
                        </option>
                     ))}
               </NativeSelect>
            </Field>
         )}
         <Controller
            control={form.control}
            name="permission_ids"
            render={({ field }) => (
               <GradePermissoes
                  permissoes={permissoes}
                  marcadas={field.value}
                  onChange={field.onChange}
               />
            )}
         />
      </JanelaCadastro>
   );
}
