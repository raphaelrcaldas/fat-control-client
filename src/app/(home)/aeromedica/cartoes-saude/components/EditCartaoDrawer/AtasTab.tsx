"use client";

import { CAMPO_COMPACTO } from "@/components/ui/campoCompacto";
import { useState, useRef } from "react";
import { Badge, Button, Label, TextInput, Spinner } from "flowbite-react";
import AtasTabSkeleton from "./AtasTabSkeleton";
import {
   HiTrash,
   HiUpload,
   HiExternalLink,
   HiExclamation,
   HiInformationCircle,
   HiDocumentText,
} from "react-icons/hi";
import { useToast } from "@/app/context/toast";
import {
   useAtasByUser,
   useExtrairAta,
   useUploadAta,
   useDeleteAta,
} from "@/hooks/queries";
import type {
   AtaInspecaoWithUrl,
   NomeConflito,
} from "services/routes/aeromedica/atas";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { formatDateFull } from "utils/dateHandler";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";

export default function AtasTab({
   userId,
   onCemalUpdated,
}: {
   userId: number;
   onCemalUpdated?: (cemal: string) => void;
}) {
   const { push } = useToast();
   const fileInputRef = useRef<HTMLInputElement>(null);

   // Anexar ata é 'create' do cartão no backend (POST /extrair e POST /) e
   // remover é 'delete' — o mesmo recurso RBAC dos dados do cartão.
   const { hasPerm } = usePermBased();
   const canUpload = hasPerm("aeromedica.cartoes", "create");
   const canDelete = hasPerm("aeromedica.cartoes", "delete");

   const {
      data: atas,
      isLoading,
      isError,
      isFetching,
      refetch,
   } = useAtasByUser(userId);
   const extrairMutation = useExtrairAta();
   const uploadMutation = useUploadAta();
   const deleteMutation = useDeleteAta();

   // Arquivo pendente aguardando confirmação do usuário
   const [pendingFile, setPendingFile] = useState<File | null>(null);
   const [extracaoVazia, setExtracaoVazia] = useState(false);
   const [nomeConflito, setNomeConflito] = useState<NomeConflito | null>(null);
   const [manualForm, setManualForm] = useState({
      letra_finalidade: "",
      data_realizacao: "",
      validade_inspsau: "",
   });
   const [showDeleteAtaConfirm, setShowDeleteAtaConfirm] = useState<
      number | null
   >(null);

   const resetFileInput = () => {
      if (fileInputRef.current) fileInputRef.current.value = "";
   };

   const clearPending = () => {
      setPendingFile(null);
      setExtracaoVazia(false);
      setNomeConflito(null);
      setManualForm({
         letra_finalidade: "",
         data_realizacao: "",
         validade_inspsau: "",
      });
      resetFileInput();
   };

   const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;

      if (!file.name.toLowerCase().endsWith(".pdf")) {
         push({
            title: "Erro",
            message: "Apenas PDFs são permitidos",
            type: "error",
         });
         // Sem reset, reescolher o mesmo arquivo não dispara onChange.
         resetFileInput();
         return;
      }

      if (file.size > 10 * 1024 * 1024) {
         push({
            title: "Erro",
            message: "Arquivo excede 10 MB",
            type: "error",
         });
         resetFileInput();
         return;
      }

      try {
         const result = await extrairMutation.mutateAsync({ userId, file });
         setPendingFile(file);
         setExtracaoVazia(result.data.extracao_vazia);
         setNomeConflito(result.nomeConflito);

         if (result.data.extracao_vazia) {
            push({
               message: "Preencha os dados manualmente antes de enviar.",
               type: "warning",
            });
         } else {
            setManualForm({
               letra_finalidade:
                  result.data.dados_extraidos.letra_finalidade || "",
               data_realizacao:
                  result.data.dados_extraidos.data_realizacao || "",
               validade_inspsau:
                  result.data.dados_extraidos.validade_inspsau || "",
            });
            if (result.nomeConflito) {
               push({
                  message: "Atenção: nome divergente. Confira os dados.",
                  type: "warning",
               });
            } else {
               push({
                  message: "Confira os dados extraídos antes de enviar.",
                  type: "success",
               });
            }
         }
      } catch (err: unknown) {
         const message =
            err instanceof Error ? err.message : "Erro ao processar ata";
         push({ title: "Erro", message, type: "error" });
      }

      resetFileInput();
   };

   const handleConfirmUpload = async () => {
      if (!pendingFile) return;
      try {
         const result = await uploadMutation.mutateAsync({
            userId,
            file: pendingFile,
            dados: {
               letra_finalidade: manualForm.letra_finalidade,
               data_realizacao: manualForm.data_realizacao,
               validade_inspsau: manualForm.validade_inspsau,
            },
         });
         if (result.cemal_atualizado && manualForm.validade_inspsau) {
            onCemalUpdated?.(manualForm.validade_inspsau);
         }
         push({ message: "Ata enviada com sucesso", type: "success" });
         clearPending();
      } catch (err: unknown) {
         const message =
            err instanceof Error ? err.message : "Erro ao enviar ata";
         push({ title: "Erro", message, type: "error" });
      }
   };

   const handleDeleteAta = async (ataId: number) => {
      try {
         await deleteMutation.mutateAsync(ataId);
         push({ message: "Ata removida com sucesso", type: "success" });
      } catch (err: unknown) {
         const message =
            err instanceof Error ? err.message : "Erro ao remover ata";
         push({ title: "Erro", message, type: "error" });
      } finally {
         setShowDeleteAtaConfirm(null);
      }
   };

   const isExtracting = extrairMutation.isPending;
   const isUploading = uploadMutation.isPending;

   return (
      <div className="space-y-4">
         {/* Upload e a confirmação dos dados extraídos são as duas etapas do
             MESMO fluxo de escrita: um gate só, para o formulário não depender
             da invariante implícita de que `pendingFile` veio do botão. */}
         {canUpload &&
            (pendingFile ? (
               <ManualForm
                  form={manualForm}
                  onChange={setManualForm}
                  onSave={handleConfirmUpload}
                  onCancel={clearPending}
                  isSaving={isUploading}
                  variant={extracaoVazia ? "warning" : "success"}
                  nomeConflito={nomeConflito}
               />
            ) : (
               <div>
                  <input
                     ref={fileInputRef}
                     type="file"
                     accept=".pdf"
                     className="hidden"
                     aria-label="Selecionar PDF de ata de inspeção"
                     onChange={handleFileChange}
                  />
                  <Button
                     color="primary"
                     size="xs"
                     onClick={() => fileInputRef.current?.click()}
                     disabled={isExtracting}
                     aria-busy={isExtracting}
                  >
                     {isExtracting ? (
                        <>
                           <Spinner color="white" size="sm" className="mr-2" />
                           Processando...
                        </>
                     ) : (
                        <>
                           <HiUpload className="mr-2" />
                           Upload de Ata (PDF)
                        </>
                     )}
                  </Button>
               </div>
            ))}

         {/* Lista de atas */}
         {isError && atas && (
            <StaleNotice
               message="Atas desatualizadas"
               onRetry={refetch}
               retrying={isFetching}
            />
         )}
         {isLoading ? (
            <AtasTabSkeleton />
         ) : !atas ? (
            <ErrorState
               embedded
               compact
               title="Não foi possível carregar as atas"
               onRetry={refetch}
               retrying={isFetching}
            />
         ) : atas.length === 0 ? (
            <div className="flex flex-col items-center rounded border border-dashed border-slate-300 px-4 py-8 text-center dark:border-gray-600">
               <HiDocumentText className="mb-3 h-9 w-9 text-gray-400" />
               <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
                  Nenhuma ata anexada
               </p>
               <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  {canUpload
                     ? "Envie o PDF da última inspeção: os dados são lidos automaticamente e atualizam a validade do CEMAL."
                     : "Você não tem permissão para anexar atas."}
               </p>
            </div>
         ) : (
            <div className="space-y-2">
               {atas.map((ata: AtaInspecaoWithUrl) => (
                  <AtaCard
                     key={ata.id}
                     ata={ata}
                     canDelete={canDelete}
                     showConfirm={showDeleteAtaConfirm === ata.id}
                     isDeleting={
                        deleteMutation.isPending &&
                        showDeleteAtaConfirm === ata.id
                     }
                     onDelete={() => handleDeleteAta(ata.id)}
                     onConfirmToggle={(show) =>
                        setShowDeleteAtaConfirm(show ? ata.id : null)
                     }
                  />
               ))}

               {atas.length > 1 && canDelete && (
                  <div className="flex items-start gap-2 rounded bg-blue-50 px-3 py-2.5 dark:bg-blue-900/20">
                     <HiInformationCircle className="mt-0.5 h-4 w-4 shrink-0 text-blue-500 dark:text-blue-400" />
                     <p className="text-xs text-blue-700 dark:text-blue-300">
                        Considere excluir atas antigas para liberar espaço de
                        armazenamento. Apenas a ata mais recente é utilizada
                        para atualizar o CEMAL.
                     </p>
                  </div>
               )}
            </div>
         )}
      </div>
   );
}

// ========================================
// Sub-components
// ========================================

function ManualForm({
   form,
   onChange,
   onSave,
   onCancel,
   isSaving,
   variant = "warning",
   nomeConflito,
}: {
   form: {
      letra_finalidade: string;
      data_realizacao: string;
      validade_inspsau: string;
   };
   onChange: React.Dispatch<React.SetStateAction<typeof form>>;
   onSave: () => void;
   onCancel: () => void;
   isSaving: boolean;
   variant?: "warning" | "success";
   nomeConflito: NomeConflito | null;
}) {
   const isSuccess = variant === "success" && !nomeConflito;

   return (
      <div
         className={
            isSuccess
               ? "rounded border border-green-300 bg-green-50 p-3.5 dark:border-green-700 dark:bg-green-900/20"
               : "rounded border border-amber-300 bg-amber-50 p-3.5 dark:border-amber-700 dark:bg-amber-900/20"
         }
      >
         <div className="flex items-start gap-3">
            <div
               className={
                  isSuccess
                     ? "rounded-full bg-green-100 p-1.5 dark:bg-green-800"
                     : "rounded-full bg-amber-100 p-1.5 dark:bg-amber-800"
               }
            >
               {isSuccess ? (
                  <HiInformationCircle className="h-5 w-5 text-green-600 dark:text-green-400" />
               ) : (
                  <HiExclamation className="h-5 w-5 text-amber-600 dark:text-amber-400" />
               )}
            </div>
            <div className="flex-1">
               <p
                  className={
                     isSuccess
                        ? "text-xs font-semibold text-green-800 dark:text-green-300"
                        : "text-xs font-semibold text-amber-800 dark:text-amber-300"
                  }
               >
                  {nomeConflito
                     ? "O nome na ata não confere com o sistema"
                     : variant === "warning"
                       ? "Não foi possível extrair os dados automaticamente"
                       : "Confira os dados extraídos"}
               </p>
               <p
                  className={
                     isSuccess
                        ? "mt-1 text-xs text-green-700 dark:text-green-400"
                        : "mt-1 text-xs text-amber-700 dark:text-amber-400"
                  }
               >
                  {nomeConflito
                     ? "Verifique se a ata pertence a este militar."
                     : variant === "warning"
                       ? "O PDF parece ser uma imagem digitalizada. Preencha os campos manualmente."
                       : "Verifique e corrija se necessário antes de enviar."}
               </p>
            </div>
         </div>

         {/* Alerta de nome divergente inline */}
         {nomeConflito && (
            <div className="mt-3 space-y-2">
               <div className="rounded bg-white/60 px-3 py-2 dark:bg-gray-800/40">
                  <span className="text-xs text-amber-700 dark:text-amber-400">
                     Nome na ata
                  </span>
                  <p className="text-xs font-semibold text-gray-900 uppercase dark:text-white">
                     {nomeConflito.nomeAta}
                  </p>
               </div>
               <div className="rounded bg-white/60 px-3 py-2 dark:bg-gray-800/40">
                  <span className="text-xs text-amber-700 dark:text-amber-400">
                     Nome no sistema
                  </span>
                  <p className="text-xs font-semibold text-gray-900 uppercase dark:text-white">
                     {nomeConflito.nomeSistema}
                  </p>
               </div>
            </div>
         )}

         <div className="mt-4 space-y-3">
            <div>
               <Label className="text-xs" htmlFor="manual_letra">
                  Letra de finalidade
               </Label>
               <div className="mt-1">
                  <TextInput
                     sizing="sm"
                     theme={CAMPO_COMPACTO}
                     id="manual_letra"
                     type="text"
                     placeholder="Ex: H"
                     maxLength={1}
                     value={form.letra_finalidade}
                     onChange={(e) =>
                        onChange((prev) => ({
                           ...prev,
                           letra_finalidade: e.target.value.toUpperCase(),
                        }))
                     }
                  />
               </div>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
               <div>
                  <Label className="text-xs" htmlFor="manual_realizacao">
                     Data de realização
                  </Label>
                  <div className="mt-1">
                     <TextInput
                        sizing="sm"
                        theme={CAMPO_COMPACTO}
                        id="manual_realizacao"
                        type="date"
                        value={form.data_realizacao}
                        onChange={(e) =>
                           onChange((prev) => ({
                              ...prev,
                              data_realizacao: e.target.value,
                           }))
                        }
                     />
                  </div>
               </div>
               <div>
                  <Label className="text-xs" htmlFor="manual_validade">
                     Validade
                  </Label>
                  <div className="mt-1">
                     <TextInput
                        sizing="sm"
                        theme={CAMPO_COMPACTO}
                        id="manual_validade"
                        type="date"
                        value={form.validade_inspsau}
                        onChange={(e) =>
                           onChange((prev) => ({
                              ...prev,
                              validade_inspsau: e.target.value,
                           }))
                        }
                     />
                  </div>
               </div>
            </div>
            {!form.validade_inspsau && (
               <p className="text-xs text-red-600 dark:text-red-400">
                  A validade é obrigatória para enviar.
               </p>
            )}
            <div className="flex gap-2 pt-1">
               <Button
                  color="primary"
                  size="xs"
                  onClick={onSave}
                  disabled={isSaving || !form.validade_inspsau}
                  aria-busy={isSaving}
               >
                  {isSaving ? (
                     <>
                        <Spinner size="sm" color="white" className="mr-2" />
                        Enviando...
                     </>
                  ) : isSuccess ? (
                     "Confirmar e Enviar"
                  ) : (
                     "Salvar e Enviar"
                  )}
               </Button>
               <Button
                  color="light"
                  size="xs"
                  onClick={onCancel}
                  disabled={isSaving}
               >
                  Cancelar
               </Button>
            </div>
         </div>
      </div>
   );
}

function AtaCard({
   ata,
   canDelete,
   showConfirm,
   isDeleting,
   onDelete,
   onConfirmToggle,
}: {
   ata: AtaInspecaoWithUrl;
   canDelete: boolean;
   showConfirm: boolean;
   isDeleting: boolean;
   onDelete: () => void;
   onConfirmToggle: (show: boolean) => void;
}) {
   return (
      <div className="rounded border border-slate-200 bg-white p-3 dark:border-gray-700 dark:bg-gray-800">
         <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
               {/* Glifo solto ("H") não diz nada a quem não conhece a
                   nomenclatura — vai rotulado. */}
               <Badge color="gray">
                  Finalidade {ata.letra_finalidade || "—"}
               </Badge>
               <div className="h-8 w-px bg-gray-200 dark:bg-gray-600" />
               <div className="space-y-0.5">
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                     Realização:{" "}
                     <span className="font-medium text-gray-800 dark:text-gray-200">
                        {formatDateFull(ata.data_realizacao) || "—"}
                     </span>
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                     Validade:{" "}
                     <span className="font-medium text-gray-800 dark:text-gray-200">
                        {formatDateFull(ata.validade_inspsau) || "—"}
                     </span>
                  </p>
               </div>
            </div>

            <div className="flex items-center gap-1">
               {/* <a> não herda o padding que o tema dá ao Button — o nome
                   acessível vem explícito. */}
               <a
                  href={ata.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-primary-600 hover:bg-primary-50 dark:text-primary-400 rounded p-2 dark:hover:bg-gray-700"
                  title="Visualizar PDF"
                  aria-label="Visualizar PDF da ata"
               >
                  <HiExternalLink className="h-4 w-4" />
               </a>
               {canDelete &&
                  (showConfirm ? (
                     <div className="flex gap-1">
                        <Button
                           size="xs"
                           color="red"
                           onClick={onDelete}
                           disabled={isDeleting}
                           aria-busy={isDeleting}
                        >
                           {isDeleting ? (
                              <>
                                 <Spinner
                                    size="sm"
                                    color="white"
                                    className="mr-1.5"
                                 />
                                 Excluindo...
                              </>
                           ) : (
                              "Sim"
                           )}
                        </Button>
                        <Button
                           size="xs"
                           color="light"
                           onClick={() => onConfirmToggle(false)}
                           disabled={isDeleting}
                        >
                           Não
                        </Button>
                     </div>
                  ) : (
                     <Button
                        size="xs"
                        color="light"
                        onClick={() => onConfirmToggle(true)}
                        title="Excluir"
                     >
                        <HiTrash className="h-4 w-4" />
                     </Button>
                  ))}
            </div>
         </div>
      </div>
   );
}
