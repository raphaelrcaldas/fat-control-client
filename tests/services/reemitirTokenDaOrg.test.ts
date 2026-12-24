// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { setCookie, deleteCookie } = vi.hoisted(() => ({
   setCookie: vi.fn(),
   deleteCookie: vi.fn(),
}));
vi.mock("cookies-next", () => ({ setCookie, deleteCookie }));

import { reemitirTokenDaOrg } from "services/Api";

const fetchMock = vi.fn();

/** Responde o refresh; o cookie passa a ser `depois` durante o await. */
function refreshDevolve(depois: string) {
   fetchMock.mockImplementation(async () => {
      document.cookie = depois;
      return Response.json({ data: { access_token: "novo" } });
   });
}

beforeEach(() => {
   fetchMock.mockReset();
   setCookie.mockReset();
   sessionStorage.clear();
   document.cookie = "token=velho";
   vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
   vi.unstubAllGlobals();
});

describe("reemitirTokenDaOrg: cookie durante o await", () => {
   it("igual: grava o token novo", async () => {
      refreshDevolve("token=velho");
      expect(await reemitirTokenDaOrg()).toBe(true);
      expect(setCookie).toHaveBeenCalledWith("token", "novo", {
         maxAge: 86400,
         path: "/",
      });
   });

   it.each([
      ["saiu", "token=; max-age=0", false],
      ["teve o token trocado em outra aba", "token=outro", true],
   ])("quem %s não tem o cookie gravado", async (_, depois, recuperado) => {
      refreshDevolve(depois);
      expect(await reemitirTokenDaOrg()).toBe(recuperado);
      expect(setCookie).not.toHaveBeenCalled();
      // A janela fica marcada: sem segunda reemissão, sem laço.
      expect(await reemitirTokenDaOrg()).toBe(false);
      expect(fetchMock).toHaveBeenCalledTimes(1);
   });
});
