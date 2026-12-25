// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Button, buttonVariants } from "@/components/ui/button";

afterEach(cleanup);

describe("Button", () => {
   it.each([
      ["xs", "h-8"],
      ["sm", "h-9"],
      ["default", "h-10"],
   ] as const)("%s tem altura %s", (size, altura) => {
      expect(buttonVariants({ size }).split(" ")).toContain(altura);
   });

   it("classe de quem usa vence a do tamanho, sem as duas juntas", () => {
      const classes = buttonVariants({ className: "h-auto text-xs" }).split(
         " "
      );
      expect(classes).toContain("h-auto");
      expect(classes).not.toContain("h-10");
      expect(classes).not.toContain("text-sm");
   });

   it("não envia o formulário, a não ser com type=submit", () => {
      const enviar = vi.fn((e: React.FormEvent) => e.preventDefault());
      render(
         <form onSubmit={enviar}>
            <Button>Cancelar</Button>
            <Button type="submit">Salvar</Button>
         </form>
      );
      fireEvent.click(screen.getByText("Cancelar"));
      expect(enviar).not.toHaveBeenCalled();
      fireEvent.click(screen.getByText("Salvar"));
      expect(enviar).toHaveBeenCalledOnce();
   });

   it("ocupado: não envia de novo, mas mantém o foco", () => {
      const enviar = vi.fn((e: React.FormEvent) => e.preventDefault());
      const tela = (ocupado: boolean) => (
         <form onSubmit={enviar}>
            <Button type="submit" disabled={ocupado} aria-busy={ocupado}>
               Salvar
            </Button>
         </form>
      );
      const { rerender } = render(tela(false));
      const botao = screen.getByRole<HTMLButtonElement>("button");
      botao.focus();
      rerender(tela(true));
      expect(document.activeElement).toBe(botao);
      expect(botao.getAttribute("aria-disabled")).toBe("true");
      fireEvent.click(botao);
      expect(enviar).not.toHaveBeenCalled();
   });

   it("desabilitado sem envio em curso sai da ordem do Tab", () => {
      render(<Button disabled>Salvar</Button>);
      expect(screen.getByRole<HTMLButtonElement>("button").disabled).toBe(true);
   });
});
