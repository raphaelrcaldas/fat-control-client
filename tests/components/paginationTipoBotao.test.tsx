// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Pagination } from "@/components/ui/pagination";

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

describe("Pagination: o que aparece", () => {
   const base = { currentPage: 1, totalPages: 1, onPageChange: vi.fn() };

   it("com uma página só, some; com contagem, fica só ela", () => {
      const { container, rerender } = render(<Pagination {...base} />);
      expect(container.innerHTML).toBe("");

      rerender(
         <Pagination {...base} contagem={{ page: 1, per_page: 25, total: 7 }} />
      );
      expect(screen.getByRole("status").textContent).toBe("Mostrando 1–7 de 7");
      expect(screen.queryByRole("button")).toBeNull();
   });

   it("na última página, a seta mantém o foco e não pede outra", () => {
      const aoMudar = vi.fn();
      render(
         <Pagination currentPage={3} totalPages={3} onPageChange={aoMudar} />
      );
      for (const seta of screen.getAllByRole("button", {
         name: "Próxima página",
      })) {
         expect(seta.getAttribute("aria-disabled")).toBe("true");
         seta.focus();
         expect(document.activeElement).toBe(seta);
         fireEvent.click(seta);
      }
      expect(aoMudar).not.toHaveBeenCalled();
   });

   it("encurta o meio e marca a página atual", () => {
      render(<Pagination {...base} currentPage={10} totalPages={20} />);
      const casas = [...document.querySelectorAll("ul li")].map(
         (li) => li.textContent
      );
      expect(casas).toEqual(["", "1", "…", "9", "10", "11", "…", "20", ""]);
      expect(document.querySelector("[aria-current=page]")?.textContent).toBe(
         "10"
      );
   });
});
