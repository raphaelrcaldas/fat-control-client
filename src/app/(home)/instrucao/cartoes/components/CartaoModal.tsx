import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { HiTrash } from "react-icons/hi";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { useToast } from "@/app/context/toast";
import {
   CadastroFooter,
   MilitarDialogHeader,
   SEM_ALTERACAO,
} from "@/components/lista/CadastroDialog";
import { SituacaoValidade } from "@/components/lista/Validade";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Dialog, DialogBody, DialogContent } from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { useDeleteCartao, useUpsertCartao } from "@/hooks/queries";
import type {
   CartoesUpsert,
   TripCartoesOut,
} from "services/routes/instrucao/cartoes";
import { formatSaveError, type ApiErrorLabels } from "utils/apiErrors";
import {
   DOCS,
   IDIOMAS,
   NIVEIS,
   PROVAS,
   prazo,
   situacaoDe,
   type Idioma,
   type Prova,
} from "../documentos";
import {
   cartaoFormSchema,
   dataIncompleta,
   type CartaoForm,
} from "../schemas/cartaoSchema";

const ROTULOS: ApiErrorLabels = {
   fields: Object.fromEntries([
      ...PROVAS.map(({ data, label }) => [data, label]),
      ...IDIOMAS.flatMap(({ nivel, data, nome }) => [
         [nivel, `Nível de ${nome}`],
         [data, `Validade de ${nome}`],
      ]),
   ]),
};

/** Cartão de instrução de um piloto. Sem permissão de gravar, só leitura. */
export function CartaoModal({
   item,
   onClose,
}: {
   item: TripCartoesOut;
   onClose: () => void;
}) {
   const { push } = useToast();
   const { hasPerm } = usePermBased();
   const { cartao } = item;
   const readOnly = !hasPerm("instrucao.cartoes", cartao ? "update" : "create");
   const podeExcluir = !!cartao && hasPerm("instrucao.cartoes", "delete");

   const gravacao = useUpsertCartao();
   const exclusao = useDeleteCartao();
   const ocupado = gravacao.isPending || exclusao.isPending;
   const [excluindo, setExcluindo] = useState(false);
   const [descartando, setDescartando] = useState(false);
   const enviando = useRef(false);

   const {
      register,
      handleSubmit,
      watch,
      formState: { errors, isDirty },
   } = useForm<CartaoForm>({
      resolver: zodResolver(cartaoFormSchema),
      defaultValues: Object.fromEntries(
         DOCS.flatMap((doc) =>
            "nivel" in doc ? [doc.nivel, doc.data] : [doc.data]
         ).map((campo) => [campo, cartao?.[campo] ?? ""])
      ) as CartaoForm,
   });

   async function salvar(form: CartaoForm) {
      // Enter envia o formulário mesmo sem o botão Salvar em tela, e o segundo de
      // dois cliques chega antes de o botão desabilitar.
      if (readOnly || !isDirty || enviando.current) return;
      const data = Object.fromEntries(
         Object.entries(form).map(([campo, valor]) => [campo, valor || null])
      ) as CartoesUpsert;
      if (Object.values(data).every((valor) => valor === null)) {
         push({
            message: podeExcluir
               ? "Todos os campos estão vazios. Para apagar o cartão, use Excluir."
               : "Preencha ao menos um campo para salvar.",
            type: "error",
         });
         return;
      }
      enviando.current = true;
      try {
         await gravacao.mutateAsync({ trip_id: item.trip_id, data });
         push({
            message: cartao
               ? "Cartão atualizado com sucesso"
               : "Cartão cadastrado com sucesso",
            type: "success",
         });
         onClose();
      } catch (err: unknown) {
         push({
            message: formatSaveError(err, "Erro ao salvar cartão", ROTULOS),
            type: "error",
         });
      } finally {
         enviando.current = false;
      }
   }

   async function excluir() {
      try {
         await exclusao.mutateAsync(item.trip_id);
         push({ message: "Cartão excluído com sucesso", type: "success" });
         onClose();
      } catch (err: unknown) {
         push({
            message:
               err instanceof Error ? err.message : "Erro ao excluir cartão",
            type: "error",
         });
      } finally {
         setExcluindo(false);
      }
   }

   const fechar = () => (isDirty ? setDescartando(true) : onClose());

   const validade = (doc: Prova | Idioma, label: string) => {
      const { data } = doc;
      const valor = watch(data);
      const incompleta = dataIncompleta(valor);
      return (
         <Field
            key={data}
            id={data}
            label={label}
            error={errors[data]}
            hint={
               <SituacaoValidade
                  situacao={incompleta ? "empty" : situacaoDe(valor)}
                  texto={incompleta ? "Data incompleta" : prazo(valor)}
               />
            }
         >
            <Input
               type="date"
               readOnly={readOnly}
               className="read-only:bg-gray-50"
               // O erro de validade sem nível fica no nível.
               {...register(data, { deps: "nivel" in doc ? [doc.nivel] : [] })}
            />
         </Field>
      );
   };

   return (
      <Dialog
         open
         onOpenChange={fechar}
         dismissible={!ocupado}
         closeOnOutsideClick={!isDirty}
      >
         <DialogContent size="2xl">
            <MilitarDialogHeader militar={item} />
            <DialogBody className="px-5 py-4">
               {!cartao && readOnly ? (
                  <p className="text-xs text-slate-600">
                     Nenhum cartão cadastrado. Você não tem permissão para
                     cadastrar.
                  </p>
               ) : (
                  <form
                     id="cartao-form"
                     onSubmit={handleSubmit(salvar)}
                     noValidate
                     className="space-y-4"
                  >
                     <fieldset>
                        <legend className="mb-2 text-sm font-semibold">
                           Provas
                        </legend>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                           {PROVAS.map((prova) => validade(prova, prova.label))}
                        </div>
                     </fieldset>
                     <div className="grid gap-x-6 gap-y-4 border-t border-slate-200 pt-4 sm:grid-cols-2">
                        {IDIOMAS.map((idioma) => (
                           <fieldset key={idioma.key} className="min-w-0">
                              <legend className="mb-2 text-sm font-semibold">
                                 {idioma.nome}
                              </legend>
                              <div className="grid grid-cols-[5.5rem_1fr] gap-3">
                                 <Field
                                    id={idioma.nivel}
                                    label="Nível"
                                    error={errors[idioma.nivel]}
                                 >
                                    <NativeSelect
                                       disabled={readOnly}
                                       {...register(idioma.nivel)}
                                    >
                                       <option value="">—</option>
                                       {NIVEIS.map((n) => (
                                          <option key={n}>{n}</option>
                                       ))}
                                    </NativeSelect>
                                 </Field>
                                 {validade(idioma, "Validade")}
                              </div>
                           </fieldset>
                        ))}
                     </div>
                  </form>
               )}
            </DialogBody>
            <CadastroFooter
               form="cartao-form"
               readOnly={readOnly}
               ocupado={ocupado}
               salvando={gravacao.isPending}
               impedimento={isDirty ? undefined : SEM_ALTERACAO}
               onExcluir={podeExcluir ? () => setExcluindo(true) : undefined}
               onClose={fechar}
            />

            <ConfirmModal
               show={excluindo}
               title="Excluir cartão"
               description={`Excluir o cartão de ${`${item.p_g} ${item.nome_guerra}`.toUpperCase()}? Esta ação não pode ser desfeita.`}
               isLoading={exclusao.isPending}
               onClose={() => setExcluindo(false)}
               onConfirm={excluir}
               confirmButtonText="Excluir"
               icon={HiTrash}
            />
            <ConfirmModal
               show={descartando}
               title="Descartar alterações?"
               description="O que você mudou neste cartão será perdido."
               onClose={() => setDescartando(false)}
               onConfirm={onClose}
               confirmButtonText="Descartar"
               cancelButtonText="Continuar editando"
            />
         </DialogContent>
      </Dialog>
   );
}
