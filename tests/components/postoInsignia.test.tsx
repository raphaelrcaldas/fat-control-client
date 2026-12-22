// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { PostoInsignia } from "@/components/posto/PostoInsignia";
import { INSIGNIAS } from "@/components/posto/desenhos";

afterEach(cleanup);

describe("PostoInsignia", () => {
   it.each(Object.keys(INSIGNIAS))(
      "desenha só o metal de %s, sem o círculo nem a cor da organização",
      (codigo) => {
         const { container } = render(
            <PostoInsignia posto={codigo.toUpperCase()} className="w-20" />
         );

         expect(
            screen.getByRole("img").getAttribute("aria-label")
         ).toBeTruthy();
         expect(container.querySelector("clipPath, radialGradient")).toBeNull();
         expect(container.innerHTML).not.toMatch(/--fab-cor|--primary|--hue/);
      }
   );

   it("decorativo sai do leitor de tela", () => {
      const { container } = render(
         <PostoInsignia posto="cp" decorativo className="w-20" />
      );
      expect(screen.queryByRole("img")).toBeNull();
      expect(container.querySelector("svg[aria-hidden]")).not.toBeNull();
   });

   it.each(["xx", "constructor", "", null])(
      "não renderiza nada sem insígnia (%j)",
      (posto) => {
         const { container } = render(
            <PostoInsignia posto={posto} className="w-20" />
         );
         expect(container.firstChild).toBeNull();
      }
   );
});
