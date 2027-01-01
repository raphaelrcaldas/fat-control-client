"use client";

import { useParams, useRouter } from "next/navigation";
import PermDenied from "@/app/components/permDenied";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { useOrdem, useFuncoes } from "@/hooks/queries";
import { ApiError } from "services/Api";
import { useToast } from "@/app/context/toast";
import { OrdemFormContent } from "../../components/OrdemDetail/OrdemFormContent";
import { OrdemDetailSkeleton } from "../../components/OrdemDetail/OrdemDetailSkeleton";
import { getOmListUrl } from "../../utils/omListUrl";
import { useVoltar } from "@/hooks/useVoltar";
import { DetailUnavailable } from "@/components/header/DetailUnavailable";

export default function ClonarOrdemPage() {
   const params = useParams<{ id: string }>();
   const router = useRouter();
   const { voltar } = useVoltar(getOmListUrl());
   const { hasPerm } = usePermBased();
   const { push: pushToast } = useToast();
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

   // Segue na OM criada; `replace`, para o voltar não cair no formulário vazio
   const handleCreated = (id: number) => router.replace(`/ops/om/${id}`);

   // Aprovar o clone cria o rascunho e depois tenta a transição para
   // aprovada; se a transição falhar, o rascunho já existe no backend —
   // navega para ele com um aviso em vez de deixar a tela na rota de clonar,
   // onde um novo clique criaria outro rascunho duplicado.
   const handleDraftCreated = (id: number, message: string) => {
      pushToast({
         type: "warning",
         title: "Aprovação não concluída",
         message: `Rascunho criado, mas a aprovação falhou: ${message}`,
      });
      router.replace(`/ops/om/${id}`);
   };

   // A rota é alcançável por URL direta, sem passar pelo botão
   if (!hasPerm("ops.ordem_missao", "create")) return <PermDenied />;

   if (isLoading || funcoes.isLoading) {
      return <OrdemDetailSkeleton />;
   }

   // 404 não é falha de rede/servidor: cai direto na tela "não encontrada",
   // sem oferecer retry para um recurso que não existe.
   const isNotFound = error instanceof ApiError && error.status === 404;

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
            notFoundTitle="Ordem de Missão não encontrada para clonar"
            errorTitle={
               ordemFalhou
                  ? "Não foi possível carregar a Ordem de Missão"
                  : "Não foi possível carregar as funções da unidade"
            }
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
         onCreated={handleCreated}
         onClose={voltar}
         isNew={true}
         isCloning={true}
         onDraftCreated={handleDraftCreated}
      />
   );
}
