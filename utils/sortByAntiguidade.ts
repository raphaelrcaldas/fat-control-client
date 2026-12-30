/**
 * Ordenação por antiguidade militar, do mais antigo para o mais moderno.
 *
 * A regra é da API (`api/fcontrol_api/services/antiguidade.py`), que envia a
 * posição pronta em `antiguidade`. Aqui só se ordena por ela.
 */

type Antiguidade = { antiguidade?: number };

/** Quem não traz a posição fica no fim. */
export function compareByAntiguidade(a: Antiguidade, b: Antiguidade): number {
   const fim = Number.MAX_SAFE_INTEGER;
   return (a.antiguidade ?? fim) - (b.antiguidade ?? fim);
}

/**
 * Ordena, sem alterar a lista recebida, itens que contêm `user`. Itens sem
 * `user` ficam no fim.
 */
export function sortByAntiguidade<T extends { user?: Antiguidade }>(
   items: T[]
): T[] {
   return [...items].sort((a, b) =>
      compareByAntiguidade(a.user ?? {}, b.user ?? {})
   );
}
