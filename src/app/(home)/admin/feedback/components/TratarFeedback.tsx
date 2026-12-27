"use client";

import { useRef, useState, type RefObject } from "react";
import { HiOutlineTrash } from "react-icons/hi";
import { MdSend } from "react-icons/md";
import { useToast } from "@/app/context/toast";
import { JanelaConversa } from "@/components/feedback/JanelaConversa";
import {
   ORIGEM_LABEL,
   STATUS_META,
   STATUS_ORDEM,
   TIPO_META,
} from "@/components/feedback/feedbackMeta";
import { Militar } from "@/components/lista/MilitarRow";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { NativeSelect } from "@/components/ui/native-select";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import {
   TIPOS_AVISO_ADMIN,
   useDeleteFeedback,
   useEnviarMensagemAdmin,
   useFeedback,
   useMarcarConversaLida,
   useUpdateFeedback,
} from "@/hooks/queries";
import {
   MENSAGEM_MAX,
   type Feedback,
   type FeedbackStatus,
} from "services/routes/feedbacks";
import { formatSaveError } from "utils/apiErrors";
import { formatDateTime } from "utils/dateHandler";

/** Tratar é conversar: o texto e a situação são gravados juntos. */
export function TratarFeedback({
   resumo,
   listaRef,
   onExcluido,
   onClose,
}: {
   /** O item da lista: cabeçalho e abertura, enquanto a conversa não chega. */
   resumo: Feedback;
   listaRef: RefObject<HTMLDivElement | null>;
   onExcluido: () => void;
   onClose: () => void;
}) {
   const { push } = useToast();
   const detalhe = useFeedback(resumo.id);
   useMarcarConversaLida(resumo.id, TIPOS_AVISO_ADMIN);
   const enviar = useEnviarMensagemAdmin();
   const atualizar = useUpdateFeedback();
   const exclusao = useDeleteFeedback();
   const salvando = enviar.isPending || atualizar.isPending;
   const feedback = detalhe.data ?? { ...resumo, eventos: [] };

   const [texto, setTexto] = useState("");
   // Sem escolha, a situação acompanha o servidor.
   const [escolhida, setEscolhida] = useState<FeedbackStatus | null>(null);
   const [perguntando, setPerguntando] = useState(false);
   const excluiu = useRef(false);
   // O segundo de dois cliques chega antes de o botão ficar ocupado.
   const gravando = useRef(false);

   const status = escolhida ?? feedback.status;
   const textoLimpo = texto.trim();
   const mudou = status !== feedback.status;
   const habilitado = !salvando && (!!textoLimpo || mudou);

   async function salvar() {
      if (!habilitado || gravando.current) return;
      gravando.current = true;
      try {
         const mudanca = mudou ? { status } : {};
         if (textoLimpo) {
            await enviar.mutateAsync({
               id: resumo.id,
               data: { texto: textoLimpo, ...mudanca },
            });
         } else {
            await atualizar.mutateAsync({ id: resumo.id, data: { status } });
         }
         push({
            type: "success",
            message: textoLimpo ? "Mensagem enviada" : "Situação atualizada",
         });
         setTexto("");
         setEscolhida(null);
      } catch (err: unknown) {
         push({
            type: "error",
            message: formatSaveError(err, "Erro ao salvar", {
               fields: { texto: "Mensagem", status: "Situação" },
            }),
         });
      } finally {
         gravando.current = false;
      }
   }

   const excluir = () =>
      exclusao
         .mutateAsync(resumo.id)
         .then(() => {
            excluiu.current = true;
            push({ type: "success", message: "Feedback excluído" });
            onExcluido();
         })
         .catch((err: Error) => {
            setPerguntando(false);
            push({ type: "error", message: err.message });
         });

   return (
      <JanelaConversa
         souAutor={false}
         feedback={feedback}
         parcial={!detalhe.data}
         consulta={detalhe}
         meta={(f) => (
            <>
               <span className="uppercase">{f.uae}</span> ·{" "}
               <Militar user={f.autor} />
               {` · ${TIPO_META[f.tipo].label} · via ${ORIGEM_LABEL[f.origem]} · ${formatDateTime(f.created_at)}`}
               {f.rota && ` · tela ${f.rota}`}
            </>
         )}
         ocupado={salvando || exclusao.isPending}
         temTexto={!!textoLimpo}
         listaRef={listaRef}
         semVolta={excluiu}
         onClose={onClose}
         rodape={
            <div className="space-y-2.5">
               <div>
                  <Textarea
                     aria-label="Mensagem ao autor"
                     rows={2}
                     maxLength={MENSAGEM_MAX}
                     value={texto}
                     // `disabled` tiraria o foco do teclado.
                     readOnly={salvando}
                     placeholder={`Escreva ao autor, que é avisado no ${
                        resumo.origem === "fatbird" ? "FatBird" : "client"
                     }…`}
                     onChange={(e) => setTexto(e.target.value)}
                     onKeyDown={(e) => {
                        if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
                           e.preventDefault();
                           salvar();
                        }
                     }}
                  />
                  {texto.length >= MENSAGEM_MAX - 200 && (
                     <p className="text-right text-xs text-slate-500 tabular-nums">
                        {texto.length}/{MENSAGEM_MAX}
                     </p>
                  )}
               </div>
               <div className="flex flex-wrap items-center justify-end gap-2">
                  <Button
                     variant="ghost"
                     size="sm"
                     className="mr-auto max-sm:w-9 max-sm:px-0"
                     aria-label="Excluir feedback"
                     disabled={salvando}
                     onClick={() => setPerguntando(true)}
                  >
                     <HiOutlineTrash aria-hidden />
                     <span className="max-sm:hidden">Excluir</span>
                  </Button>
                  <label className="flex items-center gap-2 text-xs text-slate-600">
                     Situação
                     <span className="w-36">
                        <NativeSelect
                           value={status}
                           disabled={salvando}
                           onChange={(e) =>
                              setEscolhida(e.target.value as FeedbackStatus)
                           }
                        >
                           {STATUS_ORDEM.map((valor) => (
                              <option key={valor} value={valor}>
                                 {STATUS_META[valor].label}
                              </option>
                           ))}
                        </NativeSelect>
                     </span>
                  </label>
                  <Button
                     size="sm"
                     className="aria-disabled:opacity-50"
                     disabled={!habilitado}
                     // Desabilitado depois de gravar, mantém o foco na janela.
                     focusableWhenDisabled
                     aria-busy={salvando}
                     onClick={salvar}
                  >
                     {salvando ? <Spinner /> : <MdSend aria-hidden />}
                     {salvando
                        ? enviar.isPending
                           ? "Enviando…"
                           : "Atualizando…"
                        : !textoLimpo
                          ? "Atualizar situação"
                          : mudou
                            ? `Enviar e marcar como ${STATUS_META[status].label}`
                            : "Enviar"}
                  </Button>
               </div>
               <ConfirmModal
                  show={perguntando}
                  title="Excluir feedback?"
                  description={`"${resumo.titulo}" será apagado definitivamente, junto com a conversa com o autor.`}
                  icon={HiOutlineTrash}
                  confirmButtonText="Excluir"
                  isLoading={exclusao.isPending}
                  onClose={() => setPerguntando(false)}
                  onConfirm={excluir}
               />
            </div>
         }
      />
   );
}
