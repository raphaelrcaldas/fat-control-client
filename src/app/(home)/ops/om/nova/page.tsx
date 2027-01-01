"use client";

import { useRouter } from "next/navigation";
import PermDenied from "@/app/components/permDenied";
import { usePermBased } from "@/app/(home)/hooks/usePermBased";
import { useFuncoes } from "@/hooks/queries";
import { useToast } from "@/app/context/toast";
import { OrdemFormContent } from "../components/OrdemDetail/OrdemFormContent";
import { OrdemDetailSkeleton } from "../components/OrdemDetail/OrdemDetailSkeleton";
import { getOmListUrl } from "../utils/omListUrl";
import { useVoltar } from "@/hooks/useVoltar";
import { DetailUnavailable } from "@/components/header/DetailUnavailable";

export default function NovaOrdemPage() {
   const router = useRouter();
   const { voltar } = useVoltar(getOmListUrl());
   const { hasPerm } = usePermBased();
   const { push: pushToast } = useToast();
   // Catálogo de funções operadas pela unidade: define as colunas da
   // tripulação. Sem esperar por ele, `useOrdemForm` monta o estado inicial
   // com `tripulacao = {}` e o F5 nesta rota crasha (ver ordemFormUtils.ts).
   const funcoes = useFuncoes();

   // Segue na OM criada; `replace`, para o voltar não cair no formulário vazio
   const handleCreated = (id: number) => router.replace(`/ops/om/${id}`);

   // Aprovar OM nova cria o rascunho e depois tenta a transição para
   // aprovada; se a transição falhar, o rascunho já existe no backend — em
   // vez de deixar a tela em /nova (onde um novo clique criaria outro
   // rascunho duplicado), navega para o rascunho recém-criado com um aviso.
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

   if (funcoes.isLoading) {
      return <OrdemDetailSkeleton />;
   }

   // Só troca o formulário pela tela de erro quando não há catálogo: no
   // TanStack v5 `isError` continua true com `data` em cache se um refetch
   // em segundo plano falhar (reconexão, `useFuncoes()` do TripulanteSelect)
   // — desmontar o formulário aí descartaria a OM sendo preenchida.
   if (funcoes.isError && funcoes.funcoes.length === 0) {
      return (
         <DetailUnavailable
            backHref={getOmListUrl()}
            backLabel="Ordens de Missão"
            eyebrow="Ordens de Missão"
            title="Ordem de Missão"
            errorTitle="Não foi possível carregar as funções da unidade"
            onRetry={funcoes.refetch}
         />
      );
   }

   return (
      <OrdemFormContent
         ordem={null}
         onCreated={handleCreated}
         onClose={voltar}
         isNew={true}
         onDraftCreated={handleDraftCreated}
      />
   );
}
