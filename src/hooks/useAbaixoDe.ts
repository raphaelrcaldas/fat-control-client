"use client";

import { useLayoutEffect, useState } from "react";

/** Breakpoints do Tailwind, na expressão que a media query entende. */
const BREAKPOINTS = {
   sm: "40rem",
   md: "48rem",
   lg: "64rem",
   xl: "80rem",
} as const;

export type Breakpoint = keyof typeof BREAKPOINTS;

/**
 * Verdadeiro abaixo do breakpoint pedido.
 *
 * Existe para o que CSS não alcança: texto de rótulo em prop (uma opção de
 * select não é elemento e não aceita classe responsiva) e `inert`, que é
 * atributo. Layout continua sendo trabalho de classe responsiva.
 *
 * A consulta usa a expressão IDÊNTICA à do Tailwind (`md:` é 48rem, 768px).
 *
 * O primeiro render é sempre o de desktop (`false`), inclusive no servidor: em
 * componente renderizado no servidor, mostre por classe, não por este hook. No
 * navegador, o valor é corrigido antes da pintura.
 */
export function useAbaixoDe(breakpoint: Breakpoint): boolean {
   const [compacto, setCompacto] = useState(false);

   // Layout effect: corrige o valor antes da pintura. Com `useEffect`, quem
   // monta só a versão visível piscava vazio no celular com dado em cache.
   useLayoutEffect(() => {
      const mq = window.matchMedia(`(min-width: ${BREAKPOINTS[breakpoint]})`);
      const aplicar = () => setCompacto(!mq.matches);
      aplicar();
      mq.addEventListener("change", aplicar);
      return () => mq.removeEventListener("change", aplicar);
   }, [breakpoint]);

   return compacto;
}
