// @vitest-environment jsdom

import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { ConfirmModal } from "@/components/ui/ConfirmModal";

afterEach(() => {
   cleanup();
   vi.useRealTimers();
});

const janela = (show: boolean, onConfirm: () => void) => (
   <ConfirmModal
      show={show}
      title="Descartar alterações?"
      onClose={vi.fn()}
      onConfirm={onConfirm}
   />
);
const confirmar = (detail: number) =>
   fireEvent.click(screen.getByRole("button", { name: "Confirmar" }), {
      detail,
   });

it("toque logo após abrir não confirma, a cada abertura; depois, sim", () => {
   vi.useFakeTimers({ toFake: ["performance"] });
   const onConfirm = vi.fn();
   const { rerender } = render(janela(false, onConfirm));
   vi.advanceTimersByTime(5000);
   rerender(janela(true, onConfirm));
   vi.advanceTimersByTime(300);
   // No celular o segundo toque pode chegar como `detail` 1.
   confirmar(1);
   expect(onConfirm).not.toHaveBeenCalled();
   vi.advanceTimersByTime(200);
   confirmar(1);
   expect(onConfirm).toHaveBeenCalledTimes(1);
});

it("teclado confirma na hora", () => {
   const onConfirm = vi.fn();
   render(janela(true, onConfirm));
   confirmar(0);
   expect(onConfirm).toHaveBeenCalledTimes(1);
});
