// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";

const getToken = vi.hoisted(() => {
   process.env.LOGIN_REDIRECT = "http://login.teste/";
   return vi.fn();
});
vi.mock("services/routes/auth", () => ({ getToken }));

import { config, proxy } from "@/proxy";

/** JWT só com o payload que o gate lê. */
const tokenFalso = (first_login: boolean) =>
   `x.${btoa(JSON.stringify({ first_login }))}.x`;

const TOKEN = tokenFalso(false);
const DIA = 24 * 60 * 60;
const QUINZE_MIN = 15 * 60;

/** `destino` é o `Sec-Fetch-Dest`; `null` é o navegador que não o envia. */
function pedir(
   caminho: string,
   { destino = "document" as string | null, cookie = "" } = {}
) {
   const headers = new Headers();
   if (destino) headers.set("sec-fetch-dest", destino);
   if (cookie) headers.set("cookie", cookie);
   return proxy(new NextRequest(`http://app.teste${caminho}`, { headers }));
}

beforeEach(() => getToken.mockReset());

describe("proxy: renovação do cookie", () => {
   it.each([
      ["navegação de documento", "document"],
      ["navegador sem Sec-Fetch-Dest", null],
   ])("%s renova por 24h", async (_, destino) => {
      const res = await pedir("/info/me", {
         destino,
         cookie: `token=${TOKEN}`,
      });
      expect(res.cookies.get("token")).toMatchObject({
         value: TOKEN,
         maxAge: DIA,
      });
   });

   it.each(["empty", "iframe", "image"])(
      "requisição interna (%s) segue adiante sem tocar em cookie",
      async (destino) => {
         const res = await pedir("/info/me", {
            destino,
            cookie: `token=${TOKEN}`,
         });
         expect(res.headers.get("x-middleware-next")).toBe("1");
         expect(res.headers.get("set-cookie")).toBeNull();
      }
   );
});

describe("proxy: sem token", () => {
   it.each(["document", null])(
      "documento (%s) vai ao login com verifier novo",
      async (destino) => {
         const res = await pedir("/", { destino });
         expect(res.headers.get("location")).toMatch(
            /^http:\/\/login\.teste\/\?client_id=fatcontrol/
         );
         expect(res.cookies.get("pkce_code_verifier")?.value).toBeTruthy();
      }
   );

   it.each(["empty", "iframe", "image"])(
      "requisição interna (%s) recebe 401 e não mexe no verifier",
      async (destino) => {
         const res = await pedir("/info/me", {
            destino,
            cookie: "pkce_code_verifier=em-andamento",
         });
         expect(res.status).toBe(401);
         expect(res.headers.get("location")).toBeNull();
         expect(res.headers.get("set-cookie")).toBeNull();
      }
   );
});

describe("proxy: volta do login com code", () => {
   it.each([
      [false, "/", DIA],
      [true, "/change-password", QUINZE_MIN],
   ])(
      "first_login=%s grava o token e vai para %s",
      async (first_login, destino, maxAge) => {
         getToken.mockResolvedValue(
            Response.json({ data: { first_login, access_token: TOKEN } })
         );
         const res = await pedir("/?code=abc", {
            cookie: "pkce_code_verifier=v",
         });
         expect(res.headers.get("location")).toBe(`http://app.teste${destino}`);
         expect(res.cookies.get("token")).toMatchObject({
            value: TOKEN,
            maxAge,
         });
         expect(res.cookies.get("pkce_code_verifier")?.value).toBe("");
      }
   );
});

describe("proxy: gate de primeiro login", () => {
   const cookie = `token=${tokenFalso(true)}`;

   it.each(["document", "empty"])(
      "destino %s fora de /change-password é desviado",
      async (destino) => {
         const res = await pedir("/", { destino, cookie });
         expect(res.headers.get("location")).toBe(
            "http://app.teste/change-password"
         );
         expect(res.headers.get("set-cookie")).toBeNull();
      }
   );

   it("sem first_login, /change-password volta para a home", async () => {
      const res = await pedir("/change-password", {
         cookie: `token=${TOKEN}`,
      });
      expect(res.headers.get("location")).toBe("http://app.teste/");
      expect(res.headers.get("set-cookie")).toBeNull();
   });

   it("a própria troca de senha renova só por 15 min", async () => {
      const res = await pedir("/change-password", { cookie });
      expect(res.cookies.get("token")?.maxAge).toBe(QUINZE_MIN);
   });
});

describe("proxy: DEV_TOKEN", () => {
   it("em desenvolvimento, vale sem cookie e o documento o grava", async () => {
      vi.stubEnv("NODE_ENV", "development");
      vi.stubEnv("DEV_TOKEN", TOKEN);
      vi.resetModules();
      const dev = (await import("@/proxy")).proxy;
      const res = await dev(new NextRequest("http://app.teste/"));
      expect(res.cookies.get("token")?.value).toBe(TOKEN);
      vi.unstubAllEnvs();
   });
});

describe("proxy: matcher", () => {
   const pega = (url: string) => unstable_doesMiddlewareMatch({ config, url });

   // Desviados pelo gate de primeiro login, brasão e ícones quebravam.
   it.each(["/brasoes/11gt.png", "/assets/favicon.ico"])(
      "estático público %s fica de fora",
      (url) => expect(pega(url)).toBe(false)
   );

   it.each([
      "/",
      "/change-password",
      "/brasoes-x",
      "/templates/om.docx",
      "/users",
   ])("%s continua passando pelo proxy", (url) => expect(pega(url)).toBe(true));
});
