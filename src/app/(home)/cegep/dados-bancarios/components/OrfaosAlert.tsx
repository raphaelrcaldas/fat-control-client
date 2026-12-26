"use client";

import { useState } from "react";
import OrfaosBanner from "@/components/orfaos/OrfaosBanner";
import OrfaosCleanupModal from "@/components/orfaos/OrfaosCleanupModal";
import { contar, plural } from "utils/plural";
import {
   useDadosBancariosOrfaos,
   useDeleteDadosBancariosOrfaos,
} from "@/hooks/queries";

export function OrfaosAlert() {
   const {
      data: orfaos,
      isError,
      isFetching,
      refetch,
   } = useDadosBancariosOrfaos();
   const deleteMutation = useDeleteDadosBancariosOrfaos();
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
                     "registro de dados bancários",
                     "registros de dados bancários",
                  ])}{" "}
                  de{" "}
                  {plural(itens.length, [
                     "militar inativo",
                     "militares inativos",
                  ])}
                  .
               </>
            }
            onReview={() => setShowModal(true)}
            isError={isError && !orfaos}
            errorMessage="Não foi possível verificar os dados bancários de militares inativos"
            onRetry={() => refetch()}
            isRetrying={isFetching}
         />

         <OrfaosCleanupModal
            show={showModal}
            onClose={() => setShowModal(false)}
            itens={itens}
            getId={(d) => d.id}
            getMilitar={(d) => ({
               pg: d.user.posto.short,
               nome: d.user.nome_guerra,
            })}
            columns={[
               {
                  header: "Banco",
                  // O nome trunca; o código fica sempre visível.
                  cell: (d) => (
                     <span
                        className="sm:inline-flex sm:max-w-48 sm:gap-1 sm:align-bottom"
                        title={`${d.banco} (${d.codigo_banco})`}
                     >
                        <span className="sm:truncate">{d.banco}</span>{" "}
                        <span className="shrink-0">({d.codigo_banco})</span>
                     </span>
                  ),
               },
               { header: "Agência", numeric: true, cell: (d) => d.agencia },
               { header: "Conta", numeric: true, cell: (d) => d.conta },
            ]}
            title="Limpar dados bancários de militares inativos"
            description="Selecione os registros que deseja remover. Estes pertencem a militares atualmente inativos."
            onDelete={deleteMutation.mutateAsync}
            isDeleting={deleteMutation.isPending}
            resultMessage={(r) => {
               const count = r.data?.deleted ?? 0;
               return {
                  count,
                  message: `${contar(count, [
                     "registro de dados bancários removido",
                     "registros de dados bancários removidos",
                  ])} com sucesso`,
               };
            }}
            errorFallback="Erro ao limpar dados bancários órfãos"
         />
      </>
   );
}
