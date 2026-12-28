import { chromium } from "@playwright/test";
import { installDomUtils } from "../browser/domUtils.mjs";
import { abrirWebkit } from "./webkit.mjs";

/**
 * Adapter do Playwright: e o unico modulo que sabe como um browser e dirigido.
 * O orquestrador (`auditor.mjs`) fala com esta interface — `open(breakpoint)`
 * devolve uma pagina ja no estado a medir.
 *
 * Chromium (nao o firefox do e2e) porque `layout-shift` (CLS) so existe la. O
 * breakpoint com `motor: "webkit"` abre no motor do Safari. Cada um sobe na
 * primeira vez em que e pedido.
 */
export class BrowserSession {
   #browsers = {};

   constructor({
      url,
      token,
      actions = [],
      wait = null,
      settle = 1200,
      initScripts = [],
      prepare = null,
   }) {
      this.url = url;
      this.token = token;
      this.actions = actions;
      this.wait = wait;
      this.settle = settle;
      this.initScripts = initScripts;
      this.prepare = prepare;
   }

   async stop() {
      const abertos = Object.values(this.#browsers);
      this.#browsers = {};
      for (const browser of abertos) await browser.close();
   }

   /** Contexto novo por breakpoint: viewport e estado de sessao nao vazam entre medicoes. */
   async open(breakpoint) {
      const { motor = "chromium" } = breakpoint;
      this.#browsers[motor] ??= await (motor === "webkit"
         ? abrirWebkit()
         : chromium.launch());
      const context = await this.#browsers[motor].newContext({
         viewport: { width: breakpoint.width, height: breakpoint.height },
         // Ponteiro grosso: faz `pointer: coarse` valer, como num tablet real.
         hasTouch: Boolean(breakpoint.touch),
         isMobile: Boolean(breakpoint.touch),
         deviceScaleFactor: breakpoint.dpr ?? 1,
         userAgent: breakpoint.userAgent,
         // Os do conteiner do WebKit sao ingles e UTC.
         locale: "pt-BR",
         timezoneId: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });

      if (this.token) {
         const { hostname } = new URL(this.url);
         await context.addCookies([
            { name: "token", value: this.token, domain: hostname, path: "/" },
         ]);
      }

      await this.prepare?.(context);

      const page = await context.newPage();

      // Antes do goto: o que precisa observar a pagina desde o primeiro paint.
      for (const script of this.initScripts) await page.addInitScript(script);

      await page.goto(this.url, { waitUntil: "networkidle", timeout: 45000 });

      // Instrumentacao de dev (overlay do Next, devtools do TanStack Query) nao
      // existe em producao, mas polui tudo que medimos: entra no screenshot, no
      // DOM e na navegacao por Tab — o botao do devtools chegava a ser contado
      // como "alvo pequeno". Escondida, some das tres medicoes de uma vez.
      await page.addStyleTag({
         content: `
            nextjs-portal,
            .tsqd-open-btn-container,
            .tsqd-parent-container { display: none !important; }
         `,
      });

      await page.evaluate(installDomUtils);

      if (this.wait) await page.waitForSelector(this.wait, { timeout: 20000 });
      await this.#runActions(page);
      await page.waitForTimeout(this.settle);

      return { page, close: () => context.close() };
   }

   /** Passos declarativos ate o estado alvo (abrir modal, trocar aba, filtrar). */
   async #runActions(page) {
      for (const action of this.actions) {
         if (action.click) await page.click(action.click, { timeout: 10000 });
         else if (action.fill)
            await page.fill(action.fill[0], action.fill[1], { timeout: 10000 });
         else if (action.select)
            await page.selectOption(action.select[0], action.select[1]);
         else if (action.wait)
            await page.waitForSelector(action.wait, { timeout: 15000 });
         else if (action.waitMs) await page.waitForTimeout(action.waitMs);
         else throw new Error(`Acao desconhecida: ${JSON.stringify(action)}`);
      }
   }
}
