import { expect, it } from "vitest";
import {
   compareByAntiguidade,
   sortByAntiguidade,
} from "utils/sortByAntiguidade";

it("segue a posição da API, sem posição no fim", () => {
   const lista = [{ antiguidade: 12 }, {}, { antiguidade: 3 }];
   expect([...lista].sort(compareByAntiguidade)).toEqual([
      { antiguidade: 3 },
      { antiguidade: 12 },
      {},
   ]);
   expect(compareByAntiguidade({}, {})).toBe(0);
});

it("itens sem militar ficam no fim, e a lista recebida não muda", () => {
   const lista = [
      { id: 1 },
      { id: 2, user: { antiguidade: 9 } },
      { id: 3, user: { antiguidade: 4 } },
   ];
   expect(sortByAntiguidade(lista).map((i) => i.id)).toEqual([3, 2, 1]);
   expect(lista.map((i) => i.id)).toEqual([1, 2, 3]);
});
