// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { ToastProvider, useToast } from "@/app/context/toast";

function Disparar({ message }: { message: string }) {
   const { push } = useToast();
   return (
      <button onClick={() => push({ message, type: "warning", duration: 0 })}>
         abrir
      </button>
   );
}

afterEach(cleanup);

describe("Toast com mensagem longa", () => {
   it("nasce recolhida e, aberta, limita a altura e mantém o botão de fechar fora da área rolável", () => {
      const lista = Array.from(
         { length: 20 },
         (_, i) => `- OS ${i} (11GT) com uma linha bem comprida`
      ).join("\n");
      render(
         <ToastProvider>
            <Disparar message={lista} />
         </ToastProvider>
      );
      act(() => screen.getByText("abrir").click());

      const texto = document.querySelector("p.whitespace-pre-line");
      expect(texto).not.toBeNull();
      expect(texto!.className).toContain("line-clamp-2");
      expect(texto!.textContent).toBe(lista);

      act(() => screen.getByText("Ver mais").click());
      expect(texto!.className).toContain("max-h-[60vh]");
      expect(texto!.className).toContain("overflow-y-auto");
      expect(texto!.textContent).toBe(lista);

      const fechar = screen.getByLabelText("Fechar");
      expect(texto!.contains(fechar)).toBe(false);
   });
});
