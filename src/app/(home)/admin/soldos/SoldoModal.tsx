import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { Field } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/native-select";
import {
   useCreateSoldo,
   useDeleteSoldo,
   useUpdateSoldo,
} from "@/hooks/queries";
import type { SoldoPublic } from "services/routes/admin/soldos";
import { postoGradRecords } from "services/routes/postos";
import { todayIso } from "utils/dateHandler";
import {
   CAMPOS_VIGENCIA,
   CamposVigencia,
   fimDepoisDoInicio,
   pedidoVigencia,
   ROTULOS_VIGENCIA,
   valoresVigencia,
} from "../components/vigencia";

const schema = z
   .object({
      pg: z.string().min(1, "Selecione o posto/graduação"),
      ...CAMPOS_VIGENCIA,
   })
   .refine(...fimDepoisDoInicio);

export function SoldoModal({
   soldo,
   onClose,
}: {
   soldo: SoldoPublic | null;
   onClose: () => void;
}) {
   const criacao = useCreateSoldo();
   const edicao = useUpdateSoldo();
   const exclusao = useDeleteSoldo();
   const form = useForm({
      resolver: zodResolver(schema),
      defaultValues: {
         pg: soldo?.pg ?? "",
         ...valoresVigencia(soldo),
         ...(!soldo && { data_inicio: todayIso() }),
      },
   });
   const posto = soldo?.posto_grad?.mid ?? soldo?.pg.toUpperCase();

   return (
      <JanelaCadastro
         titulo={soldo ? `Editar soldo: ${posto}` : "Novo soldo"}
         form={form}
         novo={!soldo}
         rotulos={{ pg: "Posto/Graduação", ...ROTULOS_VIGENCIA }}
         salvar={(dados, soAlterados) => {
            const pedido = { pg: dados.pg, ...pedidoVigencia(dados) };
            return soldo
               ? edicao.mutateAsync({ id: soldo.id, data: soAlterados(pedido) })
               : criacao.mutateAsync(pedido);
         }}
         salvo={`Soldo ${soldo ? "atualizado" : "cadastrado"}`}
         exclusao={
            soldo
               ? {
                    titulo: `Excluir o soldo de ${posto}?`,
                    descricao: "As missões do período têm o custo recalculado.",
                    excluir: () => exclusao.mutateAsync(soldo.id),
                    excluido: "Soldo excluído",
                 }
               : undefined
         }
         onClose={onClose}
      >
         <Field
            id="pg"
            label="Posto/Graduação"
            required
            error={form.formState.errors.pg}
         >
            <NativeSelect {...form.register("pg")}>
               <option value="">Selecione</option>
               {postoGradRecords.map((p) => (
                  <option key={p.short} value={p.short}>
                     {p.short.toUpperCase()} - {p.mid}
                  </option>
               ))}
            </NativeSelect>
         </Field>
         <CamposVigencia form={form} novo={!soldo} dono="deste posto" />
      </JanelaCadastro>
   );
}
