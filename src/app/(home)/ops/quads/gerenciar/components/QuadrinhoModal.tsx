import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { FaLayerGroup } from "react-icons/fa6";
import { JanelaCadastro } from "@/components/lista/CadastroDialog";
import { Alert } from "@/components/ui/alert";
import { Checkbox } from "@/components/ui/checkbox";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/Skeleton";
import { StaleNotice } from "@/components/ui/StaleNotice";
import {
   useCreateQuadsType,
   useFuncoes,
   useUpdateQuadsType,
} from "@/hooks/queries";
import type { QuadType, QuadTypeGroup } from "services/routes/quads";
import {
   quadrinhoFormSchema,
   type QuadrinhoFormData,
} from "../../schemas/quadSchema";

export function QuadrinhoModal({
   grupo,
   quadrinho,
   onClose,
}: {
   grupo: QuadTypeGroup;
   quadrinho?: QuadType;
   onClose: () => void;
}) {
   const criacao = useCreateQuadsType();
   const edicao = useUpdateQuadsType();
   const form = useForm<QuadrinhoFormData>({
      resolver: zodResolver(quadrinhoFormSchema),
      defaultValues: {
         short: quadrinho?.short ?? "",
         long: quadrinho?.long ?? "",
         // Em ordem fixa: marcar e desmarcar volta ao valor inicial.
         funcs: [...(quadrinho?.funcs_list ?? [])].sort(),
      },
   });
   const { errors } = form.formState;

   return (
      <JanelaCadastro
         titulo={quadrinho ? "Editar quadrinho" : "Novo quadrinho"}
         form={form}
         novo={!quadrinho}
         rotulos={{ short: "Sigla", long: "Nome", funcs: "Funções" }}
         salvar={(dados, soAlterados) =>
            quadrinho
               ? edicao.mutateAsync({
                    id: quadrinho.id,
                    data: soAlterados(dados),
                 })
               : criacao.mutateAsync({ groupId: grupo.id, data: dados })
         }
         salvo={`Quadrinho ${quadrinho ? "atualizado" : "criado"}`}
         onClose={onClose}
      >
         <p className="border-primary-200 bg-primary-50 flex items-center gap-2.5 rounded border px-3 py-2 text-xs text-slate-700">
            <FaLayerGroup
               aria-hidden
               className="text-primary size-4 shrink-0"
            />
            Grupo
            <strong className="min-w-0 truncate text-sm font-semibold text-slate-900 capitalize">
               {grupo.long}
            </strong>
         </p>

         <div className="grid grid-cols-[7rem_minmax(0,1fr)] gap-3">
            <Field
               id="quadrinho-short"
               label="Sigla"
               required
               error={errors.short}
               hint="Curta, só para identificar."
            >
               <Input
                  autoComplete="off"
                  maxLength={50}
                  className="uppercase"
                  {...form.register("short")}
               />
            </Field>
            <Field
               id="quadrinho-long"
               label="Nome"
               required
               error={errors.long}
               hint="É o que aparece no seletor de quadrinhos."
            >
               <Input
                  autoComplete="off"
                  maxLength={150}
                  className="uppercase"
                  {...form.register("long")}
               />
            </Field>
         </div>

         <Controller
            control={form.control}
            name="funcs"
            render={({ field: { value, onChange } }) => (
               <FuncoesQueConcorrem valor={value} onChange={onChange} />
            )}
         />
      </JanelaCadastro>
   );
}

function FuncoesQueConcorrem({
   valor,
   onChange,
}: {
   valor: string[];
   onChange: (funcs: string[]) => void;
}) {
   const { funcoes, isLoading, isError, refetch } = useFuncoes();
   // A API recusa função que a unidade não opera: ela sai na próxima mudança.
   const operadas = valor.filter((cod) => funcoes.some((f) => f.cod === cod));
   const fora = valor.filter((cod) => !operadas.includes(cod));

   return (
      <fieldset className="min-w-0 space-y-2 text-xs">
         <legend className="text-foreground mb-2 font-semibold">
            Funções que concorrem
         </legend>
         {isLoading ? (
            <div role="status" className="grid grid-cols-2 gap-2">
               <span className="sr-only">Carregando funções…</span>
               {Array.from({ length: 6 }, (_, i) => (
                  <Skeleton key={i} className="h-[34px]" />
               ))}
            </div>
         ) : isError ? (
            <StaleNotice
               role="alert"
               message="Não foi possível carregar as funções da unidade"
               onRetry={() => refetch()}
            />
         ) : funcoes.length === 0 ? (
            <p className="text-slate-600">
               A unidade não opera nenhuma função. Escolha-as em Configurações.
            </p>
         ) : (
            <>
               {fora.length > 0 && (
                  <Alert tone="warning">
                     A unidade não opera mais{" "}
                     <strong className="uppercase">{fora.join(", ")}</strong>.
                     Ao mudar as funções, deixa de concorrer.
                  </Alert>
               )}
               <div className="grid grid-cols-2 gap-2">
                  {funcoes.map(({ cod, nome }) => (
                     <label
                        key={cod}
                        className="flex min-w-0 cursor-pointer items-center gap-2.5 rounded border border-slate-200 px-2.5 py-1.5 text-gray-900 hover:bg-slate-50"
                     >
                        <Checkbox
                           checked={operadas.includes(cod)}
                           onCheckedChange={(marcar) =>
                              onChange(
                                 (marcar
                                    ? [...operadas, cod]
                                    : operadas.filter((c) => c !== cod)
                                 ).sort()
                              )
                           }
                        />
                        <span className="truncate" title={nome}>
                           {nome}
                        </span>
                     </label>
                  ))}
               </div>
            </>
         )}
      </fieldset>
   );
}
