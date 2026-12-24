// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { setCookie, getCookie, switchOrg } = vi.hoisted(() => ({
   setCookie: vi.fn(),
   getCookie: vi.fn(),
   switchOrg: vi.fn(),
}));
vi.mock("cookies-next", () => ({ setCookie, getCookie }));
vi.mock("services/routes/auth", () => ({ switchOrg }));

import { trocarOrg } from "@/lib/trocarOrg";

const location = { assign: vi.fn() };
const org = {
   organizacao_id: "org-2",
   sigla: "ORG",
   nome: "Org",
   role: "admin",
   tema: "slate",
   saudacao: "Lema",
};

beforeEach(() => {
   vi.clearAllMocks();
   vi.stubGlobal("location", location);
});
afterEach(() => vi.unstubAllGlobals());

/** O cookie passa a ser `depois` durante o await. */
function trocar(depois: string | undefined) {
   getCookie.mockReturnValue("velho");
   switchOrg.mockImplementation(async () => {
      getCookie.mockReturnValue(depois);
      return { ok: true, data: { access_token: "novo" } };
   });
   return trocarOrg(org, "/destino");
}

describe("trocarOrg: cookie durante o await", () => {
   it("saiu: não grava nada e vai ao login", async () => {
      expect(await trocar(undefined)).toBeNull();
      expect(setCookie).not.toHaveBeenCalled();
      expect(location.assign).toHaveBeenCalledWith("/");
   });

   it.each(["velho", "de outra aba"])(
      "cookie %s: aplica a troca pedida",
      async (depois) => {
         expect(await trocar(depois)).toBeNull();
         expect(setCookie).toHaveBeenCalledWith(
            "token",
            "novo",
            expect.anything()
         );
         expect(setCookie).toHaveBeenCalledTimes(3);
         expect(location.assign).toHaveBeenCalledWith("/destino");
      }
   );
});
