import { describe, expect, it } from "vitest";
import type {
   CartoesPublic,
   TripCartoesOut,
} from "services/routes/instrucao/cartoes";
import { DOC_FIELDS } from "@/app/(home)/instrucao/cartoes/cartoes.config";
import type { DocKey } from "@/app/(home)/instrucao/cartoes/types";
import {
   filtrarPilotos,
   ordenarPilotos,
   parseCartaoPresenca,
   piorStatus,
   type FiltrosLista,
} from "@/app/(home)/instrucao/cartoes/utils/listagem";
import { normalizar } from "@/utils/buscaNome";

// Datas longe de hoje: o status não depende do dia em que o teste roda.
const VENCIDA = "2000-01-01";
const REGULAR = "2099-01-01";

function cartao(over: Partial<CartoesPublic> = {}): CartoesPublic {
   return {
      id: 1,
      user_id: 1,
      ptai_validade: null,
      tai_s_validade: null,
      tai_s1_validade: null,
      cvi_validade: null,
      hab_espanhol: null,
      val_espanhol: null,
      hab_ingles: null,
      val_ingles: null,
      ...over,
   };
}

function piloto(
   trip_id: number,
   over: Partial<TripCartoesOut> = {}
): TripCartoesOut {
   return {
      trip_id,
      user_id: trip_id,
      p_g: "1t",
      nome_guerra: `piloto${trip_id}`,
      nome_completo: null,
      saram: null,
      cartao: null,
      ...over,
   };
}

// Na ordem de antiguidade, como a API devolve.
const JOAO = piloto(1, {
   p_g: "cp",
   nome_guerra: "JOÃO",
   nome_completo: "João da Silva",
   saram: "123.456-7",
   cartao: cartao({ ptai_validade: "2030-05-10" }),
});
const MARIA = piloto(2, {
   p_g: "1t",
   nome_guerra: "maria",
   nome_completo: "Maria Souza",
   saram: "7654321",
   cartao: cartao({ ptai_validade: null }),
});
const PEDRO = piloto(3, {
   p_g: "1t",
   nome_guerra: "pedro",
   cartao: cartao({ ptai_validade: "2028-01-01" }),
});
const ANA = piloto(4, { p_g: "2t", nome_guerra: "ana", cartao: null });

const API = [JOAO, MARIA, PEDRO, ANA];
const SEM_FILTRO: FiltrosLista = { busca: "", pg: [], cartao: "all" };

const ids = (lista: TripCartoesOut[]) => lista.map((p) => p.trip_id);

describe("filtrarPilotos", () => {
   it('busca "joao" casa "JOÃO"', () => {
      expect(
         ids(filtrarPilotos(API, { ...SEM_FILTRO, busca: "joao" }))
      ).toEqual([1]);
   });

   it("busca casa o nome completo sem caixa nem acento", () => {
      expect(
         ids(filtrarPilotos(API, { ...SEM_FILTRO, busca: "SOUZA" }))
      ).toEqual([2]);
   });

   it('busca "1234567" casa saram "123.456-7"', () => {
      expect(
         ids(filtrarPilotos(API, { ...SEM_FILTRO, busca: "1234567" }))
      ).toEqual([1]);
   });

   it("busca com SARAM pontuado casa o SARAM gravado sem pontuação", () => {
      expect(
         ids(filtrarPilotos(API, { ...SEM_FILTRO, busca: "765432-1" }))
      ).toEqual([2]);
   });

   describe("busca com letra e dígito", () => {
      const FULANO = piloto(30, {
         p_g: "1t",
         nome_guerra: "fulano",
         saram: "1234567",
      });
      const BELTRANO = piloto(31, {
         p_g: "1t",
         nome_guerra: "beltrano",
         saram: "7654321",
      });
      const CICLANO = piloto(32, {
         p_g: "cp",
         nome_guerra: "ciclano",
         saram: "2223334",
      });
      const FULANO_2T = piloto(33, { p_g: "2t", nome_guerra: "fulano" });
      const LISTA = [FULANO, BELTRANO, CICLANO, FULANO_2T];
      const buscar = (busca: string) =>
         ids(filtrarPilotos(LISTA, { ...SEM_FILTRO, busca }));

      it('"jo2" não casa ninguém', () => {
         expect(buscar("jo2")).toEqual([]);
      });

      it('"1t fulano" casa só o fulano 1T', () => {
         expect(buscar("1t fulano")).toEqual([30]);
      });

      it('"123.456-7" continua casando', () => {
         expect(buscar("123.456-7")).toEqual([30]);
      });
   });

   it("busca só com espaços não filtra", () => {
      expect(ids(filtrarPilotos(API, { ...SEM_FILTRO, busca: "   " }))).toEqual(
         [1, 2, 3, 4]
      );
   });

   it('pg ["1T"] mantém só 1T', () => {
      expect(ids(filtrarPilotos(API, { ...SEM_FILTRO, pg: ["1T"] }))).toEqual([
         2, 3,
      ]);
   });

   it('cartao "sem" mantém só cartao null', () => {
      expect(
         ids(filtrarPilotos(API, { ...SEM_FILTRO, cartao: "sem" }))
      ).toEqual([4]);
   });

   it('cartao "com" mantém só quem tem cartão', () => {
      expect(
         ids(filtrarPilotos(API, { ...SEM_FILTRO, cartao: "com" }))
      ).toEqual([1, 2, 3]);
   });

   it("os filtros se acumulam", () => {
      expect(
         ids(filtrarPilotos(API, { busca: "p", pg: ["1t"], cartao: "com" }))
      ).toEqual([3]);
   });
});

describe("ordenarPilotos", () => {
   it("ordenar por ptai asc e desc: vazio é sempre o último", () => {
      expect(ids(ordenarPilotos(API, "ptai", "asc"))).toEqual([3, 1, 2, 4]);
      expect(ids(ordenarPilotos(API, "ptai", "desc"))).toEqual([1, 3, 2, 4]);
   });

   it("ordenar militar desc inverte a ordem da API", () => {
      expect(ids(ordenarPilotos(API, "militar", "desc"))).toEqual([4, 3, 2, 1]);
      expect(ids(ordenarPilotos(API, "militar", "asc"))).toEqual([1, 2, 3, 4]);
   });

   it("null devolve a ordem da API", () => {
      expect(ids(ordenarPilotos(API, null, "desc"))).toEqual([1, 2, 3, 4]);
   });

   it("empate mantém a ordem da API nas duas direções", () => {
      const lista = [
         piloto(10, { cartao: cartao({ cvi_validade: REGULAR }) }),
         piloto(11, { cartao: cartao({ cvi_validade: REGULAR }) }),
      ];
      expect(ids(ordenarPilotos(lista, "cvi", "asc"))).toEqual([10, 11]);
      expect(ids(ordenarPilotos(lista, "cvi", "desc"))).toEqual([10, 11]);
   });

   it("não altera o array recebido", () => {
      const copia = [...API];
      ordenarPilotos(API, "ptai", "desc");
      expect(API).toEqual(copia);
   });
});

describe("parseCartaoPresenca", () => {
   it('parseCartaoPresenca("xyz") === "all"', () => {
      expect(parseCartaoPresenca("xyz")).toBe("all");
      expect(parseCartaoPresenca(null)).toBe("all");
   });

   it("aceita com e sem", () => {
      expect(parseCartaoPresenca("com")).toBe("com");
      expect(parseCartaoPresenca("sem")).toBe("sem");
   });
});

describe("piorStatus", () => {
   it('uma data vencida e outra ok = "danger"', () => {
      const p = piloto(20, {
         cartao: cartao({ ptai_validade: REGULAR, val_ingles: VENCIDA }),
      });
      expect(piorStatus(p)).toBe("danger");
   });

   it('cartao null = "empty"', () => {
      expect(piorStatus(ANA)).toBe("empty");
   });

   it("ok vence empty: data vazia não piora quem está em dia", () => {
      const p = piloto(21, { cartao: cartao({ cvi_validade: REGULAR }) });
      expect(piorStatus(p)).toBe("ok");
   });
});

describe("normalizar", () => {
   it("tira acento e caixa", () => {
      expect(normalizar("ÇÃO Ávila")).toBe("cao avila");
   });
});

describe("DocKey", () => {
   it("espelha as chaves de DOC_FIELDS", () => {
      const chaves: DocKey[] = ["ptai", "tai_s", "tai_s1", "cvi", "esp", "ing"];
      expect(DOC_FIELDS.map((f) => f.key)).toEqual(chaves);
   });
});
