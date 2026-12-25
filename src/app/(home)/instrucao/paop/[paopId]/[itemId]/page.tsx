"use client";

import { useState } from "react";
import { useParams } from "next/navigation";
import { FaUserGroup } from "react-icons/fa6";
import { useToast } from "@/app/context/toast";
import { usePaop, useSetItemTripulantes } from "@/hooks/queries";
import { EmptyState } from "@/components/ui/EmptyState";
import { DetailUnavailable } from "@/components/header/DetailUnavailable";
import { isNotFoundError } from "@/../utils/apiErrors";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { StaleNotice } from "@/components/ui/StaleNotice";
import type { TripulanteMatriculado } from "services/routes/instrucao/paops";
import { MatriculaModal } from "../../components/MatriculaModal";
import { ItemHeader } from "./components/ItemHeader";
import {
   MatriculadosTable,
   MatriculadosTableSkeleton,
} from "./components/MatriculadosTable";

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
   const {
      data: paop,
      isLoading,
      error,
      isError,
      isFetching,
      refetch,
   } = usePaop(paopId);
   const matriculaMutation = useSetItemTripulantes();

   const [showMatricula, setShowMatricula] = useState(false);
   const [removendo, setRemovendo] = useState<TripulanteMatriculado | null>(
      null
   );

   const item = paop?.subprogramas.find((i) => i.id === itemId) ?? null;

   // Matricular e desmatricular partem do plano em cache: só com ele atual.
   const planoAtualizado = !isError && !isFetching;
   const isBusy = matriculaMutation.isPending || !planoAtualizado;

   async function salvar(
      tripIds: number[],
      tripIdsAtuais: number[],
      mensagem: string
   ) {
      try {
         await matriculaMutation.mutateAsync({
            paopId,
            itemId,
            tripIds,
            tripIdsAtuais,
         });
         push({ type: "success", message: mensagem });
         return true;
      } catch (err) {
         push({
            type: "error",
            message:
               err instanceof Error
                  ? err.message
                  : "Erro ao salvar as matrículas",
         });
         return false;
      }
   }

   async function handleMatricular(tripIds: number[], atuais: number[]) {
      if (await salvar(tripIds, atuais, "Matrículas atualizadas")) {
         setShowMatricula(false);
      }
   }

   async function handleRemover() {
      if (!item || !removendo) return;
      const atuais = item.tripulantes.map((t) => t.trip_id);
      const restantes = atuais.filter((id) => id !== removendo.trip_id);
      if (await salvar(restantes, atuais, "Tripulante desmatriculado")) {
         setRemovendo(null);
      }
   }

   // Masthead fora do gate (como nas telas irmãs): só o que vem do plano
   // pulsa, e a tabela vira skeleton.
   if (isLoading) {
      return (
         <div className="space-y-2">
            <ItemHeader isBusy={false} onMatricular={() => {}} />
            <MatriculadosTableSkeleton />
         </div>
      );
   }

   if (!paop || !item) {
      return (
         <DetailUnavailable
            backHref="/instrucao/paop"
            backLabel="PAOP"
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

   return (
      <div className="space-y-2">
         {isError && (
            <StaleNotice
               message="Não foi possível atualizar o plano."
               onRetry={refetch}
               retrying={isFetching}
            />
         )}

         <ItemHeader
            paop={paop}
            item={item}
            isBusy={isBusy}
            onMatricular={() => setShowMatricula(true)}
         />

         {item.tripulantes.length === 0 ? (
            <EmptyState
               icon={FaUserGroup}
               title="Nenhum tripulante matriculado"
               description="Use “Matricular” para cadastrar quem cumpre este subprograma."
            />
         ) : (
            <MatriculadosTable
               tripulantes={item.tripulantes}
               isBusy={isBusy}
               onRemover={setRemovendo}
            />
         )}

         <MatriculaModal
            show={showMatricula}
            item={item}
            isSaving={matriculaMutation.isPending}
            plano={{
               atualizado: planoAtualizado,
               falhou: isError,
               buscando: isFetching,
               tentar: refetch,
            }}
            onClose={() => setShowMatricula(false)}
            onSubmit={handleMatricular}
         />

         <ConfirmModal
            show={removendo !== null}
            title={`Desmatricular ${removendo?.nome_guerra?.toUpperCase() ?? ""}?`}
            description="O tripulante sai deste subprograma do plano."
            isLoading={matriculaMutation.isPending}
            confirmDisabled={!planoAtualizado}
            onClose={() => setRemovendo(null)}
            onConfirm={handleRemover}
            confirmButtonText="Desmatricular"
         />
      </div>
   );
}
