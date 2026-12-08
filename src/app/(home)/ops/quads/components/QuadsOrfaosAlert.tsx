"use client";

import { useState } from "react";
import OrfaosBanner from "@/components/orfaos/OrfaosBanner";
import OrfaosCleanupModal from "@/components/orfaos/OrfaosCleanupModal";
import { contar, plural } from "utils/plural";
import { useQuadsOrfaos, useDeleteQuadsOrfaos } from "@/hooks/queries";

export function QuadsOrfaosAlert() {
   const { data: orfaos, isError, isFetching, refetch } = useQuadsOrfaos();
   const deleteMutation = useDeleteQuadsOrfaos();
   const [showModal, setShowModal] = useState(false);

   const itens = orfaos ?? [];

   return (
      <>
         <OrfaosBanner
            count={itens.length}
            message={
               <>
                  <strong>{itens.length}</strong>{" "}
                  {plural(itens.length, [
                     "tripulante inativo",
                     "tripulantes inativos",
                  ])}{" "}
                  com quadrinhos registrados.
               </>
            }
            onReview={() => setShowModal(true)}
            isError={isError && !orfaos}
            errorMessage="Não foi possível verificar os quadrinhos de tripulantes inativos."
            onRetry={() => refetch()}
            isRetrying={isFetching}
         />

         <OrfaosCleanupModal
            show={showModal}
            onClose={() => setShowModal(false)}
            itens={itens}
            getId={(o) => o.trip.id}
            getLabel={(o) =>
               `${o.trip.user.posto.short} ${o.trip.user.nome_guerra} (${o.trip.trig})`
            }
            // O trigrama fica fora do trecho truncado. No celular (cartão) o
            // contêiner é inline: o nome quebra linha (`title` não funciona no
            // toque) e o `(TRIG)` segue a última palavra, sem descer sozinho;
            // nome sem espaço quebra em qualquer ponto. Na tabela (sm+) é flex:
            // nome truncado e `(TRIG)` sempre visível.
            renderLabel={(o) => (
               <span className="inline sm:flex sm:min-w-0 sm:flex-nowrap sm:gap-x-1">
                  <span className="[overflow-wrap:anywhere] sm:truncate sm:[overflow-wrap:normal]">
                     {o.trip.user.posto.short} {o.trip.user.nome_guerra}
                  </span>{" "}
                  <span className="text-gray-600 sm:shrink-0 dark:text-gray-400">
                     ({o.trip.trig})
                  </span>
               </span>
            )}
            labelHeader="Tripulante"
            columns={[
               {
                  header: "Quadrinhos",
                  numeric: true,
                  cell: (o) => o.quads_count,
               },
            ]}
            summary={(sel) =>
               `${contar(sel.length, ["tripulante", "tripulantes"])} · ${contar(
                  sel.reduce((n, o) => n + o.quads_count, 0),
                  ["quadrinho", "quadrinhos"]
               )}`
            }
            title="Limpar quadrinhos de tripulantes inativos"
            description="Selecione os tripulantes cujos quadrinhos deseja remover. Estes estão atualmente inativos."
            onDelete={deleteMutation.mutateAsync}
            isDeleting={deleteMutation.isPending}
            resultMessage={(r) => {
               const deleted = r.data?.deleted ?? 0;
               const trips = r.data?.trips ?? 0;
               return {
                  count: deleted,
                  message: `${contar(deleted, ["quadrinho", "quadrinhos"])} de ${contar(trips, ["tripulante", "tripulantes"])} ${deleted === 1 ? "removido" : "removidos"}`,
               };
            }}
            errorFallback="Erro ao limpar quadrinhos órfãos"
         />
      </>
   );
}
