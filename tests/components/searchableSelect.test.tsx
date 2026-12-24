// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import { SearchableSelect } from "@/components/SearchableSelect";

afterEach(() => {
   cleanup();
   vi.restoreAllMocks();
   vi.unstubAllGlobals();
});

// O jsdom não tem layout: gatilho e altura natural da lista são simulados.
function abrir(topo: number, janela: number, altura = 300) {
   vi.stubGlobal("innerHeight", janela);
   vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockReturnValue(
      altura
   );
   vi.spyOn(Element.prototype, "getBoundingClientRect").mockReturnValue({
      top: topo,
      bottom: topo + 40,
      left: 0,
      width: 200,
   } as DOMRect);
   render(
      <SearchableSelect
         options={[{ value: "a", label: "Alfa" }]}
         value=""
         onChange={() => {}}
      />
   );
   fireEvent.click(screen.getByRole("button"));
   return screen.getByRole("combobox").parentElement!.parentElement!.style;
}

describe("SearchableSelect: lado e altura da lista", () => {
   it("abre para baixo quando cabe", () => {
      const estilo = abrir(100, 800);
      expect(estilo.top).toBe("144px");
      expect(estilo.maxHeight).toBe("652px");
   });

   it("sobe quando não cabe embaixo e há mais espaço em cima", () => {
      const estilo = abrir(600, 800);
      expect(estilo.bottom).toBe("204px");
      expect(estilo.maxHeight).toBe("592px");
   });

   it("fica embaixo, limitada, quando em cima há menos espaço", () => {
      const estilo = abrir(200, 500);
      expect(estilo.top).toBe("244px");
      expect(estilo.maxHeight).toBe("252px");
   });

   // Com altura presumida de 300px a lista de 100px subiria sem precisar.
   it("abre para baixo quando a lista curta cabe", () => {
      const estilo = abrir(600, 800, 100);
      expect(estilo.top).toBe("644px");
      expect(estilo.maxHeight).toBe("152px");
   });

   it("refaz a conta no resize, sem fechar a lista", async () => {
      const estilo = abrir(100, 800);
      vi.stubGlobal("innerHeight", 400);
      fireEvent(window, new Event("resize"));
      await waitFor(() => expect(estilo.maxHeight).toBe("252px"));
      expect(estilo.top).toBe("144px");
      expect(screen.getByRole("combobox")).toBeTruthy();
   });
});
