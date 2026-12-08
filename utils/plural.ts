/** Par `[singular, plural]` de um termo. */
export type Termo = readonly [singular: string, plural: string];

/** O termo concordando com `n`: só 1 usa o singular (0 e os demais, o plural). */
export const plural = (n: number, termo: Termo): string =>
   n === 1 ? termo[0] : termo[1];

/** `n` seguido do termo concordante, ex.: "1 registro", "3 registros". */
export const contar = (n: number, termo: Termo): string =>
   `${n} ${plural(n, termo)}`;
