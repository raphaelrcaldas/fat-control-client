// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";

vi.mock("@/hooks/queries", () => ({
   useEtiquetas: () => ({ data: [] }),
}));

import { FiltrosOrdemComponent } from "@/app/(home)/ops/om/components/FiltrosOrdem";

afterEach(cleanup);

describe("ops/om — botão que abre e fecha o painel de filtros", () => {
   it("os dois botões informam aria-expanded e apontam o painel com aria-controls", async () => {
      render(
         <FiltrosOrdemComponent
            filtros={{
               busca: "",
               status: [],
               dataInicio: "",
               dataFim: "",
               etiquetas_ids: [],
            }}
            onFiltrosChange={() => {}}
            onClearFiltros={() => {}}
         />
      );
      const chevron = () =>
         screen.getByRole("button", { name: /^(Expandir|Recolher) filtros$/ });
      const titulo = () => screen.getByRole("button", { name: "Filtros" });

      expect(chevron().getAttribute("aria-expanded")).toBe("false");
      expect(titulo().getAttribute("aria-expanded")).toBe("false");
      const painel = document.getElementById(
         chevron().getAttribute("aria-controls")!
      );
      expect(painel).not.toBeNull();
      expect(painel!.querySelector("#om-busca")).not.toBeNull();
      expect(titulo().getAttribute("aria-controls")).toBe(painel!.id);
      // Recolhido: fora do Tab e da árvore de acessibilidade.
      expect(painel!.hasAttribute("inert")).toBe(true);

      await act(async () => {
         fireEvent.click(chevron());
      });
      expect(chevron().getAttribute("aria-label")).toBe("Recolher filtros");
      expect(chevron().getAttribute("aria-expanded")).toBe("true");
      expect(titulo().getAttribute("aria-expanded")).toBe("true");
      expect(painel!.hasAttribute("inert")).toBe(false);
   });
});
