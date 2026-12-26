"use client";

import { useState } from "react";
import OrfaosBanner from "@/components/orfaos/OrfaosBanner";
import OrfaosCleanupModal from "@/components/orfaos/OrfaosCleanupModal";
import { contar, plural } from "utils/plural";
import { useCartoesOrfaos, useDeleteCartoesOrfaos } from "@/hooks/queries";

export default function OrfaosAlert() {
   const { data: orfaos, isError, isFetching, refetch } = useCartoesOrfaos();
   const deleteMutation = useDeleteCartoesOrfaos();
   const [showModal, setShowModal] = useState(false);

   const total = orfaos?.total_registros ?? 0;

   return (
      <>
         <OrfaosBanner
            count={total}
            message={
               <>
                  <strong>{total}</strong>{" "}
                  {plural(total, [
                     "cartão de instrução",
                     "cartões de instrução",
                  ])}{" "}
                  de {plural(total, ["militar inativo", "militares inativos"])}.
               </>
            }
            onReview={() => setShowModal(true)}
            isError={isError && !orfaos}
            errorMessage="Não foi possível verificar os cartões de militares inativos"
            onRetry={() => refetch()}
            isRetrying={isFetching}
         />

         <OrfaosCleanupModal
            show={showModal}
            onClose={() => setShowModal(false)}
            itens={orfaos?.itens ?? []}
            getId={(i) => i.user_id}
            getMilitar={(i) => ({ pg: i.p_g, nome: i.nome_guerra })}
            title="Limpar cartões de militares inativos"
            description="Selecione os militares. A exclusão remove o cartão de instrução (provas e idiomas) de militares atualmente inativos."
            onDelete={deleteMutation.mutateAsync}
            isDeleting={deleteMutation.isPending}
            resultMessage={(r) => ({
               count: r.deleted,
               message: contar(r.deleted, [
                  "cartão removido",
                  "cartões removidos",
               ]),
            })}
            errorFallback="Erro ao limpar cartões órfãos"
         />
      </>
   );
}
