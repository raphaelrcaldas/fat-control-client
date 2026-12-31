// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";

afterEach(cleanup);

const acoes = () => ({ onClose: vi.fn(), onConfirm: vi.fn() });
const botao = (name: string) => screen.getByRole("button", { name });

describe("ConfirmModal", () => {
   it("abre com o foco no Cancelar e descreve a janela", async () => {
      const a = acoes();
      render(
         <ConfirmModal show title="Excluir X" description="Some tudo" {...a} />
      );
      await waitFor(() =>
         expect(document.activeElement).toBe(botao("Cancelar"))
      );
      const janela = screen.getByRole("dialog", { name: "Excluir X" });
      const id = janela.getAttribute("aria-describedby")!;
      expect(document.getElementById(id)?.textContent).toBe("Some tudo");

      fireEvent.click(botao("Confirmar"));
      expect(a.onConfirm).toHaveBeenCalledOnce();
      expect(a.onClose).not.toHaveBeenCalled();
   });

   it("vermelho só no perigo; no resto, a cor da organização", () => {
      const a = acoes();
      const { rerender } = render(<ConfirmModal show title="X" {...a} />);
      expect(botao("Confirmar").className).toContain("bg-destructive");
      rerender(<ConfirmModal show title="X" tone="default" {...a} />);
      expect(botao("Confirmar").className).toContain("bg-primary");
      expect(botao("Confirmar").className).not.toContain("bg-destructive");
   });

   it("processando: não fecha, não repete e mantém o foco no botão", async () => {
      const a = acoes();
      const { rerender } = render(<ConfirmModal show title="X" {...a} />);
      botao("Confirmar").focus();
      rerender(<ConfirmModal show title="X" isLoading {...a} />);

      expect(document.activeElement).toBe(botao("Processando…"));
      fireEvent.click(botao("Processando…"));
      fireEvent.keyDown(document.activeElement!, { key: "Escape" });
      expect(a.onConfirm).not.toHaveBeenCalled();
      expect(a.onClose).not.toHaveBeenCalled();
      expect(screen.queryByRole("button", { name: "Fechar" })).toBeNull();
   });

   it("clique duplo confirma uma vez; depois de terminar, confirma de novo", async () => {
      const a = acoes();
      let terminar = () => {};
      a.onConfirm.mockImplementation(
         () => new Promise<void>((ok) => (terminar = ok))
      );
      render(<ConfirmModal show title="X" {...a} />);
      fireEvent.click(botao("Confirmar"));
      fireEvent.click(botao("Confirmar"));
      expect(a.onConfirm).toHaveBeenCalledOnce();

      terminar();
      await waitFor(() => {
         fireEvent.click(botao("Confirmar"));
         expect(a.onConfirm).toHaveBeenCalledTimes(2);
      });
   });

   it("sobre outra janela, Esc fecha só a confirmação", async () => {
      const a = acoes();
      const fecharDeBaixo = vi.fn();
      const tela = (confirmando: boolean) => (
         <Dialog open onOpenChange={fecharDeBaixo}>
            <DialogContent>
               <DialogHeader>
                  <DialogTitle>Edição</DialogTitle>
               </DialogHeader>
               <DialogBody>
                  <ConfirmModal show={confirmando} title="Remover" {...a} />
               </DialogBody>
            </DialogContent>
         </Dialog>
      );
      const { rerender } = render(tela(false));
      rerender(tela(true));
      await waitFor(() =>
         expect(document.activeElement).toBe(botao("Cancelar"))
      );
      fireEvent.keyDown(document.activeElement!, { key: "Escape" });
      expect(a.onClose).toHaveBeenCalledOnce();
      expect(fecharDeBaixo).not.toHaveBeenCalled();
   });
});
