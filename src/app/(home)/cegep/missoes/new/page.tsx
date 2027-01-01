"use client";

import { useSearchParams } from "next/navigation";
import PermDenied from "@/app/components/permDenied";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { useMissao } from "@/hooks/queries/useMissoes";
import { MissionPage } from "../components/MissionPage";
import { MissionPageSkeleton } from "../components/MissionPageSkeleton";
import { useMemo } from "react";
import { Missao } from "services/routes/cegep/missoes";
import { useVoltar } from "@/hooks/useVoltar";
import { isNotFoundError } from "utils/apiErrors";
import { DetailUnavailable } from "@/components/header/DetailUnavailable";

export default function NovaMissaoPage() {
   const searchParams = useSearchParams();
   const { voltar } = useVoltar("/cegep/missoes");
   const { hasPerm } = usePermBased();
   const cloneFromId = Number(searchParams.get("clone_from")) || 0;

   const {
      data: cloneSource,
      isLoading,
      isError,
      isFetching,
      error,
      refetch,
   } = useMissao(cloneFromId);

   const clonedMissao = useMemo<Missao | null>(() => {
      if (!cloneSource) return null;
      // Limpa tudo que pertence ao registro original: ids/frag_id dos
      // pernoites, custos em cache, flag de integridade, resumo do custo
      // gravado e histórico.
      return {
         ...cloneSource,
         id: undefined,
         users: [],
         // A pendência é do registro original: a cópia nasce regular.
         status: "regular",
         pernoites: (cloneSource.pernoites ?? []).map((p) => ({
            ...p,
            id: undefined,
            frag_id: undefined,
            custo: undefined,
         })),
         custo_inconsistente: false,
         situacao_custo: "ok",
         custos: null,
         logs: [],
      };
   }, [cloneSource]);

   // A rota é alcançável por URL direta, sem passar pelo botão
   if (!hasPerm("cegep.missoes", "create")) return <PermDenied />;

   if (cloneFromId > 0 && isLoading) {
      return <MissionPageSkeleton />;
   }

   // Clonagem que falha ao ler a origem: abrir o formulário em branco faria o
   // usuário achar que a missão de origem estava vazia.
   if (cloneFromId > 0 && isError && !cloneSource) {
      return (
         <DetailUnavailable
            backHref="/cegep/missoes"
            backLabel="Missões"
            eyebrow="Missões"
            title="Nova Missão"
            notFound={isNotFoundError(error)}
            notFoundTitle="Missão de origem não encontrada"
            errorTitle="Não foi possível carregar a missão de origem"
            error={error}
            onRetry={refetch}
            retrying={isFetching}
         />
      );
   }

   return (
      <MissionPage
         missao={cloneFromId > 0 ? clonedMissao : null}
         initialEdit={true}
         onClose={voltar}
      />
   );
}
