// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const { setCookie, deleteCookie } = vi.hoisted(() => ({
   setCookie: vi.fn(),
   deleteCookie: vi.fn(),
}));
vi.mock("cookies-next", () => ({ setCookie, deleteCookie }));

import request, { ApiError, ORG_ACCESS_REVOKED_MESSAGE } from "services/Api";
import { uploadPassaporteImagem } from "services/routes/inteligencia/passaportes";
import { deleteIndisp } from "services/routes/indisps";
import { extrairAta, uploadAta } from "services/routes/aeromedica/atas";
import { enviarRelatorio } from "services/routes/estatistica/relatoriosVoo";

function json(status: number, body: unknown) {
   return new Response(JSON.stringify(body), {
      status,
      headers: { "Content-Type": "application/json" },
   });
}

const fetchMock = vi.fn();
const location = { assign: vi.fn(), href: "" };

beforeEach(() => {
   fetchMock.mockReset();
   deleteCookie.mockReset();
   location.href = "";
   sessionStorage.clear();
   document.cookie = "token=abc";
   vi.stubGlobal("fetch", fetchMock);
   vi.stubGlobal("location", location);
});

afterEach(() => {
   vi.unstubAllGlobals();
});

async function erroDe(p: Promise<unknown>): Promise<ApiError> {
   return p.then(
      () => {
         throw new Error("era esperado um erro");
      },
      (e) => e as ApiError
   );
}

describe("request com FormData", () => {
   it("envia o corpo como está, com token e sem Content-Type", async () => {
      fetchMock.mockResolvedValue(json(200, { data: null }));
      const form = new FormData();
      form.append("file", new Blob(["x"]), "a.pdf");

      await request("POST", "rota/upload", form, { user_id: 7 });

      const [url, options] = fetchMock.mock.calls[0];
      expect(String(url)).toContain("rota/upload?user_id=7");
      expect(options.body).toBe(form);
      expect(options.headers).toEqual({ Authorization: "Bearer abc" });
   });

   it("corpo JSON segue serializado com Content-Type", async () => {
      fetchMock.mockResolvedValue(json(200, { data: null }));
      await request("POST", "rota", { a: 1 });
      const [, options] = fetchMock.mock.calls[0];
      expect(options.body).toBe('{"a":1}');
      expect(options.headers["Content-Type"]).toBe("application/json");
   });
});

describe("uploads pelo request()", () => {
   const arquivo = () => new File(["x"], "a.pdf");

   it("enviarRelatorio em 409 preserva status e errors", async () => {
      fetchMock.mockResolvedValue(
         json(409, {
            message: "Relatório já enviado",
            errors: { anv: "2850", data: "2026-01-02" },
         })
      );
      const erro = await erroDe(
         enviarRelatorio({ file: arquivo(), anv: "2850", data: "2026-01-02" })
      );
      expect(erro).toBeInstanceOf(ApiError);
      expect(erro.status).toBe(409);
      expect(erro.errors).toEqual({ anv: "2850", data: "2026-01-02" });
      expect(erro.message).toBe("Relatório já enviado");
   });

   it("extrairAta lê o conflito de nome numa resposta de sucesso", async () => {
      const dados = { dados_extraidos: {}, extracao_vazia: false };
      fetchMock.mockResolvedValue(
         json(200, {
            data: dados,
            message: "nome_divergente",
            errors: { nome_ata: "FULANO", nome_sistema: "BELTRANO" },
         })
      );
      const r = await extrairAta(7, arquivo());
      expect(r.data).toEqual(dados);
      expect(r.nomeConflito).toEqual({
         nomeAta: "FULANO",
         nomeSistema: "BELTRANO",
      });
      expect(String(fetchMock.mock.calls[0][0])).toMatch(
         /atas\/extrair\?user_id=7$/
      );
   });

   it("uploadAta omite da query o campo confirmado vazio", async () => {
      fetchMock.mockResolvedValue(json(200, { data: { ata: {} } }));
      await uploadAta(7, arquivo(), {
         letra_finalidade: "A",
         data_realizacao: "",
         validade_inspsau: "2027-01-01",
      });
      const url = String(fetchMock.mock.calls[0][0]);
      expect(url.split("?")[1]).toBe(
         "user_id=7&dados_confirmados=true&conf_letra=A&conf_validade=2027-01-01"
      );
   });
});

describe("rotas convertidas para o tratamento único", () => {
   it("upload com 401 limpa a sessão e volta ao login", async () => {
      fetchMock.mockResolvedValue(json(401, { message: "Sessão expirada" }));
      const erro = await erroDe(
         uploadPassaporteImagem(1, "passaporte", new File(["x"], "p.png"))
      );
      expect(deleteCookie).toHaveBeenCalledWith("token", expect.anything());
      expect(location.href).toBe("/");
      expect(erro.status).toBe(401);
   });

   it("resposta HTML (502) vira ApiError legível, sem estourar", async () => {
      fetchMock.mockResolvedValue(
         new Response("<html>Bad Gateway</html>", { status: 502 })
      );
      const erro = await erroDe(deleteIndisp(1));
      expect(erro).toBeInstanceOf(ApiError);
      expect(erro.status).toBe(502);
      expect(erro.message).toBe("Erro 502 no servidor");
   });

   it("org revogada na janela chega como texto humano", async () => {
      sessionStorage.setItem("org_reemissao_em", String(Date.now()));
      fetchMock.mockResolvedValue(json(403, { message: "ORG_ACCESS_REVOKED" }));
      const erro = await erroDe(deleteIndisp(1));
      expect(erro.message).toBe(ORG_ACCESS_REVOKED_MESSAGE);
   });

   it("sem mensagem do servidor usa o texto da rota", async () => {
      fetchMock.mockResolvedValue(json(400, {}));
      const erro = await erroDe(deleteIndisp(1));
      expect(erro.message).toBe("Erro ao excluir indisponibilidade");
   });
});
