"use client";

import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import OrfaosBanner from "@/components/orfaos/OrfaosBanner";
import OrfaosCleanupModal from "@/components/orfaos/OrfaosCleanupModal";
import { contar, plural } from "utils/plural";
import {
   useDeletePassaportesOrfaos,
   usePassaportesOrfaos,
} from "@/hooks/queries";

/**
 * Alerta de limpeza: ao abrir a página, verifica se há registros de
 * passaporte pertencentes a militares inativos e oferece a exclusão
 * completa (dados + imagens). Só montado para quem tem `passaportes.delete`
 * (ver gate na página). A query usa a mesma key da página (`enabled` não
 * entra na key), então o TanStack a deduplica.
 */
export default function OrfaosAlert() {
   const {
      data: orfaos,
      isError,
      isFetching,
      refetch,
   } = usePassaportesOrfaos();
   const deleteMutation = useDeletePassaportesOrfaos();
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
                     "registro de passaporte",
                     "registros de passaporte",
                  ])}{" "}
                  de {plural(total, ["militar inativo", "militares inativos"])}.
               </>
            }
            onReview={() => setShowModal(true)}
            isError={isError && !orfaos}
            errorMessage="Não foi possível verificar os passaportes de militares inativos"
            onRetry={() => refetch()}
            isRetrying={isFetching}
         />

         <OrfaosCleanupModal
            show={showModal}
            onClose={() => setShowModal(false)}
            itens={orfaos?.itens ?? []}
            getId={(i) => i.user_id}
            getLabel={(i) => `${i.p_g} ${i.nome_guerra}`}
            columns={[
               {
                  header: "Imagens",
                  cell: (i) => (
                     <span className="inline-flex gap-1.5 align-middle">
                        {i.tem_passaporte && (
                           <Badge className="bg-gray-100 text-gray-700">
                              Passaporte
                           </Badge>
                        )}
                        {i.tem_visa && (
                           <Badge className="bg-gray-100 text-gray-700">
                              Visto
                           </Badge>
                        )}
                        {!i.tem_passaporte && !i.tem_visa && (
                           <span className="text-gray-600 dark:text-gray-400">
                              —
                           </span>
                        )}
                     </span>
                  ),
               },
            ]}
            title="Limpar passaportes de militares inativos"
            description="Selecione os militares. A exclusão remove o registro de passaporte completo (dados e imagens) de militares atualmente inativos."
            onDelete={deleteMutation.mutateAsync}
            isDeleting={deleteMutation.isPending}
            resultMessage={(r) => ({
               count: r.registros,
               message: contar(r.registros, [
                  "registro de passaporte removido",
                  "registros de passaporte removidos",
               ]),
            })}
            errorFallback="Erro ao limpar registros órfãos"
         />
      </>
   );
}
