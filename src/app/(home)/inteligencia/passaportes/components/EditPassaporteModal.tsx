import { useState } from "react";
import { useForm, type UseFormReturn } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { HiTrash } from "react-icons/hi";
import {
   HiOutlineClipboardDocument,
   HiOutlineClipboardDocumentCheck,
} from "react-icons/hi2";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { useToast } from "@/app/context/toast";
import { SegmentedControl } from "@/components/SegmentedControl";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogDescription,
   DialogFooter,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { Field } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { formatPgDisplay } from "@/constants/militar/postos";
import { useDeletePassaporte, useUpsertPassaporte } from "@/hooks/queries";
import { cn } from "@/lib/utils";
import { getDateStatus, getStatusConfig } from "@/utils/dateStatus";
import type { TripPassaporteOut } from "services/routes/inteligencia/passaportes";
import { formatDateFull } from "utils/dateHandler";
import {
   passaporteFormSchema,
   type PassaporteForm,
} from "../schemas/passaporteSchema";
import { DOC_LABEL, type Documento } from "../types";
import { STATUS_PASSAPORTE } from "../utils/statusPassaporte";
import { DocumentoImagem } from "./DocumentoImagem";
import { DOC_ICONE } from "./PassaportesResumo";

const SITUACOES = STATUS_PASSAPORTE.map(({ value, short }) => ({
   value,
   label: short,
}));

/** Imagem, número e datas de um documento, com a situação da validade
 *  acompanhando o que está digitado. */
function DocumentoSecao({
   doc,
   item,
   form: {
      register,
      watch,
      formState: { errors },
   },
   readOnly,
}: {
   doc: Documento;
   item: TripPassaporteOut;
   form: UseFormReturn<PassaporteForm>;
   readOnly: boolean;
}) {
   const expedicao = `data_expedicao_${doc}` as const;
   const validade = `validade_${doc}` as const;
   const situacao = getStatusConfig(getDateStatus(watch(validade)));
   const Icon = DOC_ICONE[doc];
   const campo = { readOnly, className: "read-only:bg-gray-50" };

   return (
      <section
         aria-label={DOC_LABEL[doc]}
         className="min-w-0 space-y-3 rounded border border-slate-200 p-3.5"
      >
         <div className="flex items-center gap-2">
            <Icon aria-hidden className="size-4 text-slate-500" />
            <h3 className="flex-1 text-sm font-medium text-slate-900">
               {DOC_LABEL[doc]}
            </h3>
            <span className={cn("text-xs font-medium", situacao.color)}>
               {situacao.label}
            </span>
         </div>
         <DocumentoImagem
            tripId={item.trip_id}
            tipo={doc}
            url={item.passaporte?.[`${doc}_url`] ?? null}
         />
         <Field id={doc} label="Número">
            <Input {...register(doc)} {...campo} autoComplete="off" />
         </Field>
         <div className="grid grid-cols-2 gap-3">
            <Field id={expedicao} label="Expedição" error={errors[expedicao]}>
               <Input type="date" {...register(expedicao)} {...campo} />
            </Field>
            <Field id={validade} label="Validade">
               <Input
                  type="date"
                  {...register(validade, { deps: [expedicao] })}
                  {...campo}
               />
            </Field>
         </div>
      </section>
   );
}

/** Passaporte e visto de um militar. Parte do `item` da montagem: quem abre
 *  monta de novo a cada militar. Sem permissão de gravar, só leitura. */
export function EditPassaporteModal({
   onClose,
   item,
}: {
   onClose: () => void;
   item: TripPassaporteOut;
}) {
   const { push } = useToast();
   const { hasPerm } = usePermBased();
   const doc = item.passaporte;
   const readOnly = !hasPerm(
      "inteligencia.passaportes",
      doc ? "update" : "create"
   );

   const upsert = useUpsertPassaporte();
   const exclusao = useDeletePassaporte();
   const ocupado = upsert.isPending || exclusao.isPending;
   const [excluindo, setExcluindo] = useState(false);
   const [copiado, setCopiado] = useState(false);

   const form = useForm<PassaporteForm>({
      resolver: zodResolver(passaporteFormSchema),
      defaultValues: {
         passaporte: doc?.passaporte ?? "",
         data_expedicao_passaporte: doc?.data_expedicao_passaporte ?? "",
         validade_passaporte: doc?.validade_passaporte ?? "",
         visa: doc?.visa ?? "",
         data_expedicao_visa: doc?.data_expedicao_visa ?? "",
         validade_visa: doc?.validade_visa ?? "",
         status_passaporte: doc?.status_passaporte ?? "disponivel",
      },
   });
   const { isDirty } = form.formState;

   const erro = (err: unknown, padrao: string) =>
      push({
         message: err instanceof Error ? err.message : padrao,
         type: "error",
      });

   /** Texto que a seção cola nos ofícios. */
   async function copiar() {
      const { passaporte, validade_passaporte } = form.getValues();
      const pg = formatPgDisplay(item.p_g) || "—";
      const texto = `${pg} ${item.nome_completo || item.nome_guerra} (PASSAP ${
         passaporte || "—"
      } VAL ${formatDateFull(validade_passaporte) || "—"} NASC ${
         formatDateFull(item.nasc) || "—"
      })`;
      try {
         await navigator.clipboard.writeText(texto.toUpperCase());
         setCopiado(true);
         setTimeout(() => setCopiado(false), 2000);
      } catch {
         push({ message: "Não foi possível copiar os dados", type: "error" });
      }
   }

   async function salvar({ status_passaporte, ...campos }: PassaporteForm) {
      try {
         await upsert.mutateAsync({
            trip_id: item.trip_id,
            data: {
               ...Object.fromEntries(
                  Object.entries(campos).map(([k, v]) => [k, v || null])
               ),
               status_passaporte,
            },
         });
         push({
            message: doc
               ? "Passaporte atualizado com sucesso"
               : "Passaporte cadastrado com sucesso",
            type: "success",
         });
         onClose();
      } catch (err: unknown) {
         erro(err, "Erro ao salvar passaporte");
      }
   }

   async function excluir() {
      try {
         await exclusao.mutateAsync(item.trip_id);
         push({ message: "Passaporte removido com sucesso", type: "success" });
         onClose();
      } catch (err: unknown) {
         erro(err, "Erro ao remover passaporte");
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
         <DialogContent size="3xl">
            <DialogHeader
               className="px-5 py-3.5"
               actions={
                  <Button
                     variant="outline"
                     size="xs"
                     className="max-sm:px-2"
                     onClick={copiar}
                     title="Copiar dados do militar"
                  >
                     {copiado ? (
                        <HiOutlineClipboardDocumentCheck className="text-green-700" />
                     ) : (
                        <HiOutlineClipboardDocument />
                     )}
                     <span aria-live="polite" className="max-sm:sr-only">
                        {copiado ? "Copiado" : "Copiar dados"}
                     </span>
                  </Button>
               }
            >
               <DialogTitle className="sm:text-base">
                  <span className="uppercase">{formatPgDisplay(item.p_g)}</span>{" "}
                  <span className="capitalize">{item.nome_guerra}</span>
               </DialogTitle>
               <DialogDescription>
                  <span className="capitalize">{item.nome_completo}</span>
                  {item.nasc && (
                     <span className="whitespace-nowrap">
                        {item.nome_completo && " · "}nasc.{" "}
                        {formatDateFull(item.nasc)}
                     </span>
                  )}
               </DialogDescription>
            </DialogHeader>
            <form
               onSubmit={form.handleSubmit(salvar)}
               noValidate
               className="flex min-h-0 flex-1 flex-col"
            >
               <DialogBody className="space-y-3.5 px-5 py-4">
                  <div className="space-y-2">
                     <p aria-hidden className="text-xs font-semibold">
                        Onde está o passaporte
                     </p>
                     <SegmentedControl
                        sizing="sm"
                        className="max-sm:[&_label]:px-1"
                        ariaLabel="Onde está o passaporte"
                        options={SITUACOES}
                        value={form.watch("status_passaporte")}
                        onChange={(v) =>
                           form.setValue("status_passaporte", v, {
                              shouldDirty: true,
                           })
                        }
                        disabled={readOnly}
                     />
                  </div>
                  <div className="grid gap-3.5 md:grid-cols-2">
                     {(["passaporte", "visa"] as const).map((d) => (
                        <DocumentoSecao
                           key={d}
                           doc={d}
                           item={item}
                           form={form}
                           readOnly={readOnly}
                        />
                     ))}
                  </div>
               </DialogBody>
               <DialogFooter className="gap-2">
                  {doc && hasPerm("inteligencia.passaportes", "delete") && (
                     <Button
                        variant="ghost"
                        size="sm"
                        className="mr-auto max-md:flex-none"
                        disabled={ocupado}
                        onClick={() => setExcluindo(true)}
                     >
                        <HiTrash />
                        Excluir
                     </Button>
                  )}
                  <Button
                     variant="outline"
                     size="sm"
                     disabled={ocupado}
                     onClick={onClose}
                  >
                     {readOnly ? "Fechar" : "Cancelar"}
                  </Button>
                  {!readOnly && (
                     <Button
                        size="sm"
                        type="submit"
                        disabled={ocupado || !isDirty}
                        aria-busy={upsert.isPending}
                        title={
                           isDirty ? undefined : "Nenhuma alteração para salvar"
                        }
                     >
                        {upsert.isPending && <Spinner />}
                        {upsert.isPending ? "Salvando…" : "Salvar"}
                     </Button>
                  )}
               </DialogFooter>
            </form>

            <ConfirmModal
               show={excluindo}
               title="Excluir passaporte"
               description={`Excluir os dados e as imagens do passaporte e do visto de ${`${item.p_g} ${item.nome_guerra}`.toUpperCase()}? Esta ação não pode ser desfeita.`}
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
