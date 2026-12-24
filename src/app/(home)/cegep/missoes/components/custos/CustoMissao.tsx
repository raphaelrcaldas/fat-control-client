"use client";

import {
   useEffect,
   useRef,
   useState,
   type Dispatch,
   type SetStateAction,
} from "react";
import { createPortal } from "react-dom";
import { Drawer, Popover } from "flowbite-react";
import { HiX } from "react-icons/hi";
import type { MissaoCustos, Pernoite } from "services/routes/cegep/missoes";
import { useAbaixoDe } from "@/hooks/useAbaixoDe";
import { CustoGatilho } from "./CustoGatilho";
import { CustoPainel } from "./CustoPainel";
import { CustoPrevia } from "./CustoPrevia";
import { TEXTOS_CUSTO } from "./custosMissao";

interface CustoMissaoProps {
   custos: MissaoCustos;
   /** Recarregando a missão com o valor antigo em tela: o gatilho esmaece. */
   atualizando?: boolean;
   pernoitesMissao: Pick<
      Pernoite,
      "id" | "data_ini" | "data_fim" | "cidade_id"
   >[];
}

/** Um contêiner aberto por vez: prévia e painel nunca juntos. */
type Estado =
   | { tipo: "fechado" }
   | { tipo: "previa" }
   | { tipo: "painel"; militarId: number | null };

const FECHADO: Estado = { tipo: "fechado" };
const PREVIA: Estado = { tipo: "previa" };

/**
 * Custo da missão no cabeçalho: o gatilho, a prévia e o painel com a memória
 * de cálculo, governados por um estado só (`fechado | previa | painel`).
 *
 * A prévia abre num `Popover` ancorado no gatilho a partir de `sm` e numa
 * folha de baixo (`Drawer` inferior) no celular. O `useAbaixoDe` só escolhe
 * qual dos dois abre — o primeiro render é o de desktop e, fechados, os dois
 * desenham a mesma coisa (só o gatilho), então não há o que piscar nem
 * divergência de hidratação. Valor × ícone no gatilho é CSS dele.
 *
 * Inválido e sem pernoites: a prévia abre e explica; ela mesma não oferece o
 * painel.
 */
export function CustoMissao({
   custos,
   atualizando = false,
   pernoitesMissao,
}: CustoMissaoProps) {
   const [estado, setEstado] = useState<Estado>(FECHADO);
   const celular = useAbaixoDe("sm");
   // Prévia aberta e o breakpoint muda (girar o aparelho, redimensionar a
   // janela): o contêiner dela (Popover × folha) deixaria de existir, então
   // ela fecha. Ajuste no render, sem efeito.
   const [celularAnterior, setCelularAnterior] = useState(celular);
   if (celularAnterior !== celular) {
      setCelularAnterior(celular);
      if (estado.tipo === "previa") setEstado(FECHADO);
   }
   const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
   const gatilhoRef = useRef<HTMLSpanElement>(null);
   const fecharFolhaRef = useRef<HTMLButtonElement>(null);
   const tipoAnterior = useRef(estado.tipo);
   const eraCelular = useRef(celular);
   const timerPainel = useRef<number | undefined>(undefined);

   const previaAberta = estado.tipo === "previa";
   const popoverAberto = previaAberta && !celular;
   const folhaAberta = previaAberta && celular;

   useEffect(() => {
      setPortalTarget(document.body);
      return () => window.clearTimeout(timerPainel.current);
   }, []);

   // Foco. O `ref` fica num wrapper `contents`, não no botão: o `Popover`
   // clona o gatilho espalhando `...children.props` depois do ref de
   // posicionamento, e um `ref` nosso o sobrescreveria.
   useEffect(() => {
      const de = tipoAnterior.current;
      const folhaEraAberta = de === "previa" && (celular || eraCelular.current);
      tipoAnterior.current = estado.tipo;
      eraCelular.current = celular;
      if (de === estado.tipo) return;
      const gatilho =
         gatilhoRef.current?.querySelector<HTMLButtonElement>(
            ":scope > button"
         );
      if (folhaAberta) {
         fecharFolhaRef.current?.focus();
      } else if (de === "painel" || folhaEraAberta) {
         // Folha fechada (inclusive porque a tela passou a desktop e ela
         // saiu do DOM): o Drawer não devolve foco. Painel fechado: ele
         // devolve a quem o abriu, mas se foi uma linha da folha (agora
         // inerte) o foco cairia no `body`. No desktop o Popover devolve.
         if (gatilho && document.activeElement !== gatilho) gatilho.focus();
      }
   }, [estado.tipo, folhaAberta, celular]);

   // `onOpenChange` do Popover: clique no gatilho, Escape ou clique fora.
   // No celular o Popover nunca abre (`open` falso), e o mesmo clique abre a
   // folha. Fechar só desfaz a prévia, nunca o painel — nem o que está para
   // abrir: o timer de `abrirPainel` só cai quando a prévia volta a abrir.
   const mudarPrevia: Dispatch<SetStateAction<boolean>> = (valor) => {
      const abrir = typeof valor === "function" ? valor(popoverAberto) : valor;
      if (abrir) window.clearTimeout(timerPainel.current);
      setEstado((atual) =>
         abrir ? PREVIA : atual.tipo === "previa" ? FECHADO : atual
      );
   };

   const fechar = () => {
      window.clearTimeout(timerPainel.current);
      setEstado(FECHADO);
   };

   // Linha de militar ou "Memória completa": fecha a prévia e abre o painel
   // no tick seguinte. No mesmo commit, o Popover devolveria o foco ao
   // gatilho num microtask DEPOIS de o painel focar o botão de fechar —
   // roubando-o. Um tick depois, o foco já está no gatilho, e o painel o
   // registra como quem o abriu (e o devolve a ele ao fechar).
   const abrirPainel = (militarId: number | null) => {
      setEstado(FECHADO);
      window.clearTimeout(timerPainel.current);
      timerPainel.current = window.setTimeout(
         () => setEstado({ tipo: "painel", militarId }),
         0
      );
   };

   const previa = <CustoPrevia custos={custos} onAbrirPainel={abrirPainel} />;

   return (
      // `contents`: o wrapper não entra no layout do cabeçalho; só dá ao
      // efeito de foco um ponto de onde achar o botão do gatilho.
      <span ref={gatilhoRef} className="contents">
         <Popover
            open={popoverAberto}
            onOpenChange={mudarPrevia}
            trigger="click"
            placement="bottom-end"
            arrow={false}
            aria-label={TEXTOS_CUSTO.titulo}
            // Padrão visual do projeto: `rounded` e borda `slate-200`, no
            // lugar do `rounded-lg`/`border-gray-200` do tema Flowbite.
            theme={{ base: "rounded border-slate-200 shadow-sm" }}
            content={
               // A prévia rola só o miolo: pede coluna flex com teto.
               <div className="flex max-h-[min(480px,calc(100dvh-160px))] w-[320px] max-w-[calc(100vw-(--spacing(4)))] flex-col">
                  {previa}
               </div>
            }
         >
            {/* `aria-expanded` explícito: o Popover só conhece o próprio
                `open`, falso no celular, onde a prévia abre na folha. */}
            <CustoGatilho
               custos={custos}
               atualizando={atualizando}
               aria-expanded={previaAberta}
            />
         </Popover>

         {portalTarget &&
            celular &&
            // Só no celular, para a prévia não existir em dobro no DOM do
            // desktop. Portal no `body`: o `translate` do wrapper de
            // PageTransition prenderia o `fixed` do Drawer à página.
            createPortal(
               <Drawer
                  open={folhaAberta}
                  onClose={fechar}
                  position="bottom"
                  aria-label={TEXTOS_CUSTO.titulo}
                  // Sem `DrawerHeader`, o id descrito pelo Drawer não existe.
                  aria-describedby={undefined}
                  // Fechada, a folha só sai da tela: segue montada como
                  // dialog modal. `inert` a tira do tab order e da árvore de
                  // acessibilidade.
                  inert={!folhaAberta}
                  aria-hidden={!folhaAberta}
                  className="flex max-h-[85dvh] flex-col overflow-hidden rounded-t p-0 pb-[env(safe-area-inset-bottom)]"
               >
                  {/* Sobre o canto do cabeçalho da prévia, à direita do
                      título e do total (alinhados à esquerda): uma faixa só
                      para o botão gastaria altura da folha. */}
                  <button
                     ref={fecharFolhaRef}
                     type="button"
                     onClick={fechar}
                     aria-label={`${TEXTOS_CUSTO.fechar} ${TEXTOS_CUSTO.titulo.toLowerCase()}`}
                     className="focus-visible:outline-primary-500 absolute top-1.5 right-1.5 z-10 grid size-9 place-items-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2"
                  >
                     <HiX aria-hidden className="h-5 w-5" />
                  </button>
                  {previa}
               </Drawer>,
               portalTarget
            )}

         <CustoPainel
            open={estado.tipo === "painel"}
            onClose={fechar}
            custos={custos}
            militarId={estado.tipo === "painel" ? estado.militarId : null}
            onSelecionar={(militarId) =>
               setEstado({ tipo: "painel", militarId })
            }
            pernoitesMissao={pernoitesMissao}
         />
      </span>
   );
}
