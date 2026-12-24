import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const css = readFileSync(
   resolve(import.meta.dirname, "../../src/app/global.css"),
   "utf8"
).replace(/\/\*[\s\S]*?\*\//g, "");

// Os valores do `TemaEnum` (api/fcontrol_api/enums/tema.py). `red` é o padrão
// do produto e mora no `:root`.
const TEMAS = [
   "red",
   "blue",
   "emerald",
   "indigo",
   "amber",
   "teal",
   "rose",
   "violet",
   "slate",
];
const NIVEIS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900];

const TOKENS = {
   background: "color-white",
   foreground: "color-slate-900",
   card: "color-white",
   "card-foreground": "color-slate-900",
   popover: "color-white",
   "popover-foreground": "color-slate-900",
   primary: "primary-700",
   "primary-foreground": "color-white",
   secondary: "color-slate-100",
   "secondary-foreground": "color-slate-900",
   muted: "color-slate-100",
   "muted-foreground": "color-slate-600",
   accent: "color-slate-200",
   "accent-foreground": "color-slate-900",
   destructive: "color-red-700",
   "destructive-foreground": "color-white",
   border: "color-slate-200",
   input: "color-gray-300",
   ring: "primary-500",
};

/** Declarações de todas as regras com exatamente este seletor. */
function regra(seletor: string): Record<string, string> {
   const escapado = seletor.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
   const blocos = css.matchAll(
      new RegExp(`(?:^|})\\s*${escapado}\\s*\\{([^{}]*)`, "g")
   );
   const saida: Record<string, string> = {};
   for (const [, corpo] of blocos)
      for (const [, nome, valor] of corpo.matchAll(
         /(--[\w-]+)\s*:\s*([^;]+);/g
      ))
         saida[nome] = valor.trim();
   return saida;
}

describe("temas de cor por organização", () => {
   it.each(TEMAS)("%s tem a escala 50–900 completa", (tema) => {
      const bloco = regra(
         tema === "red" ? ":root" : `[data-org-theme="${tema}"]`
      );
      for (const n of NIVEIS)
         expect(bloco[`--primary-${n}`]).toBe(`var(--color-${tema}-${n})`);
   });

   it("não declara tema fora da lista", () => {
      const declarados = [...css.matchAll(/\[data-org-theme="([^"]+)"\]/g)].map(
         (m) => m[1]
      );
      expect([...new Set(declarados)].sort()).toEqual(
         TEMAS.filter((t) => t !== "red").sort()
      );
   });
});

describe("tokens de cor por função", () => {
   const raiz = regra(":root");
   const inline = regra("@theme inline");

   it.each(Object.entries(TOKENS))("--%s aponta para --%s", (nome, valor) => {
      expect(raiz[`--${nome}`]).toBe(`var(--${valor})`);
      expect(inline[`--color-${nome}`]).toBe(`var(--${nome})`);
   });

   // Mudaria toda `border` sem cor. Entra na Tarefa 11 do plano
   // (docs/ai/plans/frontend-shadcn.md); este teste sai junto.
   it("não pinta toda borda com --border", () => {
      expect(css).not.toMatch(/@apply[^;{}]*\bborder-border\b/);
   });

   it("nenhum tema fixa marca ou foco por conta própria", () => {
      for (const tema of TEMAS.filter((t) => t !== "red")) {
         const bloco = regra(`[data-org-theme="${tema}"]`);
         expect(bloco["--primary"]).toBeUndefined();
         expect(bloco["--ring"]).toBeUndefined();
      }
   });
});
