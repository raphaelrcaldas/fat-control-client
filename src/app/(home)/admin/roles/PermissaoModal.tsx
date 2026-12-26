import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { SegmentedControl } from "@/components/SegmentedControl";
import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { compareActions, getActionChipTheme } from "@/constants/admin/roles";
import {
   useCreatePermission,
   useDeletePermission,
   useUpdatePermission,
} from "@/hooks/queries";
import type {
   PermissionDetail,
   Resource,
} from "services/routes/security/resources";
import type { RoleDetail } from "services/routes/security/roles";
import { RoleBadge } from "../../acessos/components/RoleBadge";

export function PermissaoModal({
   permissao,
   recursos,
   permissoes,
   usadaPor,
   onClose,
}: {
   permissao: PermissionDetail | null;
   recursos: Resource[];
   permissoes: PermissionDetail[];
   usadaPor: RoleDetail[];
   onClose: () => void;
}) {
   const criacao = useCreatePermission();
   const edicao = useUpdatePermission();
   const exclusao = useDeletePermission();

   const existe = (recurso: string | undefined, acao: string) =>
      permissoes.some(
         (p) =>
            p.id !== permissao?.id &&
            p.resource === recurso &&
            p.action === acao
      );
   const nomeDoRecurso = (id: string) =>
      permissao?.resource ?? recursos.find((r) => String(r.id) === id)?.name;

   const schema = z
      .object({
         resource_id: z
            .string()
            .refine((id) => permissao || id, "Selecione um recurso"),
         name: z.string().min(1, "Escolha a ação"),
         description: z.string().trim().min(1, "Informe a descrição"),
      })
      .refine((form) => !existe(nomeDoRecurso(form.resource_id), form.name), {
         message: "O recurso já tem esta ação",
         path: ["name"],
      });
   const form = useForm({
      resolver: zodResolver(schema),
      defaultValues: {
         resource_id: "",
         name: permissao?.action ?? "",
         description: permissao?.description ?? "",
      },
   });
   const { errors } = form.formState;
   const recurso = nomeDoRecurso(form.watch("resource_id"));

   return (
      <JanelaCadastro
         titulo={
            permissao ? (
               <>
                  Editar permissão:{" "}
                  <span className="font-mono">{permissao.resource}</span>
               </>
            ) : (
               "Nova permissão"
            )
         }
         form={form}
         novo={!permissao}
         rotulos={{
            resource_id: "Recurso",
            name: "Ação",
            description: "Descrição",
         }}
         salvar={({ resource_id, ...data }, soAlterados) =>
            permissao
               ? edicao.mutateAsync({
                    id: permissao.id,
                    data: soAlterados(data),
                 })
               : criacao.mutateAsync({
                    resource_id: Number(resource_id),
                    ...data,
                 })
         }
         salvo={`Permissão ${permissao ? "atualizada" : "criada"}`}
         exclusao={
            permissao
               ? {
                    titulo: `Excluir ${permissao.resource}.${permissao.action}?`,
                    descricao: "Não é possível desfazer.",
                    impedimento: usadaPor.length > 0 && (
                       <>
                          <p>
                             Usada por estes perfis. Para excluir, retire-a
                             deles antes.
                          </p>
                          <div className="flex flex-wrap gap-1">
                             {usadaPor.map((perfil) => (
                                <RoleBadge
                                   key={perfil.id}
                                   roleName={perfil.name}
                                />
                             ))}
                          </div>
                       </>
                    ),
                    excluir: () => exclusao.mutateAsync(permissao.id),
                    excluido: "Permissão excluída",
                 }
               : undefined
         }
         onClose={onClose}
      >
         {!permissao && (
            <Field
               id="permissao-recurso"
               label="Recurso"
               required
               error={errors.resource_id}
            >
               <NativeSelect
                  {...form.register("resource_id", {
                     // A ação recusada pode servir ao novo recurso.
                     onChange: () => form.clearErrors("name"),
                  })}
               >
                  <option value="">Selecione</option>
                  {recursos.map((r) => (
                     <option key={r.id} value={r.id}>
                        {r.name}
                     </option>
                  ))}
               </NativeSelect>
            </Field>
         )}
         <div className="space-y-2 text-xs">
            <p aria-hidden className="font-semibold text-gray-900">
               Ação<span className="text-red-500"> *</span>
            </p>
            <Controller
               control={form.control}
               name="name"
               render={({ field }) => (
                  <SegmentedControl
                     sizing="sm"
                     className="font-mono"
                     ariaLabel="Ação"
                     ref={field.ref}
                     describedBy={errors.name && "permissao-acao-erro"}
                     value={field.value}
                     onChange={field.onChange}
                     options={[...new Set(permissoes.map((p) => p.action))]
                        .sort(compareActions)
                        .map((acao) => ({
                           label: acao,
                           value: acao,
                           cor: getActionChipTheme(acao),
                           ...(existe(recurso, acao) && {
                              disabled: true,
                              title: "O recurso já tem esta ação",
                           }),
                        }))}
                  />
               )}
            />
            {errors.name && (
               <p
                  id="permissao-acao-erro"
                  role="alert"
                  className="text-red-600"
               >
                  {errors.name.message}
               </p>
            )}
         </div>
         <Field
            id="permissao-descricao"
            label="Descrição"
            required
            error={errors.description}
         >
            <Input autoComplete="off" {...form.register("description")} />
         </Field>
      </JanelaCadastro>
   );
}
