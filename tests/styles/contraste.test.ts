import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";

// Branco sobre `primary-500|600` reprova AA nos temas emerald, amber e teal:
// fundo com texto claro usa `bg-primary` (o 700). `dark:` fica de fora (o
// botão do tema é 600 só no escuro) e opacidade (`/10`) também.
// A regra só enxerga fundo e `text-white` na mesma string; onde o texto ou o
// ícone está num elemento filho, vale `FUNDO_COM_FILHO_CLARO`.
const FUNDO_CLARO =
   /(?<!dark:[\w:-]*)\b(?:bg|from|via|to)-primary-(?:500|600)(?![\d/])/;

const reprova = (classes: string) =>
   FUNDO_CLARO.test(classes) && /\btext-white\b/.test(classes);

const src = resolve(import.meta.dirname, "../../src");

/** Usos de `bg-primary-500|600` permitidos: só detalhe sem texto. */
const FUNDO_COM_FILHO_CLARO: Record<string, number> = {
   "app/(home)/cegep/components/UserMissionDetailModal/MisPntsTable.tsx": 0,
   "app/(home)/cegep/components/UserMissionDetailModal/index.tsx": 0,
   // A bolinha de não lida
   "app/(home)/components/layout/NotificacoesBell.tsx": 1,
   "app/(home)/ops/quads/components/QuadForm.tsx": 0,
   "app/(home)/ops/quads/components/QuadPopover.tsx": 0,
   "components/MultiSelect.tsx": 0,
};

function ofensas(): string[] {
   return readdirSync(src, { recursive: true, encoding: "utf8" })
      .filter((arquivo) => /\.tsx?$/.test(arquivo))
      .flatMap((arquivo) => {
         const codigo = readFileSync(join(src, arquivo), "utf8")
            // Comentário com crase abriria um template literal falso.
            .replace(/\/\*[\s\S]*?\*\/|(?<=^|\s)\/\/.*$/gm, "");
         const textos = codigo.match(/"[^"\n]*"|'[^'\n]*'|`[^`]*`/g) ?? [];
         return textos.filter(reprova).map((t) => `${arquivo}: ${t}`);
      });
}

describe("contraste sobre a cor da marca", () => {
   it("a regra pega o fundo claro e poupa os demais", () => {
      expect(reprova("bg-primary-600 text-white")).toBe(true);
      expect(reprova("data-[on]:bg-primary-500 text-white")).toBe(true);
      expect(reprova("bg-primary text-white")).toBe(false);
      expect(reprova("hover:bg-primary-600/10 text-white")).toBe(false);
      expect(reprova("bg-primary-700 text-white dark:bg-primary-600")).toBe(
         false
      );
   });

   it("nenhuma classe de `src` põe texto branco sobre primary 500/600", () => {
      expect(ofensas()).toEqual([]);
   });

   it.each(Object.entries(FUNDO_COM_FILHO_CLARO))(
      "%s: fundo com texto no filho não volta ao 500/600",
      (arquivo, permitidos) => {
         const usos = readFileSync(join(src, arquivo), "utf8").match(
            new RegExp(FUNDO_CLARO, "g")
         );
         expect(usos?.length ?? 0).toBe(permitidos);
      }
   );
});
