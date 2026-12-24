"use client";

import { useState } from "react";
import { Button } from "flowbite-react";
import { HiPlus } from "react-icons/hi";
import { MdOutlineRateReview } from "react-icons/md";
import { EmptyState } from "@/components/ui/EmptyState";
import { EnviarFeedbackModal } from "@/components/feedback/EnviarFeedbackModal";
import {
   TIPOS_AVISO_AUTOR,
   useAvisosNaoLidosDeFeedback,
   useMeusFeedbacks,
} from "@/hooks/queries";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { ConversaModal } from "./components/ConversaModal";
import { FeedbackCard } from "./components/FeedbackCard";
import { FeedbackListSkeleton } from "./components/FeedbackListSkeleton";
import { PageHeader } from "@/components/header/PageHeader";
import { HeaderAction } from "@/components/header/HeaderAction";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";

/**
 * "Meus feedbacks" — contrapartida do autor no client (o FatBird já tem a
 * mesma tela). Sem item na sidebar (RBAC filtra o menu, e esta rota não é um
 * recurso permissionado): o acesso é pelo link do `EnviarFeedbackModal` e
 * pelo sino. Ver `docs/ai/notes/feedback-conversa.md`.
 *
 * A conversa abre em modal (`ConversaModal`), com o `id` na query
 * (`?id=<id>`): é o deep-link do sino, e recarregar a página reabre a
 * mesma conversa. Abrir e fechar usam `replace` — o modal não é uma
 * página, e voltar não deve reabrir conversas já fechadas.
 */
export default function MeusFeedbacksPage() {
   const [novoAberto, setNovoAberto] = useState(false);
   const { searchParams, setParams } = useSearchParamsUpdater();
   const idParam = searchParams.get("id") ?? "";
   // Só inteiro positivo vira requisição; o resto abre o "não encontrado"
   // do modal (a query fica desligada e não há dado).
   const conversaId = idParam
      ? /^[1-9]\d*$/.test(idParam)
         ? Number(idParam)
         : -1
      : null;
   const naoLidas = useAvisosNaoLidosDeFeedback(TIPOS_AVISO_AUTOR);
   const {
      data: feedbacks = [],
      isLoading,
      isError,
      isFetching,
      refetch,
   } = useMeusFeedbacks();

   return (
      <div className="space-y-2">
         <PageHeader
            icon={MdOutlineRateReview}
            section="Suporte"
            title="Meus feedbacks"
         >
            <HeaderAction
               icon={HiPlus}
               label="Novo feedback"
               onClick={() => setNovoAberto(true)}
            />
         </PageHeader>

         {isLoading && <FeedbackListSkeleton />}

         {/* Falha de carga SEM nada em tela é dita como falha: "nada
             enviado" quando a requisição quebrou faria a pessoa mandar tudo
             de novo. Com dado (stale) já carregado, um refetch que falha
             (ex.: `refetchOnWindowFocus`) não pode derrubar a lista por
             cima do que já se sabe — vira aviso discreto, abaixo. */}
         {isError && feedbacks.length === 0 && (
            <ErrorState
               title="Não foi possível carregar seus feedbacks"
               onRetry={refetch}
               retrying={isFetching}
            />
         )}

         {!isLoading && !isError && feedbacks.length === 0 && (
            <EmptyState
               icon={MdOutlineRateReview}
               title="Você ainda não enviou nada"
               description="Achou um problema ou tem uma ideia para o sistema? Conte para a gente."
               action={
                  <Button
                     color="primary"
                     size="sm"
                     className="text-xs"
                     onClick={() => setNovoAberto(true)}
                  >
                     <HiPlus className="mr-2 h-4 w-4" aria-hidden />
                     Enviar feedback
                  </Button>
               }
            />
         )}

         {feedbacks.length > 0 && (
            <>
               {isError && (
                  <StaleNotice onRetry={refetch} retrying={isFetching} />
               )}
               <div className="space-y-2.5">
                  {feedbacks.map((feedback) => (
                     <FeedbackCard
                        key={feedback.id}
                        feedback={feedback}
                        novaMensagem={naoLidas.has(feedback.id)}
                        onAbrir={(id) => setParams({ id: String(id) })}
                     />
                  ))}
               </div>
            </>
         )}

         <ConversaModal
            feedbackId={conversaId}
            onClose={() => setParams({ id: undefined })}
            onNovoFeedback={() => {
               setParams({ id: undefined });
               setNovoAberto(true);
            }}
         />

         {/* Sem `rota`: aberto daqui, o feedback é sobre o sistema em geral. */}
         <EnviarFeedbackModal
            show={novoAberto}
            onClose={() => setNovoAberto(false)}
         />
      </div>
   );
}
