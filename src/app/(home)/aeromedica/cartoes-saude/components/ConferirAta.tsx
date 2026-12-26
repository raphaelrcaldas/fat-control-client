import { useForm } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import type {
   DadosConfirmados,
   ExtrairAtaResult,
} from "services/routes/aeromedica/atas";

/** Ata escolhida e ainda não anexada, com o que a API leu dela. */
export type AtaEmConferencia = ExtrairAtaResult & { file: File };

/** Dados lidos do PDF, para conferir e corrigir antes de anexar. */
export function ConferirAta({
   ata: { data, nomeConflito },
   enviando,
   onAnexar,
   onDescartar,
}: {
   ata: AtaEmConferencia;
   enviando: boolean;
   onAnexar: (dados: DadosConfirmados) => void;
   onDescartar: () => void;
}) {
   const lidos = data.dados_extraidos;
   const {
      register,
      handleSubmit,
      formState: { errors },
   } = useForm<DadosConfirmados>({
      defaultValues: {
         letra_finalidade: lidos.letra_finalidade ?? "",
         data_realizacao: lidos.data_realizacao ?? "",
         validade_inspsau: lidos.validade_inspsau ?? "",
      },
   });

   return (
      <form
         onSubmit={handleSubmit(onAnexar)}
         noValidate
         className="space-y-3 rounded border border-slate-300 bg-slate-50 p-3.5"
      >
         <h4 className="text-xs font-semibold text-slate-900">
            {data.extracao_vazia
               ? "Preencha os dados da ata"
               : "Confira os dados lidos da ata"}
         </h4>
         {data.extracao_vazia && (
            <Alert tone="warning">
               Não foi possível ler o PDF, que parece ser uma imagem
               digitalizada.
            </Alert>
         )}
         {nomeConflito && (
            <Alert tone="warning">
               O nome na ata é{" "}
               <strong className="capitalize">
                  {nomeConflito.nomeAta.toLowerCase()}
               </strong>
               . Confirme se a ata é deste militar.
            </Alert>
         )}
         <div className="grid grid-cols-2 gap-3 sm:grid-cols-[6rem_1fr_1fr]">
            <Field
               id="ata-finalidade"
               label="Finalidade"
               className="max-sm:col-span-2"
            >
               <Input
                  {...register("letra_finalidade", {
                     setValueAs: (v: string) => v.toUpperCase(),
                  })}
                  maxLength={1}
                  autoComplete="off"
                  className="uppercase"
               />
            </Field>
            <Field id="ata-realizacao" label="Realização">
               <Input type="date" {...register("data_realizacao")} />
            </Field>
            <Field
               id="ata-validade"
               label="Validade"
               required
               error={errors.validade_inspsau}
            >
               <Input
                  type="date"
                  {...register("validade_inspsau", {
                     required: "Informe a validade",
                  })}
               />
            </Field>
         </div>
         <div className="flex justify-end gap-2">
            <Button
               variant="outline"
               size="xs"
               disabled={enviando}
               onClick={onDescartar}
            >
               Descartar
            </Button>
            <Button
               size="xs"
               type="submit"
               disabled={enviando}
               aria-busy={enviando}
            >
               {enviando && <Spinner />}
               {enviando ? "Anexando…" : "Anexar ata"}
            </Button>
         </div>
      </form>
   );
}
