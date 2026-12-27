"use client";

import { useRef, useState } from "react";
import { HiPlus } from "react-icons/hi";
import { MdOutlineRateReview } from "react-icons/md";
import { EnviarFeedbackModal } from "@/components/feedback/EnviarFeedbackModal";
import { TIPO_META } from "@/components/feedback/feedbackMeta";
import {
   EsqueletoLinhas,
   LinhaFeedback,
} from "@/components/feedback/LinhaFeedback";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";
import { Militar } from "@/components/lista/MilitarRow";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";
import {
   TIPOS_AVISO_AUTOR,
   useAvisosNaoLidosDeFeedback,
   useMeusFeedbacks,
} from "@/hooks/queries";
import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";
import { formatRelativeTime } from "utils/dateHandler";
import { ConversaModal } from "./components/ConversaModal";

/**
 * "Meus feedbacks". Sem item no menu (ele é filtrado por RBAC): o acesso é pelo
 * link do `EnviarFeedbackModal` e pelo sino. A conversa aberta é a do `?id=`;
 * abrir e fechar usam `replace`, para o voltar não reabrir conversas.
 */
export default function MeusFeedbacksPage() {
   const [novoAberto, setNovoAberto] = useState(false);
   const { searchParams, setParams } = useSearchParamsUpdater();
   const idParam = searchParams.get("id");
   // Só inteiro positivo vira requisição; o resto abre o "não encontrado".
   const conversaId = idParam
      ? /^[1-9]\d*$/.test(idParam)
         ? Number(idParam)
         : -1
      : null;
   const naoLidas = useAvisosNaoLidosDeFeedback(TIPOS_AVISO_AUTOR);
   const { data, isError, isFetching, refetch } = useMeusFeedbacks();
   const listaRef = useRef<HTMLDivElement>(null);

   /** O botão que abre some (da janela ou da lista vazia): o foco fica antes
    *  na lista, e é para ela que a janela nova o devolve. */
   const novoDeDentro = () => {
      listaRef.current?.focus({ preventScroll: true });
      setNovoAberto(true);
   };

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

         <div
            ref={listaRef}
            tabIndex={-1}
            role="region"
            aria-label="Feedbacks enviados"
            className="overflow-clip rounded border border-slate-200 bg-white shadow-sm outline-none"
         >
            {isError && data && (
               <StaleNotice
                  className="m-2"
                  onRetry={refetch}
                  retrying={isFetching}
               />
            )}
            {!data ? (
               isError ? (
                  <ErrorState
                     embedded
                     title="Não foi possível carregar seus feedbacks"
                     onRetry={refetch}
                     retrying={isFetching}
                  />
               ) : (
                  <div role="status">
                     <span className="sr-only">Carregando feedbacks…</span>
                     <EsqueletoLinhas />
                  </div>
               )
            ) : data.length === 0 ? (
               <EmptyState
                  embedded
                  icon={MdOutlineRateReview}
                  title="Você ainda não enviou nada"
                  description="Achou um problema ou tem uma ideia para o sistema? Conte para a gente."
                  action={
                     <Button size="sm" onClick={novoDeDentro}>
                        <HiPlus aria-hidden />
                        Enviar feedback
                     </Button>
                  }
               />
            ) : (
               <ul className="divide-y divide-slate-100">
                  {data.map((f) => {
                     const Icone = TIPO_META[f.tipo].icon;
                     const ultima = f.ultima_mensagem;
                     return (
                        <LinhaFeedback
                           key={f.id}
                           feedback={f}
                           inicio={
                              <>
                                 <Icone
                                    aria-hidden
                                    className="size-4 shrink-0 text-slate-500"
                                 />
                                 <span className="sr-only">
                                    {TIPO_META[f.tipo].label}
                                 </span>
                              </>
                           }
                           marca={
                              naoLidas.has(f.id) && (
                                 <span
                                    aria-hidden
                                    className="bg-primary-600 mr-1.5 inline-block size-2 rounded-full"
                                 />
                              )
                           }
                           previa={
                              ultima ? (
                                 <>
                                    <span className="font-semibold text-slate-700">
                                       {ultima.do_autor ? (
                                          "Você"
                                       ) : ultima.autor ? (
                                          <Militar user={ultima.autor} />
                                       ) : (
                                          "Administração"
                                       )}
                                       :
                                    </span>{" "}
                                    {ultima.texto}
                                 </>
                              ) : (
                                 f.descricao
                              )
                           }
                           lateral={
                              <>
                                 {naoLidas.has(f.id) && (
                                    <span className="text-primary-700 shrink-0 font-semibold">
                                       Nova mensagem
                                    </span>
                                 )}
                                 <span className="shrink-0 tabular-nums">
                                    {formatRelativeTime(f.ultima_atividade)}
                                 </span>
                              </>
                           }
                           onOpen={() => setParams({ id: String(f.id) })}
                        />
                     );
                  })}
               </ul>
            )}
         </div>

         {conversaId !== null && (
            <ConversaModal
               key={conversaId}
               feedbackId={conversaId}
               listaRef={listaRef}
               onClose={() => setParams({ id: undefined })}
               onNovoFeedback={() => {
                  setParams({ id: undefined });
                  novoDeDentro();
               }}
            />
         )}

         {/* Sem `rota`: aberto daqui, o feedback é sobre o sistema em geral. */}
         <EnviarFeedbackModal
            show={novoAberto}
            onClose={() => setNovoAberto(false)}
         />
      </div>
   );
}
