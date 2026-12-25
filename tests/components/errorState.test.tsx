// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import HomeError from "@/app/(home)/error";
import { ErrorState } from "@/components/ui/ErrorState";
import { StaleNotice } from "@/components/ui/StaleNotice";

afterEach(() => {
   cleanup();
   vi.unstubAllGlobals();
   vi.restoreAllMocks();
});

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

   it("na nova tentativa ignora o clique sem perder o foco", () => {
      const onRetry = vi.fn();
      const { rerender } = render(
         <ErrorState title="Falhou" onRetry={onRetry} />
      );
      const botao = screen.getByRole("button", { name: "Tentar novamente" });
      botao.focus();
      rerender(<ErrorState title="Falhou" onRetry={onRetry} retrying />);
      fireEvent.click(botao);
      expect(onRetry).not.toHaveBeenCalled();
      expect(document.activeElement).toBe(botao);
      expect(botao.getAttribute("aria-busy")).toBe("true");
   });

   it("aceita o motivo já escrito e um segundo botão", () => {
      render(
         <ErrorState
            title="Falhou"
            error="Contate o administrador."
            onRetry={vi.fn()}
            acao={<button>Sair</button>}
         />
      );
      expect(screen.getByRole("alert").textContent).toContain(
         "Contate o administrador."
      );
      expect(screen.getByRole("button", { name: "Sair" })).toBeTruthy();
   });
});

describe("erro inesperado da página", () => {
   it("esconde a mensagem técnica e recarrega de verdade", () => {
      const reload = vi.fn();
      vi.stubGlobal("location", { reload });
      vi.spyOn(console, "error").mockImplementation(() => {});
      render(<HomeError error={new Error("x is not a function")} />);
      expect(screen.queryByText(/not a function/)).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
      expect(reload).toHaveBeenCalledTimes(1);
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

   it("quando falta o dado, é anunciado como alerta", () => {
      render(<StaleNotice role="alert" message="Falhou" onRetry={vi.fn()} />);
      expect(screen.getByRole("alert").textContent).toContain("Falhou");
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
