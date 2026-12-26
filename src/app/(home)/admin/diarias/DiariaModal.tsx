import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { Field } from "@/components/ui/field";
import { NativeSelect } from "@/components/ui/native-select";
import { StaleNotice } from "@/components/ui/StaleNotice";
import {
   useCreateDiariaValor,
   useDeleteDiariaValor,
   useGruposCidade,
   useGruposPg,
   useUpdateDiariaValor,
} from "@/hooks/queries";
import type { DiariaValorPublic } from "services/routes/admin/diarias";
import {
   CAMPOS_VIGENCIA,
   CamposVigencia,
   fimDepoisDoInicio,
   pedidoVigencia,
   ROTULOS_VIGENCIA,
   valoresVigencia,
} from "../components/vigencia";
import { gruposCidade, gruposPg, tituloCidade, tituloPg } from "./grupos";

const schema = z
   .object({
      grupo_cid: z.string().min(1, "Selecione o grupo de cidade"),
      grupo_pg: z.string().min(1, "Selecione o grupo de posto"),
      ...CAMPOS_VIGENCIA,
   })
   .refine(...fimDepoisDoInicio);

const lista = (textos: (string | null | undefined)[]) =>
   [...new Set(textos.filter(Boolean))].join(", ");

export function DiariaModal({
   diaria,
   cidade,
   onClose,
}: {
   diaria: DiariaValorPublic | null;
   /** Nome do grupo de cidade da diária. */
   cidade?: string;
   onClose: () => void;
}) {
   const criacao = useCreateDiariaValor();
   const edicao = useUpdateDiariaValor();
   const exclusao = useDeleteDiariaValor();
   const cidades = useGruposCidade();
   const postos = useGruposPg();
   const falhas = [cidades, postos].filter((c) => c.isError && !c.data);
   const form = useForm({
      resolver: zodResolver(schema),
      defaultValues: {
         grupo_cid: String(diaria?.grupo_cid ?? ""),
         grupo_pg: String(diaria?.grupo_pg ?? ""),
         ...valoresVigencia(diaria),
      },
   });
   const { errors } = form.formState;
   const [grupoCid, grupoPg] = form.watch(["grupo_cid", "grupo_pg"]);

   return (
      <JanelaCadastro
         titulo={diaria ? "Editar diária" : "Nova diária"}
         form={form}
         novo={!diaria}
         rotulos={{
            grupo_cid: "Grupo de cidade",
            grupo_pg: "Grupo de posto",
            ...ROTULOS_VIGENCIA,
         }}
         salvar={(dados, soAlterados) =>
            diaria
               ? edicao.mutateAsync({
                    id: diaria.id,
                    data: soAlterados(pedidoVigencia(dados)),
                 })
               : criacao.mutateAsync({
                    grupo_cid: Number(dados.grupo_cid),
                    grupo_pg: Number(dados.grupo_pg),
                    ...pedidoVigencia(dados),
                 })
         }
         salvo={`Diária ${diaria ? "atualizada" : "cadastrada"}`}
         exclusao={
            diaria
               ? {
                    titulo: "Excluir esta diária?",
                    descricao: `${tituloPg(diaria.grupo_pg)}, ${cidade}. As missões do período têm o custo recalculado.`,
                    excluir: () => exclusao.mutateAsync(diaria.id),
                    excluido: "Diária excluída",
                 }
               : undefined
         }
         onClose={onClose}
      >
         {diaria ? (
            <p className="text-xs text-slate-600">
               <strong className="block text-slate-800">
                  {tituloPg(diaria.grupo_pg)}
               </strong>
               {cidade}
            </p>
         ) : (
            <>
               <div className="grid gap-3.5 sm:grid-cols-2">
                  <Field
                     id="grupo_cid"
                     label="Grupo de cidade"
                     required
                     error={errors.grupo_cid}
                     hint={lista(
                        (cidades.data ?? [])
                           .filter((c) => String(c.grupo) === grupoCid)
                           .map((c) => c.cidade?.uf)
                     )}
                  >
                     <NativeSelect {...form.register("grupo_cid")}>
                        <option value="">Selecione</option>
                        {gruposCidade(cidades.data).map((g) => (
                           <option key={g} value={g}>
                              {tituloCidade(g)}
                           </option>
                        ))}
                     </NativeSelect>
                  </Field>
                  <Field
                     id="grupo_pg"
                     label="Grupo de posto"
                     required
                     error={errors.grupo_pg}
                     hint={lista(
                        (postos.data ?? [])
                           .filter((p) => String(p.grupo) === grupoPg)
                           .map((p) => p.pg_mid)
                     )}
                  >
                     <NativeSelect {...form.register("grupo_pg")}>
                        <option value="">Selecione</option>
                        {gruposPg(postos.data).map((g) => (
                           <option key={g} value={g}>
                              {tituloPg(g)}
                           </option>
                        ))}
                     </NativeSelect>
                  </Field>
               </div>
               {falhas.length > 0 && (
                  <StaleNotice
                     role="alert"
                     message="Não foi possível carregar as cidades e os postos de cada grupo"
                     onRetry={() => falhas.forEach((c) => c.refetch())}
                     retrying={falhas.some((c) => c.isFetching)}
                  />
               )}
            </>
         )}
         <CamposVigencia form={form} novo={!diaria} dono="destes grupos" />
      </JanelaCadastro>
   );
}
