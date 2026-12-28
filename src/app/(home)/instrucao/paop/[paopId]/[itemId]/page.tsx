"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { FaUserGroup, FaUserPlus } from "react-icons/fa6";

import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { useToast } from "@/app/context/toast";
import { DetailHeader } from "@/components/header/DetailHeader";
import { DetailUnavailable } from "@/components/header/DetailUnavailable";
import { HeaderAction } from "@/components/header/HeaderAction";
import { FuncBadge } from "@/components/lista/FuncBadge";
import { Militar } from "@/components/lista/MilitarRow";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { EmptyState } from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { usePaop, useSetItemTripulantes } from "@/hooks/queries/usePaops";
import type { TripulanteMatriculado } from "services/routes/instrucao/paops";
import { isNotFoundError } from "utils/apiErrors";
import { formatDateFull } from "utils/dateHandler";
import { contar } from "utils/plural";
import { MatricularModal } from "../../components/MatricularModal";
import { MatriculadosTable } from "./components/MatriculadosTable";

/**
 * Um subprograma dentro do PAOP: quem está matriculado nele.
 *
 * Os dados vêm do detalhe do plano (`GET /instrucao/paops/{id}`), que a
 * listagem já carregou — a navegação reaproveita o cache em vez de pedir um
 * endpoint só para o item.
 */
export default function PaopItemPage() {
   const params = useParams<{ paopId: string; itemId: string }>();
   const paopId = Number(params.paopId);
   const itemId = Number(params.itemId);

   const { push } = useToast();
   const { hasPerm } = usePermBased();
   const podeEditar = hasPerm("instrucao.paop", "update");
   const {
      data: paop,
      isLoading,
      error,
      isError,
      isFetching,
      refetch,
   } = usePaop(paopId);
   const desmatricula = useSetItemTripulantes();

   const [matriculando, setMatriculando] = useState(false);
   const [removendo, setRemovendo] = useState<TripulanteMatriculado | null>(
      null
   );

   const item = paop?.subprogramas.find((i) => i.id === itemId);
   const voltar = paop
      ? {
           backHref: `/instrucao/paop?ano=${paop.ano}`,
           backLabel: `PAOP ${paop.ano}`,
        }
      : { backHref: "/instrucao/paop", backLabel: "PAOP" };

   // Matricular e desmatricular partem do plano em cache: só com ele atual.
   const planoAtualizado = !isError && !isFetching;
   const isBusy = desmatricula.isPending || !planoAtualizado;

   async function handleRemover() {
      const atuais = item.tripulantes.map((t) => t.trip_id);
      try {
         await desmatricula.mutateAsync({
            paopId,
            itemId,
            tripIds: atuais.filter((id) => id !== removendo.trip_id),
            tripIdsAtuais: atuais,
         });
         push({ type: "success", message: "Tripulante desmatriculado" });
         setRemovendo(null);
      } catch (err) {
         push({
            type: "error",
            message:
               err instanceof Error
                  ? err.message
                  : "Erro ao salvar as matrículas",
         });
      }
   }

   if (!isLoading && !item) {
      return (
         <DetailUnavailable
            {...voltar}
            eyebrow="PAOP"
            title="Subprograma"
            // Falha de rede não é "não encontrado": precisa da nova tentativa.
            notFound={!!paop || !error || isNotFoundError(error)}
            notFoundTitle="Subprograma não encontrado neste PAOP"
            notFoundDescription="Volte ao plano e escolha um subprograma da relação."
            errorTitle="Não foi possível carregar o subprograma"
            error={error}
            onRetry={refetch}
            retrying={isFetching}
         />
      );
   }

   const subprograma = item?.subprograma;

   return (
      <div className="space-y-2">
         {isError && item && (
            <StaleNotice
               message="Não foi possível atualizar o plano."
               onRetry={refetch}
               retrying={isFetching}
            />
         )}

         {/* Na 1ª carga o cabeçalho já está em tela; só o que vem do plano
             pulsa. */}
         <div className="overflow-hidden rounded border border-slate-200 bg-white shadow-sm">
            <DetailHeader
               embedded
               {...voltar}
               eyebrow={
                  subprograma
                     ? `PAOP ${paop.ano} · ${subprograma.codigo}`
                     : "PAOP"
               }
               title={subprograma?.descricao}
            >
               {podeEditar && (
                  <HeaderAction
                     icon={FaUserPlus}
                     label="Matricular"
                     onClick={() => setMatriculando(true)}
                     disabled={isBusy || !item}
                  />
               )}
            </DetailHeader>
            <div className="flex min-h-9 flex-wrap items-center gap-x-4 gap-y-1 bg-slate-50/70 px-4.5 py-2 text-xs text-slate-600">
               {subprograma ? (
                  <>
                     <FuncBadge func={subprograma.func} />
                     <span>{subprograma.tipo}</span>
                     <span className="tabular-nums max-sm:hidden">
                        {formatDateFull(paop.data_ini)} a{" "}
                        {formatDateFull(paop.data_fim)}
                     </span>
                     {subprograma.observacoes && (
                        <span className="min-w-0 wrap-anywhere">
                           {subprograma.observacoes}
                        </span>
                     )}
                     <span className="ml-auto tabular-nums">
                        {contar(item.tripulantes.length, [
                           "matriculado",
                           "matriculados",
                        ])}
                     </span>
                  </>
               ) : (
                  <>
                     <Skeleton className="h-5 w-11" />
                     <Skeleton className="h-4 w-20" />
                     <Skeleton className="h-4 w-40 max-sm:hidden" />
                     <Skeleton className="ml-auto h-4 w-24" />
                  </>
               )}
            </div>
         </div>

         {item?.tripulantes.length === 0 ? (
            <EmptyState
               icon={FaUserGroup}
               title="Nenhum tripulante matriculado"
               description={
                  podeEditar
                     ? "Use “Matricular” para cadastrar quem cumpre este subprograma."
                     : "Ninguém foi matriculado neste subprograma ainda."
               }
            />
         ) : (
            <MatriculadosTable
               tripulantes={item?.tripulantes}
               isBusy={isBusy}
               onRemover={podeEditar ? setRemovendo : undefined}
            />
         )}

         {matriculando && item && (
            <MatricularModal
               paopId={paopId}
               item={item}
               plano={{
                  atualizado: planoAtualizado,
                  falhou: isError,
                  buscando: isFetching,
                  tentar: refetch,
               }}
               onClose={() => setMatriculando(false)}
            />
         )}

         <ConfirmModal
            show={removendo !== null}
            title="Desmatricular tripulante?"
            description={
               removendo && (
                  <>
                     <Militar user={removendo} /> sai deste subprograma do
                     plano.
                  </>
               )
            }
            isLoading={desmatricula.isPending}
            confirmDisabled={!planoAtualizado}
            onClose={() => setRemovendo(null)}
            onConfirm={handleRemover}
            confirmButtonText="Desmatricular"
         />
      </div>
   );
}
