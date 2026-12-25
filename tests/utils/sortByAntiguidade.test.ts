import { expect, it } from "vitest";
import { compareByAntiguidade } from "utils/sortByAntiguidade";

const militar = (
   ant: number,
   ult_promo: string | null,
   ant_rel: number | null
) => ({ posto: { ant }, ult_promo, ant_rel });

// Mesma regra do ORDER BY da API: a planilha exportada segue a lista.
it("posto, promoção (nula primeiro) e relativa (nula vale 0)", () => {
   const ordem = [
      militar(7, "2025-01-01", 9),
      militar(12, null, 9),
      militar(12, "2020-12-31", null),
      militar(12, "2020-12-31", 2),
      militar(12, "2021-12-31", 1),
   ];
   expect([...ordem].reverse().sort(compareByAntiguidade)).toEqual(ordem);
   expect(compareByAntiguidade(ordem[2], militar(12, "2020-12-31", 0))).toBe(0);
});
