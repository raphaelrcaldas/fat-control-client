"use client";

import {
   useEffect,
   useRef,
   useState,
   type ReactNode,
   type RefObject,
} from "react";
import { MdErrorOutline, MdSearchOff } from "react-icons/md";
import { Militar } from "@/components/lista/MilitarRow";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogDescription,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { Skeleton } from "@/components/ui/Skeleton";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { cn } from "@/lib/utils";
import type {
   FeedbackDetalhe,
   FeedbackEvento,
} from "services/routes/feedbacks";
import { isNotFoundError } from "utils/apiErrors";
import { formatDateTime } from "utils/dateHandler";
import { STATUS_META } from "./feedbackMeta";
import { EtiquetaStatus } from "./LinhaFeedback";

/** Mensagem do autor que ainda não está gravada. "encerrada" e "excluido" são
 *  falhas definitivas: não há o que repetir. */
export interface Pendente {
   texto: string;
   estado: "enviando" | "falhou" | "encerrada" | "excluido";
   onRetry: () => void;
}

const FALHA = {
   falhou: "Não enviada ·",
   encerrada: "Não enviada — conversa encerrada",
   excluido: "Não enviada — feedback excluído",
};

/**
 * A conversa de um feedback, dos dois lados: quem usa a tela fica à direita.
 * Quem chama entrega o rodapé (o que se pode fazer) e o que ainda não foi
 * enviado.
 */
export function JanelaConversa({
   souAutor,
   feedback,
   parcial,
   consulta,
   meta,
   pendente,
   rodape,
   ocupado,
   temTexto,
   listaRef,
   semVolta,
   onClose,
}: {
   souAutor: boolean;
   feedback?: FeedbackDetalhe;
   /** Só a abertura é real: os eventos ainda não chegaram. */
   parcial: boolean;
   consulta: {
      isLoading: boolean;
      isError: boolean;
      error: unknown;
      isFetching: boolean;
      refetch: () => unknown;
   };
   /** Linha sob o título. */
   meta: (feedback: FeedbackDetalhe) => ReactNode;
   pendente?: Pendente;
   rodape?: ReactNode;
   /** Gravação em curso: a janela não fecha. */
   ocupado: boolean;
   /** Há texto que se perderia ao fechar. */
   temTexto: boolean;
   /** Para onde vai o foco quando a linha que abriu não existe mais. */
   listaRef: RefObject<HTMLDivElement | null>;
   semVolta?: RefObject<boolean>;
   onClose: () => void;
}) {
   const [descartando, setDescartando] = useState(false);
   const janelaRef = useRef<HTMLDivElement>(null);
   const [abriu] = useState(() =>
      typeof document === "undefined" ? null : document.activeElement
   );
   // O envio só se anuncia no render seguinte: um Esc nesse intervalo abre a
   // pergunta, que sai quando ele chega.
   if (ocupado && descartando) setDescartando(false);
   // 404 é definitivo mesmo com dado em cache.
   const visivel = isNotFoundError(consulta.error) ? undefined : feedback;

   return (
      <Dialog
         open
         onOpenChange={() =>
            // Excluído (404), o texto já não tem para onde ir.
            temTexto && visivel ? setDescartando(true) : onClose()
         }
         dismissible={!ocupado}
      >
         <DialogContent
            ref={janelaRef}
            size="2xl"
            finalFocus={() => {
               // Outra janela já tomou o foco (ex.: "Novo feedback").
               const outra = document.activeElement?.closest('[role="dialog"]');
               // As de confirmação, abertas por cima desta, são aninhadas.
               if (
                  outra &&
                  outra !== janelaRef.current &&
                  !outra.hasAttribute("data-nested")
               )
                  return false;
               if (
                  !semVolta?.current &&
                  abriu instanceof HTMLElement &&
                  abriu !== document.body &&
                  abriu.isConnected
               )
                  return abriu;
               // Devolver o elemento focaria o primeiro alvo dentro dele.
               listaRef.current?.focus({ preventScroll: true });
               return false;
            }}
         >
            <DialogHeader className="px-4 py-3">
               <DialogTitle className="flex items-center gap-2 sm:text-base">
                  <span className="truncate" title={visivel?.titulo}>
                     {visivel?.titulo ?? "Feedback"}
                  </span>
                  {visivel && <EtiquetaStatus status={visivel.status} />}
               </DialogTitle>
               {visivel && (
                  <DialogDescription
                     className="truncate"
                     title={visivel.rota ? `Tela ${visivel.rota}` : undefined}
                  >
                     {meta(visivel)}
                  </DialogDescription>
               )}
            </DialogHeader>
            {/* Rolável pelo teclado. */}
            <DialogBody
               tabIndex={0}
               className="focus-visible:ring-primary min-h-[min(10rem,20dvh)] bg-slate-50 px-4 py-3 outline-hidden focus-visible:ring-2 focus-visible:ring-inset"
            >
               {visivel ? (
                  <LinhaDoTempo
                     souAutor={souAutor}
                     feedback={visivel}
                     parcial={parcial}
                     pendente={pendente}
                     aviso={
                        consulta.isError && (
                           <StaleNotice
                              role={parcial ? "alert" : "status"}
                              message={`Não foi possível ${parcial ? "carregar" : "atualizar"} a conversa`}
                              onRetry={consulta.refetch}
                              retrying={consulta.isFetching}
                           />
                        )
                     }
                  />
               ) : consulta.isLoading ? (
                  <EsqueletoBaloes />
               ) : consulta.isError && !isNotFoundError(consulta.error) ? (
                  <ErrorState
                     embedded
                     compact
                     title="Não foi possível carregar este feedback"
                     onRetry={consulta.refetch}
                     retrying={consulta.isFetching}
                  />
               ) : (
                  // Um 404 só, de propósito: não diz se é de outra pessoa.
                  <EmptyState
                     icon={MdSearchOff}
                     title="Feedback não encontrado"
                     description="Ele pode ter sido excluído pela administração, ou o link está incorreto."
                  />
               )}
            </DialogBody>
            {visivel && rodape && (
               <div className="border-border border-t px-4 py-3">{rodape}</div>
            )}
            <ConfirmModal
               show={descartando}
               title="Descartar mensagem?"
               description="O que você escreveu e não foi enviado será perdido."
               onClose={() => setDescartando(false)}
               onConfirm={onClose}
               confirmButtonText="Descartar"
               cancelButtonText="Continuar editando"
            />
         </DialogContent>
      </Dialog>
   );
}

/** "DD/MM/AAAA" e "HH:mm", no horário local. */
function partes(iso: string) {
   const texto = formatDateTime(iso) ?? "";
   return { dia: texto.slice(0, 10), hora: texto.slice(11) };
}

function rotuloDia(dia: string): string {
   const hoje = partes(new Date().toISOString()).dia;
   const ontem = partes(new Date(Date.now() - 86_400_000).toISOString()).dia;
   return dia === hoje ? "Hoje" : dia === ontem ? "Ontem" : dia;
}

// É componente próprio porque o efeito precisa nascer dentro do portal da
// janela: no componente de fora, rodaria antes de a lista existir.
function LinhaDoTempo({
   souAutor,
   feedback,
   parcial,
   pendente,
   aviso,
}: {
   souAutor: boolean;
   feedback: FeedbackDetalhe;
   parcial: boolean;
   pendente?: Pendente;
   aviso: ReactNode;
}) {
   const ref = useRef<HTMLDivElement>(null);
   const total = feedback.eventos.length;

   // Só com o dado real: rolar sobre a abertura sozinha deixaria a mensagem
   // mais nova abaixo da dobra quando a conversa chegasse.
   useEffect(() => {
      const corpo = ref.current?.closest('[data-slot="dialog-body"]');
      if (corpo && !parcial) corpo.scrollTop = corpo.scrollHeight;
   }, [parcial, total, pendente?.estado]);

   // A abertura não vem em `eventos`.
   const eventos: FeedbackEvento[] = [
      {
         id: 0,
         tipo: "mensagem",
         texto: feedback.descricao,
         status: null,
         autor: feedback.autor,
         do_autor: true,
         created_at: feedback.created_at,
      },
      ...feedback.eventos,
   ];

   return (
      <div ref={ref} className="space-y-2">
         <ol aria-label="Conversa" className="space-y-2">
            {eventos.map((evento, i) => {
               const { dia, hora } = partes(evento.created_at);
               const meu = evento.do_autor === souAutor;
               return [
                  (i === 0 ||
                     dia !== partes(eventos[i - 1].created_at).dia) && (
                     <li
                        key={`dia-${dia}`}
                        className="flex items-center gap-2.5 text-xs font-semibold text-slate-500 before:h-px before:flex-1 before:bg-slate-200 after:h-px after:flex-1 after:bg-slate-200"
                     >
                        {rotuloDia(dia)}
                     </li>
                  ),
                  evento.tipo === "status" ? (
                     <li
                        key={evento.id}
                        className="text-center text-xs text-slate-500"
                     >
                        Situação alterada para{" "}
                        <span className="font-semibold text-slate-700">
                           {evento.status && STATUS_META[evento.status].label}
                        </span>
                        {evento.autor && (
                           <>
                              {" · "}
                              <Militar user={evento.autor} />
                           </>
                        )}
                        {` · ${hora}`}
                     </li>
                  ) : (
                     <Balao
                        key={evento.id}
                        meu={meu}
                        souAutor={souAutor}
                        texto={evento.texto}
                        rodape={hora}
                     >
                        {/* Na administração, quem respondeu pode ser outra pessoa. */}
                        {!(meu && souAutor) &&
                           (evento.autor ? (
                              <Militar user={evento.autor} />
                           ) : (
                              "Administração"
                           ))}
                     </Balao>
                  ),
               ];
            })}
            {pendente && (
               <Balao
                  meu
                  souAutor={souAutor}
                  texto={pendente.texto}
                  estado={pendente.estado}
                  rodape={
                     pendente.estado === "enviando" ? (
                        "enviando…"
                     ) : (
                        <>
                           <MdErrorOutline
                              aria-hidden
                              className="mr-1 inline size-3 align-[-2px]"
                           />
                           {FALHA[pendente.estado]}
                           {pendente.estado === "falhou" && (
                              <button
                                 type="button"
                                 onClick={pendente.onRetry}
                                 className="ml-1 min-h-[24px] font-semibold text-red-700 underline underline-offset-2"
                              >
                                 Tentar de novo
                              </button>
                           )}
                        </>
                     )
                  }
               />
            )}
         </ol>
         {parcial && !aviso && <EsqueletoBaloes />}
         {aviso}
      </div>
   );
}

// Só http(s); a pontuação que fecha a frase fica fora do link, e o parêntese
// só entra quando também abre dentro do endereço.
const ENDERECO =
   /(https?:\/\/(?:\([^\s<>"()]*\)|[^\s<>"()])*(?:\([^\s<>"()]*\)|[^\s<>".,;:!?()\]}'…”’»]))/i;

function Balao({
   meu,
   souAutor,
   texto,
   estado,
   rodape,
   children,
}: {
   meu: boolean;
   souAutor: boolean;
   texto: string | null;
   estado?: Pendente["estado"];
   rodape: ReactNode;
   /** Nome de quem escreveu. */
   children?: ReactNode;
}) {
   return (
      <li className={cn("flex", meu && "justify-end")}>
         <div
            className={cn(
               "max-w-[85%] rounded border px-2.5 py-1.5 text-xs",
               !meu && "border-slate-200 bg-white",
               meu &&
                  (souAutor
                     ? "border-primary-200 bg-primary-50"
                     : "border-slate-300 bg-slate-100"),
               // Fundo neutro: num tema vermelho, marca e erro se confundiriam
               estado && estado !== "enviando" && "border-red-300 bg-white",
               estado === "enviando" && "opacity-70"
            )}
         >
            {children && (
               <p className="truncate font-semibold text-slate-600">
                  {children}
               </p>
            )}
            <p className="break-words whitespace-pre-line text-slate-800">
               {/* Com grupo no split, os endereços ficam nas posições ímpares. */}
               {texto?.split(ENDERECO).map((parte, i) =>
                  i % 2 ? (
                     <a
                        key={i}
                        href={parte}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary-700 hover:text-primary-800 font-medium underline underline-offset-2"
                     >
                        {/* Sem o protocolo, o endereço cabe numa linha no celular. */}
                        {parte.replace(/^https?:\/\//i, "")}
                        <span className="sr-only select-none">
                           {" (em outra aba)"}
                        </span>
                     </a>
                  ) : (
                     parte
                  )
               )}
            </p>
            <p
               className="mt-0.5 text-right text-slate-600"
               role={estado && "status"}
            >
               {rodape}
            </p>
         </div>
      </li>
   );
}

function EsqueletoBaloes() {
   return (
      <div role="status">
         <span className="sr-only">Carregando conversa…</span>
         <div aria-hidden className="space-y-2">
            <Skeleton className="h-12 w-2/3" />
            <Skeleton className="ml-auto h-16 w-3/4" />
            <Skeleton className="h-10 w-1/2" />
         </div>
      </div>
   );
}
