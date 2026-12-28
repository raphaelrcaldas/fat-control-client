import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import {
   useCreatePaop,
   useDeletePaop,
   useUpdatePaop,
} from "@/hooks/queries/usePaops";
import { STATUS_PAOP, type PaopResumo } from "services/routes/instrucao/paops";
import { STATUS_META } from "./paopUi";

const ANO = "Informe um ano de 2000 a 2100";

const paopSchema = (ocupados: number[]) =>
   z
      .object({
         ano: z
            .number({ message: ANO })
            .int(ANO)
            .min(2000, ANO)
            .max(2100, ANO)
            .superRefine((ano, ctx) => {
               if (ocupados.includes(ano))
                  ctx.addIssue({
                     code: "custom",
                     message: `Já existe PAOP para ${ano}`,
                  });
            }),
         status: z.enum(STATUS_PAOP),
         data_ini: z.string().min(1, "Informe o início"),
         data_fim: z.string().min(1, "Informe o fim"),
      })
      .refine((d) => d.data_fim >= d.data_ini, {
         path: ["data_fim"],
         message: "O fim não pode ser antes do início",
      });

type PaopFormData = z.infer<ReturnType<typeof paopSchema>>;

const janelaDoAno = (ano: number) => ({
   data_ini: `${ano}-01-01`,
   data_fim: `${ano}-12-31`,
});

export function PaopModal({
   plano,
   anosOcupados = [],
   readOnly = false,
   podeExcluir = false,
   onCriado,
   onClose,
}: {
   /** `null`: plano novo. O ano do existente não muda. */
   plano: PaopResumo | null;
   anosOcupados?: number[];
   readOnly?: boolean;
   podeExcluir?: boolean;
   onCriado?: (ano: number) => void;
   onClose: () => void;
}) {
   const criacao = useCreatePaop();
   const edicao = useUpdatePaop();
   const exclusao = useDeletePaop();

   // O corrente, ou o primeiro seguinte ainda sem plano.
   let proposto = new Date().getFullYear();
   while (anosOcupados.includes(proposto)) proposto += 1;

   const form = useForm<PaopFormData>({
      resolver: zodResolver(paopSchema(plano ? [] : anosOcupados)),
      defaultValues: plano
         ? {
              ano: plano.ano,
              status: plano.status,
              data_ini: plano.data_ini,
              data_fim: plano.data_fim,
           }
         : { ano: proposto, status: "rascunho", ...janelaDoAno(proposto) },
   });
   const { errors } = form.formState;

   return (
      <JanelaCadastro
         titulo={
            !plano
               ? "Novo PAOP"
               : readOnly
                 ? `PAOP ${plano.ano}`
                 : `Editar PAOP ${plano.ano}`
         }
         form={form}
         novo={!plano}
         pronto={!plano}
         readOnly={readOnly}
         rotulos={{
            ano: "Ano",
            status: "Situação",
            data_ini: "Início",
            data_fim: "Fim",
         }}
         salvar={async ({ ano, ...dados }) => {
            if (plano) return edicao.mutateAsync({ id: plano.id, data: dados });
            const resposta = await criacao.mutateAsync({ ano, ...dados });
            onCriado?.(ano);
            return resposta;
         }}
         salvo={`PAOP ${plano ? "atualizado" : "criado"}`}
         exclusao={
            plano && podeExcluir
               ? {
                    titulo: `Remover o PAOP ${plano.ano}?`,
                    descricao:
                       "Plano com tripulante matriculado não é removido.",
                    impedimento:
                       plano.total_matriculas > 0 &&
                       "Plano com tripulante matriculado não é removido.",
                    botao: "Remover",
                    excluir: () => exclusao.mutateAsync(plano.id),
                    excluido: "PAOP removido",
                 }
               : undefined
         }
         onClose={onClose}
      >
         <div className="grid grid-cols-2 gap-3">
            <Field id="paop-ano" label="Ano" required error={errors.ano}>
               <Input
                  type="number"
                  min={2000}
                  max={2100}
                  readOnly={!!plano}
                  className={plano ? "bg-slate-100 text-slate-500" : undefined}
                  {...form.register("ano", {
                     valueAsNumber: true,
                     onChange: (e) => {
                        const ano = Number(e.target.value);
                        if (ano < 2000 || ano > 2100) return;
                        const datas = janelaDoAno(ano);
                        form.setValue("data_ini", datas.data_ini, {
                           shouldDirty: true,
                        });
                        form.setValue("data_fim", datas.data_fim, {
                           shouldDirty: true,
                        });
                     },
                  })}
               />
            </Field>
            <Field
               id="paop-status"
               label="Situação"
               required
               error={errors.status}
            >
               <NativeSelect {...form.register("status")}>
                  {STATUS_PAOP.map((status) => (
                     <option key={status} value={status}>
                        {STATUS_META[status].label}
                     </option>
                  ))}
               </NativeSelect>
            </Field>
            <Field
               id="paop-ini"
               label="Início"
               required
               error={errors.data_ini}
            >
               <Input type="date" {...form.register("data_ini")} />
            </Field>
            <Field id="paop-fim" label="Fim" required error={errors.data_fim}>
               <Input type="date" {...form.register("data_fim")} />
            </Field>
         </div>
         <p className="text-xs text-slate-500">
            Começa com o ano inteiro. Ajuste se o plano cobrir só parte dele.
         </p>
      </JanelaCadastro>
   );
}
