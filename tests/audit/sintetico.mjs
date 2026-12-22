#!/usr/bin/env node
/**
 * Screenshot com dados sinteticos: so o front no ar, sem API.
 *
 *   node tests/audit/sintetico.mjs --url <url> --out <arquivo.png>
 *      [--viewport mobile|tablet|desktop|wide] [--scheme light|dark]
 *      [--mocks <arquivo.json>] [--actions <json>]
 *
 * `--mocks`: { "/fim/da/rota": <conteudo de data> }; rota sem mock devolve [].
 * `--actions`: os mesmos passos do peek.
 *
 * Pequeno de proposito: nao valida a tela, quem confere e quem abre a imagem.
 * Caso que nao couber aqui se confere com a API (peek), em vez de virar opcao.
 */

import fs from "node:fs";
import { parseArgs } from "node:util";

import { selectBreakpoints } from "./core/breakpoints.mjs";
import { BrowserSession } from "./core/browserSession.mjs";

const { values: args } = parseArgs({
   options: {
      url: { type: "string" },
      out: { type: "string" },
      viewport: { type: "string", default: "mobile" },
      scheme: { type: "string", default: "light" },
      mocks: { type: "string" },
      actions: { type: "string", default: "[]" },
   },
});
if (!args.url || !args.out) throw new Error("--url e --out sao obrigatorios");

const { origin } = new URL(args.url);
const mocks = {
   "/users/me": {
      id: 1,
      posto: "1t",
      nome_guerra: "silva teste",
      roles: ["admin"],
      permissions: [{ resource: "user", name: "view" }],
      active_org: "11gt",
      orgs: [
         { organizacao_id: "11gt", sigla: "11GT", role: "TST", tema: "red" },
      ],
   },
   ...(args.mocks && JSON.parse(fs.readFileSync(args.mocks, "utf8"))),
};

/** Responde tudo que sai do front: nada chega a uma API real. */
function responder(route) {
   const url = new URL(route.request().url());
   if (url.origin === origin) return route.continue();
   const rota = url.pathname.replace(/\/$/, "");
   const chave = Object.keys(mocks).find((fim) => rota.endsWith(fim));
   if (!chave) console.log(`sem mock: ${rota}`);
   return route.fulfill({
      headers: {
         "access-control-allow-origin": origin,
         "access-control-allow-headers": "authorization,content-type",
         "access-control-allow-methods": "*",
      },
      json: { status: "success", data: chave ? mocks[chave] : [] },
   });
}

const session = new BrowserSession({
   url: args.url,
   // Sem assinatura: o proxy do front so decodifica o payload.
   token: `x.${btoa('{"first_login":false}')}.x`,
   actions: JSON.parse(args.actions),
   prepare: async (context) => {
      await context.addCookies([
         { name: "color_scheme", value: args.scheme, url: origin },
      ]);
      await context.route("**/*", responder);
   },
});

await session.start();
try {
   const { page } = await session.open(selectBreakpoints([args.viewport])[0]);
   await page.screenshot({ path: args.out });
   console.log(args.out);
} finally {
   await session.stop();
}
