"use client";

import {
   startTransition,
   useEffect,
   useLayoutEffect,
   useOptimistic,
   useRef,
   useState,
} from "react";

/**
 * Campo de texto/data cujo valor vigente vive na URL: rascunho local com
 * gravação adiada, no mesmo hook.
 *
 * O campo exibe o rascunho (resposta imediata na digitação) e grava na URL
 * depois de `atrasoMs` de pausa. `router.replace` é transição: a URL
 * comitada chega tarde e traz o valor de uma gravação ANTERIOR, quando o
 * operador já digitou mais. Ressincronizar sem critério devolvia o campo ao
 * valor antigo e comia os caracteres digitados no intervalo.
 *
 * O hook guarda o CONJUNTO dos valores que ele mesmo gravou e ainda não viu
 * chegar à URL (como o `emittedRef` de `DateFilterInput`). Um valor da URL
 * que está nele é eco da própria gravação — o rascunho fica; ao chegar o
 * ÚLTIMO gravado, a fila está em dia e o conjunto esvazia. Qualquer outro
 * valor veio por fora (voltar/avançar, link, o pai): o rascunho o adota, o
 * debounce pendente é descartado (não pode gravar por cima) e o conjunto
 * recomeça.
 *
 * Só o eco não basta para esvaziar o conjunto: a gravação pode terminar sem
 * a URL mudar — superada por outra, descartada por uma navegação, ou igual ao
 * valor vigente. O conjunto então ficava com valores que a URL nunca mais
 * traria, e um voltar/link para um deles era tomado por eco (campo vazio com o
 * filtro aplicado); o rascunho ficava num valor sem filtro. Por isso a
 * gravação roda numa transição com um `useOptimistic` de pendência (como
 * `DateFilterInput`): no fim dela, sem gravação agendada, o conjunto esvazia e,
 * se o rascunho ainda é o último valor gravado, o campo realinha à URL
 * comitada.
 *
 * @param valorUrl vigente na URL (já com o default aplicado, se houver)
 * @param gravar   escreve o valor na URL (`setParams`); roda após o debounce,
 *                 uma vez por pausa, dentro de uma transição
 * @param atrasoMs pausa na digitação antes de gravar
 * @param aceita   valor que pode ir à URL (ex.: data completa e válida).
 *                 Recusado, o rascunho muda mas nada é agendado — e a gravação
 *                 pendente de um valor anterior é descartada, para não
 *                 sobrescrever o que o operador está digitando
 * @returns `[rascunho, digitar, limpar]` — `limpar(valor)` zera o rascunho
 *          para `valor` (o que a URL terá depois: `""`, ou o default de uma
 *          data) e cancela a gravação pendente; quem chama grava a URL por
 *          conta própria, em lote com os demais campos, no mesmo tique. Chame
 *          `limpar` FORA de uma `startTransition`: o rascunho é `useState`, e
 *          dentro da transição só mudaria na tela quando a navegação comitasse
 *          (a escrita da URL, essa sim, vai na transição).
 */
export function useCampoDaUrl(
   valorUrl: string,
   gravar: (valor: string) => void,
   atrasoMs: number,
   aceita: (valor: string) => boolean = () => true
): [string, (valor: string) => void, (valor?: string) => void] {
   const [rascunho, setRascunho] = useState(valorUrl);
   const [pendente, marcarPendente] = useOptimistic(false);
   const gravados = useRef<{ valores: Set<string>; ultimo: string | null }>({
      valores: new Set(),
      ultimo: null,
   });
   const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

   // Por ref, atribuída num layout effect: escrita durante o render, um render
   // de transição descartado deixaria aqui o callback de um render que não
   // comitou.
   const gravarRef = useRef(gravar);
   useLayoutEffect(() => {
      gravarRef.current = gravar;
   });

   const cancelar = () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current);
      timerRef.current = null;
   };

   useEffect(() => cancelar, []);

   const agendar = (valor: string) => {
      cancelar();
      timerRef.current = setTimeout(() => {
         timerRef.current = null;
         gravados.current.valores.add(valor);
         gravados.current.ultimo = valor;
         // Na transição, para `pendente` durar até o commit da navegação.
         startTransition(() => {
            marcarPendente(true);
            gravarRef.current(valor);
         });
      }, atrasoMs);
   };

   useEffect(() => {
      const { valores, ultimo } = gravados.current;
      if (valores.has(valorUrl)) {
         if (valorUrl === ultimo) {
            valores.clear();
            gravados.current.ultimo = null;
         }
         return;
      }
      // Veio por fora: vale a URL, e o que estava para ser gravado não vale mais.
      cancelar();
      valores.clear();
      gravados.current.ultimo = null;
      setRascunho(valorUrl);
   }, [valorUrl]);

   // Fim da transição da gravação: a fila de gravações acabou, com a URL
   // chegando ao valor gravado ou não. O que não chegou não chega mais.
   useEffect(() => {
      if (pendente || timerRef.current !== null) return;
      const { valores, ultimo } = gravados.current;
      valores.clear();
      gravados.current.ultimo = null;
      if (ultimo !== null) {
         setRascunho((atual) => (atual === ultimo ? valorUrl : atual));
      }
   }, [pendente]);

   const digitar = (valor: string) => {
      setRascunho(valor);
      if (aceita(valor)) agendar(valor);
      else cancelar();
   };

   const limpar = (valor = "") => {
      cancelar();
      setRascunho(valor);
      // O valor que a URL terá depois da limpeza é o último esperado: gravações
      // anteriores que ainda cheguem são eco, não mudança externa. A transição
      // vazia marca o fim da fila no mesmo tique da escrita de quem chama
      // (entra na mesma transição dela): ao comitar, o conjunto esvazia — mesmo
      // que a URL já estivesse em `valor` e nenhum valor novo chegasse.
      gravados.current.valores.add(valor);
      gravados.current.ultimo = valor;
      startTransition(() => marcarPendente(true));
   };

   return [rascunho, digitar, limpar];
}
