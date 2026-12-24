import { useEffect, useRef } from "react";

/**
 * Trilho de abas com rolagem lateral (celular): rola só o trilho, o bastante
 * para a aba ativa aparecer inteira. Sem `scrollIntoView`, que também rolaria
 * a página. Devolve o ref de um elemento que contenha o `tablist`.
 */
export function useAbaAtivaVisivel(indice: number) {
   const ref = useRef<HTMLDivElement>(null);

   useEffect(() => {
      // Um quadro depois: o `setActiveTab` do Flowbite ainda vai renderizar.
      const quadro = requestAnimationFrame(() => {
         const aba = ref.current?.querySelector<HTMLElement>(
            '[role="tablist"] [aria-selected="true"]'
         );
         const trilho = aba?.closest<HTMLElement>('[role="tablist"]');
         if (!aba || !trilho) return;
         const a = aba.getBoundingClientRect();
         const t = trilho.getBoundingClientRect();
         const folga = parseFloat(getComputedStyle(trilho).paddingRight) || 0;
         if (a.right > t.right - folga) {
            trilho.scrollLeft += a.right - t.right + folga;
         } else if (a.left < t.left + folga) {
            trilho.scrollLeft -= t.left + folga - a.left;
         }
      });
      return () => cancelAnimationFrame(quadro);
   }, [indice]);

   return ref;
}
