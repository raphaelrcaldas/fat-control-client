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
import { useDeleteCrm, useUpsertCrm } from "@/hooks/queries";
import type { TripCrmOut } from "services/routes/seg-voo/crm";
import { addYearsIso } from "utils/dateHandler";
import { crmFormSchema, type CrmForm } from "../schemas/crmSchema";

const VALIDADE_ANOS = 2;

/** CRM de um tripulante. Sem permissão de gravar, só leitura. */
export function CrmModal({
   item,
   onClose,
}: {
   item: TripCrmOut;
   onClose: () => void;
}) {
   const { push } = useToast();
   const { hasPerm } = usePermBased();
   const { crm } = item;
   const readOnly = !hasPerm("seg_voo.crm", crm ? "update" : "create");

   const gravacao = useUpsertCrm();
   const exclusao = useDeleteCrm();
   const ocupado = gravacao.isPending || exclusao.isPending;
   const [excluindo, setExcluindo] = useState(false);
   const enviando = useRef(false);

   const {
      register,
      handleSubmit,
      setValue,
      watch,
      formState: { errors, isDirty, isSubmitted },
   } = useForm<CrmForm>({
      resolver: zodResolver(crmFormSchema),
      defaultValues: {
         data_realizacao: crm?.data_realizacao ?? "",
         data_validade: crm?.data_validade ?? "",
      },
   });
   const campo = {
      type: "date",
      // Sem ele, o campo aceita ano com seis dígitos.
      max: "9999-12-31",
      readOnly,
      className: "read-only:bg-gray-50",
   } as const;

   const erro = (err: unknown, padrao: string) =>
      push({
         message: err instanceof Error ? err.message : padrao,
         type: "error",
      });

   async function salvar(valores: CrmForm) {
      // Enter envia o formulário mesmo sem o botão Salvar em tela, e o segundo de
      // dois cliques chega antes de o botão desabilitar.
      if (readOnly || enviando.current) return;
      enviando.current = true;
      try {
         await gravacao.mutateAsync({
            trip_id: item.trip_id,
            data: {
               data_realizacao: valores.data_realizacao || null,
               data_validade: valores.data_validade || null,
            },
         });
         push({
            message: crm
               ? "CRM atualizado com sucesso"
               : "CRM cadastrado com sucesso",
            type: "success",
         });
         onClose();
      } catch (err: unknown) {
         erro(err, "Erro ao salvar CRM");
      } finally {
         enviando.current = false;
      }
   }

   async function excluir() {
      try {
         await exclusao.mutateAsync(item.trip_id);
         push({ message: "CRM excluído com sucesso", type: "success" });
         onClose();
      } catch (err: unknown) {
         erro(err, "Erro ao excluir CRM");
      } finally {
         setExcluindo(false);
      }
   }

   return (
      <Dialog
         open
         onOpenChange={onClose}
         dismissible={!ocupado}
         closeOnOutsideClick={!isDirty}
      >
         <DialogContent size="md">
            <MilitarDialogHeader militar={item} />
            <DialogBody className="px-5 py-4">
               {!crm && readOnly ? (
                  <p className="text-xs text-slate-600">
                     Nenhum CRM cadastrado. Você não tem permissão para
                     cadastrar.
                  </p>
               ) : (
                  <form
                     id="crm-form"
                     onSubmit={handleSubmit(salvar)}
                     noValidate
                     className="grid grid-cols-2 gap-3"
                  >
                     <Field
                        id="data_realizacao"
                        label="Realização"
                        error={errors.data_realizacao}
                        hint={
                           readOnly
                              ? undefined
                              : `A validade soma ${VALIDADE_ANOS} anos`
                        }
                     >
                        <Input
                           {...register("data_realizacao", {
                              onChange: (e) => {
                                 const validade = addYearsIso(
                                    e.target.value,
                                    VALIDADE_ANOS
                                 );
                                 if (validade)
                                    setValue("data_validade", validade, {
                                       shouldDirty: true,
                                       shouldValidate: isSubmitted,
                                    });
                              },
                           })}
                           {...campo}
                        />
                     </Field>
                     <Field
                        id="data_validade"
                        label="Validade"
                        hint={
                           <SituacaoValidade data={watch("data_validade")} />
                        }
                     >
                        <Input
                           {...register("data_validade", {
                              // O erro das datas trocadas fica na realização.
                              deps: ["data_realizacao"],
                           })}
                           {...campo}
                        />
                     </Field>
                  </form>
               )}
            </DialogBody>
            <CadastroFooter
               form="crm-form"
               readOnly={readOnly}
               ocupado={ocupado}
               salvando={gravacao.isPending}
               impedimento={isDirty ? undefined : SEM_ALTERACAO}
               onExcluir={
                  crm && hasPerm("seg_voo.crm", "delete")
                     ? () => setExcluindo(true)
                     : undefined
               }
               onClose={onClose}
            />

            <ConfirmModal
               show={excluindo}
               title="Excluir CRM"
               description={`Excluir o CRM de ${`${item.p_g} ${item.nome_guerra}`.toUpperCase()}? Esta ação não pode ser desfeita.`}
               isLoading={exclusao.isPending}
               onClose={() => setExcluindo(false)}
               onConfirm={excluir}
               confirmButtonText="Excluir"
               icon={HiTrash}
            />
         </DialogContent>
      </Dialog>
   );
}
