"use client";

import {
   useCallback,
   useEffect,
   useLayoutEffect,
   useRef,
   useState,
} from "react";
import dynamic from "next/dynamic";
import { Dialog } from "@base-ui/react/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAuth } from "@/app/context/auth";
import { brasaoUrl } from "@/lib/orgBrasao";
import { dentroDoPrazo, jaViu, marcarVista } from "./regras";
import type { CenaProps } from "./cena";
import { LimiteDeErro } from "./limiteDeErro";

/** Trava: cena parada por esse tempo de tela visível, libera o botão. */
const TEMPO_LIMITE_MS = 8_000;

function SemCena({ onTexto, onFim }: CenaProps) {
   useEffect(() => {
      onTexto();
      onFim();
   }, [onTexto, onFim]);

   return null;
}

const Cena = dynamic(
   () => import("./cena").catch(() => ({ default: SemCena })),
   { ssr: false }
);

/** Saudação em tela cheia, uma vez por pessoa em cada aparelho. */
export function SaudacaoAnoNovo() {
   const { userId, user, userPg, activeOrg } = useAuth();
   const [estado, setEstado] = useState<"oculta" | "aberta" | "fechada">(
      "oculta"
   );

   // Layout effect: decide antes da pintura, sem a tela inicial piscar, e nunca
   // no servidor, onde não há `localStorage` (hidratação).
   useLayoutEffect(() => {
      if (userId === null) return;
      if (dentroDoPrazo(Date.now()) && !jaViu(userId)) setEstado("aberta");
   }, [userId]);

   if (estado === "oculta" || userId === null) return null;

   return (
      <LimiteDeErro>
         <Janela
            aberta={estado === "aberta"}
            posto={userPg}
            nome={user}
            sigla={activeOrg}
            onEntrar={() => {
               marcarVista(userId);
               setEstado("fechada");
            }}
         />
      </LimiteDeErro>
   );
}

function Janela({
   aberta,
   posto,
   nome,
   sigla,
   onEntrar,
}: {
   aberta: boolean;
   posto: string | null;
   nome: string | null;
   sigla: string | null;
   onEntrar: () => void;
}) {
   const [iniciou, setIniciou] = useState(false);
   const [comTexto, setComTexto] = useState(false);
   const [terminou, setTerminou] = useState(false);
   const [semImagem, setSemImagem] = useState(false);
   const janelaRef = useRef<HTMLDivElement>(null);
   const botaoRef = useRef<HTMLButtonElement>(null);
   const terminouRef = useRef(false);
   const brasao = brasaoUrl(sigla);

   const iniciar = useCallback(() => setIniciou(true), []);
   const mostrarTexto = useCallback(() => setComTexto(true), []);
   const terminar = useCallback(() => {
      terminouRef.current = true;
      setComTexto(true);
      setTerminou(true);
   }, []);

   // A trava recomeça a cada marco da cena (aparelho lento não perde o fim) e
   // só conta tempo de tela visível, porque com a aba oculta a cena pausa.
   useEffect(() => {
      if (terminou) return;
      let limite: ReturnType<typeof setTimeout>;
      const armar = () => {
         clearTimeout(limite);
         if (!document.hidden) limite = setTimeout(terminar, TEMPO_LIMITE_MS);
      };
      armar();
      document.addEventListener("visibilitychange", armar);
      return () => {
         clearTimeout(limite);
         document.removeEventListener("visibilitychange", armar);
      };
   }, [iniciou, comTexto, terminou, terminar]);

   useEffect(() => {
      if (terminou) botaoRef.current?.focus();
   }, [terminou]);

   // Fica no DOM desde o início (o leitor de tela já recebe); só a opacidade entra.
   const entrada = (atraso: string) =>
      cn(
         "transition-[opacity,translate] duration-700 ease-out motion-reduce:delay-0",
         atraso,
         comTexto ? "opacity-100" : "translate-y-3.5 opacity-0"
      );

   return (
      // Sem `onOpenChange`: Esc e clique fora não fecham; só o botão.
      <Dialog.Root open={aberta} disablePointerDismissal>
         <Dialog.Portal>
            <Dialog.Popup
               ref={janelaRef}
               // Enquanto o botão não aparece, o foco fica na própria janela.
               initialFocus={() =>
                  terminouRef.current ? botaoRef.current : janelaRef.current
               }
               className="fixed inset-0 z-100 overflow-y-auto bg-[linear-gradient(180deg,#050914_0%,#0a1428_52%,#1b2440_78%,#4a2f3a_90%,#7a4632_100%)] text-white outline-hidden transition-opacity duration-300 data-ending-style:opacity-0"
            >
               <Cena
                  onInicio={iniciar}
                  onTexto={mostrarTexto}
                  onFim={terminar}
               />
               <div className="relative flex min-h-full flex-col items-center px-6 pt-[50dvh] pb-[calc(max(15dvh,96px)+env(safe-area-inset-bottom))] text-center [@media(max-height:620px)]:pt-[46dvh] [@media(max-height:620px)]:pb-11">
                  <Dialog.Title
                     className={cn(
                        "max-w-3xl text-[clamp(24px,4.4vw,44px)] leading-[1.15] font-bold tracking-[-0.01em] text-balance wrap-anywhere",
                        entrada("delay-0")
                     )}
                  >
                     Feliz Ano Novo
                     {nome ? (
                        <>
                           ,{" "}
                           {/* A linha quebra depois da vírgula; o posto só se
                               separa do nome se os dois não couberem juntos. */}
                           <span className="inline-block max-w-full">
                              {posto && (
                                 <span className="uppercase">{posto} </span>
                              )}
                              <span className="capitalize">{nome}</span>!
                           </span>
                        </>
                     ) : (
                        "!"
                     )}
                  </Dialog.Title>
                  <Dialog.Description
                     render={<div />}
                     className="flex flex-col items-center"
                  >
                     <p
                        className={cn(
                           "mt-3 max-w-[30em] text-[clamp(15px,1.5vw,18px)] leading-normal text-pretty text-[#dbe3f2]",
                           entrada("delay-300")
                        )}
                     >
                        Obrigado por fazer parte do nosso ano. Que 2027 traga
                        saúde, paz e bons momentos ao lado de quem você ama.
                     </p>
                     <div
                        className={cn(
                           "mt-4.5 flex items-center gap-2.5 text-sm text-[#dbe3f2] [@media(max-height:620px)]:sr-only",
                           entrada("delay-600")
                        )}
                     >
                        {brasao && !semImagem && (
                           <img
                              src={brasao}
                              alt={`Brasão ${sigla?.toUpperCase()}`}
                              onError={() => setSemImagem(true)}
                              className="h-9.5 w-auto"
                           />
                        )}
                        <span>Equipe FATCONTROL</span>
                     </div>
                  </Dialog.Description>
                  <Button
                     ref={botaoRef}
                     onClick={onEntrar}
                     // Ocupa o lugar desde o início, sem foco nem clique.
                     style={{
                        visibility: terminou ? "visible" : "hidden",
                        opacity: terminou ? 1 : 0,
                     }}
                     className="mt-auto h-11 shrink-0 px-6 shadow-lg transition-opacity duration-400 focus-visible:ring-white focus-visible:ring-offset-slate-950"
                  >
                     Entrar no sistema
                  </Button>
               </div>
            </Dialog.Popup>
         </Dialog.Portal>
      </Dialog.Root>
   );
}
