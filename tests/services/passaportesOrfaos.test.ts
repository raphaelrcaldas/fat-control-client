// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("cookies-next", () => ({ setCookie: vi.fn(), deleteCookie: vi.fn() }));

import { ApiError } from "services/Api";
import { deletePassaportesOrfaos } from "services/routes/inteligencia/passaportes";

function json(status: number, body: unknown) {
   return new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
   });
}

const fetchMock = vi.fn();

beforeEach(() => {
   fetchMock.mockReset();
   document.cookie = "token=abc";
   vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
   vi.unstubAllGlobals();
});

describe("deletePassaportesOrfaos", () => {
   it("devolve o resumo quando o backend responde 2xx", async () => {
      fetchMock.mockResolvedValue(
         json(200, { data: { registros: 2, imagens: 3 } })
      );
      await expect(deletePassaportesOrfaos([1, 2])).resolves.toEqual({
         registros: 2,
         imagens: 3,
      });
   });

   it("propaga a mensagem e os errors do backend em vez de 'Resposta inválida'", async () => {
      fetchMock.mockResolvedValue(
         json(422, {
            message: "Há militares ativos na seleção",
            errors: { user_ids: "1" },
         })
      );
      const erro = await deletePassaportesOrfaos([1]).then(
         () => null,
         (e) => e as ApiError
      );
      expect(erro).toBeInstanceOf(ApiError);
      expect(erro?.message).toBe("Há militares ativos na seleção");
      expect(erro?.errors).toEqual({ user_ids: "1" });
   });
});

describe("deletePassaportesOrfaos: resposta sem data", () => {
   it("2xx sem `data` lança erro em vez de devolver undefined", async () => {
      fetchMock.mockResolvedValue(json(200, { message: "ok" }));
      await expect(deletePassaportesOrfaos([1])).rejects.toThrow();
   });
});
