"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Alert, Button } from "flowbite-react";
import { ComissWithMiss } from "services/routes/cegep/comiss";
import { Missao } from "services/routes/cegep/missoes";
import { PagamentoRecord } from "services/routes/cegep/financeiro";
import { MdOutlineEdit, MdDeleteOutline } from "react-icons/md";
import { HiDocumentText, HiExclamation } from "react-icons/hi";
import { RiFileExcel2Fill } from "react-icons/ri";
import { PermBased } from "@/app/(home)/hooks/usePermBased";
import { UserMissionDetailModal } from "../../components/UserMissionDetailModal";
import { ComissMilitarCard } from "./detail/ComissMilitarCard";
import { ComissDocumentos } from "./detail/ComissDocumentos";
import { ComissDatasValores } from "./detail/ComissDatasValores";
import { ComissStatusCards } from "./detail/ComissStatusCards";
import { ComissMetricas } from "./detail/ComissMetricas";
import { ComissMissoesList } from "./detail/ComissMissoesList";
import { DeleteComissModal } from "./detail/DeleteComissModal";
import { useComissExport } from "./detail/useComissExport";
import { useComissDelete } from "./detail/useComissDelete";
import { DetailHeader } from "@/components/header/DetailHeader";
import { HeaderAction } from "@/components/header/HeaderAction";

interface ComissPageProps {
   detail: ComissWithMiss;
   onEdit: () => void;
   onClose: () => void;
}

export function ComissPage({ detail, onEdit, onClose }: ComissPageProps) {
   const comiss = detail;
   const router = useRouter();

   const [showMissionModal, setShowMissionModal] = useState(false);
   const [selectedMission, setSelectedMission] =
      useState<PagamentoRecord | null>(null);

   const { exportSheet, exportDocx, exporting } = useComissExport(comiss);
   const del = useComissDelete(comiss, onClose);

   const semMissoes = !comiss.missoes?.length;

   const handleShowDetail = (m: Missao) => {
      setSelectedMission({
         user_mis: {
            id: comiss.user.id,
            p_g: comiss.user.posto.mid,
            sit: "c",
            user: comiss.user,
         },
         missao: m,
      } as PagamentoRecord);
      setShowMissionModal(true);
   };

   return (
      <>
         <div className="flex w-full justify-center">
            <div className="flex w-full max-w-7xl flex-col gap-2">
               <DetailHeader
                  backHref="/cegep/comiss"
                  backLabel="Comissionamentos"
                  onBack={onClose}
                  eyebrow="Comissionamentos"
                  title="Comissionamento"
               >
                  <PermBased resource="cegep.comiss" requiredPerm="create">
                     <HeaderAction
                        size="xs"
                        variant="outline"
                        icon={RiFileExcel2Fill}
                        iconClassName="text-green-600"
                        label="Planilha"
                        busy={exporting === "sheet"}
                        busyLabel="Exportando…"
                        onClick={exportSheet}
                        disabled={
                           semMissoes || del.isDeleting || exporting !== null
                        }
                     />
                     <HeaderAction
                        size="xs"
                        variant="outline"
                        icon={HiDocumentText}
                        iconClassName="text-blue-600"
                        label="Apostila"
                        busy={exporting === "docx"}
                        busyLabel="Exportando…"
                        onClick={exportDocx}
                        disabled={
                           semMissoes || del.isDeleting || exporting !== null
                        }
                     />
                  </PermBased>
                  <PermBased resource="cegep.comiss" requiredPerm="update">
                     <div className="hidden h-6 w-px bg-slate-200 sm:block" />
                     <HeaderAction
                        size="xs"
                        icon={MdOutlineEdit}
                        label="Editar"
                        onClick={onEdit}
                        disabled={del.isDeleting}
                     />
                  </PermBased>
               </DetailHeader>

               {/* Identidade do militar — independente */}
               <ComissMilitarCard comiss={comiss} />

               {/* Integridade dos valores computados (verificada no backend) */}
               {/* Vermelho só se alguma missão tem a estrutura do cache inválida
                   (mesma convenção do SituacaoCustoAviso); o resto é âmbar. */}
               {comiss.cache_inconsistente && (
                  <Alert
                     className="p-3.5 text-xs"
                     color={
                        comiss.missoes?.some(
                           (m) => m.situacao_custo === "estrutura_invalida"
                        )
                           ? "failure"
                           : "warning"
                     }
                     icon={HiExclamation}
                     role="status"
                  >
                     Os valores deste comissionamento podem estar
                     desatualizados.
                  </Alert>
               )}

               <ComissDocumentos
                  docProp={comiss.doc_prop}
                  docAut={comiss.doc_aut}
                  docEnc={comiss.doc_enc}
               />

               <ComissDatasValores comiss={comiss} />

               <ComissStatusCards
                  status={comiss.status}
                  modulo={comiss.modulo}
                  dep={comiss.dep}
               />

               <ComissMetricas comiss={comiss} />

               <ComissMissoesList
                  comiss={comiss}
                  onShowDetail={handleShowDetail}
                  onNavigate={(missaoId) =>
                     router.push(`/cegep/missoes/${missaoId}`)
                  }
               />

               {/* Exclusão fora da barra de comandos: ao lado de Editar, e só
                  com ícone no mobile, foi quase acionada sem querer. Aqui
                  fica no fim da página, isolada das ações do dia a dia. */}
               <PermBased resource="cegep.comiss" requiredPerm="delete">
                  <section className="flex flex-col gap-3 rounded border border-red-200 bg-white px-3 py-2 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:px-4">
                     <div className="min-w-0">
                        <h2 className="text-sm font-semibold text-slate-900">
                           Excluir comissionamento
                        </h2>
                        <p className="text-xs text-slate-600">
                           Não pode ser desfeito. Antes de confirmar, você vê as
                           missões vinculadas.
                        </p>
                     </div>
                     <Button
                        color="light"
                        size="xs"
                        aria-label="Excluir comissionamento"
                        onClick={del.open}
                        disabled={del.isDeleting}
                        className="shrink-0"
                     >
                        <span className="flex items-center gap-2 text-red-600">
                           <MdDeleteOutline className="size-4" />
                           Excluir
                        </span>
                     </Button>
                  </section>
               </PermBased>
            </div>
         </div>

         <DeleteComissModal
            show={del.isOpen}
            comiss={comiss}
            deletePreview={del.deletePreview}
            isDeleting={del.isDeleting}
            onConfirm={del.submit}
            onRecheck={del.recheck}
            verifiedAt={del.verifiedAt}
            onCancel={del.cancel}
         />

         <UserMissionDetailModal
            show={showMissionModal}
            onClose={() => setShowMissionModal(false)}
            record={selectedMission}
         />
      </>
   );
}
