// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { EtiquetaChip } from "@/components/etiqueta/EtiquetaChip";

const etiqueta = { nome: "Pendente", cor: "#EAB308" };

afterEach(cleanup);

describe("EtiquetaChip com remover", () => {
   it("sem `onRemove` não há botão", () => {
      render(<EtiquetaChip etiqueta={etiqueta} />);
      expect(screen.queryByRole("button")).toBeNull();
   });

   it("remove pelo botão com o nome acessível padrão", () => {
      const onRemove = vi.fn();
      render(<EtiquetaChip etiqueta={etiqueta} onRemove={onRemove} />);
      const botao = screen.getByRole("button", {
         name: "Remover etiqueta Pendente",
      });
      expect(botao.getAttribute("title")).toBe("Remover etiqueta");
      expect(botao.getAttribute("type")).toBe("button");
      fireEvent.click(botao);
      expect(onRemove).toHaveBeenCalledTimes(1);
   });

   it("aceita outro nome acessível", () => {
      render(
         <EtiquetaChip
            etiqueta={etiqueta}
            onRemove={vi.fn()}
            removeLabel="Remover filtro Etiqueta: Pendente"
         />
      );
      expect(
         screen.getByRole("button", {
            name: "Remover filtro Etiqueta: Pendente",
         })
      ).toBeTruthy();
   });
});
