"use client";

import React, {
   createContext,
   useContext,
   useState,
   useCallback,
   useEffect,
   useLayoutEffect,
   useRef,
} from "react";
import { createPortal, flushSync } from "react-dom";
import clsx from "clsx";
import {
   MdCheck,
   MdChevronRight,
   MdClose,
   MdInfoOutline,
   MdPriorityHigh,
   MdWarningAmber,
} from "react-icons/md";
import { Spinner } from "@/components/ui/spinner";

/** Um problema da lista. Com `campo`, o clique leva a ele. */
export type ItemDoAviso = {
   texto: string;
   /** Complemento à direita, ex.: "obrigatório". */
   detalhe?: string;
   /** `id` do elemento que recebe o foco. */
   campo?: string;
};

type Toast = {
   id: string;
   /**
    * Chave de substituicao: um `push` com `key` remove antes o toast que ja
    * tem a mesma `key`, em vez de empilhar outro igual. Sem `key`, empilha.
    * Um `loading` vira o seguinte da mesma `key` no próprio aviso.
    */
   key?: string;
   title?: string;
   message?: string;
   /** `loading`: em andamento, sem prazo, até o resultado com a mesma `key`. */
   type?: "info" | "success" | "warning" | "error" | "loading";
   itens?: ItemDoAviso[];
   /** Botão do aviso; o clique também o fecha. */
   acao?: { rotulo: string; onClick: () => void };
   /**
    * Duracao em ms ate o auto-fechamento. Padrao 6000. Use `0` para um toast
    * persistente (fica ate o usuario fechar) — util para listas de erro de
    * validacao que o usuario precisa ler enquanto corrige os campos.
    */
   duration?: number;
};

const DEFAULT_DURATION = 6000;
const SAIDA_MS = 300;
/** Lista com mais linhas (`\n`) que isto nasce recolhida, com "Ver mais". */
const LINHAS_ABERTAS = 4;
const ITENS_ABERTOS = 3;
/** Respiro para atravessar o vão entre dois avisos sem fechar a pilha. */
const FECHAR_PILHA_MS = 180;

type ToastContextValue = {
   toasts: Toast[];
   push: (t: Omit<Toast, "id">) => void;
   /** Pelo `id` ou pela `key`. */
   remove: (idOuKey: string) => void;
};

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

const toastConfig = {
   success: { icon: MdCheck, cor: "bg-green-100 text-green-700" },
   error: { icon: MdPriorityHigh, cor: "bg-red-100 text-red-700" },
   warning: { icon: MdWarningAmber, cor: "bg-amber-100 text-amber-700" },
   info: { icon: MdInfoOutline, cor: "bg-blue-100 text-blue-700" },
   loading: { icon: Spinner, cor: "bg-slate-100 text-slate-600" },
};

const BOTAO =
   "col-start-2 row-start-2 mt-1 min-h-7 justify-self-start rounded-full bg-slate-100 px-3 text-[13px] font-medium text-slate-900 transition-colors hover:bg-slate-200 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-slate-500 sm:col-start-3 sm:row-start-1 sm:mt-0 sm:ml-2.5";

/** Leva ao campo e diz se o aviso ficou por cima dele. */
function irAoCampo(id: string, aviso: HTMLElement | null) {
   const el = document.getElementById(id);
   if (!el) return false;
   el.scrollIntoView({ block: "center" });
   // `focusVisible`: o alvo pode ser botão, que não mostra foco vindo do mouse.
   el.focus({ preventScroll: true, focusVisible: true });
   const campo = el.getBoundingClientRect();
   const caixa = aviso?.getBoundingClientRect();
   return (
      !!caixa &&
      campo.bottom > caixa.top &&
      campo.top < caixa.bottom &&
      campo.right > caixa.left &&
      campo.left < caixa.right
   );
}

type Medida = { largura: number; altura: number };

function ToastItem({
   toast,
   pausado,
   recolhido,
   oculto,
   estilo,
   onMedir,
   onRemove,
}: {
   toast: Toast;
   pausado: boolean;
   /** Atrás do aviso da frente: só a borda aparece. */
   recolhido: boolean;
   oculto: boolean;
   estilo: React.CSSProperties;
   onMedir: (id: string, medida: Medida) => void;
   onRemove: (id: string) => void;
}) {
   const { id, title, message = "", itens, acao } = toast;
   const carregando = toast.type === "loading";
   const [saindo, setSaindo] = useState(false);
   // `undefined`: a pessoa ainda não abriu nem recolheu.
   const [expandido, setExpandido] = useState<boolean>();
   const conteudo = useRef<HTMLDivElement>(null);
   const { icon: Icon, cor } = toastConfig[toast.type || "info"];
   const duration = carregando ? 0 : (toast.duration ?? DEFAULT_DURATION);
   const persistent = duration <= 0;
   const restante = useRef({ de: toast, ms: duration });
   const longo = itens
      ? itens.length > ITENS_ABERTOS
      : message.split("\n").length > LINHAS_ABERTAS;
   // Com `acao`, o botão ocupa o lugar do "Ver mais": nasce aberto.
   const aberto = expandido ?? (!longo || !!acao);
   // Erro atrás de um aviso mais novo espera voltar à frente: senão some sem
   // ninguém ter lido.
   const erroEscondido = recolhido && toast.type === "error";
   const parado = pausado || !!expandido || erroEscondido;

   useEffect(() => {
      if (persistent || parado || saindo) return;
      // O `loading` que virou resultado começa a contar agora.
      if (restante.current.de !== toast)
         restante.current = { de: toast, ms: duration };
      const inicio = Date.now();
      const timer = setTimeout(() => setSaindo(true), restante.current.ms);
      return () => {
         clearTimeout(timer);
         restante.current.ms -= Date.now() - inicio;
      };
   }, [persistent, parado, saindo, toast, duration]);

   // Sem a animação de saída, que engoliria um resultado chegando no meio dela.
   const fechar = () => (carregando ? onRemove(id) : setSaindo(true));

   useEffect(() => {
      if (!saindo) return;
      const timer = setTimeout(() => onRemove(id), SAIDA_MS);
      return () => clearTimeout(timer);
   }, [saindo, id, onRemove]);

   // A pilha precisa do tamanho de cada aviso para posicionar o seguinte.
   useLayoutEffect(() => {
      const el = conteudo.current;
      if (!el) return;
      const medir = () =>
         onMedir(id, { largura: el.offsetWidth, altura: el.offsetHeight });
      medir();
      if (typeof ResizeObserver === "undefined") return;
      const observador = new ResizeObserver(medir);
      observador.observe(el);
      return () => observador.disconnect();
   }, [id, onMedir]);

   return (
      <div
         className={clsx(
            "absolute bottom-0 left-0 box-content overflow-hidden rounded-[22px] border border-slate-300 bg-white shadow-lg transition-[transform,translate,scale,opacity,width,height] duration-300 ease-out",
            "sm:top-0 sm:bottom-auto [body:has([data-slot=dialog-content])_&]:top-0 [body:has([data-slot=dialog-content])_&]:bottom-auto",
            "starting:translate-y-4 starting:opacity-0 sm:starting:-translate-y-4",
            saindo && "scale-95",
            saindo || oculto
               ? "pointer-events-none opacity-0"
               : "pointer-events-auto opacity-100"
         )}
         style={estilo}
         role="alert"
         // Tocar no aviso não tira o foco de quem o tinha: caindo no `body`, o
         // Esc seguinte fechava as duas janelas empilhadas de uma vez.
         onMouseDown={(e) => e.preventDefault()}
      >
         <div
            ref={conteudo}
            inert={recolhido}
            className={clsx(
               "relative grid w-max max-w-[min(440px,calc(100vw-30px))] grid-cols-[auto_minmax(0,1fr)_auto] py-2 pr-2 pl-2.5 transition-opacity duration-200 sm:grid-cols-[auto_minmax(0,1fr)_auto_auto]",
               message.includes("\n") ? "items-start" : "items-center",
               recolhido && "opacity-0"
            )}
         >
            <div
               className={clsx(
                  "relative mr-2.5 flex size-[26px] items-center justify-center rounded-full",
                  cor
               )}
            >
               <Icon aria-hidden className="size-4" />
               {!persistent && (
                  <svg
                     aria-hidden
                     viewBox="0 0 26 26"
                     className="absolute inset-0 -rotate-90"
                  >
                     <circle
                        cx="13"
                        cy="13"
                        r="12"
                        pathLength="100"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeDasharray="100"
                        style={{
                           animation: `toast-progress ${duration}ms linear forwards`,
                           animationPlayState: parado ? "paused" : "running",
                        }}
                     />
                  </svg>
               )}
            </div>

            <div className="min-w-0 py-0.5">
               {title && (
                  <h3 className="text-sm font-semibold text-slate-900">
                     {title}
                  </h3>
               )}
               {/* Altura limitada: a lista de missões sem valor vigente pode
                   passar da tela. O conteúdo rola e o X (irmão deste bloco)
                   fica sempre visível. */}
               {message && (
                  <p
                     className={clsx(
                        "break-words whitespace-pre-line",
                        title
                           ? "text-[13px] text-slate-600"
                           : "text-sm font-medium text-slate-900",
                        !aberto
                           ? "line-clamp-2"
                           : "max-h-[60vh] overflow-y-auto"
                     )}
                  >
                     {message}
                  </p>
               )}
            </div>

            {acao && (
               <button
                  type="button"
                  onClick={() => {
                     // Sai já, sem animação: na saída, um segundo clique
                     // repetiria a ação.
                     onRemove(id);
                     acao.onClick();
                  }}
                  className={BOTAO}
               >
                  {acao.rotulo}
               </button>
            )}

            {(longo || !aberto) && !acao && (
               <button
                  type="button"
                  onClick={() => setExpandido(!aberto)}
                  aria-expanded={aberto}
                  className={BOTAO}
               >
                  {aberto
                     ? "Ocultar"
                     : itens
                       ? `Ver ${itens.length}`
                       : "Ver mais"}
               </button>
            )}

            {itens && aberto && (
               <ul className="col-[2/-1] row-start-3 max-h-[40vh] overflow-y-auto pr-1.5">
                  {itens.map(({ texto, detalhe, campo }, i) => {
                     const linha = (
                        <>
                           <span className="min-w-0 flex-1 break-words">
                              {texto}
                           </span>
                           {detalhe && (
                              <span className="text-red-700">{detalhe}</span>
                           )}
                        </>
                     );
                     const classe =
                        "flex min-h-[30px] w-full items-center gap-3 rounded px-1 py-1 text-left text-[13px] text-slate-800";
                     return (
                        <li key={i}>
                           {campo ? (
                              <button
                                 type="button"
                                 onClick={() => {
                                    if (irAoCampo(campo, conteudo.current))
                                       setExpandido(false);
                                 }}
                                 title="Ir para o campo"
                                 className={clsx(
                                    classe,
                                    "hover:bg-slate-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-slate-500"
                                 )}
                              >
                                 {linha}
                                 <MdChevronRight
                                    aria-hidden
                                    className="size-4 shrink-0 text-slate-500"
                                 />
                              </button>
                           ) : (
                              <div className={classe}>{linha}</div>
                           )}
                        </li>
                     );
                  })}
               </ul>
            )}

            <button
               type="button"
               onClick={fechar}
               className="col-start-3 row-start-1 ml-1.5 inline-flex size-7 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-200 hover:text-slate-900 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-slate-500 sm:col-start-4"
               aria-label="Fechar"
            >
               <MdClose aria-hidden className="size-4" />
            </button>
         </div>
      </div>
   );
}

/**
 * Separada do provider: abrir a pilha e medir os avisos não pode re-renderizar
 * toda tela que usa `useToast`.
 *
 * No mobile fica embaixo para nao cobrir o cabecalho e o botao de salvar da
 * pagina; com uma janela aberta vai para o topo, para nao cobrir os botoes do
 * rodape da janela. `--sentido` é para onde a pilha cresce.
 */
function PilhaDeAvisos({
   toasts,
   onRemove,
}: {
   toasts: Toast[];
   onRemove: (id: string) => void;
}) {
   const [aberta, setAberta] = useState(false);
   const [medidas, setMedidas] = useState<Record<string, Medida>>({});
   const pilha = useRef<HTMLDivElement>(null);
   const fechamento = useRef<ReturnType<typeof setTimeout>>(undefined);

   const medir = useCallback((id: string, medida: Medida) => {
      setMedidas((m) =>
         m[id]?.largura === medida.largura && m[id]?.altura === medida.altura
            ? m
            : { ...m, [id]: medida }
      );
   }, []);

   const cancelarFechamento = () => {
      clearTimeout(fechamento.current);
      fechamento.current = undefined;
   };

   const abrirPilha = () => {
      cancelarFechamento();
      setAberta(true);
   };

   // Fecha pelo ponteiro fora da pilha, e não por `pointerleave`: ele não
   // dispara quando o aviso sob o ponteiro some, e a contagem dos outros ficava
   // parada. No toque, a pilha fica aberta até o próximo toque fora dela.
   useEffect(() => {
      if (!aberta) return;
      const agendar = () => {
         // Sem reagendar: com o ponteiro andando lá fora, o prazo nunca vencia.
         if (fechamento.current) return;
         fechamento.current = setTimeout(() => {
            fechamento.current = undefined;
            if (!pilha.current?.contains(document.activeElement))
               setAberta(false);
         }, FECHAR_PILHA_MS);
      };
      const aoMover = (e: Event) => {
         if (!pilha.current?.contains(e.target as Node)) agendar();
      };
      // Levantar o dedo também dispara `pointerleave` na raiz.
      const aoSair = (e: PointerEvent) => {
         if (e.pointerType !== "touch") agendar();
      };
      const raiz = document.documentElement;
      document.addEventListener("pointermove", aoMover);
      document.addEventListener("pointerdown", aoMover);
      document.addEventListener("focusin", aoMover);
      raiz.addEventListener("pointerleave", aoSair);
      return () => {
         cancelarFechamento();
         document.removeEventListener("pointermove", aoMover);
         document.removeEventListener("pointerdown", aoMover);
         document.removeEventListener("focusin", aoMover);
         raiz.removeEventListener("pointerleave", aoSair);
      };
   }, [aberta]);

   // Aviso fechado leva junto o foco ou o ponteiro que mantinha a pilha aberta.
   const removerDaPilha = useCallback(
      (id: string) => {
         // Síncrono: com o X removido ainda focado, a conferência abaixo achava
         // que o foco seguia na pilha e ela ficava aberta.
         flushSync(() => onRemove(id));
         requestAnimationFrame(() => {
            const el = pilha.current;
            if (!el?.matches(":hover") && !el?.contains(document.activeElement))
               setAberta(false);
         });
      },
      [onRemove]
   );

   const frente = toasts[0] && medidas[toasts[0].id];
   const deslocamentos = toasts.map((_, i) =>
      aberta
         ? toasts
              .slice(0, i)
              .reduce((y, t) => y + (medidas[t.id]?.altura ?? 0) + 10, 0)
         : Math.min(i, 2) * 9
   );

   // Avisos que saíram por qualquer caminho (X, prazo, `key`, `remove`).
   useEffect(() => {
      setMedidas((m) => {
         const atuais = Object.entries(m).filter(([id]) =>
            toasts.some((t) => t.id === id)
         );
         return atuais.length === Object.keys(m).length
            ? m
            : Object.fromEntries(atuais);
      });
   }, [toasts]);

   return (
      <div
         ref={pilha}
         aria-live="assertive"
         onPointerOver={abrirPilha}
         onFocus={abrirPilha}
         className="pointer-events-none fixed bottom-5 left-1/2 z-9999 size-0 [--sentido:-1] sm:top-5 sm:bottom-auto sm:[--sentido:1] [body:has([data-slot=dialog-content])_&]:top-5 [body:has([data-slot=dialog-content])_&]:bottom-auto [body:has([data-slot=dialog-content])_&]:[--sentido:1]"
      >
         {toasts.map((toast, i) => {
            const recolhido = !aberta && i > 0;
            const medida = recolhido ? frente : medidas[toast.id];
            return (
               <ToastItem
                  key={toast.id}
                  toast={toast}
                  pausado={aberta}
                  recolhido={recolhido}
                  oculto={recolhido && i > 2}
                  onMedir={medir}
                  onRemove={removerDaPilha}
                  estilo={{
                     width: medida?.largura,
                     height: medida?.altura,
                     zIndex: toasts.length - i,
                     transform: `translate(-50%, calc(var(--sentido) * ${deslocamentos[i]}px)) scale(${recolhido ? 1 - Math.min(i, 2) * 0.05 : 1})`,
                  }}
               />
            );
         })}
      </div>
   );
}

export function ToastProvider({ children }: { children: React.ReactNode }) {
   const [toasts, setToasts] = useState<Toast[]>([]);
   // O portal só existe no cliente: no servidor não há `document`.
   const [montado, setMontado] = useState(false);
   useEffect(() => setMontado(true), []);

   const push = useCallback((t: Omit<Toast, "id">) => {
      const novo = String(Date.now()) + Math.random().toString(36).slice(2, 8);
      setToasts((s) => {
         const anterior = t.key ? s.find((x) => x.key === t.key) : undefined;
         // Mesmo `id`, mesmo aviso na tela: o progresso vira o resultado.
         const id = anterior?.type === "loading" ? anterior.id : novo;
         return [{ id, ...t }, ...s.filter((x) => x !== anterior)];
      });
   }, []);

   const remove = useCallback((idOuKey: string) => {
      setToasts((s) => s.filter((t) => t.id !== idOuKey && t.key !== idOuKey));
   }, []);

   return (
      <ToastContext.Provider value={{ toasts, push, remove }}>
         {children}

         {montado &&
            createPortal(
               <PilhaDeAvisos toasts={toasts} onRemove={remove} />,
               document.body
            )}

         {/* CSS Animation */}
         <style jsx global>{`
            @keyframes toast-progress {
               from {
                  stroke-dashoffset: 0;
               }
               to {
                  stroke-dashoffset: 100;
               }
            }
         `}</style>
      </ToastContext.Provider>
   );
}

export function useToast() {
   const ctx = useContext(ToastContext);
   if (!ctx) throw new Error("useToast must be used within a ToastProvider");
   return ctx;
}

export default ToastProvider;
