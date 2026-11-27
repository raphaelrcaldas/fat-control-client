/** Primeiro ano controlado pelo sistema: piso de todo seletor de ano. */
export const PRIMEIRO_ANO = 2026;

interface YearOptionsParams {
   /** Anos além do atual a oferecer (ex.: exercício fiscal usa 2). */
   futuro?: number;
   /** Valores já em uso na tela (URL, registro salvo) que devem continuar selecionáveis fora da faixa. */
   incluir?: number[];
}

/**
 * Opções de um seletor de ano: do ano atual (mais `futuro`) até
 * {@link PRIMEIRO_ANO}, em ordem decrescente. Chame no render, não no módulo:
 * uma aba aberta na virada do ano ficaria sem o ano novo.
 */
export function getYearOptions({
   futuro = 0,
   incluir = [],
}: YearOptionsParams = {}): number[] {
   const topo = new Date().getFullYear() + futuro;
   const base = Array.from(
      { length: Math.max(topo - PRIMEIRO_ANO + 1, 0) },
      (_, i) => topo - i
   );
   return Array.from(new Set([...base, ...incluir])).sort((a, b) => b - a);
}
