"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import { getMissao } from "services/routes/estatistica/etapas";
import { missaoEtpKeys } from "@/hooks/queries/useEtapas";
import PermDenied from "@/app/components/permDenied";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { DetailUnavailable } from "@/components/header/DetailUnavailable";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { isNotFoundError } from "@/../utils/apiErrors";
import { SimuladorEditorSkeleton } from "../components/SimuladorEditorSkeleton";
import { SimuladorMissaoEditor } from "../components/SimuladorMissaoEditor";

export default function EditarMissaoSimuladorPage() {
   const params = useParams<{ id: string }>();
   const searchParams = useSearchParams();
   const id = Number(params.id ?? "");
   const etapaParam = searchParams.get("etapa");
   const requestedEtapaId = etapaParam ? Number(etapaParam) : undefined;
   const enabled = Number.isFinite(id) && id > 0;

   // A rota e alcancavel diretamente e abre um formulario que persiste em
   // estatistica/*. Por isso usa o mesmo gate do editor completo de etapas.
   const { hasPerm } = usePermBased();
   const canEdit = hasPerm("estatistica.etapas", "update");
   const canCreate = hasPerm("estatistica.etapas", "create");
   const canDelete = hasPerm("estatistica.etapas", "delete");

   const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
      queryKey: missaoEtpKeys.detail(id),
      queryFn: ({ signal }) => getMissao(id, signal),
      enabled: enabled && canEdit,
      staleTime: 0,
      gcTime: 0,
   });

   if (!canEdit) {
      return (
         <div className="space-y-2">
            <PermDenied />
         </div>
      );
   }

   // O que não se resolve tentando de novo.
   const semMissao = !enabled
      ? "ID de missão inválido"
      : data && !data.is_simulador
        ? "Esta missão pertence à estatística de etapas e não pode ser editada no simulador"
        : !data && isNotFoundError(error)
          ? "Missão não encontrada"
          : undefined;

   // Sem dado anterior, o erro inicial ainda precisa de uma tela dedicada.
   // Depois de um carregamento bem-sucedido, porém, React Query preserva
   // `data` durante um refetch que falha. Manter o editor montado conserva os
   // rascunhos locais enquanto o aviso oferece nova tentativa.
   if (semMissao || (isError && !data)) {
      return (
         <DetailUnavailable
            backHref="/instrucao/simulador"
            backLabel="Simulador"
            eyebrow="Simulador"
            title="Missão de simulador"
            notFound={!!semMissao}
            notFoundTitle={semMissao}
            errorTitle="Não foi possível carregar a missão de simulador"
            error={error}
            onRetry={refetch}
            retrying={isFetching}
         />
      );
   }

   if (isLoading || !data) {
      return (
         <SimuladorEditorSkeleton canCreate={canCreate} canDelete={canDelete} />
      );
   }

   return (
      <div className="space-y-2">
         {isError && (
            <StaleNotice
               message={
                  error instanceof Error
                     ? error.message
                     : "Não foi possível recarregar a missão de simulador"
               }
               onRetry={refetch}
               retrying={isFetching}
            />
         )}
         <SimuladorMissaoEditor
            key={id}
            missao={data}
            initialEtapaId={
               requestedEtapaId && Number.isFinite(requestedEtapaId)
                  ? requestedEtapaId
                  : undefined
            }
            canCreate={canCreate}
            canDelete={canDelete}
            isFetching={isFetching}
         />
      </div>
   );
}
