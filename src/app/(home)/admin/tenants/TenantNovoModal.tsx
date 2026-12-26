import { useForm } from "react-hook-form";
import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { Field } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/native-select";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { useCreateTenant, useOrganizacoes } from "@/hooks/queries";

/** Registra uma organização do diretório como cliente da plataforma. */
export function TenantNovoModal({
   registrados,
   onClose,
}: {
   /** Organizações que já são tenant. */
   registrados: string[];
   onClose: () => void;
}) {
   const criacao = useCreateTenant();
   const { data, isLoading, isError, isFetching, refetch } = useOrganizacoes();
   const form = useForm({ defaultValues: { organizacao_id: "" } });
   const disponiveis = (data ?? []).filter(
      (org) => !registrados.includes(org.sigla)
   );

   return (
      <JanelaCadastro
         titulo="Registrar tenant"
         form={form}
         novo
         rotulos={{ organizacao_id: "Organização" }}
         salvar={(dados) => criacao.mutateAsync(dados)}
         salvo="Tenant registrado"
         onClose={onClose}
      >
         <Field
            id="tenant-org"
            label="Organização do diretório"
            required
            error={form.formState.errors.organizacao_id}
            hint={
               data && disponiveis.length === 0
                  ? "Todas já são tenants. Cadastre antes a nova organização."
                  : undefined
            }
         >
            <NativeSelect {...form.register("organizacao_id")}>
               <option value="">
                  {isLoading
                     ? "Carregando organizações…"
                     : "Selecione a organização"}
               </option>
               {disponiveis.map((org) => (
                  <option key={org.sigla} value={org.sigla}>
                     {[org.sigla.toUpperCase(), org.sigla_3]
                        .filter(Boolean)
                        .join(" — ")}
                  </option>
               ))}
            </NativeSelect>
         </Field>
         {isError && !data && (
            <StaleNotice
               role="alert"
               message="Não foi possível carregar as organizações"
               onRetry={refetch}
               retrying={isFetching}
            />
         )}
      </JanelaCadastro>
   );
}
