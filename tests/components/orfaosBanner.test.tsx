// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

import OrfaosBanner from "@/components/orfaos/OrfaosBanner";

afterEach(cleanup);

describe("OrfaosBanner", () => {
   it("count 0 não renderiza nada", () => {
      const { container } = render(
         <OrfaosBanner count={0} message="2 cartões." onReview={vi.fn()} />
      );
      expect(container.innerHTML).toBe("");
   });

   it("count > 0 mostra o texto e Revisar e limpar chama onReview", () => {
      const onReview = vi.fn();
      render(
         <OrfaosBanner count={2} message="2 cartões." onReview={onReview} />
      );
      expect(screen.getByText("2 cartões.")).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "Revisar e limpar" }));
      expect(onReview).toHaveBeenCalledTimes(1);
   });

   it("mostra a frase montada pela tela, com ReactNode e o número em strong", () => {
      render(
         <OrfaosBanner
            count={2}
            message={
               <>
                  <strong>2</strong> tripulantes inativos com quadrinhos.
               </>
            }
            onReview={vi.fn()}
         />
      );
      const frase = screen.getByText(/tripulantes inativos/);
      expect(frase.textContent).toBe("2 tripulantes inativos com quadrinhos.");
      expect(frase.querySelector("strong")?.textContent).toBe("2");
   });

   it("isError mostra o banner de falha e Tentar novamente chama onRetry", () => {
      const onRetry = vi.fn();
      render(
         <OrfaosBanner
            count={0}
            message="2 cartões."
            onReview={vi.fn()}
            isError
            errorMessage="Falha ao verificar"
            onRetry={onRetry}
         />
      );
      expect(screen.getByText("Falha ao verificar")).toBeTruthy();
      expect(screen.queryByText("Revisar e limpar")).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
      expect(onRetry).toHaveBeenCalledTimes(1);
   });

   it("Tentar novamente fica desabilitado durante o refetch", () => {
      render(
         <OrfaosBanner
            count={0}
            message="2 cartões."
            onReview={vi.fn()}
            isError
            onRetry={vi.fn()}
            isRetrying
         />
      );
      expect(
         screen
            .getByRole("button", { name: "Tentar novamente" })
            .hasAttribute("disabled")
      ).toBe(true);
   });
});
