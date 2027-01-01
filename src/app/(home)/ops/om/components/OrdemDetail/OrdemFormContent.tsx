"use client";

import { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
   HiDocumentText,
   HiShoppingBag,
   HiTag,
   HiCheckCircle,
} from "react-icons/hi";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { HeaderAction } from "@/components/header/HeaderAction";
import {
   liberarSaida,
   useUnsavedChangesGuard,
} from "@/hooks/useUnsavedChangesGuard";
import type { OrdemMissaoOut, EtapaOut } from "services/routes/om/ordens";
import { OrdemBasicInfo } from "./OrdemBasicInfo";
import { OrdemTripulacao } from "./OrdemTripulacao";
import { OrdemEspeciaisDisplay } from "./OrdemEspeciaisTable";
import { OrdemEspecialModal } from "./OrdemEspecialModal";
import { EtapasTable } from "./EtapasTable";
import { EtapaModal } from "./EtapaModal";
import { FormSection } from "./FormSection";
import { OrdemFormHeader } from "./OrdemFormHeader";
import { OrdemHistorico } from "./OrdemHistorico";
import { useOrdemForm } from "./hooks/useOrdemForm";
import { useOrdemExports } from "./hooks/useOrdemExports";
import { EtiquetaPicker } from "@/components/etiqueta/EtiquetaPicker";
import { LabelManager } from "../LabelManager";
import { useEtiquetas } from "@/hooks/queries";
import { useAllAeronaves } from "@/hooks/queries/useAeronaves";
import { formatDateForDisplay } from "utils/dateHandler";
import { useAuth } from "@/app/context/auth";
import { useToast } from "@/app/context/toast";
import { PermBased } from "@/app/(home)/hooks/usePermBased";

interface OrdemFormContentProps {
   ordem: OrdemMissaoOut | null;
   /** OM nova ou clonada foi gravada: quem chama leva à tela dela. */
   onCreated?: (id: number) => void;
   onClose: () => void;
   isNew: boolean;
   isCloning?: boolean;
   /**
    * Ver UseOrdemFormProps.onDraftCreated: aprovar uma OM nova/clonada cria o
    * rascunho e, se a transição para aprovada falhar depois, este callback
    * avisa o usuário e navega para o rascunho já existente — sem isso um novo
    * clique em Aprovar criaria outro rascunho duplicado.
    */
   onDraftCreated?: (id: number, message: string) => void;
}

// Ação pendente de confirmação no modal único de confirmação
type ConfirmAction =
   "discard-close" | "discard-edit" | "cancel-om" | "approve-om";

export function OrdemFormContent({
   ordem,
   onCreated,
   onClose,
   isNew,
   isCloning = false,
   onDraftCreated,
}: OrdemFormContentProps) {
   const { push: pushToast } = useToast();
   const { activeOrg } = useAuth();
   const {
      formData,
      tripulacao,
      camposEspeciais,
      isEditable,
      isReadOnlyMode,
      toggleReadOnlyMode,
      isSaving,
      isApproving,
      serverChanged,
      applyServerChange,
      error,
      errosVisiveis,
      formValidationErrors,
      handleRemoveEtapa,
      updateEtapa,
      addEtapa,
      updateFormData,
      addTripulante,
      removeTripulante,
      updateCamposEspeciais,
      resetForm,
      handleSubmit,
      validateForApproval,
      handleElaborar,
      handleCancelar,
      isCancelling,
      updateEtiquetas,
      clearError,
      clearValidationErrors,
      hasChanges,
   } = useOrdemForm({
      ordem,
      isNew,
      isCloning,
      // Já gravou: se a ida à OM criada recarregar a página (depois de um F5),
      // o navegador não pergunta por alterações pendentes
      onCreated: (id) => {
         liberarSaida();
         onCreated?.(id);
      },
      onDraftCreated,
   });

   const {
      isExporting,
      isGeneratingLanche,
      handleExportDocx,
      handlePedidoLanche,
   } = useOrdemExports(ordem);

   // TanStack Query - etiquetas e aeronaves com cache automatico
   const etiquetasQuery = useEtiquetas();
   const allLabels = etiquetasQuery.data ?? [];
   const {
      data: aeronaveData,
      isLoading: aeronavesCarregando,
      isError: aeronavesErro,
   } = useAllAeronaves({ is_sim: false });
   const aeronaves = aeronaveData ?? [];

   const [isLabelManagerOpen, setIsLabelManagerOpen] = useState(false);
   const [isEtapaModalOpen, setIsEtapaModalOpen] = useState(false);
   const [editingEtapaIndex, setEditingEtapaIndex] = useState<number | null>(
      null
   );
   const [isOrdemEspecialModalOpen, setIsOrdemEspecialModalOpen] =
      useState(false);
   const [editingCampoIndex, setEditingCampoIndex] = useState<number | null>(
      null
   );
   const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(
      null
   );
   const errorContainerRef = useRef<HTMLDivElement>(null);
   const conteudoRef = useRef<HTMLDivElement>(null);
   // O "Descartar" some junto com a edição: a janela devolve o foco ao conteúdo
   const fecharNoConteudo = useRef(false);

   // Sair por link, F5 ou voltar do navegador também pergunta
   useUnsavedChangesGuard({ enabled: hasChanges });

   // Editar, Cancelar e Recarregar saem da tela com o foco: em vez de cair no
   // <body>, ele vai para o conteúdo, já redesenhado.
   const focarConteudoSePerdido = useCallback(() => {
      setTimeout(() => {
         if (document.activeElement === document.body)
            conteudoRef.current?.focus({ preventScroll: true });
      });
   }, []);

   const doClose = useCallback(() => {
      resetForm();
      onClose();
   }, [resetForm, onClose]);

   // Guard: não descartar alterações não salvas sem confirmação
   const handleClose = useCallback(() => {
      if (hasChanges) {
         setConfirmAction("discard-close");
      } else {
         doClose();
      }
   }, [hasChanges, doClose]);

   const doCancelEdit = useCallback(() => {
      resetForm();
      if (isReadOnlyMode === false && !isNew) {
         toggleReadOnlyMode();
      }
      focarConteudoSePerdido();
   }, [
      resetForm,
      isReadOnlyMode,
      isNew,
      toggleReadOnlyMode,
      focarConteudoSePerdido,
   ]);

   const handleCancel = useCallback(() => {
      if (hasChanges) {
         setConfirmAction("discard-edit");
      } else {
         doCancelEdit();
      }
   }, [hasChanges, doCancelEdit]);

   const handleSaveSubmit = useCallback(
      async (e: React.FormEvent) => {
         const result = await handleSubmit(e);
         if (result.success) {
            pushToast({
               type: "success",
               title: "Sucesso",
               message: "Ordem de Missão salva com sucesso",
            });
            focarConteudoSePerdido();
         }
      },
      [handleSubmit, pushToast, focarConteudoSePerdido]
   );

   // Valida antes de pedir confirmação: erros aparecem de imediato,
   // sem o usuário confirmar uma aprovação que vai falhar
   const handleApproveSubmit = useCallback(() => {
      if (!validateForApproval()) return;
      setConfirmAction("approve-om");
   }, [validateForApproval]);

   const confirmApproveOm = useCallback(async () => {
      setConfirmAction(null);
      const result = await handleElaborar();
      if (result.success) {
         pushToast({
            type: "success",
            title: "Sucesso",
            message: "Ordem de Missão aprovada com sucesso",
         });
         focarConteudoSePerdido();
      }
   }, [handleElaborar, pushToast, focarConteudoSePerdido]);

   const handleCancelSubmit = useCallback(() => {
      setConfirmAction("cancel-om");
   }, []);

   const confirmCancelOm = useCallback(async () => {
      setConfirmAction(null);
      const result = await handleCancelar();
      if (result.success) {
         pushToast({
            type: "success",
            title: "Sucesso",
            message: "Ordem de Missão cancelada com sucesso",
         });
         focarConteudoSePerdido();
      }
   }, [handleCancelar, pushToast, focarConteudoSePerdido]);

   // Conteúdo e ação do modal único de confirmação. Só "aprovar" foge do
   // vermelho padrão do ConfirmModal: é uma transição positiva, não
   // destrutiva — cancelar OM e descartar alterações continuam vermelhos.
   const confirmDialog = useMemo(() => {
      if (!confirmAction) return null;
      if (confirmAction === "cancel-om") {
         return {
            title: "Cancelar Ordem de Missão",
            message:
               "Tem certeza que deseja cancelar esta Ordem de Missão? Esta ação muda o status para cancelada.",
            confirmLabel: "Sim, cancelar OM",
            onConfirm: confirmCancelOm,
         };
      }
      if (confirmAction === "approve-om") {
         return {
            title: "Aprovar Ordem de Missão",
            message: hasChanges
               ? "As alterações pendentes serão salvas e a ordem passará para o status aprovada. Deseja continuar?"
               : "A ordem passará para o status aprovada. Deseja continuar?",
            confirmLabel: hasChanges
               ? "Sim, salvar e aprovar"
               : "Sim, aprovar OM",
            onConfirm: confirmApproveOm,
            tone: "default" as const,
            icon: HiCheckCircle,
         };
      }
      return {
         title: "Descartar alterações",
         message:
            "Há alterações não salvas que serão perdidas. Deseja continuar?",
         confirmLabel: "Sim, descartar",
         onConfirm: () => {
            setConfirmAction(null);
            if (confirmAction === "discard-close") {
               doClose();
            } else {
               fecharNoConteudo.current = true;
               doCancelEdit();
            }
         },
      };
   }, [
      confirmAction,
      confirmCancelOm,
      confirmApproveOm,
      hasChanges,
      doClose,
      doCancelEdit,
   ]);

   const hasCamposEspeciaisVazios = useMemo(
      () => camposEspeciais.some((c) => !c.valor.trim()),
      [camposEspeciais]
   );

   // Traz o erro para a tela quando ele aparece.
   //
   // Era `closest(".overflow-y-auto").scrollTo({top: 0})`, e não funcionava:
   // o seletor achava o `div.flex-1.overflow-y-auto` do próprio formulário,
   // que — medido no navegador — NÃO rola; quem rola é o `main` do layout.
   // O `scrollTo` mandava zero para um elemento parado e o usuário ficava com
   // o erro fora da tela, sem saber por que o salvamento não passou.
   //
   // `scrollIntoView` no próprio alvo não depende de adivinhar qual ancestral
   // rola: o navegador percorre a cadeia e rola quem precisar.
   useEffect(() => {
      if (
         (error || formValidationErrors.length > 0) &&
         errorContainerRef.current
      ) {
         errorContainerRef.current.scrollIntoView({
            behavior: "smooth",
            block: "nearest",
         });

         // Focus na area de erro para acessibilidade
         errorContainerRef.current.focus({ preventScroll: true });
      }
   }, [error, formValidationErrors]);

   const title = useMemo(() => {
      if (isCloning) return "Clonar";
      if (isNew) return "Nova";
      if (!isEditable) return "Detalhes";
      return "Editar";
   }, [isCloning, isNew, isEditable]);

   const buildOrdemIdentificacao = useCallback(
      (
         numero: string | null | undefined,
         data_saida: string | null | undefined
      ): string => {
         // Rascunho ainda não tem número ("auto"): "AUTO/11GT/…" não
         // identifica nada — melhor omitir e deixar só o badge de status
         return numero && numero !== "auto"
            ? `${numero}/${activeOrg ?? ""}/${formatDateForDisplay(data_saida ?? "")}`
            : "";
      },
      [activeOrg]
   );

   const ordemIdentificacao = useMemo(
      () => buildOrdemIdentificacao(formData.numero, formData.data_saida),
      [buildOrdemIdentificacao, formData.numero, formData.data_saida]
   );

   const ordemBasedIdentificacao = useMemo(
      () => buildOrdemIdentificacao(ordem?.numero, ordem?.data_saida),
      [buildOrdemIdentificacao, ordem]
   );

   return (
      <div className="flex flex-1 flex-col overflow-hidden rounded border border-gray-200 bg-gray-50 shadow">
         <OrdemFormHeader
            title={title}
            isNew={isNew}
            isCloning={isCloning}
            ordemIdentificacao={ordemIdentificacao}
            ordemBasedIdentificacao={ordemBasedIdentificacao}
            status={formData.status}
            isReadOnlyMode={isReadOnlyMode}
            isEditable={isEditable}
            hasChanges={hasChanges}
            hasCamposEspeciaisVazios={hasCamposEspeciaisVazios}
            isSaving={isSaving}
            isApproving={isApproving}
            isCancelling={isCancelling}
            onClose={handleClose}
            onToggleReadOnly={() => {
               toggleReadOnlyMode();
               focarConteudoSePerdido();
            }}
            onCancelEdit={handleCancel}
            onApprove={handleApproveSubmit}
            onCancelOm={handleCancelSubmit}
         />

         {/* Conteudo Scrollavel */}
         <div
            ref={conteudoRef}
            tabIndex={-1}
            className="flex-1 overflow-y-auto outline-none"
         >
            <div className="mx-auto p-4">
               <form
                  onSubmit={handleSaveSubmit}
                  id="ordem-form"
                  // O que fosse digitado durante o envio se perderia na resposta
                  inert={isSaving || isApproving}
                  className="space-y-4"
               >
                  {/* Aviso: outro usuário alterou esta OM enquanto havia
                      edição local não salva. Fora do bloco de erros porque
                      pode aparecer sozinho, sem erro de API nem de validação. */}
                  {serverChanged && (
                     <div role="alert">
                        <Alert tone="warning">
                           <div className="flex flex-wrap items-center justify-between gap-3">
                              <span>
                                 {/* No clone, a `ordem` monitorada é a de origem */}
                                 {isCloning
                                    ? "A OM de origem foi alterada por outro usuário."
                                    : "Esta OM foi alterada por outro usuário."}
                              </span>
                              <Button
                                 variant="outline"
                                 size="xs"
                                 onClick={() => {
                                    applyServerChange();
                                    focarConteudoSePerdido();
                                 }}
                              >
                                 Recarregar
                              </Button>
                           </div>
                        </Alert>
                     </div>
                  )}

                  {/* Container de Erros com scroll automatico */}
                  {(error || formValidationErrors.length > 0) && (
                     <div
                        ref={errorContainerRef}
                        tabIndex={-1}
                        className="space-y-4 outline-none"
                        role="alert"
                        aria-live="assertive"
                     >
                        {/* Erro da API */}
                        {error && (
                           <Alert
                              tone="danger"
                              onDismiss={clearError}
                              className="animate-shake shadow-lg shadow-red-100"
                           >
                              <p className="font-semibold">
                                 Erro ao processar a operação
                              </p>
                              <p className="mt-2 whitespace-pre-line">
                                 {error}
                              </p>
                           </Alert>
                        )}

                        {/* Erros de validacao */}
                        {formValidationErrors.length > 0 && (
                           <Alert
                              tone="warning"
                              onDismiss={clearValidationErrors}
                              className="animate-shake shadow-lg shadow-yellow-100"
                           >
                              <p className="font-semibold">
                                 Corrija os seguintes campos obrigatórios:
                              </p>
                              <ul className="mt-3 ml-4 list-disc space-y-1.5 marker:text-yellow-600">
                                 {formValidationErrors.map((err, idx) => (
                                    <li key={idx} className="pl-1">
                                       {err}
                                    </li>
                                 ))}
                              </ul>
                           </Alert>
                        )}
                     </div>
                  )}

                  <FormSection
                     title="Informações"
                     accentClass="bg-blue-500"
                     contentClassName="p-4"
                     action={
                        // Sempre presente, para a linha do título ter a mesma
                        // altura na leitura e na edição
                        <div className="-my-px ml-auto flex h-8 items-center gap-2">
                           {/* Exportações indisponíveis em rascunho: o documento
                               só faz sentido após a ordem ser aprovada */}
                           {isReadOnlyMode &&
                              formData.status !== "rascunho" && (
                                 <>
                                    <HeaderAction
                                       size="xs"
                                       variant="outline"
                                       icon={HiDocumentText}
                                       iconClassName="text-blue-600"
                                       label="Documento"
                                       busy={isExporting}
                                       busyLabel="Gerando…"
                                       onClick={handleExportDocx}
                                       disabled={
                                          isExporting || isSaving || isApproving
                                       }
                                    />
                                    <PermBased
                                       resource={"ops.ordem_missao"}
                                       requiredPerm={"create"}
                                    >
                                       <HeaderAction
                                          size="xs"
                                          variant="outline"
                                          icon={HiShoppingBag}
                                          iconClassName="text-yellow-500"
                                          label="Pedido de Lanche"
                                          busy={isGeneratingLanche}
                                          busyLabel="Gerando…"
                                          onClick={handlePedidoLanche}
                                          disabled={
                                             isGeneratingLanche ||
                                             isSaving ||
                                             isApproving
                                          }
                                       />
                                    </PermBased>
                                 </>
                              )}
                        </div>
                     }
                  >
                     <OrdemBasicInfo
                        formData={formData}
                        isEditable={isEditable}
                        onUpdate={updateFormData}
                        validationErrors={errosVisiveis}
                        aeronaves={aeronaves}
                        aeronavesCarregando={aeronavesCarregando}
                        aeronavesErro={aeronavesErro}
                     />
                  </FormSection>

                  <FormSection title="Tripulação" accentClass="bg-green-500">
                     <OrdemTripulacao
                        tripulacao={tripulacao}
                        onAdd={addTripulante}
                        onRemove={removeTripulante}
                        isEditable={isEditable}
                        validationErrors={errosVisiveis}
                     />
                  </FormSection>

                  <EtapasTable
                     etapas={formData.etapas}
                     isEditable={isEditable}
                     canRemoveEtapa={formData.etapas.length > 1}
                     onAddEtapa={() => {
                        setEditingEtapaIndex(null);
                        setIsEtapaModalOpen(true);
                     }}
                     onEditEtapa={(index) => {
                        setEditingEtapaIndex(index);
                        setIsEtapaModalOpen(true);
                     }}
                     onRemoveEtapa={handleRemoveEtapa}
                  />

                  {hasCamposEspeciaisVazios && (
                     <p className="text-xs text-amber-700">
                        Há ordem especial sem valor preenchido — isso impede
                        salvar e aprovar a OM.
                     </p>
                  )}

                  <OrdemEspeciaisDisplay
                     campos={camposEspeciais}
                     isEditable={isEditable}
                     onAddCampo={() => {
                        setEditingCampoIndex(null);
                        setIsOrdemEspecialModalOpen(true);
                     }}
                     onEditCampo={(index) => {
                        setEditingCampoIndex(index);
                        setIsOrdemEspecialModalOpen(true);
                     }}
                     onRemoveCampo={(index) => {
                        updateCamposEspeciais(
                           camposEspeciais.filter((_, i) => i !== index)
                        );
                     }}
                     onReorder={updateCamposEspeciais}
                  />

                  <FormSection
                     title="Classificação"
                     accentClass="bg-primary-600"
                     contentClassName="p-4"
                     action={
                        isEditable ? (
                           <button
                              type="button"
                              onClick={() => setIsLabelManagerOpen(true)}
                              className="group text-primary-600 hover:text-primary-700 -my-1 flex min-h-[24px] items-center gap-1.5 text-xs font-bold tracking-wider uppercase transition-colors"
                           >
                              <HiTag className="h-4 w-4 transition-transform group-hover:scale-110" />
                              Gerenciar
                           </button>
                        ) : undefined
                     }
                  >
                     <EtiquetaPicker
                        allLabels={allLabels}
                        isLoading={etiquetasQuery.isLoading}
                        isError={etiquetasQuery.isError}
                        onRetry={() => etiquetasQuery.refetch()}
                        selectedLabels={formData.etiquetas || []}
                        onChange={updateEtiquetas}
                        isEditable={isEditable}
                        className="w-full"
                     />
                  </FormSection>

                  {/* Auditoria: só existe para OM já salva (na criação não há
                      OM para consultar); o gate por `view` é do componente */}
                  {!isNew && ordem?.id && <OrdemHistorico ordemId={ordem.id} />}
               </form>
            </div>
         </div>

         {/* As janelas ficam fora do <form> da OM e só montam abertas */}
         {isLabelManagerOpen && (
            <LabelManager
               onClose={() => setIsLabelManagerOpen(false)}
               labels={allLabels}
               labelsLoading={etiquetasQuery.isLoading}
               labelsError={etiquetasQuery.isError}
               labelsFetching={etiquetasQuery.isFetching}
               onRetry={() => etiquetasQuery.refetch()}
               onLabelDeleted={(id) => {
                  const updatedLabels = (formData.etiquetas || []).filter(
                     (et) => et.id !== id
                  );
                  updateEtiquetas(updatedLabels);
               }}
            />
         )}

         {isEtapaModalOpen && (
            <EtapaModal
               onClose={() => {
                  setIsEtapaModalOpen(false);
                  setEditingEtapaIndex(null);
               }}
               onSave={(etapa: EtapaOut) => {
                  if (editingEtapaIndex !== null) {
                     updateEtapa(editingEtapaIndex, etapa);
                  } else {
                     addEtapa(etapa);
                  }
               }}
               etapa={
                  editingEtapaIndex !== null
                     ? formData.etapas[editingEtapaIndex]
                     : null
               }
               etapaIndex={editingEtapaIndex}
               referenceEtapa={formData.etapas[formData.etapas.length - 1]}
            />
         )}

         {isOrdemEspecialModalOpen && (
            <OrdemEspecialModal
               onClose={() => {
                  setIsOrdemEspecialModalOpen(false);
                  setEditingCampoIndex(null);
               }}
               onSave={(campo) => {
                  if (editingCampoIndex !== null) {
                     // Editar existente
                     const newCampos = [...camposEspeciais];
                     newCampos[editingCampoIndex] = campo;
                     updateCamposEspeciais(newCampos);
                  } else {
                     // Adicionar novo
                     updateCamposEspeciais([...camposEspeciais, campo]);
                  }
               }}
               campo={
                  editingCampoIndex !== null
                     ? camposEspeciais[editingCampoIndex]
                     : null
               }
               finalFocus={
                  editingCampoIndex === null
                     ? undefined
                     : () => {
                          // A janela desmonta antes de o cartão salvo (outro
                          // nó) entrar na tela: espera o desenho
                          setTimeout(() =>
                             document
                                .querySelector<HTMLElement>(
                                   `[aria-label="Editar ordem especial ${editingCampoIndex + 1}"]`
                                )
                                ?.focus()
                          );
                          return false;
                       }
               }
            />
         )}

         {/* Modal único de confirmação (descartar alterações / cancelar OM /
             aprovar OM) — conteúdo derivado do ConfirmAction pendente. Só
             "aprovar" foge do vermelho e do triângulo padrão. */}
         <ConfirmModal
            show={confirmDialog !== null}
            onClose={() => setConfirmAction(null)}
            onConfirm={confirmDialog?.onConfirm ?? (() => {})}
            title={confirmDialog?.title ?? ""}
            description={confirmDialog?.message}
            confirmButtonText={confirmDialog?.confirmLabel ?? "Confirmar"}
            cancelButtonText="Voltar"
            tone={confirmDialog?.tone}
            icon={confirmDialog?.icon}
            finalFocus={() => {
               if (!fecharNoConteudo.current) return true;
               fecharNoConteudo.current = false;
               // Devolver o elemento focaria o primeiro botão dentro dele
               conteudoRef.current?.focus({ preventScroll: true });
               return false;
            }}
         />
      </div>
   );
}
