"use client";

import { Button } from "@/components/ui/button";
import { MdDeleteOutline } from "react-icons/md";
import { Missao } from "services/routes/cegep/missoes";
import { PermBased } from "@/app/(home)/hooks/usePermBased";
import { useMissionForm } from "../hooks/useMissionForm";
import {
   confirmarSaida,
   useUnsavedChangesGuard,
} from "@/hooks/useUnsavedChangesGuard";
import { MissionHeader } from "./MissionHeader";
import { MissionActionBar } from "./MissionActionBar";
import { ValidationModal } from "@/app/(home)/cegep/components/ValidationModal";
import { ErrorModal } from "../registros/components/missionDetail/errorModal";
import { DeleteMissionModal } from "../registros/components/missionDetail/deleteMissionModal";
import { EtiquetasSection } from "./sections/EtiquetasSection";
import { DocumentoSection } from "./sections/DocumentoSection";
import { DescricaoSection } from "./sections/DescricaoSection";
import { ClassificacaoSection } from "./sections/ClassificacaoSection";
import { PeriodoSection } from "./sections/PeriodoSection";
import { ObservacoesSection } from "./sections/ObservacoesSection";
import { PernoitesSection } from "./sections/PernoitesSection";
import { MilitaresSection } from "./sections/MilitaresSection";
import { SituacaoCustoAviso } from "../../components/SituacaoCustoAviso";
import { CustoMissao } from "./custos/CustoMissao";

interface MissionPageProps {
   missao?: Missao | null;
   initialEdit: boolean;
   onClose: () => void;
   onClone?: () => void;
   /** Recarregando a missão com os dados antigos em tela (refetch). */
   atualizando?: boolean;
}

export function MissionPage({
   missao,
   initialEdit,
   onClose,
   onClone,
   atualizando = false,
}: MissionPageProps) {
   const form = useMissionForm({ missao, initialEdit, onClose, onClone });

   // Vale também durante o envio, que ainda pode falhar. No sucesso, o hook
   // desliga o `editMode` e chama `onClose` direto, sem passar por aqui.
   const sujo = form.editMode && form.isChanged;
   // Cobre fechar aba, recarregar e clique em link. O voltar é um `<button>`,
   // fora do alcance do guarda: confirma no próprio `handleBack`.
   useUnsavedChangesGuard({ enabled: sujo });

   function handleBack() {
      if (!confirmarSaida()) return;
      onClose();
   }

   return (
      <>
         {form.showErrorModal && (
            <ErrorModal
               show={form.showErrorModal}
               onClose={() => form.setShowErrorModal(false)}
               errorMessage={form.errorMessage}
               errorTitle="Erro"
            />
         )}
         {form.showDeleteModal && (
            <DeleteMissionModal
               show={form.showDeleteModal}
               onClose={() => form.setShowDeleteModal(false)}
               onConfirm={form.handleDelete}
               isDeleting={form.isDeleting}
               missionInfo={{
                  tipoDoc: form.tipoDoc,
                  nDoc: form.nDoc,
                  desc: form.desc,
               }}
            />
         )}
         {form.showValidationModal && (
            <ValidationModal
               show={form.showValidationModal}
               errors={form.validationErrors}
               onClose={() => form.setShowValidationModal(false)}
            />
         )}

         <div className="flex w-full justify-center">
            <div className="flex w-full max-w-7xl flex-col gap-2">
               <MissionHeader
                  tipoDoc={form.tipoDoc}
                  nDoc={form.nDoc}
                  isNew={form.isNew}
                  situacaoCusto={missao?.situacao_custo}
                  onBack={handleBack}
                  // Valor só na visualização de missão gravada: na edição o
                  // cache não reflete o que está sendo digitado, e missão
                  // nova/clone ainda não tem custo apurado.
                  custo={
                     !form.editMode && !form.isNew && missao?.custos ? (
                        <CustoMissao
                           // Outra missão (navegação entre detalhes) começa
                           // com prévia e painel fechados.
                           key={missao.id}
                           custos={missao.custos}
                           atualizando={atualizando}
                           pernoitesMissao={missao.pernoites ?? []}
                        />
                     ) : undefined
                  }
                  actions={
                     <MissionActionBar
                        editMode={form.editMode}
                        isNew={form.isNew}
                        podeSalvar={form.podeSalvar}
                        isLoading={form.isLoading}
                        onEdit={() => form.setEditMode(true)}
                        onCancelEdit={form.handleCancelEdit}
                        onSave={form.handleSave}
                        onClone={onClone ? form.handleClone : undefined}
                     />
                  }
               />

               {/* Travado no envio: o sucesso fecha a edição e descartaria o
                   que fosse digitado depois do clique. */}
               <fieldset
                  disabled={form.isLoading}
                  className="min-w-0 space-y-2"
               >
                  <SituacaoCustoAviso situacao={missao?.situacao_custo} />

                  <EtiquetasSection
                     etiquetasMissao={form.etiquetasMissao}
                     editMode={form.editMode}
                     setEtiquetas={form.setEtiquetasMissao}
                     onEditada={form.editarEtiqueta}
                     onExcluida={form.excluirEtiqueta}
                  />

                  <DocumentoSection
                     tipoDoc={form.tipoDoc}
                     setTipoDoc={form.setTipoDoc}
                     nDoc={form.nDoc}
                     setNDoc={form.setNDoc}
                     editMode={form.editMode}
                  />

                  <DescricaoSection
                     desc={form.desc}
                     setDesc={form.setDesc}
                     editMode={form.editMode}
                  />

                  <ClassificacaoSection
                     tipo={form.tipo}
                     setTipo={form.setTipo}
                     ind={form.ind}
                     setInd={form.setInd}
                     internacional={form.internacional}
                     setInternacional={form.setInternacional}
                     enviando={form.isLoading}
                     editMode={form.editMode}
                  />

                  <PeriodoSection
                     afast={form.afast}
                     setAfast={form.setAfast}
                     regres={form.regres}
                     setRegres={form.setRegres}
                     acrecDesloc={form.acrecDesloc}
                     setAcrecDesloc={form.setAcrecDesloc}
                     enviando={form.isLoading}
                     editMode={form.editMode}
                  />

                  <ObservacoesSection
                     obs={form.obs}
                     setObs={form.setObs}
                     editMode={form.editMode}
                  />

                  <PernoitesSection
                     sortedPnts={form.sortedPnts}
                     pnts={form.pnts}
                     setPnts={form.setPnts}
                     afast={form.afast}
                     regres={form.regres}
                     editMode={form.editMode}
                     regraMeiaDiaria={form.regraMeiaDiaria}
                     internacional={form.internacional}
                     comDiaria={form.mils.some((m) => m.sit !== "g")}
                  />

                  <MilitaresSection
                     mils={form.mils}
                     setMils={form.setMils}
                     periodo={form.periodo}
                     consulta={form.consultaPostos}
                     editMode={form.editMode}
                  />
               </fieldset>

               {/* Exclusão fora da barra de comandos, no fim da página e só
                  na visualização de uma missão existente — mesmo padrão do
                  detalhe do comissionamento. */}
               {!form.editMode && !form.isNew && (
                  <PermBased resource="cegep.missoes" requiredPerm="delete">
                     <section className="flex flex-col gap-3 rounded border border-red-200 bg-white px-3 py-2.5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-4">
                        <div className="min-w-0">
                           <h2 className="text-sm font-semibold text-slate-900">
                              Excluir missão
                           </h2>
                           <p className="text-xs text-slate-600">
                              Não pode ser desfeito. Antes de confirmar, você vê
                              os dados da missão.
                           </p>
                        </div>
                        <Button
                           variant="outline"
                           size="xs"
                           aria-label="Excluir missão"
                           onClick={() => form.setShowDeleteModal(true)}
                           className="text-red-700"
                        >
                           <MdDeleteOutline aria-hidden />
                           Excluir
                        </Button>
                     </section>
                  </PermBased>
               )}
            </div>
         </div>
      </>
   );
}
