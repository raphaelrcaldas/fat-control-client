"use client";

import { useCallback, useId, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { HiExclamation, HiOutlineClock } from "react-icons/hi";
import { useEtapasPendentes } from "@/hooks/queries";
import { formatDateFull } from "utils/dateHandler";
import { StaleNotice } from "@/components/ui/StaleNotice";
import { cn } from "@/lib/utils";
import { ETAPA_LABEL, nomeMissao, type ItemLabel } from "./itemLabel";

/** Teto do backend — vem tudo de uma vez e a lista é fatiada no cliente. */
const LIMIT = 100;

interface EtapasPendentesAlertProps {
   /** Janela de datas visível na tela — não filtra a busca, só marca o
       que está fora dela. */
   dataIni: string;
   dataFim: string;
   isSimulador?: boolean;
   /** Termo da unidade nos textos ("etapa" por padrão). */
   itemLabel?: ItemLabel;
}

export function EtapasPendentesAlert({
   dataIni,
   dataFim,
   isSimulador = false,
   itemLabel = ETAPA_LABEL,
}: EtapasPendentesAlertProps) {
   const [expandido, setExpandido] = useState(false);
   const [cortado, setCortado] = useState(false);
   const listaId = useId();
   const listaNo = useRef<HTMLUListElement>(null);
   const observador = useRef<ResizeObserver>(null);
   // Recolhida, o que não cabe na linha fica invisível, para sair também do
   // Tab. Aberta, a lista rola, e a medida que vale é a de recolhida.
   const medir = useCallback(() => {
      const lista = listaNo.current;
      if (!lista) return;
      const aberta = lista.dataset.aberta === "true";
      if (!aberta) lista.scrollTop = 0;
      let corta = false;
      for (const item of Array.from(lista.children) as HTMLElement[]) {
         const fora =
            !aberta &&
            item.offsetTop + item.offsetHeight > lista.clientHeight + 1;
         item.style.visibility = fora ? "hidden" : "";
         corta ||= fora;
      }
      if (!aberta) setCortado(corta);
   }, []);
   // A lista aparece só quando há pendência: o medidor acompanha o nó.
   const listaRef = useCallback(
      (lista: HTMLUListElement) => {
         observador.current?.disconnect();
         listaNo.current = lista;
         if (!lista || typeof ResizeObserver === "undefined") return;
         observador.current = new ResizeObserver(medir);
         observador.current.observe(lista);
      },
      [medir]
   );
   const { data, isError, refetch, isFetching } = useEtapasPendentes(
      LIMIT,
      true,
      isSimulador
   );
   // Os links mudam de largura sem a caixa da lista mudar (o relógio entra com
   // o período): mede de novo a cada um destes.
   useLayoutEffect(() => {
      medir();
   }, [data, dataIni, dataFim, expandido, medir]);
   // No celular a lista recolhida nem é desenhada e guarda a rolagem: abre do
   // começo.
   useLayoutEffect(() => {
      if (expandido && listaNo.current) listaNo.current.scrollTop = 0;
   }, [expandido]);
   const editorPath = isSimulador
      ? "/instrucao/simulador"
      : "/estatistica/etapas";

   // Falha de carga NÃO pode se parecer com "nada pendente": o componente
   // existe justamente para impedir que pendência passe batido.
   if (isError && !data) {
      return (
         <StaleNotice
            role="alert"
            className="shrink-0"
            message={`Não foi possível verificar as ${itemLabel.plural} pendentes`}
            onRetry={() => refetch()}
            retrying={isFetching}
         />
      );
   }

   // Atualização que falhou com a resposta em mãos: mantém e avisa
   const aviso = isError && (
      <StaleNotice
         className="shrink-0"
         message="Não foi possível atualizar as pendências"
         onRetry={refetch}
         retrying={isFetching}
      />
   );

   if (!data || data.total === 0) return aviso || null;

   const { total, total_missoes, missoes } = data;
   // Acima do teto do backend o expandir não alcança tudo — dizer isso é
   // melhor do que sumir com o resto em silêncio.
   const naoListadas = total_missoes - missoes.length;

   return (
      <>
         {aviso}
         <section
            aria-label="Pendências de verificação"
            className="flex flex-wrap items-center gap-x-2 gap-y-1.5 rounded border border-l-4 border-amber-300 border-l-amber-500 bg-amber-50 px-3 py-1.5 text-xs text-amber-900"
         >
            <HiExclamation aria-hidden className="size-4 shrink-0" />
            {/* A live region é só a frase-resumo: envolver a lista de links
                faria o leitor de tela reler tudo a cada expandir. */}
            <p role="status" className="font-semibold whitespace-nowrap">
               {total === 1
                  ? `1 ${itemLabel.singular} pendente`
                  : `${total} ${itemLabel.plural} pendentes`}
               <span className="max-sm:sr-only"> de verificação</span>
            </p>

            <ul
               ref={listaRef}
               id={listaId}
               data-aberta={expandido}
               className={cn(
                  "relative min-w-0 flex-1 flex-wrap items-center gap-1.5",
                  expandido
                     ? "flex max-h-40 overflow-y-auto max-md:order-last max-md:basis-full"
                     : "flex max-h-[26px] overflow-hidden max-md:hidden"
               )}
            >
               {missoes.map((missao) => {
                  // A missão só entra aqui com etapa pendente, então o
                  // intervalo já é o das pendências: se ele escapa da janela
                  // da tela, é pendência que ficou invisível.
                  const fora =
                     missao.primeira_data < dataIni ||
                     missao.ultima_data > dataFim;
                  // Toda missão de simulador se chama "Simulador": o título não
                  // distingue os links, a dupla e a data sim. O link mostra só
                  // DD/MM; o ano fica no title.
                  const dupla = isSimulador && missao.trigramas.length > 0;
                  const nome = dupla
                     ? `${formatDateFull(missao.primeira_data).slice(0, 5)} ${missao.trigramas.join("•")}`
                     : isSimulador
                       ? (missao.titulo ?? `Missão #${missao.missao_id}`)
                       : nomeMissao(missao.missao_id, missao.titulo);
                  const nomeCompleto = dupla
                     ? `${missao.trigramas.join("•")} ${formatDateFull(missao.primeira_data)}`
                     : nome;
                  return (
                     <li key={missao.missao_id}>
                        <Link
                           href={`${editorPath}/missao/${missao.missao_id}?etapa=${missao.etapa_id}`}
                           prefetch={false}
                           title={`Abrir ${nomeCompleto} — ${missao.total} ${itemLabel.singular}(s) pendente(s)${fora ? ", fora do período filtrado" : ""}`}
                           className={cn(
                              "focus-visible:outline-primary-600 inline-flex h-[26px] items-center gap-1 rounded border px-2 font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:-outline-offset-2",
                              fora
                                 ? "border-amber-500 bg-amber-100 hover:bg-amber-200"
                                 : "border-amber-300 bg-white hover:bg-amber-100"
                           )}
                        >
                           {fora && (
                              <HiOutlineClock
                                 aria-hidden
                                 className="size-3.5 shrink-0"
                              />
                           )}
                           {/* Sem title próprio: o do span venceria o do link
                               e esconderia a contagem e o "fora do período". */}
                           <span className="max-w-48 truncate">{nome}</span>
                           <span className="font-normal">({missao.total})</span>
                        </Link>
                     </li>
                  );
               })}
               {expandido && naoListadas > 0 && (
                  <li>e mais {naoListadas} não listadas</li>
               )}
            </ul>

            {/* No celular os links ficam recolhidos; nas demais larguras o
                botão só aparece quando eles não cabem na linha. */}
            <button
               type="button"
               onClick={() => setExpandido((v) => !v)}
               aria-expanded={expandido}
               aria-controls={listaId}
               className={cn(
                  "focus-visible:outline-primary-600 ml-auto h-[26px] rounded border border-dashed border-amber-400 px-2 font-medium whitespace-nowrap hover:bg-amber-100 focus-visible:outline-2",
                  !cortado && !expandido && "md:hidden"
               )}
            >
               {expandido
                  ? "Ocultar"
                  : total_missoes === 1
                    ? "Ver 1 missão"
                    : `Ver ${total_missoes} missões`}
            </button>
         </section>
      </>
   );
}
