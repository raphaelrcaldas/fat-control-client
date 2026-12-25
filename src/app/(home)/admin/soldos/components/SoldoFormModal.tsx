"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
   Button,
   Label,
   Modal,
   ModalBody,
   ModalHeader,
   Spinner,
   TextInput,
   Select,
} from "flowbite-react";
import { HiCurrencyDollar } from "react-icons/hi";
import { postoGradRecords } from "services/routes/postos";
import { SoldoPublic } from "services/routes/admin/soldos";
import {
   soldoFormSchema,
   SoldoFormData,
   makeDefaultSoldoValues,
} from "../schemas/soldoSchema";
import { applySoldoFieldErrors, formatSoldoSaveError } from "../soldoErrors";
import { useToast } from "../../../../context/toast";

interface SoldoFormModalProps {
   show: boolean;
   editingSoldo: SoldoPublic | null;
   submitting: boolean;
   onClose: () => void;
   onSubmit: (data: SoldoFormData) => Promise<void>;
}

export default function SoldoFormModal({
   show,
   editingSoldo,
   submitting,
   onClose,
   onSubmit,
}: SoldoFormModalProps) {
   const { push } = useToast();
   const {
      register,
      handleSubmit,
      reset,
      setError,
      formState: { errors, isDirty },
   } = useForm<SoldoFormData>({
      resolver: zodResolver(soldoFormSchema),
      defaultValues: makeDefaultSoldoValues(),
   });

   useEffect(() => {
      if (editingSoldo) {
         reset({
            pg: editingSoldo.pg,
            data_inicio: editingSoldo.data_inicio,
            data_fim: editingSoldo.data_fim,
            valor: editingSoldo.valor,
         });
      } else {
         reset(makeDefaultSoldoValues());
      }
   }, [editingSoldo, reset]);

   const handleFormSubmit = async (data: SoldoFormData) => {
      try {
         await onSubmit(data);
         reset(makeDefaultSoldoValues());
      } catch (err: unknown) {
         // 422 do Pydantic volta como dict campo → mensagem: devolve cada erro
         // ao seu input e resume no toast.
         applySoldoFieldErrors(err, setError);
         push({
            title: "Erro",
            type: "error",
            // A falta de valor vigente lista uma missão por linha.
            duration: 12000,
            message: formatSoldoSaveError(err, "Erro ao salvar soldo"),
         });
      }
   };

   const handleClose = () => {
      reset(makeDefaultSoldoValues());
      onClose();
   };

   return (
      <Modal
         show={show}
         onClose={submitting ? undefined : handleClose}
         size="md"
         dismissible={!submitting}
      >
         <ModalHeader>
            <div className="flex items-center gap-2 text-base sm:text-lg">
               <HiCurrencyDollar className="h-6 w-6 text-slate-600" />
               {editingSoldo ? "Editar Soldo" : "Novo Soldo"}
            </div>
         </ModalHeader>
         <ModalBody>
            <form
               onSubmit={handleSubmit(handleFormSubmit)}
               className="space-y-3.5"
            >
               {/* Posto/Graduação */}
               <div>
                  <Label className="text-xs" htmlFor="pg">
                     Posto/Graduação *
                  </Label>
                  <Select
                     sizing="sm"
                     theme={CAMPO_COMPACTO}
                     id="pg"
                     {...register("pg")}
                     color={errors.pg ? "failure" : undefined}
                  >
                     <option value="">Selecione...</option>
                     {postoGradRecords.map((posto) => (
                        <option key={posto.short} value={posto.short}>
                           {posto.short.toUpperCase()} - {posto.mid}
                        </option>
                     ))}
                  </Select>
                  {errors.pg && (
                     <p className="mt-1 text-xs text-red-600">
                        {errors.pg.message}
                     </p>
                  )}
               </div>

               {/* Valor */}
               <div>
                  <Label className="text-xs" htmlFor="valor">
                     Valor (R$) *
                  </Label>
                  <TextInput
                     sizing="sm"
                     theme={CAMPO_COMPACTO}
                     id="valor"
                     type="number"
                     step="0.01"
                     placeholder="0,00"
                     {...register("valor", { valueAsNumber: true })}
                     color={errors.valor ? "failure" : undefined}
                  />
                  {errors.valor && (
                     <p className="mt-1 text-xs text-red-600">
                        {errors.valor.message}
                     </p>
                  )}
               </div>

               {/* Datas */}
               <div className="grid grid-cols-2 gap-3.5">
                  <div>
                     <Label className="text-xs" htmlFor="data_inicio">
                        Data de Início *
                     </Label>
                     <TextInput
                        sizing="sm"
                        theme={CAMPO_COMPACTO}
                        id="data_inicio"
                        type="date"
                        {...register("data_inicio")}
                        color={errors.data_inicio ? "failure" : undefined}
                     />
                     {errors.data_inicio && (
                        <p className="mt-1 text-xs text-red-600">
                           {errors.data_inicio.message}
                        </p>
                     )}
                  </div>
                  <div>
                     <Label className="text-xs" htmlFor="data_fim">
                        Data de Fim (opcional)
                     </Label>
                     <TextInput
                        sizing="sm"
                        theme={CAMPO_COMPACTO}
                        id="data_fim"
                        type="date"
                        {...register("data_fim")}
                     />
                  </div>
               </div>

               {/* Botões */}
               <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
                  <Button
                     className="text-xs"
                     size="sm"
                     color="gray"
                     onClick={handleClose}
                     disabled={submitting}
                  >
                     Cancelar
                  </Button>
                  <Button
                     className="text-xs"
                     size="sm"
                     color="dark"
                     type="submit"
                     disabled={
                        submitting || (Boolean(editingSoldo) && !isDirty)
                     }
                     aria-busy={submitting}
                  >
                     {submitting ? (
                        <>
                           <Spinner size="sm" color="white" className="mr-2" />
                           Salvando…
                        </>
                     ) : editingSoldo ? (
                        "Salvar Alterações"
                     ) : (
                        "Cadastrar"
                     )}
                  </Button>
               </div>
            </form>
         </ModalBody>
      </Modal>
   );
}
