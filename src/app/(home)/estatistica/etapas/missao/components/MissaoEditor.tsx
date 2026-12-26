"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Drawer } from "flowbite-react";
import { HiMenuAlt2, HiX } from "react-icons/hi";

import {
   useMissaoDraft,
   useMissaoDraftDispatch,
} from "../context/MissaoDraftContext";
import { selectEtapaTotals } from "../context/selectors";
import { isDirty } from "../context/serialization";
import { useVoltar } from "@/hooks/useVoltar";
import { useToast } from "@/app/context/toast";
import { formatDateFull, isoDateToShort } from "@/../utils/dateHandler";

import { ConfirmModal } from "@/components/ui/ConfirmModal";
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

   // Drawer da sidebar nas telas < lg (no desktop a sidebar é fixa)
   const [sidebarOpen, setSidebarOpen] = useState(false);
   const contentRef = useRef<HTMLDivElement>(null);

   // O drawer precisa sair do wrapper de PageTransition: ele carrega um
   // `translate` residual (translate-y-0), e no CSS moderno qualquer `translate`
   // != none cria bloco contêiner para descendentes `position: fixed`. Preso ali,
   // o drawer se ancorava 60px abaixo do topo, vazava a viewport e injetava
   // rolagem espúria no <main> mesmo fechado.
   const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
   useEffect(() => {
      setPortalTarget(document.body);
   }, []);

   // O Drawer do Flowbite 0.12 não move nem prende o foco: sem isto, abrir o
   // painel deixa o teclado passeando pelo formulário atrás dele
   const drawerCloseRef = useRef<HTMLButtonElement>(null);
   useEffect(() => {
      if (sidebarOpen) drawerCloseRef.current?.focus();
   }, [sidebarOpen]);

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

   // Fechar o drawer junto é inócuo no desktop e necessário no mobile,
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

   // O título da missão fica na sidebar, que no mobile vive num drawer: o
   // eyebrow mantém à vista de qual missão é a etapa
   const missaoEyebrow = draft.titulo ? `Missão ${draft.titulo}` : missaoLabel;

   const headerTitle = selectedEtapa
      ? `Etapa ${selectedSidebarEtapa?.numero ?? "—"}`
      : missaoLabel;

   const subtitleAriaLabel = selectedEtapa
      ? [
           `Etapa ${selectedSidebarEtapa?.numero}`,
           selectedEtapa.form.origem &&
              selectedEtapa.form.destino &&
              `de ${selectedEtapa.form.origem} para ${selectedEtapa.form.destino}`,
           selectedEtapa.form.data &&
              `em ${formatDateFull(selectedEtapa.form.data)}`,
           selectedEtapa.form.dep &&
              selectedEtapa.form.arr &&
              `das ${selectedEtapa.form.dep} às ${selectedEtapa.form.arr}`,
           selectedEtapa.form.anv && `aeronave ${selectedEtapa.form.anv}`,
        ]
           .filter(Boolean)
           .join(", ")
      : undefined;

   const subtitleTags = selectedEtapa ? (
      <div
         className="flex flex-wrap items-center gap-x-2 gap-y-1 sm:gap-x-3"
         role="group"
         aria-label={subtitleAriaLabel}
      >
         <span className="font-mono text-xs font-semibold tracking-wide text-gray-700">
            {selectedEtapa.form.origem || "----"}
            <span className="mx-1 text-gray-400">→</span>
            {selectedEtapa.form.destino || "----"}
         </span>
         {selectedEtapa.form.data && (
            <>
               <span aria-hidden className="text-gray-300">
                  ·
               </span>
               {/* sem o ano no mobile: com ele o ANV quebrava de linha */}
               <span className="text-xs text-gray-500 tabular-nums">
                  <span className="sm:hidden">
                     {isoDateToShort(selectedEtapa.form.data)}
                  </span>
                  <span className="hidden sm:inline">
                     {formatDateFull(selectedEtapa.form.data)}
                  </span>
               </span>
            </>
         )}
         {selectedEtapa.form.dep && selectedEtapa.form.arr && (
            <>
               <span aria-hidden className="text-gray-300">
                  ·
               </span>
               <span className="text-xs text-gray-500 tabular-nums">
                  {selectedEtapa.form.dep}–{selectedEtapa.form.arr}
               </span>
            </>
         )}
         {selectedEtapa.form.anv && (
            <>
               <span aria-hidden className="text-gray-300">
                  ·
               </span>
               <span className="text-xs font-semibold text-gray-500 tabular-nums">
                  <span className="mr-1 text-[10px] font-bold tracking-wider text-gray-500">
                     ANV
                  </span>
                  {selectedEtapa.form.anv}
               </span>
            </>
         )}
      </div>
   ) : undefined;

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
         subtitleTags={subtitleTags}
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
         {/* Sidebar em drawer nas telas < lg (no desktop ela é coluna fixa).
             Conteúdo montado apenas quando aberto para não deixar inputs
             duplicados focáveis fora da tela */}
         {portalTarget &&
            createPortal(
               <Drawer
                  open={sidebarOpen}
                  onClose={() => setSidebarOpen(false)}
                  position="left"
                  aria-label="Etapas da missão"
                  // Abaixo do navbar (z-50): ancorado em top-0 o
                  // cabeçalho do drawer ficava por baixo dele e o X não recebia
                  // nem clique nem toque
                  className="top-(--altura-topo) flex h-[calc(100dvh-var(--altura-topo))] w-72 max-w-[calc(100vw-(--spacing(4)))] flex-col overflow-hidden p-0 lg:hidden"
               >
                  {/* Header próprio em vez do DrawerHeader do Flowbite: o dele
                      é um <h5> fixo, que quebra a ordem de headings (h2 → h5) */}
                  <div className="flex shrink-0 items-center justify-between gap-2 border-b border-gray-200 px-3.5 py-2">
                     <h2 className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                        <HiMenuAlt2 aria-hidden className="h-4 w-4" />
                        Etapas da missão
                     </h2>
                     <button
                        ref={drawerCloseRef}
                        type="button"
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Fechar painel de etapas"
                        className="focus-visible:outline-primary-500 grid size-8 shrink-0 place-items-center rounded-full text-gray-500 transition hover:bg-gray-100 hover:text-gray-700 focus-visible:outline-2"
                     >
                        <HiX className="h-5 w-5" />
                     </button>
                  </div>
                  {sidebarOpen && (
                     <div className="min-h-0 flex-1">{sidebarNode}</div>
                  )}
               </Drawer>,
               portalTarget
            )}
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
