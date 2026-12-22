// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { PostoAvatar } from "@/components/posto/PostoAvatar";

const CODIGOS = [
   "tb",
   "mb",
   "br",
   "cl",
   "tc",
   "mj",
   "cp",
   "1t",
   "2t",
   "as",
   "so",
   "1s",
   "2s",
   "3s",
   "cb",
   "s1",
   "s2",
];

const avatar = (posto: string | null) => (
   <PostoAvatar posto={posto} className="size-10" />
);

afterEach(cleanup);

describe("PostoAvatar", () => {
   it.each(CODIGOS)("desenha a insígnia de %s", (codigo) => {
      const { container } = render(avatar(codigo));
      const svg = screen.getByRole("img");

      expect(svg.tagName.toLowerCase()).toBe("svg");
      expect(svg.getAttribute("aria-label")).toBeTruthy();
      expect(container.querySelector("title")?.textContent).toBe(
         svg.getAttribute("aria-label")
      );
      expect(
         container.querySelector("g[clip-path]")?.children.length
      ).toBeGreaterThan(0);
   });

   it("aceita o código em maiúsculas e usa o nome do posto", () => {
      render(avatar("CP"));
      expect(screen.getByRole("img", { name: "Capitão" }).tagName).toBe("svg");
   });

   it.each([
      ["xx", "xx"],
      ["constructor", "constructor"],
      [null, "??"],
      ["", "??"],
   ])("mostra texto quando o código é %j", (codigo, texto) => {
      const { container } = render(avatar(codigo));

      expect(container.querySelector("svg")).toBeNull();
      expect(screen.getByRole("img").textContent).toBe(texto);
      expect(screen.getByRole("img").className).toContain("size-10");
   });

   it.each(["cp", "xx"])(
      "decorativo sai do leitor de tela e mantém o title (%s)",
      (codigo) => {
         const { container } = render(
            <PostoAvatar posto={codigo} decorativo className="size-10" />
         );

         expect(screen.queryByRole("img")).toBeNull();
         expect(container.firstElementChild?.getAttribute("aria-hidden")).toBe(
            "true"
         );
         expect(container.querySelector("title, [title]")).not.toBeNull();
      }
   );

   it("não repete ids entre instâncias e cada uma referencia os seus", () => {
      const { container } = render(
         <>
            {avatar("cp")}
            {avatar("cp")}
         </>
      );
      const ids = [...container.querySelectorAll("[id]")].map((e) => e.id);

      expect(ids).toHaveLength(8);
      expect(new Set(ids).size).toBe(8);
      for (const svg of container.querySelectorAll("svg")) {
         for (const [, ref] of svg.innerHTML.matchAll(/url\(#([^)]+)\)/g)) {
            expect(svg.querySelector(`[id="${ref}"]`)).not.toBeNull();
         }
      }
   });

   it("o neutro não usa a cor da marca e esmaece a insígnia", () => {
      const { container } = render(
         <PostoAvatar posto="cp" className="size-10" neutro />
      );
      const svg = container.querySelector("svg")!;

      expect(svg.getAttribute("style")).not.toContain("--primary-600");
      expect(
         container.querySelector("g[clip-path]")?.getAttribute("opacity")
      ).toBe("0.55");
   });
});
