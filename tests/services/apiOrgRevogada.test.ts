// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { setCookie, deleteCookie } = vi.hoisted(() => ({
   setCookie: vi.fn(),
   deleteCookie: vi.fn(),
}));
vi.mock("cookies-next", () => ({ setCookie, deleteCookie }));

import request, {
   ORG_ACCESS_REVOKED_MESSAGE,
   ApiError,
   parseApiResponse,
   readApiData,
} from "services/Api";

function json(status: number, body: unknown) {
   return new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
   });
}

let refreshResposta: () => Response;
const fetchMock = vi.fn();
const location = { assign: vi.fn(), href: "" };

function chamadasRefresh() {
   return fetchMock.mock.calls.filter(([url]) =>
      String(url).endsWith("auth/refresh_token")
   );
}

beforeEach(() => {
   fetchMock.mockReset();
   setCookie.mockReset();
   deleteCookie.mockReset();
   location.assign.mockReset();
   location.href = "";
   sessionStorage.clear();
   document.cookie = "token=velho";
   refreshResposta = () =>
      json(200, { data: { access_token: "novo", first_login: false } });
   fetchMock.mockImplementation(async (url: string) => {
      if (String(url).endsWith("auth/refresh_token")) return refreshResposta();
      return json(403, { message: "ORG_ACCESS_REVOKED" });
   });
   vi.stubGlobal("fetch", fetchMock);
   vi.stubGlobal("location", location);
});

afterEach(() => {
   vi.unstubAllGlobals();
});

describe("request com 403 ORG_ACCESS_REVOKED", () => {
   it("reemite o token, grava o cookie e navega para /", async () => {
      const resp = await request("GET", "ops/dados");
      expect(chamadasRefresh()).toHaveLength(1);
      expect(setCookie).toHaveBeenCalledWith("token", "novo", {
         maxAge: 86400,
         path: "/",
      });
      expect(location.assign).toHaveBeenCalledWith("/");
      expect(resp.status).toBe(403);
   });

   it("segunda ocorrência na janela não reemite", async () => {
      await request("GET", "ops/dados");
      location.assign.mockReset();
      await request("GET", "ops/dados");
      expect(chamadasRefresh()).toHaveLength(1);
      expect(location.assign).not.toHaveBeenCalled();
   });

   it("na janela não vai para /403 e entrega a mensagem humana", async () => {
      sessionStorage.setItem("org_reemissao_em", String(Date.now()));
      const r = await parseApiResponse(await request("GET", "security/roles"));
      expect(chamadasRefresh()).toHaveLength(0);
      expect(location.href).toBe("");
      expect(location.assign).not.toHaveBeenCalled();
      expect(r.message).toBe(ORG_ACCESS_REVOKED_MESSAGE);
   });

   it("403 concorrentes dão um só refresh e uma só navegação", async () => {
      await Promise.all([request("GET", "ops/a"), request("GET", "ops/b")]);
      expect(chamadasRefresh()).toHaveLength(1);
      expect(location.assign).toHaveBeenCalledTimes(1);
   });

   it("refresh que falha (500) não navega nem grava cookie", async () => {
      refreshResposta = () => json(500, { message: "erro" });
      await request("GET", "ops/dados");
      expect(chamadasRefresh()).toHaveLength(1);
      expect(setCookie).not.toHaveBeenCalled();
      expect(location.assign).not.toHaveBeenCalled();
   });

   it("SCOPE_FORBIDDEN continua indo para /403, sem refresh", async () => {
      fetchMock.mockImplementation(async () =>
         json(403, { message: "SCOPE_FORBIDDEN" })
      );
      await request("GET", "admin/x");
      expect(location.href).toBe("/403");
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(location.assign).not.toHaveBeenCalled();
   });

   it("403 de permissão não reemite nem navega", async () => {
      fetchMock.mockImplementation(async () =>
         json(403, { message: "Permissão negada: x.view" })
      );
      await request("GET", "ops/dados");
      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(location.assign).not.toHaveBeenCalled();
      expect(location.href).toBe("");
   });

   it("401 no refresh faz logout", async () => {
      refreshResposta = () => json(401, { message: "Sessão expirada" });
      await request("GET", "ops/dados");
      expect(deleteCookie).toHaveBeenCalledWith("token", expect.anything());
      expect(location.href).toBe("/");
      expect(location.assign).not.toHaveBeenCalled();
   });
});

async function erroDe(p: Promise<unknown>): Promise<ApiError> {
   return p.then(
      () => {
         throw new Error("era esperado um erro");
      },
      (e) => e as ApiError
   );
}

describe("tradução de ORG_ACCESS_REVOKED para a UI", () => {
   // Sem reemissão (janela gasta): a 403 segue para o chamador.
   async function resposta403SemReemissao() {
      sessionStorage.setItem("org_reemissao_em", String(Date.now()));
      return request("GET", "ops/dados");
   }

   it("parseApiResponse devolve texto humano, não o código", async () => {
      const r = await parseApiResponse(await resposta403SemReemissao());
      expect(r.ok).toBe(false);
      expect(r.message).toBe(ORG_ACCESS_REVOKED_MESSAGE);
      expect(r.message).not.toContain("ORG_ACCESS_REVOKED");
   });

   it("readApiData lança ApiError com texto humano", async () => {
      const erro = await erroDe(readApiData(await resposta403SemReemissao()));
      expect(erro).toBeInstanceOf(ApiError);
      expect(erro.message).toBe(ORG_ACCESS_REVOKED_MESSAGE);
      expect(erro.status).toBe(403);
   });

   it("ApiError montado à mão também traduz o código", () => {
      expect(new ApiError("ORG_ACCESS_REVOKED", null, 403).message).toBe(
         ORG_ACCESS_REVOKED_MESSAGE
      );
      expect(new ApiError("Permissão negada: x.view").message).toBe(
         "Permissão negada: x.view"
      );
   });

   it("readApiData entrega o texto traduzido ao fallbackMessage", async () => {
      const fallback = vi.fn((m: string | null | undefined) => `X ${m}`);
      const erro = await erroDe(
         readApiData(await resposta403SemReemissao(), fallback)
      );
      expect(fallback).toHaveBeenCalledWith(ORG_ACCESS_REVOKED_MESSAGE);
      expect(erro.message).toBe(`X ${ORG_ACCESS_REVOKED_MESSAGE}`);
   });

   it("outros 403 e outras mensagens passam intactos", async () => {
      fetchMock.mockImplementation(async () =>
         json(403, { message: "Permissão negada: x.view" })
      );
      const r = await parseApiResponse(await request("GET", "ops/dados"));
      expect(r.message).toBe("Permissão negada: x.view");
      const erro = await erroDe(readApiData(await request("GET", "ops/dados")));
      expect(erro.message).toBe("Permissão negada: x.view");
   });
});
