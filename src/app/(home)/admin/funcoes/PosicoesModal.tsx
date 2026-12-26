import { useRef } from "react";
import { flushSync } from "react-dom";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FaPlus, FaTrashCan } from "react-icons/fa6";
import { z } from "zod";
import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { useSetFuncaoPosicoes } from "@/hooks/queries";
import { cn } from "@/lib/utils";
import type { Funcao, FuncaoPosicaoInput } from "services/routes/funcs";

const TIPOS: Record<FuncaoPosicaoInput["tipo"], string> = {
   titular: "Titular",
   instrutor: "Instrutor",
   aluno: "Aluno",
};

const schema = z.object({
   posicoes: z
      .array(
         z.object({
            cod: z.string().trim().toUpperCase().min(1, "Informe o código"),
            nome: z
               .string()
               .trim()
               .min(1, "Informe o nome")
               .max(40, "Nome: use até 40 caracteres"),
            tipo: z.enum(["titular", "instrutor", "aluno"]),
            descricao: z
               .string()
               .trim()
               .max(80, "Descrição: use até 80 caracteres"),
         })
      )
      .superRefine((posicoes, ctx) =>
         posicoes.forEach(({ cod }, i) => {
            if (cod && posicoes.findIndex((p) => p.cod === cod) < i)
               ctx.addIssue({
                  code: "custom",
                  path: [i, "cod"],
                  message: `O código ${cod} está repetido`,
               });
         })
      ),
});

const LINHA =
   "grid grid-cols-[--spacing(14)_1fr_--spacing(28)_--spacing(8)] items-center gap-2 sm:grid-cols-[--spacing(14)_1fr_--spacing(28)_1.2fr_--spacing(8)]";

/** Posições a bordo de uma função ("1P", "IN", "AC"). Salvar substitui o conjunto,
 *  e a ordem das linhas é a dos seletores de etapa. */
export function PosicoesModal({
   funcao,
   onClose,
}: {
   funcao: Funcao;
   onClose: () => void;
}) {
   const gravacao = useSetFuncaoPosicoes();
   const form = useForm({
      resolver: zodResolver(schema),
      defaultValues: {
         posicoes: funcao.posicoes.map(({ cod, nome, tipo, descricao }) => ({
            cod,
            nome,
            tipo,
            descricao: descricao ?? "",
         })),
      },
   });
   const { fields, append, remove } = useFieldArray({
      control: form.control,
      name: "posicoes",
   });
   const erros = form.formState.errors.posicoes;
   const adicionarRef = useRef<HTMLButtonElement>(null);
   const lixeirasRef = useRef<(HTMLButtonElement | null)[]>([]);

   function remover(i: number) {
      flushSync(() => remove(i));
      // O botão some com a linha: o foco vai para a vizinha.
      (
         lixeirasRef.current[Math.min(i, fields.length - 2)] ??
         adicionarRef.current
      )?.focus();
   }

   return (
      <JanelaCadastro
         titulo={`Posições a bordo: ${funcao.nome}`}
         form={form}
         novo={false}
         size="2xl"
         rotulos={{
            posicoes: "Posições",
            cod: "Código",
            nome: "Nome",
            tipo: "Tipo",
            descricao: "Descrição",
         }}
         salvar={({ posicoes }) =>
            gravacao.mutateAsync({
               cod: funcao.cod,
               posicoes: posicoes.map((p, i) => ({
                  ...p,
                  descricao: p.descricao || null,
                  ordem: i + 1,
               })),
            })
         }
         salvo="Posições a bordo atualizadas"
         onClose={onClose}
      >
         {fields.length === 0 ? (
            <p className="py-4 text-center text-xs text-slate-500">
               Nenhuma posição cadastrada.
            </p>
         ) : (
            <div
               aria-hidden
               className={cn(LINHA, "text-xs font-medium max-sm:hidden")}
            >
               <span>Código</span>
               <span>Nome</span>
               <span>Tipo</span>
               <span>Descrição</span>
            </div>
         )}
         {fields.map((field, i) => {
            const erro = erros?.[i];
            const comErro = (
               ["cod", "nome", "tipo", "descricao"] as const
            ).find((nome) => erro?.[nome]);
            const campo = (
               nome: "cod" | "nome" | "tipo" | "descricao",
               rotulo: string
            ) => ({
               "aria-label": `${rotulo} da posição ${i + 1}`,
               "aria-invalid": erro?.[nome] ? true : undefined,
               "aria-describedby":
                  comErro === nome ? `posicao-${i}` : undefined,
               ...form.register(`posicoes.${i}.${nome}`, {
                  // O código repetido é acusado numa linha e pode ser corrigido
                  // na outra.
                  onChange: () => {
                     const acusados = fields.flatMap((_, k) =>
                        k !== i && erros?.[k]?.cod
                           ? [`posicoes.${k}.cod` as const]
                           : []
                     );
                     if (nome === "cod" && acusados.length > 0)
                        void form.trigger(acusados);
                  },
               }),
            });
            return (
               <div key={field.id} className="space-y-1">
                  <div className={LINHA}>
                     <Input
                        className="uppercase placeholder:normal-case"
                        maxLength={2}
                        placeholder="Cód."
                        autoComplete="off"
                        {...campo("cod", "Código")}
                     />
                     <Input
                        placeholder="Nome"
                        autoComplete="off"
                        {...campo("nome", "Nome")}
                     />
                     <NativeSelect {...campo("tipo", "Tipo")}>
                        {Object.entries(TIPOS).map(([tipo, rotulo]) => (
                           <option key={tipo} value={tipo}>
                              {rotulo}
                           </option>
                        ))}
                     </NativeSelect>
                     <div className="max-sm:order-1 max-sm:col-span-3">
                        <Input
                           placeholder="Descrição"
                           autoComplete="off"
                           {...campo("descricao", "Descrição")}
                        />
                     </div>
                     <Button
                        variant="ghost"
                        size="icon"
                        className="size-8"
                        aria-label={`Remover a posição ${i + 1}`}
                        title="Remover posição"
                        ref={(botao) => {
                           lixeirasRef.current[i] = botao;
                        }}
                        onClick={() => remover(i)}
                     >
                        <FaTrashCan />
                     </Button>
                  </div>
                  {comErro && (
                     <p
                        id={`posicao-${i}`}
                        role="alert"
                        className="text-xs text-red-600"
                     >
                        {erro?.[comErro]?.message}
                     </p>
                  )}
               </div>
            );
         })}
         <Button
            ref={adicionarRef}
            variant="outline"
            size="xs"
            onClick={() =>
               append({ cod: "", nome: "", tipo: "titular", descricao: "" })
            }
         >
            <FaPlus />
            Adicionar posição
         </Button>
      </JanelaCadastro>
   );
}
