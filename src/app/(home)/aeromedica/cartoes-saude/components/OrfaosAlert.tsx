"use client";

import { useState } from "react";
import { Badge } from "flowbite-react";
import OrfaosBanner from "@/components/orfaos/OrfaosBanner";
import OrfaosCleanupModal from "@/components/orfaos/OrfaosCleanupModal";
import { contar, plural } from "utils/plural";
import {
   useDeleteOrfaosAeromedica,
   useOrfaosAeromedica,
} from "@/hooks/queries";
import { formatSize } from "@/../utils/formatSize";

export default function OrfaosAlert() {
   const { data: orfaos, isError, isFetching, refetch } = useOrfaosAeromedica();
   const deleteMutation = useDeleteOrfaosAeromedica();
   const [showModal, setShowModal] = useState(false);

   const totalMilitares = orfaos?.total_militares ?? 0;
   const partes: string[] = [];
   if (orfaos && orfaos.total_cartoes > 0) {
      partes.push(
         contar(orfaos.total_cartoes, ["cartão de saúde", "cartões de saúde"])
      );
   }
   if (orfaos && orfaos.total_atas > 0) {
      partes.push(
         `${contar(orfaos.total_atas, ["ata", "atas"])} ocupando ${formatSize(orfaos.atas_size)}`
      );
   }

   return (
      <>
         <OrfaosBanner
            count={totalMilitares}
            message={
               <>
                  <strong>{totalMilitares}</strong>{" "}
                  {plural(totalMilitares, [
                     "militar inativo",
                     "militares inativos",
                  ])}{" "}
                  com documentos aeromédicos
                  {partes.length > 0 && `: ${partes.join(" e ")}`}.
               </>
            }
            onReview={() => setShowModal(true)}
            isError={isError && !orfaos}
            errorMessage="Não foi possível verificar os documentos aeromédicos de militares inativos."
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
                  header: "Cartão",
                  cell: (i) =>
                     i.tem_cartao ? (
                        <Badge color="gray" className="inline-flex">
                           Sim
                        </Badge>
                     ) : (
                        <span className="text-gray-600 dark:text-gray-400">
                           —
                        </span>
                     ),
               },
               {
                  header: "Atas",
                  numeric: true,
                  cell: (i) =>
                     i.total_atas > 0
                        ? `${i.total_atas} (${formatSize(i.atas_size)})`
                        : "—",
               },
            ]}
            summary={(sel) => {
               const atas = sel.reduce((n, i) => n + i.total_atas, 0);
               const bytes = sel.reduce((n, i) => n + i.atas_size, 0);
               return [
                  contar(sel.length, ["militar", "militares"]),
                  atas > 0 && contar(atas, ["ata", "atas"]),
                  bytes > 0 && formatSize(bytes),
               ]
                  .filter(Boolean)
                  .join(" · ");
            }}
            title="Limpar documentos de militares inativos"
            description="Selecione os militares. A exclusão remove o cartão de saúde e todas as atas de inspeção do militar de uma vez."
            onDelete={deleteMutation.mutateAsync}
            isDeleting={deleteMutation.isPending}
            resultMessage={(r) => {
               // Só as partes com valor; o particípio concorda com a única parte
               // e, com as duas juntas, fica no masculino plural.
               const cartoes = contar(r.cartoes, ["cartão", "cartões"]);
               const atas = contar(r.atas, ["ata", "atas"]);
               const message =
                  r.cartoes > 0 && r.atas > 0
                     ? `${cartoes} e ${atas} removidos`
                     : r.cartoes > 0
                       ? `${cartoes} ${r.cartoes === 1 ? "removido" : "removidos"}`
                       : `${atas} ${r.atas === 1 ? "removida" : "removidas"}`;
               return { count: r.cartoes + r.atas, message };
            }}
            errorFallback="Erro ao limpar documentos órfãos"
         />
      </>
   );
}
