// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";

afterEach(cleanup);

describe("ErrorState", () => {
   it("anuncia a falha com o motivo e tenta de novo", () => {
      const onRetry = vi.fn();
      render(
         <ErrorState
            title="Não foi possível carregar"
            error={new Error("Erro 500 no servidor")}
            onRetry={onRetry}
         />
      );
      expect(screen.getByRole("alert").textContent).toContain(
         "Erro 500 no servidor"
      );
      fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
      expect(onRetry).toHaveBeenCalledWith();
   });

   it("não repete o título quando o serviço devolve a mesma frase", () => {
      render(
         <ErrorState
            title="Não foi possível ler o storage"
            error={new Error("Não foi possível ler o storage.")}
            onRetry={vi.fn()}
         />
      );
      expect(screen.getAllByText(/ler o storage/)).toHaveLength(1);
   });

   it("trava o botão durante a nova tentativa", () => {
      render(<ErrorState title="Falhou" onRetry={vi.fn()} retrying />);
      expect(screen.getByRole<HTMLButtonElement>("button").disabled).toBe(true);
   });
});

describe("StaleNotice", () => {
   it("na nova tentativa ignora o clique sem perder o foco", () => {
      const onRetry = vi.fn();
      render(<StaleNotice onRetry={onRetry} retrying />);
      const botao = screen.getByRole<HTMLButtonElement>("button");
      botao.focus();
      fireEvent.click(botao);
      expect(onRetry).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(botao);
      expect(botao.getAttribute("aria-disabled")).toBe("true");
   });

   it("é aviso discreto, não alerta, e tenta de novo", () => {
      const onRetry = vi.fn();
      render(<StaleNotice onRetry={onRetry} />);
      expect(screen.queryByRole("alert")).toBeNull();
      expect(screen.getByRole("status").textContent).toContain(
         "Não foi possível atualizar a lista"
      );
      fireEvent.click(screen.getByRole("button"));
      expect(onRetry).toHaveBeenCalledWith();
   });
});
