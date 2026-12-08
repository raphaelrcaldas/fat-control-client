// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Pagination } from "@/components/Pagination";

afterEach(cleanup);

describe("Pagination dentro de um formulário", () => {
   it("nenhum botão do paginador envia o formulário", () => {
      const aoEnviar = vi.fn((e: { preventDefault: () => void }) =>
         e.preventDefault()
      );
      const aoMudar = vi.fn();
      render(
         <form onSubmit={aoEnviar}>
            <Pagination currentPage={2} totalPages={5} onPageChange={aoMudar} />
         </form>
      );

      // Os botões do modo numerado (anterior, números, próximo) e do compacto.
      for (const botao of screen.getAllByRole("button", { hidden: true })) {
         fireEvent.click(botao);
      }

      expect(aoMudar).toHaveBeenCalled();
      expect(aoEnviar).not.toHaveBeenCalled();
   });
});
