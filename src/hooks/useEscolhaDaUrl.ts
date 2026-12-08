"use client";

import {
   startTransition,
   useCallback,
   useLayoutEffect,
   useOptimistic,
   useRef,
} from "react";

/**
 * Valor de um controle cujo estado vigente vive fora dele (tipicamente a URL),
 * com a escolha exibida na hora e a navegação em transição.
 *
 * Um controle cujo valor exibido vem direto de `useSearchParams` e cuja
 * mudança grava por `router.replace` "volta" ao valor antigo até a navegação
 * comitar: `router.replace` é transição com busca de RSC. Aqui a escolha é
 * `useOptimistic`: vale enquanto a transição em que `aoEscolher` roda está
 * pendente e, quando ela termina, devolve o controle ao valor da prop — a URL
 * comitada —, tenha a escrita vingado ou não (superada por outra, descartada,
 * desfeita por voltar). Sem `useEffect` e sem espelho que possa ficar preso
 * num valor que a URL nunca teve. É o padrão `ChipGroup` de
 * `docs/app/guides/interactive-apps` do Next.
 *
 * `aoEscolher` roda DENTRO do `startTransition`: o `router.replace` (ou
 * `setParams`) precisa ser chamado ali, não depois, para a transição dele
 * entrar na mesma e segurar o otimista até o commit. Se o pai usa `setState`
 * em vez de URL, o `setState` dentro da transição comita junto do otimista.
 *
 * @param valorExterno valor vigente na fonte (URL comitada, estado do pai).
 *                     A identidade não importa para o otimista: um array ou
 *                     objeto novo a cada render funciona (o exibido aparece na
 *                     hora e volta a ele ao fim da transição). Só importa a
 *                     jusante, em deps de `useMemo`/`memo`/efeito que recebam o
 *                     valor exibido: aí estabilize-o (ex.: por `join(",")`).
 * @param aoEscolher   grava a escolha na fonte (`router.replace`, `setParams`
 *                     ou `setState` do pai)
 * @returns `[valor exibido, escolher, pendente]` — `pendente` é `true` desde a
 *          escolha até o commit da navegação. `escolher(valor, { gravar:
 *          false })` só atualiza o exibido (e `pendente`), sem chamar
 *          `aoEscolher`: serve ao "Limpar" que zera vários controles e grava a
 *          query numa escrita só, dentro da mesma transição.
 */
export function useEscolhaDaUrl<T>(
   valorExterno: T,
   aoEscolher: (valor: T) => void
): [T, (valor: T, opcoes?: { gravar?: boolean }) => void, boolean] {
   const [exibido, otimizar] = useOptimistic(valorExterno);
   const [pendente, otimizarPendente] = useOptimistic(false);

   // Por ref: o chamador passa uma arrow nova a cada render e `escolher` fica
   // estável (vai para handlers e deps de efeito). Atribuída num layout
   // effect, não no render: escrita durante o render, um render de transição
   // descartado deixaria na ref o callback de um render que não comitou.
   const aoEscolherRef = useRef(aoEscolher);
   useLayoutEffect(() => {
      aoEscolherRef.current = aoEscolher;
   });

   const escolher = useCallback(
      (valor: T, opcoes?: { gravar?: boolean }) => {
         startTransition(() => {
            otimizar(valor);
            otimizarPendente(true);
            if (opcoes?.gravar !== false) aoEscolherRef.current(valor);
         });
      },
      [otimizar, otimizarPendente]
   );

   return [exibido, escolher, pendente];
}
