"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useVoltar } from "@/hooks/useVoltar";
import clsx from "clsx";
import { HiCalendar, HiPlus } from "react-icons/hi";

import { useUnsavedChangesGuard } from "@/hooks/useUnsavedChangesGuard";
import { useToast } from "@/app/context/toast";
import {
   useDeleteEtapa,
   useDeleteMissaoComEtapas,
} from "@/hooks/queries/useEtapas";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { EtapaStatusBadge } from "@/app/(home)/estatistica/etapas/missao/components/EtapaStatusBadge";
import {
   focarConteudoSePerdido,
   MissaoEditorLayout,
} from "@/app/(home)/estatistica/etapas/missao/components/MissaoEditorLayout";
import { MissaoHeader } from "@/app/(home)/estatistica/etapas/missao/components/MissaoHeader";
import { MissaoSidebarPainel } from "@/app/(home)/estatistica/etapas/missao/components/MissaoSidebarPainel";
import { useSaveShortcut } from "@/app/(home)/estatistica/etapas/missao/hooks/useSaveShortcut";
import type { MissaoComEtapasDetail } from "services/routes/estatistica/etapas";
import { useSimuladorMissaoDraft } from "../hooks/useSimuladorMissaoDraft";
import { formatPilotNames, sortPilotos } from "../../helpers/sessoes";
import { SESSAO_LABEL } from "../../helpers/itemLabel";
import { SimuladorMissaoSidebar } from "./SimuladorMissaoSidebar";
import { SimuladorSessaoForm } from "./SimuladorSessaoForm";
import { SessaoSecoesSkeleton } from "./SimuladorEditorSkeleton";

interface SimuladorMissaoEditorProps {
   missao: MissaoComEtapasDetail;
   initialEtapaId?: number;
   canCreate: boolean;
   canDelete: boolean;
   isFetching: boolean;
}

export function SimuladorMissaoEditor({
   missao,
   initialEtapaId,
   canCreate,
   canDelete,
   isFetching,
}: SimuladorMissaoEditorProps) {
   const router = useRouter();
   const { voltar } = useVoltar("/instrucao/simulador");
   const { push } = useToast();
   const deleteEtapa = useDeleteEtapa();
   const deleteMissao = useDeleteMissaoComEtapas();
   const deletingRef = useRef(false);
   const deletedRef = useRef(false);
   const contentRef = useRef<HTMLDivElement>(null);
   const [sidebarOpen, setSidebarOpen] = useState(false);
   const [confirmar, setConfirmar] = useState<
      "sair" | "desfazer" | "sessao" | "missao" | null
   >(null);
   // Depois de um salvar recusado, os campos que faltam ficam apontados
   const [tentouSalvar, setTentouSalvar] = useState(false);
   const editor = useSimuladorMissaoDraft(missao, initialEtapaId);
   const { draft, selected, form, dirty, isSaving } = editor;
   // Só para o TEXTO do aviso: quem decide se a missão foi removida é a
   // resposta do DELETE (`missao_removida`), porque esta contagem pode estar
   // defasada (outra pessoa criou ou excluiu sessões).
   const isUltimaEtapa =
      selected?.serverId != null && draft.initialEtapaServerIds.length === 1;
   const isBusy =
      isSaving ||
      deleteEtapa.isPending ||
      deleteMissao.isPending ||
      deletedRef.current;
   const pilotsById = new Map(
      draft.etapas.flatMap((e) =>
         e.assignedTrips.map(
            (p) =>
               [
                  p.tripId,
                  {
                     trip_id: p.tripId,
                     p_g: p.pGraduacao,
                     nome_guerra: p.nomeGuerra,
                     ant: p.ant,
                     ult_promo: p.ult_promo,
                     ant_rel: p.ant_rel,
                     trig: p.trig,
                  },
               ] as const
         )
      )
   );
   const pilotos = sortPilotos([...pilotsById.values()]);
   const pilotNames = formatPilotNames(pilotos).toUpperCase();
   const trigramas = pilotos
      .map((p) => p.trig)
      .join(" · ")
      .toUpperCase();

   const mostrarNaUrl = (serverId?: number | null) =>
      router.replace(
         `/instrucao/simulador/missao/${missao.id}${serverId ? `?etapa=${serverId}` : ""}`,
         { scroll: false }
      );
   const selectEtapa = (localId: string) => {
      if (isBusy || deletingRef.current) return;
      editor.select(localId);
      setSidebarOpen(false);
      contentRef.current?.scrollTo({ top: 0 });
      mostrarNaUrl(draft.etapas.find((e) => e.localId === localId)?.serverId);
   };
   const addEtapa = () => {
      if (!canCreate || isBusy || deletingRef.current) return;
      editor.add();
      setSidebarOpen(false);
      contentRef.current?.scrollTo({ top: 0 });
      mostrarNaUrl();
   };
   // A resposta do PUT já confirma os IDs e limpa os baselines; a invalidação
   // da mutation faz o refetch, reconciliado quando chega como nova `missao`.
   const handleSave = async () => {
      if (isBusy || deletingRef.current || !dirty || editor.isLoadingData)
         return;
      const recusa = editor.isDataError
         ? editor.dataErrorMessage
         : editor.blockedReason;
      if (recusa) {
         if (!editor.isDataError && editor.blockedLocalId) {
            setTentouSalvar(true);
            selectEtapa(editor.blockedLocalId);
         }
         push({ type: "warning", title: "Atenção", message: recusa });
         return;
      }
      if (await editor.save()) {
         setTentouSalvar(false);
         focarConteudoSePerdido(contentRef);
      }
   };
   const handleRevert = () => {
      const fica = editor.revert();
      setConfirmar(null);
      setTentouSalvar(false);
      contentRef.current?.scrollTo({ top: 0 });
      mostrarNaUrl(fica?.serverId);
   };
   const handleDelete = async () => {
      if (!selected || isBusy || deletingRef.current) return;
      if (selected.serverId === null) {
         editor.remove(selected.localId);
         setConfirmar(null);
         return;
      }
      try {
         deletingRef.current = true;
         const result = await deleteEtapa.mutateAsync({
            id: selected.serverId,
            missaoId: missao.id,
         });
         setConfirmar(null);
         // 404: outra pessoa já excluiu a sessão. O efeito é o pedido, então
         // sai do rascunho como qualquer exclusão persistida.
         const gone = result.ok || result.notFound;
         push({
            title: gone ? "Sucesso!" : "Erro",
            message: result.ok
               ? (result.message ?? "Sessão excluída")
               : result.notFound
                 ? "A sessão já havia sido excluída por outro usuário"
                 : (result.message ?? "Erro ao excluir sessão"),
            type: gone ? "success" : "error",
         });
         if (!gone) return;
         if (result.data?.missao_removida) {
            // Trava o editor até a navegação: um Salvar nessa janela mandaria
            // PUT contra missão apagada e o guard de alterações não salvas
            // pediria confirmação para sair de algo que não existe mais.
            deletedRef.current = true;
            setSidebarOpen(false);
            router.push("/instrucao/simulador");
            return;
         }
         editor.remove(selected.localId, true);
         // A URL ainda apontava a sessão excluída; o rascunho já selecionou
         // a vizinha.
         mostrarNaUrl();
      } catch (error) {
         setConfirmar(null);
         push({
            title: "Erro",
            message:
               error instanceof Error
                  ? error.message
                  : "Erro ao excluir sessão",
            type: "error",
         });
      } finally {
         if (!deletedRef.current) deletingRef.current = false;
      }
   };

   const handleDeleteMissao = async () => {
      if (!canDelete || isBusy || deletingRef.current) return;
      deletingRef.current = true;
      try {
         const result = await deleteMissao.mutateAsync(missao.id);
         push({
            title: result.ok ? "Sucesso!" : "Erro",
            message:
               result.message ??
               (result.ok
                  ? "Missão e sessões excluídas"
                  : "Erro ao excluir missão"),
            type: result.ok ? "success" : "error",
         });
         setConfirmar(null);
         if (result.ok) {
            deletedRef.current = true;
            setSidebarOpen(false);
            router.push("/instrucao/simulador");
         }
      } catch (error) {
         setConfirmar(null);
         push({
            title: "Erro",
            message:
               error instanceof Error
                  ? error.message
                  : "Erro ao excluir missão",
            type: "error",
         });
      } finally {
         if (!deletedRef.current) deletingRef.current = false;
      }
   };

   // Cobre fechar aba / recarregar e clique em link interno (drawer, etc).
   // O voltar e um <button>, entao o clique nele nao passa
   // pelo intercept de <a> do guard — a confirmacao roda no proprio onBack.
   useUnsavedChangesGuard({
      enabled: dirty && !deletedRef.current,
   });
   useSaveShortcut({
      onSave: handleSave,
      disabled: !dirty || isBusy || editor.isLoadingData || confirmar !== null,
   });

   const indice = draft.etapas.findIndex(
      (e) => e.localId === draft.selectedLocalId
   );
   const irPara = (i: number) => {
      const destino = draft.etapas[i];
      return destino && (() => selectEtapa(destino.localId));
   };
   const renderSidebar = () => (
      <SimuladorMissaoSidebar
         pilotNames={pilotNames}
         etapas={draft.etapas}
         selectedLocalId={draft.selectedLocalId}
         obs={draft.obs ?? ""}
         canCreate={canCreate}
         disabled={isBusy}
         onObsChange={editor.setObs}
         onSelectEtapa={selectEtapa}
         onAddEtapa={addEtapa}
         onDeleteMissao={
            canDelete
               ? () => {
                    setSidebarOpen(false);
                    setConfirmar("missao");
                 }
               : undefined
         }
      />
   );

   return (
      <>
         <div
            className={clsx("transition-opacity", isFetching && "opacity-50")}
         >
            <MissaoEditorLayout
               contentRef={contentRef}
               sidebarClassName="w-88"
               sidebar={renderSidebar()}
               header={
                  <MissaoHeader
                     itemLabel={SESSAO_LABEL}
                     voltarPara={{
                        href: "/instrucao/simulador",
                        label: "Simulador",
                     }}
                     title={
                        selected
                           ? `Sessão ${String(indice + 1).padStart(2, "0")}`
                           : "Missão de simulador"
                     }
                     titleSuffix={
                        selected
                           ? `/${String(draft.etapas.length).padStart(2, "0")}`
                           : undefined
                     }
                     titleBadge={
                        selected ? (
                           <EtapaStatusBadge
                              status={draft.etapas[indice].status}
                           />
                        ) : undefined
                     }
                     eyebrow={pilotNames}
                     eyebrowCurto={trigramas || undefined}
                     dirty={dirty}
                     isSaving={isBusy}
                     saveDisabled={!dirty}
                     saveBloqueado={editor.isLoadingData}
                     onSave={handleSave}
                     onBack={() => (dirty ? setConfirmar("sair") : voltar())}
                     onRevert={() => setConfirmar("desfazer")}
                     onOpenSidebar={() => setSidebarOpen(true)}
                     onDeleteEtapa={
                        selected &&
                        (selected.serverId === null ? canCreate : canDelete)
                           ? () => setConfirmar("sessao")
                           : undefined
                     }
                     navegacao={
                        selected && draft.etapas.length > 1
                           ? {
                                anterior: irPara(indice - 1),
                                proxima: irPara(indice + 1),
                             }
                           : undefined
                     }
                  />
               }
               content={
                  !selected ? (
                     <EmptyState
                        icon={HiCalendar}
                        titleAs="h2"
                        title="Nenhuma sessão cadastrada"
                        description={
                           canCreate
                              ? "Adicione a primeira sessão desta dupla."
                              : "Você não tem permissão para criar uma nova sessão."
                        }
                        action={
                           canCreate && (
                              <Button
                                 variant="outline"
                                 size="xs"
                                 onClick={addEtapa}
                                 disabled={isBusy}
                              >
                                 <HiPlus aria-hidden />
                                 Nova sessão
                              </Button>
                           )
                        }
                     />
                  ) : editor.isLoadingData ? (
                     <div
                        role="status"
                        className="flex animate-pulse flex-col gap-4"
                     >
                        <span className="sr-only">
                           Carregando dados do formulário
                        </span>
                        <SessaoSecoesSkeleton />
                     </div>
                  ) : (
                     <SimuladorSessaoForm
                        key={`${selected.localId}-${editor.formVersion}`}
                        form={form!}
                        erros={tentouSalvar ? editor.bloqueios : []}
                        disabled={isBusy}
                        preFilled={
                           selected.serverId === null && draft.etapas.length > 1
                        }
                     />
                  )
               }
            />
         </div>

         <MissaoSidebarPainel
            open={sidebarOpen}
            onOpenChange={setSidebarOpen}
            titulo="Sessões da missão"
         >
            {renderSidebar()}
         </MissaoSidebarPainel>

         <ConfirmModal
            show={confirmar === "sair"}
            title="Sair sem salvar?"
            description={
               <>
                  <p>Há mudanças não salvas nesta missão.</p>
                  <p className="mt-1 text-xs font-medium text-red-600">
                     Se sair agora, todas as alterações serão perdidas.
                  </p>
               </>
            }
            confirmButtonText="Sair sem salvar"
            onClose={() => setConfirmar(null)}
            onConfirm={() => {
               setConfirmar(null);
               voltar();
            }}
         />

         <ConfirmModal
            show={confirmar === "desfazer"}
            title="Desfazer alterações?"
            description={
               <>
                  <p>
                     Todas as alterações feitas desde a última carga serão
                     descartadas.
                  </p>
                  <p className="mt-1 text-xs font-medium text-red-600">
                     Esta ação não pode ser desfeita.
                  </p>
               </>
            }
            confirmButtonText="Desfazer"
            finalFocus={() => {
               focarConteudoSePerdido(contentRef);
               return true;
            }}
            onClose={() => setConfirmar(null)}
            onConfirm={handleRevert}
         />

         <ConfirmModal
            show={confirmar === "missao"}
            title="Excluir missão?"
            description={
               <div className="space-y-2">
                  <p>
                     A missão e todas as suas sessões serão excluídas. Esta ação
                     não pode ser desfeita.
                  </p>
                  {dirty && (
                     <p className="font-medium text-red-600">
                        As alterações e os rascunhos ainda não salvos serão
                        perdidos.
                     </p>
                  )}
               </div>
            }
            confirmButtonText="Excluir missão"
            isLoading={deleteMissao.isPending}
            onClose={() => setConfirmar(null)}
            onConfirm={handleDeleteMissao}
         />

         <ConfirmModal
            show={confirmar === "sessao"}
            title={isUltimaEtapa ? "Excluir a dupla?" : "Excluir sessão?"}
            description={
               <div className="space-y-2">
                  <p>
                     {isUltimaEtapa
                        ? "Esta é a última sessão: excluí-la apaga a dupla inteira."
                        : "Esta ação não pode ser desfeita."}
                  </p>
                  {isUltimaEtapa && dirty && (
                     <p className="font-medium text-red-600">
                        As alterações e os rascunhos ainda não salvos serão
                        perdidos.
                     </p>
                  )}
               </div>
            }
            confirmButtonText={
               isUltimaEtapa ? "Excluir a dupla" : "Excluir sessão"
            }
            isLoading={deleteEtapa.isPending}
            onClose={() => setConfirmar(null)}
            onConfirm={handleDelete}
         />
      </>
   );
}
