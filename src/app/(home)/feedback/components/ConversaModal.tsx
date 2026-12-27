"use client";

import { useEffect, useState, type RefObject } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { MdLockOutline, MdSend } from "react-icons/md";
import { JanelaConversa } from "@/components/feedback/JanelaConversa";
import { STATUS_META, TIPO_META } from "@/components/feedback/feedbackMeta";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import {
   feedbackKeys,
   TIPOS_AVISO_AUTOR,
   useEnviarMensagem,
   useMarcarConversaLida,
   useMeuFeedback,
} from "@/hooks/queries";
import { MENSAGEM_MAX, mensagemSchema } from "services/routes/feedbacks";
import { isConflictError, isNotFoundError } from "utils/apiErrors";
import { formatDateTime } from "utils/dateHandler";

/** A conversa de um feedback do autor; encerrada, só leitura. */
export function ConversaModal({
   feedbackId,
   listaRef,
   onClose,
   onNovoFeedback,
}: {
   /** Id inválido na URL chega não positivo: "não encontrado" sem requisição. */
   feedbackId: number;
   listaRef: RefObject<HTMLDivElement | null>;
   onClose: () => void;
   onNovoFeedback: () => void;
}) {
   const queryClient = useQueryClient();
   const id = feedbackId > 0 ? feedbackId : null;
   const consulta = useMeuFeedback(id);
   const feedback = consulta.data;
   useMarcarConversaLida(id, TIPOS_AVISO_AUTOR);
   const envio = useEnviarMensagem(feedbackId);
   const [texto, setTexto] = useState("");

   // 409 (encerrada enquanto a pessoa escrevia) e 404 (excluído no meio do
   // caminho): a conversa é relida para assumir o estado atual.
   const encerrada = envio.isError && isConflictError(envio.error);
   const excluido = envio.isError && isNotFoundError(envio.error);
   useEffect(() => {
      if ((encerrada || excluido) && id !== null) {
         queryClient.invalidateQueries({
            queryKey: feedbackKeys.meDetail(id),
         });
      }
   }, [encerrada, excluido, id, queryClient]);

   // Sem os eventos reais, dá para digitar, mas não enviar.
   const podeEnviar =
      mensagemSchema.safeParse({ texto }).success &&
      !envio.isPending &&
      !consulta.isPlaceholderData;

   function enviar() {
      if (!podeEnviar) return;
      // A que não saiu volta ao campo: o balão passa a ser o da nova.
      const naoEnviada = envio.isError ? envio.variables! : "";
      envio.mutate(texto.trim());
      setTexto(naoEnviada);
   }

   const status = feedback && STATUS_META[feedback.status];

   return (
      <JanelaConversa
         souAutor
         feedback={feedback}
         parcial={consulta.isPlaceholderData}
         consulta={consulta}
         meta={(f) =>
            `${TIPO_META[f.tipo].label} · enviado em ${formatDateTime(f.created_at)}` +
            (f.rota ? ` · tela ${f.rota}` : "")
         }
         pendente={
            envio.variables && (envio.isPending || envio.isError)
               ? {
                    texto: envio.variables,
                    estado: envio.isPending
                       ? "enviando"
                       : excluido
                         ? "excluido"
                         : encerrada
                           ? "encerrada"
                           : "falhou",
                    onRetry: () => envio.mutate(envio.variables!),
                 }
               : undefined
         }
         ocupado={envio.isPending}
         temTexto={!!texto.trim() || envio.isError}
         listaRef={listaRef}
         onClose={onClose}
         rodape={
            status?.terminal ? (
               <div className="flex flex-wrap items-center gap-3 text-xs text-slate-700">
                  <MdLockOutline
                     aria-hidden
                     className="size-4 shrink-0 text-slate-500"
                  />
                  <p className="min-w-0 flex-1">
                     Conversa encerrada — este feedback foi marcado como{" "}
                     {status.label}.
                  </p>
                  <Button variant="outline" size="xs" onClick={onNovoFeedback}>
                     Novo feedback
                  </Button>
                  {/* Encerrada enquanto a pessoa digitava. */}
                  {texto.trim() && (
                     <p className="max-h-24 w-full overflow-auto break-words whitespace-pre-line">
                        <span className="font-semibold">Não enviado:</span>{" "}
                        {texto}
                     </p>
                  )}
               </div>
            ) : (
               <>
                  <div className="flex items-end gap-2">
                     <Textarea
                        aria-label="Mensagem para a administração"
                        placeholder="Escreva uma mensagem…"
                        rows={1}
                        maxLength={MENSAGEM_MAX}
                        value={texto}
                        onChange={(e) => setTexto(e.target.value)}
                        onKeyDown={(e) => {
                           if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                              e.preventDefault();
                              enviar();
                           }
                        }}
                        className="field-sizing-content max-h-32 min-h-9 resize-none"
                     />
                     <Button
                        size="sm"
                        className="aria-disabled:opacity-50"
                        disabled={!podeEnviar}
                        focusableWhenDisabled
                        aria-busy={envio.isPending}
                        onClick={enviar}
                     >
                        {envio.isPending ? <Spinner /> : <MdSend aria-hidden />}
                        Enviar
                     </Button>
                  </div>
                  {texto.length >= MENSAGEM_MAX - 200 && (
                     <p className="mt-1 text-right text-xs text-slate-500 tabular-nums">
                        {texto.length}/{MENSAGEM_MAX}
                     </p>
                  )}
               </>
            )
         }
      />
   );
}
