import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { FUNC_CORES, getFuncColors } from "@/constants/tripulantes/funcoes";
import {
   useCreateFuncao,
   useDeleteFuncao,
   useUpdateFuncao,
} from "@/hooks/queries";
import type { Funcao } from "services/routes/funcs";
import { SeletorCor } from "../components/SeletorCor";

const schema = z.object({
   cod: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z]{2,3}$/, "Use 2 ou 3 letras"),
   nome: z
      .string()
      .trim()
      .min(1, "Informe o nome")
      .max(40, "Use até 40 caracteres"),
   nome_curto: z
      .string()
      .trim()
      .min(1, "Informe o nome curto")
      .max(20, "Use até 20 caracteres"),
   cor: z.string(),
   ordem: z
      .number("Informe a ordem")
      .int("Use um número inteiro")
      .min(0, "Use de 0 a 99")
      .max(99, "Use de 0 a 99"),
   esporadica: z.boolean(),
   active: z.boolean(),
});

export function FuncaoModal({
   funcao,
   onClose,
}: {
   funcao: Funcao | null;
   onClose: () => void;
}) {
   const criacao = useCreateFuncao();
   const edicao = useUpdateFuncao();
   const exclusao = useDeleteFuncao();
   const form = useForm({
      resolver: zodResolver(schema),
      defaultValues: {
         cod: funcao?.cod ?? "",
         nome: funcao?.nome ?? "",
         nome_curto: funcao?.nome_curto ?? "",
         cor: funcao?.cor ?? "gray",
         ordem: funcao?.ordem ?? 1,
         esporadica: funcao?.esporadica ?? false,
         active: funcao?.active ?? true,
      },
   });
   const { errors } = form.formState;

   const marcar = (name: "esporadica" | "active", texto: string) => (
      <Controller
         control={form.control}
         name={name}
         render={({ field: { value, onChange, ...field } }) => (
            <label className="flex w-fit cursor-pointer items-center gap-2 text-xs">
               <Checkbox
                  {...field}
                  checked={value}
                  onCheckedChange={(marcado) => onChange(marcado)}
               />
               {texto}
            </label>
         )}
      />
   );

   return (
      <JanelaCadastro
         titulo={
            funcao ? `Editar função ${funcao.cod.toUpperCase()}` : "Nova função"
         }
         form={form}
         novo={!funcao}
         rotulos={{
            cod: "Código",
            nome: "Nome",
            nome_curto: "Nome curto",
            cor: "Cor",
            ordem: "Ordem",
         }}
         salvar={({ cod, ...data }) =>
            funcao
               ? edicao.mutateAsync({ cod: funcao.cod, data })
               : criacao.mutateAsync({ cod, ...data })
         }
         salvo={`Função ${funcao ? "atualizada" : "cadastrada"}`}
         exclusao={
            funcao
               ? {
                    titulo: `Excluir a função ${funcao.nome}?`,
                    descricao:
                       "Função em uso por tripulante ou unidade não é excluída; nesse caso, desative-a.",
                    excluir: () => exclusao.mutateAsync(funcao.cod),
                    excluido: "Função excluída",
                 }
               : undefined
         }
         onClose={onClose}
      >
         <div className="grid grid-cols-2 gap-3.5">
            <Field
               id="funcao-cod"
               label="Código"
               required
               error={errors.cod}
               hint={
                  funcao
                     ? "Não muda depois de criado."
                     : "2 ou 3 letras. Não muda depois."
               }
            >
               <Input
                  className="uppercase read-only:bg-gray-50"
                  maxLength={3}
                  placeholder="PIL"
                  autoComplete="off"
                  readOnly={!!funcao}
                  {...form.register("cod")}
               />
            </Field>
            <Field
               id="funcao-ordem"
               label="Ordem"
               required
               error={errors.ordem}
            >
               <Input
                  type="number"
                  min={0}
                  max={99}
                  {...form.register("ordem", { valueAsNumber: true })}
               />
            </Field>
            <Field
               id="funcao-nome"
               label="Nome"
               required
               error={errors.nome}
               className="col-span-2"
            >
               <Input
                  placeholder="Piloto"
                  autoComplete="off"
                  {...form.register("nome")}
               />
            </Field>
            <Field
               id="funcao-curto"
               label="Nome curto"
               required
               error={errors.nome_curto}
            >
               <Input
                  placeholder="Obs-SAR"
                  autoComplete="off"
                  {...form.register("nome_curto")}
               />
            </Field>
            <Field id="funcao-cor" label="Cor" error={errors.cor}>
               <SeletorCor
                  opcoes={FUNC_CORES}
                  amostra={getFuncColors(form.watch("cor")).bar}
                  {...form.register("cor")}
               />
            </Field>
         </div>
         {marcar("esporadica", "Esporádica (sem controle de posição a bordo)")}
         {marcar("active", "Ativa (as unidades podem escolher)")}
      </JanelaCadastro>
   );
}
