"use client";

import { useState, type ReactNode } from "react";
import OrfaosBanner from "@/components/orfaos/OrfaosBanner";
import OrfaosCleanupModal from "@/components/orfaos/OrfaosCleanupModal";
import type { QuadParams } from "services/routes/quads";
import { contar, plural } from "utils/plural";
import { useQuadsOrfaos, useDeleteQuadsOrfaos } from "@/hooks/queries";

/** Só os inativos da função que têm o quadrinho aberto na tela. */
export function QuadsOrfaosAlert({
   params,
   contexto,
}: {
   params: QuadParams;
   /** Função e quadrinho, no topo da janela. */
   contexto: ReactNode;
}) {
   const {
      data: orfaos,
      isError,
      isFetching,
      refetch,
   } = useQuadsOrfaos(params);
   const deleteMutation = useDeleteQuadsOrfaos(params.tipo_quad);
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
                  com este quadrinho.
               </>
            }
            onReview={() => setShowModal(true)}
            isError={isError && !orfaos}
            errorMessage="Não foi possível verificar os quadrinhos de tripulantes inativos"
            onRetry={() => refetch()}
            isRetrying={isFetching}
         />

         <OrfaosCleanupModal
            show={showModal}
            onClose={() => setShowModal(false)}
            itens={itens}
            getId={(o) => o.trip.id}
            getMilitar={({ trip }) => ({
               pg: trip.user.posto.short,
               nome: trip.user.nome_guerra,
               trig: trip.trig,
            })}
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
            description={
               <>
                  <p className="text-foreground font-semibold">{contexto}</p>
                  Só saem os quadrinhos deste tipo.
               </>
            }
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
            errorFallback="Erro ao limpar quadrinhos de inativos"
         />
      </>
   );
}
