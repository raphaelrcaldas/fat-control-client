"use client";

import { useState } from "react";
import OrfaosBanner from "@/components/orfaos/OrfaosBanner";
import OrfaosCleanupModal from "@/components/orfaos/OrfaosCleanupModal";
import { contar, plural } from "utils/plural";
import { useCrmOrfaos, useDeleteCrmOrfaos } from "@/hooks/queries";

export default function OrfaosAlert() {
   const { data: orfaos, isError, isFetching, refetch } = useCrmOrfaos();
   const deleteMutation = useDeleteCrmOrfaos();
   const [showModal, setShowModal] = useState(false);

   const total = orfaos?.total_registros ?? 0;

   return (
      <>
         <OrfaosBanner
            count={total}
            message={
               <>
                  <strong>{total}</strong>{" "}
                  {plural(total, ["certificado CRM", "certificados CRM"])} de{" "}
                  {plural(total, ["militar inativo", "militares inativos"])}.
               </>
            }
            onReview={() => setShowModal(true)}
            isError={isError && !orfaos}
            errorMessage="Não foi possível verificar os certificados CRM de militares inativos"
            onRetry={() => refetch()}
            isRetrying={isFetching}
         />

         <OrfaosCleanupModal
            show={showModal}
            onClose={() => setShowModal(false)}
            itens={orfaos?.itens ?? []}
            getId={(i) => i.user_id}
            getMilitar={(i) => ({ pg: i.p_g, nome: i.nome_guerra })}
            title="Limpar CRM de militares inativos"
            description="Selecione os militares. A exclusão remove o certificado CRM de militares atualmente inativos."
            onDelete={deleteMutation.mutateAsync}
            isDeleting={deleteMutation.isPending}
            resultMessage={(r) => ({
               count: r.deleted,
               message: contar(r.deleted, [
                  "certificado CRM removido",
                  "certificados CRM removidos",
               ]),
            })}
            errorFallback="Erro ao limpar CRM órfãos"
         />
      </>
   );
}
