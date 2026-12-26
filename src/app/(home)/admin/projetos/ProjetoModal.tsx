import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
   useCreateProjeto,
   useDeleteProjeto,
   useUpdateProjeto,
} from "@/hooks/queries";
import type { ProjetoAdminOut } from "services/routes/projetos";
import { contar } from "utils/plural";

const schema = z.object({
   id_projeto: z
      .string()
      .trim()
      .toUpperCase()
      .regex(/^[A-Z0-9]{2}$/, "Use 2 letras ou dígitos"),
   modelo: z
      .string()
      .trim()
      .toUpperCase()
      .min(1, "Informe o modelo")
      .max(20, "Use até 20 caracteres"),
   is_sim: z.boolean(),
});

export function ProjetoModal({
   projeto,
   onClose,
}: {
   projeto: ProjetoAdminOut | null;
   onClose: () => void;
}) {
   const criacao = useCreateProjeto();
   const edicao = useUpdateProjeto();
   const exclusao = useDeleteProjeto();
   const form = useForm({
      resolver: zodResolver(schema),
      defaultValues: {
         id_projeto: projeto?.id_projeto ?? "",
         modelo: projeto?.modelo ?? "",
         is_sim: projeto?.is_sim ?? false,
      },
   });
   const { errors } = form.formState;
   const operadoras = projeto?.tenants.length ?? 0;

   return (
      <JanelaCadastro
         titulo={projeto ? `Editar projeto ${projeto.modelo}` : "Novo projeto"}
         form={form}
         novo={!projeto}
         rotulos={{ id_projeto: "Identificador", modelo: "Modelo" }}
         salvar={(dados) =>
            projeto
               ? // O backend recusa o identificador e `is_sim` na edição.
                 edicao.mutateAsync({
                    idProjeto: projeto.id_projeto,
                    data: { modelo: dados.modelo },
                 })
               : criacao.mutateAsync(dados)
         }
         salvo={`Projeto ${projeto ? "atualizado" : "cadastrado"}`}
         exclusao={
            projeto
               ? {
                    titulo: `Excluir o projeto ${projeto.modelo}?`,
                    descricao:
                       operadoras > 0
                          ? `Ainda há ${contar(operadoras, ["organização associada", "organizações associadas"])}. Desassocie antes de excluir.`
                          : "Projeto em uso por aeronaves ou tripulantes não é excluído.",
                    bloqueada: operadoras > 0,
                    excluir: () => exclusao.mutateAsync(projeto.id_projeto),
                    excluido: "Projeto excluído",
                 }
               : undefined
         }
         onClose={onClose}
      >
         <div className="grid grid-cols-[--spacing(28)_1fr] gap-3.5">
            <Field
               id="projeto-id"
               label="Identificador"
               required
               error={errors.id_projeto}
               hint={
                  projeto
                     ? "Não muda depois de criado."
                     : "2 letras ou dígitos."
               }
            >
               <Input
                  className="uppercase read-only:bg-gray-50"
                  maxLength={2}
                  placeholder="KC"
                  autoComplete="off"
                  readOnly={!!projeto}
                  {...form.register("id_projeto")}
               />
            </Field>
            <Field
               id="projeto-modelo"
               label="Modelo"
               required
               error={errors.modelo}
               hint={
                  projeto &&
                  "Renomear atualiza os tripulantes; as ordens de missão já emitidas mantêm o nome antigo."
               }
            >
               <Input
                  className="uppercase"
                  maxLength={20}
                  placeholder="KC-390"
                  autoComplete="off"
                  {...form.register("modelo")}
               />
            </Field>
         </div>
         {projeto ? (
            <p className="text-xs text-slate-600">
               Simulador: <strong>{projeto.is_sim ? "sim" : "não"}</strong>. Só
               se define na criação.
            </p>
         ) : (
            <Controller
               control={form.control}
               name="is_sim"
               render={({ field: { value, onChange, ...field } }) => (
                  <div className="space-y-2 text-xs">
                     <label className="flex w-fit cursor-pointer items-center gap-2">
                        <Checkbox
                           {...field}
                           checked={value}
                           onCheckedChange={(marcado) => onChange(marcado)}
                        />
                        Simulador
                     </label>
                     <p className="text-slate-500">
                        Só se define na criação. Simulador não recebe
                        tripulante.
                     </p>
                  </div>
               )}
            />
         )}
      </JanelaCadastro>
   );
}
