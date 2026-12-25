// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const m = vi.hoisted(() => ({ enviar: vi.fn(), enviando: false }));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: vi.fn() }) }));
vi.mock("@/hooks/queries", () => ({
   useAddFeedback: () => ({ mutateAsync: m.enviar, isPending: m.enviando }),
}));

import { EnviarFeedbackModal } from "@/components/feedback/EnviarFeedbackModal";

const fechar = vi.fn();
const abrir = () =>
   render(<EnviarFeedbackModal show onClose={fechar} rota="/ops/trip" />);
const digitar = (campo: string, value: string) =>
   fireEvent.change(screen.getByLabelText(campo), { target: { value } });
const esc = () =>
   fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });

beforeEach(() => {
   m.enviar.mockReset().mockResolvedValue({});
   m.enviando = false;
   fechar.mockReset();
});
afterEach(cleanup);

describe("Enviar feedback", () => {
   it("incompleto não envia e aponta os dois campos", () => {
      abrir();
      fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
      expect(m.enviar).not.toHaveBeenCalled();
      expect(screen.getAllByRole("alert")).toHaveLength(2);
      expect(
         screen.getByLabelText("Assunto").getAttribute("aria-invalid")
      ).toBe("true");
   });

   it("envia o texto sem sobras, com a tela de origem, e fecha", async () => {
      abrir();
      fireEvent.click(screen.getByRole("button", { name: "Problema" }));
      digitar("Assunto", " Tela travou ");
      digitar("Detalhes", " Travou ao filtrar por função ");
      fireEvent.click(screen.getByRole("button", { name: "Enviar" }));
      await vi.waitFor(() => expect(fechar).toHaveBeenCalledTimes(1));
      expect(m.enviar).toHaveBeenCalledWith({
         tipo: "bug",
         titulo: "Tela travou",
         descricao: "Travou ao filtrar por função",
         rota: "/ops/trip",
      });
   });

   it("Esc fecha, menos durante o envio", () => {
      const { unmount } = abrir();
      esc();
      expect(fechar).toHaveBeenCalledTimes(1);
      unmount();
      m.enviando = true;
      abrir();
      esc();
      expect(fechar).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole("button", { name: "Fechar" })).toBeNull();
   });
});
