"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HiMenuAlt2 } from "react-icons/hi";

import {
   useMissaoDraft,
   useMissaoDraftDispatch,
} from "../context/MissaoDraftContext";
import { selectEtapaTotals } from "../context/selectors";
import { isDirty } from "../context/serialization";
import { useVoltar } from "@/hooks/useVoltar";
import { useToast } from "@/app/context/toast";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";

import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
   Dialog,
   DialogContent,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { useMissaoActions } from "../hooks/useMissaoActions";
import { useConfirmDialog } from "../hooks/useConfirmDialog";
import { useSaveShortcut } from "../hooks/useSaveShortcut";
import { useUnsavedChangesGuard } from "@/hooks/useUnsavedChangesGuard";
import { MissaoEditorLayout } from "./MissaoEditorLayout";
import { MissaoHeader } from "./MissaoHeader";
import { MissaoSidebar, type SidebarEtapa } from "./MissaoSidebar";
import { EmptyEtapaPlaceholder } from "./EmptyEtapaPlaceholder";
import { EtapaContent } from "./EtapaContent";
import { EtapaStatusBadge } from "./EtapaStatusBadge";

interface MissaoEditorProps {
   mode: "new" | "edit";
}

export function MissaoEditor({ mode }: MissaoEditorProps) {
   const draft = useMissaoDraft();
   const dispatch = useMissaoDraftDispatch();
   const { voltar } = useVoltar("/estatistica/etapas");
   const { push } = useToast();

   // Painel de etapas nas telas < lg (no desktop a sidebar é fixa)
   const [sidebarOpen, setSidebarOpen] = useState(false);
   const contentRef = useRef<HTMLDivElement>(null);
   // Janela que cresce para lg com o painel aberto: a coluna fixa assume
   const abaixoDeLg = useAbaixoDe("lg");
   useEffect(() => {
      if (!abaixoDeLg) setSidebarOpen(false);
   }, [abaixoDeLg]);

   const {
      canCreate,
      canDelete,
      saveMutation,
      updateMutation,
      deleteMutation,
      handleSave,
      saveAttempted,
   } = useMissaoActions({ draft, mode });
   const {
      dialog: confirmDialog,
      open: openConfirm,
      close: closeConfirm,
      confirm: confirmAction,
      config: confirmConfig,
   } = useConfirmDialog({ deleteMutation });

   const dirty = isDirty(draft);

   // Segue ligado durante o envio, que ainda pode falhar. No sucesso a
   // navegação é pelo router, que o guarda não intercepta.
   useUnsavedChangesGuard({ enabled: dirty });

   // Em edição sem mudanças, salvar seria um PUT redundante
   const saveDisabled = mode === "edit" && !dirty;

   useSaveShortcut({
      onSave: handleSave,
      disabled:
         saveDisabled ||
         saveMutation.isPending ||
         updateMutation.isPending ||
         deleteMutation.isPending,
   });

   const missaoLabel =
      mode === "new"
         ? "Nova Missão"
         : (draft.titulo ??
           (draft.serverId != null ? `Missão #${draft.serverId}` : "Missão"));

   const selectedEtapa =
      draft.selectedLocalId != null
         ? draft.etapas.find((e) => e.localId === draft.selectedLocalId)
         : null;

   const sidebarEtapas: SidebarEtapa[] = useMemo(
      () =>
         draft.etapas.map((e, idx) => {
            const etapaTotals = selectEtapaTotals(e);
            return {
               localId: e.localId,
               numero: String(idx + 1).padStart(2, "0"),
               data: e.form.data,
               origem: e.form.origem || "----",
               destino: e.form.destino || "----",
               anv: e.form.anv,
               depHora: e.form.dep || "--:--",
               arrHora: e.form.arr || "--:--",
               tvooMin: etapaTotals.tvoo,
               status: e.status,
               sagem: e.form.sagem,
               parte1: e.form.parte1,
               selected: e.localId === draft.selectedLocalId,
               isModified: e.dirty && e.serverId !== null,
               isNew: mode === "edit" && e.serverId === null,
            };
         }),
      [draft.etapas, draft.selectedLocalId, mode]
   );

   function handleCancel() {
      if (dirty) {
         openConfirm({ kind: "cancel" });
         return;
      }
      voltar();
   }

   // Fechar o painel junto é inócuo no desktop e necessário no mobile,
   // onde a sidebar cobre o conteúdo recém-selecionado
   const handleAddEtapa = useCallback(() => {
      dispatch({ type: "ADD_ETAPA" });
      contentRef.current?.scrollTo({ top: 0 });
      setSidebarOpen(false);
   }, [dispatch]);

   const handleSelectEtapa = useCallback(
      (localId: string) => {
         dispatch({ type: "SELECT_ETAPA", payload: { localId } });
         // outra etapa começa do topo, e não na rolagem da anterior
         contentRef.current?.scrollTo({ top: 0 });
         setSidebarOpen(false);
      },
      [dispatch]
   );

   const handleRemoveEtapa = useCallback(
      (localId: string) => {
         if (draft.etapas.length <= 1) {
            push({
               type: "warning",
               title: "Atenção",
               message: "Missão precisa ter pelo menos 1 etapa",
            });
            return;
         }
         openConfirm({ kind: "removeEtapa", localId });
      },
      [draft.etapas.length, push, openConfirm]
   );

   const handleDeleteMissao = useCallback(() => {
      setSidebarOpen(false);
      openConfirm({ kind: "deleteMissao" });
   }, [openConfirm]);

   const handleRevert = useCallback(() => {
      openConfirm({ kind: "revert" });
   }, [openConfirm]);

   const handleTituloChange = useCallback(
      (value: string) => {
         dispatch({
            type: "SET_MISSAO_FIELD",
            payload: { field: "titulo", value: value || null },
         });
      },
      [dispatch]
   );

   const handleObsChange = useCallback(
      (value: string) => {
         dispatch({
            type: "SET_MISSAO_FIELD",
            payload: { field: "obs", value: value || null },
         });
      },
      [dispatch]
   );

   const selectedSidebarEtapa = selectedEtapa
      ? sidebarEtapas.find((s) => s.localId === selectedEtapa.localId)
      : null;

   // O título da missão fica na sidebar, que no mobile vive num painel: o
   // eyebrow mantém à vista de qual missão é a etapa
   const missaoEyebrow = draft.titulo ? `Missão ${draft.titulo}` : missaoLabel;

   const headerTitle = selectedEtapa
      ? `Etapa ${selectedSidebarEtapa?.numero ?? "—"}`
      : missaoLabel;

   const indice = draft.etapas.findIndex(
      (e) => e.localId === draft.selectedLocalId
   );
   const irPara = (i: number) => {
      const destino = draft.etapas[i];
      return destino && (() => handleSelectEtapa(destino.localId));
   };

   const headerNode = (
      <MissaoHeader
         title={headerTitle}
         eyebrow={selectedEtapa ? missaoEyebrow : undefined}
         titleSuffix={
            selectedEtapa
               ? `/${String(sidebarEtapas.length).padStart(2, "0")}`
               : undefined
         }
         titleBadge={
            selectedEtapa ? (
               <EtapaStatusBadge status={selectedEtapa.status} size="sm" />
            ) : undefined
         }
         onBack={handleCancel}
         onSave={handleSave}
         onRevert={handleRevert}
         onDeleteEtapa={
            // etapa nova some só do rascunho; a persistida vira delete_ids
            // no PUT, que exige `delete`
            selectedEtapa && (selectedEtapa.serverId === null || canDelete)
               ? () => handleRemoveEtapa(selectedEtapa.localId)
               : undefined
         }
         navegacao={
            selectedEtapa && draft.etapas.length > 1
               ? { anterior: irPara(indice - 1), proxima: irPara(indice + 1) }
               : undefined
         }
         onOpenSidebar={() => setSidebarOpen(true)}
         dirty={dirty}
         isSaving={saveMutation.isPending || updateMutation.isPending}
         saveDisabled={saveDisabled}
      />
   );

   const sidebarNode = (
      <MissaoSidebar
         tituloMissao={missaoLabel}
         tituloValue={draft.titulo}
         obsValue={draft.obs}
         etapas={sidebarEtapas}
         onAddEtapa={canCreate ? handleAddEtapa : undefined}
         onSelectEtapa={handleSelectEtapa}
         onTituloChange={handleTituloChange}
         onObsChange={handleObsChange}
         // o DELETE da missão exige `delete` na rota
         onDeleteMissao={
            mode === "edit" && draft.serverId && canDelete
               ? handleDeleteMissao
               : undefined
         }
      />
   );

   return (
      <>
         <MissaoEditorLayout
            header={headerNode}
            sidebar={sidebarNode}
            contentRef={contentRef}
            content={
               draft.selectedLocalId == null ? (
                  <EmptyEtapaPlaceholder />
               ) : (
                  <EtapaContent
                     localId={draft.selectedLocalId}
                     showErrors={saveAttempted}
                  />
               )
            }
         />
         <Dialog open={sidebarOpen} onOpenChange={setSidebarOpen}>
            {/* Embaixo e na largura toda até lg; o `Dialog` só faz isso
                abaixo de md */}
            <DialogContent className="h-[78dvh] overflow-hidden rounded-b-none md:-mx-4 md:-mb-4 md:w-auto md:max-w-none md:flex-1 md:self-end md:data-starting-style:translate-y-full md:data-starting-style:scale-100">
               <DialogHeader className="items-center px-3.5 py-1.5">
                  <DialogTitle className="flex h-8 items-center gap-2 text-xs font-semibold text-gray-700 sm:text-xs">
                     <HiMenuAlt2 aria-hidden className="size-4" />
                     Etapas da missão
                  </DialogTitle>
               </DialogHeader>
               <div className="min-h-0 flex-1">{sidebarNode}</div>
            </DialogContent>
         </Dialog>
         {confirmConfig && (
            <ConfirmModal
               show={confirmDialog !== null}
               onClose={closeConfirm}
               onConfirm={confirmAction}
               title={confirmConfig.title}
               description={confirmConfig.message}
               confirmButtonText={confirmConfig.confirmLabel}
               isLoading={
                  confirmDialog?.kind === "deleteMissao" &&
                  deleteMutation.isPending
               }
            />
         )}
      </>
   );
}
