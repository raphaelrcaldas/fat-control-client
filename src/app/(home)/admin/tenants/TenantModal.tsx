import { useForm } from "react-hook-form";
import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { useDeleteTenant, useUpdateTenant } from "@/hooks/queries";
import { ORG_THEMES, THEME_META, normalizeOrgTheme } from "@/lib/orgTheme";
import type { Tenant } from "services/routes/tenants";
import { SeletorCor } from "../components/SeletorCor";

const TEMAS = ORG_THEMES.map((tema) => ({
   value: tema,
   label: THEME_META[tema].label,
}));

/** Aparência do tenant para os usuários da organização. */
export function TenantModal({
   tenant,
   onClose,
}: {
   tenant: Tenant;
   onClose: () => void;
}) {
   const edicao = useUpdateTenant();
   const exclusao = useDeleteTenant();
   const form = useForm({
      defaultValues: {
         tema: normalizeOrgTheme(tenant.tema),
         saudacao: tenant.saudacao,
      },
   });
   const { errors } = form.formState;
   const sigla = tenant.organizacao.sigla.toUpperCase();

   return (
      <JanelaCadastro
         titulo={`Tenant ${sigla}`}
         form={form}
         novo={false}
         rotulos={{ tema: "Tema", saudacao: "Saudação" }}
         salvar={({ tema, saudacao }, soAlterados) =>
            edicao.mutateAsync({
               organizacaoId: tenant.organizacao_id,
               data: soAlterados({ tema, saudacao: saudacao.trim() }),
            })
         }
         salvo="Tenant atualizado"
         exclusao={{
            titulo: `Descadastrar o tenant ${sigla}?`,
            descricao:
               "Deixa de ser cliente da plataforma. A organização permanece no diretório.",
            botao: "Descadastrar",
            excluir: () => exclusao.mutateAsync(tenant.organizacao_id),
            excluido: "Tenant descadastrado",
         }}
         onClose={onClose}
      >
         <Field
            id="tenant-tema"
            label="Tema de cor"
            error={errors.tema}
            hint="Cor da marca para os usuários da organização."
         >
            <SeletorCor
               opcoes={TEMAS}
               amostra={THEME_META[form.watch("tema")].swatch}
               {...form.register("tema")}
            />
         </Field>
         <Field
            id="tenant-saudacao"
            label="Saudação"
            error={errors.saudacao}
            hint="Aparece abaixo do nome na tela de carregamento. Em branco, não aparece."
         >
            <Input
               maxLength={120}
               placeholder="Ex.: Uma equipe, um coração."
               autoComplete="off"
               {...form.register("saudacao")}
            />
         </Field>
      </JanelaCadastro>
   );
}
