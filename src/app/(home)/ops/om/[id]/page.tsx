"use client";

import { useEffect } from "react";
import { useParams } from "next/navigation";
import { useVoltar } from "@/hooks/useVoltar";
import { DetailUnavailable } from "@/components/header/DetailUnavailable";
import { useOrdem, useFuncoes } from "@/hooks/queries";
import { isNotFoundError } from "utils/apiErrors";
import { OrdemFormContent } from "../components/OrdemDetail/OrdemFormContent";
import { OrdemDetailSkeleton } from "../components/OrdemDetail/OrdemDetailSkeleton";
import { getOmListUrl } from "../utils/omListUrl";

export default function OrdemDetailPage() {
   const params = useParams<{ id: string }>();
   // id inválido na URL não deve virar NaN silencioso nem request ao backend
   const ordemId = /^\d+$/.test(params.id) ? Number(params.id) : null;
   const {
      data: ordem,
      isLoading,
      isError,
      isFetching,
      error,
      refetch,
   } = useOrdem(ordemId);
   // Catálogo de funções operadas pela unidade: define as colunas da
   // tripulação. Sem esperar por ele, `useOrdemForm` monta o estado inicial
   // com `tripulacao = {}` e crasha (ver ordemFormUtils.ts).
   const funcoes = useFuncoes();

   // Título da aba com o número da OM (identifica a aba entre várias OMs
   // abertas; a navegação de volta restaura o título default do app)
   useEffect(() => {
      if (ordem?.numero && ordem.numero !== "auto") {
         document.title = `OM ${ordem.numero} | FATCONTROL`;
      }
   }, [ordem?.numero]);

   // Sem tela de origem, cai na lista com o estado em que ela foi deixada
   const { voltar } = useVoltar(getOmListUrl());

   if (isLoading || funcoes.isLoading) {
      return <OrdemDetailSkeleton />;
   }

   // 404 não é falha de rede/servidor: cai direto na tela "não encontrada",
   // sem oferecer retry para um recurso que não existe.
   const isNotFound = isNotFoundError(error);

   // A tela de erro só substitui o formulário quando NÃO há dado. No
   // TanStack v5 `isError` continua true com `data` em cache se um refetch
   // em segundo plano falhar (reconexão, remontagem, `useFuncoes()` do
   // TripulanteSelect ao entrar em edição) — desmontar o formulário nesse
   // caso jogaria fora a edição não salva por causa de uma falha que o dado
   // em cache já cobre.
   const ordemFalhou = isError && !ordem && !isNotFound;
   const catalogoFalhou = funcoes.isError && funcoes.funcoes.length === 0;

   if (ordemFalhou || catalogoFalhou || !ordem) {
      return (
         <DetailUnavailable
            backHref={getOmListUrl()}
            backLabel="Ordens de Missão"
            eyebrow="Ordens de Missão"
            title="Ordem de Missão"
            notFound={!ordemFalhou && !catalogoFalhou}
            notFoundTitle="Ordem de Missão não encontrada"
            errorTitle={
               ordemFalhou
                  ? "Não foi possível carregar a Ordem de Missão"
                  : "Não foi possível carregar as funções da unidade"
            }
            error={ordemFalhou ? error : undefined}
            // Recarrega só o que falhou: refazer a OM não traz de volta um
            // catálogo que falhou, e vice-versa
            onRetry={() => {
               if (ordemFalhou) refetch();
               if (catalogoFalhou) funcoes.refetch();
            }}
            retrying={isFetching}
         />
      );
   }

   return (
      <OrdemFormContent
         ordem={ordem}
         onSave={voltar}
         onClose={voltar}
         isNew={false}
      />
   );
}
