import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// O client usa a escala padrão do Tailwind (raiz do navegador, 1rem = 16px na
// configuração padrão). Decisão do usuário: nada de encolher a raiz nem de
// redefinir os tokens de escala.
const css = readFileSync(
   resolve(import.meta.dirname, "../../src/app/global.css"),
   "utf8"
).replace(/\/\*[\s\S]*?\*\//g, "");

describe("escala padrão do Tailwind no global.css", () => {
   // No arquivo inteiro, não só nas regras de `html`/`:root`: `body`, `*`,
   // um `@media` aninhado ou `html { @apply text-sm }` encolhem do mesmo jeito.
   // Em `@apply`, todo `text-` que fixa tamanho: degrau da escala, valor
   // arbitrário (`[14px]`, `[.9rem]`, `[calc(…)]`, `[length:…]`) e a forma
   // `(length:…)`. Cor arbitrária (`[#fff]`, `[var(…)]`) e `--text-shadow-*`
   // não contam; `font: inherit` não muda tamanho.
   const ENCOLHE =
      /(^|[\s;{])(font(?!\s*:\s*inherit\b)(-size)?|zoom)\s*:|@apply\s[^;{}]*((?<![\w-])text-((xs|sm|base|lg|xl|\dxl)(?![\w-])|\[(\.?\d|length:|(calc|clamp|min|max)\()|\(length:)|\[(font|font-size|zoom):)/;

   it("não altera font-size nem zoom", () => {
      expect(css.match(ENCOLHE)).toBeNull();
   });

   it.each([
      "html { font-size: 87.5% }",
      ":root{font:14px/1.5 sans-serif}",
      "body { zoom: 0.875 }",
      "@media (min-width: 40rem) { html { font-size: 14px } }",
      "html{@apply text-sm}",
      "html { @apply antialiased md:text-[14px]; }",
      "html { @apply text-[.9rem]; }",
      "html { @apply text-[length:var(--x)]; }",
      "html { @apply text-[calc(1rem-2px)]; }",
      "html { @apply text-(length:--x); }",
      "html { @apply [font-size:14px]; }",
      "html { @apply md:[zoom:0.9]; }",
      "html { @apply text-sm/6; }",
   ])("pega %s", (amostra) => {
      expect(amostra).toMatch(ENCOLHE);
   });

   it.each([
      "a { @apply text-primary-600 text-center; }",
      "b { font-family: sans-serif; font-weight: 700 }",
      "c { --font-size-x: 1px }",
      "input { font: inherit; }",
      "d { --text-shadow-sm: 0 1px 1px black }",
      "e { @apply text-[#fff] text-(--cor); }",
      "f { @apply text-smoke-500 text-base-content; }",
   ])("não acusa %s", (amostra) => {
      expect(amostra).not.toMatch(ENCOLHE);
   });

   it("não redefine tokens de escala", () => {
      expect(
         css.match(
            /--(spacing|text(?!-shadow)|radius|container|breakpoint)(-[\w*-]+)?\s*:/g
         )
      ).toBeNull();
   });
});
