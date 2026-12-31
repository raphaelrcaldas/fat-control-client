// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import { ToastProvider, useToast } from "@/app/context/toast";

let avisos: ReturnType<typeof useToast>;
function Tela() {
   avisos = useToast();
   return <input id="cidade" aria-label="Cidade" />;
}

type Aviso = Parameters<typeof avisos.push>[0];
const push = (aviso: Aviso) => act(() => avisos.push(aviso));
const passar = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const aviso = (texto: string) =>
   screen.queryByText(texto)?.closest("[role=alert]") ?? null;

beforeEach(() => {
   vi.useFakeTimers();
   HTMLElement.prototype.scrollIntoView = vi.fn();
   render(
      <ToastProvider>
         <Tela />
      </ToastProvider>
   );
});
afterEach(() => {
   cleanup();
   vi.useRealTimers();
});

describe("Progresso", () => {
   it("não tem prazo e vira o resultado no mesmo aviso, que então conta", () => {
      push({ key: "x", type: "loading", title: "Gerando" });
      passar(60000);
      const andamento = aviso("Gerando");
      expect(andamento).not.toBeNull();

      push({ key: "x", type: "success", title: "Pronto" });
      expect(aviso("Pronto")).toBe(andamento);
      expect(aviso("Gerando")).toBeNull();
      passar(5900);
      expect(aviso("Pronto")).not.toBeNull();
      passar(100);
      passar(300);
      expect(aviso("Pronto")).toBeNull();
   });

   it("fechado antes do fim, o resultado ainda aparece", () => {
      push({ key: "x", type: "loading", title: "Gerando" });
      act(() => screen.getByLabelText("Fechar").click());
      push({ key: "x", type: "error", title: "Falhou" });
      passar(300);
      expect(aviso("Falhou")).not.toBeNull();
   });
});

describe("Ação e itens", () => {
   it("a ação roda uma vez e fecha o aviso", () => {
      const onClick = vi.fn();
      push({
         title: "Falhou",
         type: "error",
         duration: 0,
         acao: { rotulo: "Tentar de novo", onClick },
      });
      const botao = screen.getByText("Tentar de novo");
      act(() => botao.click());
      act(() => botao.click());
      expect(onClick).toHaveBeenCalledTimes(1);
      expect(aviso("Falhou")).toBeNull();
   });

   it("depois da ação, o aviso seguinte conta o prazo", () => {
      push({
         key: "x",
         title: "Falhou",
         type: "error",
         duration: 0,
         acao: {
            rotulo: "Tentar de novo",
            onClick: () => avisos.remove("x"),
         },
      });
      const botao = screen.getByText("Tentar de novo");
      fireEvent.pointerOver(botao);
      fireEvent.click(botao);
      push({ title: "Pronto", type: "success" });
      passar(50);
      passar(6000);
      passar(300);
      expect(aviso("Pronto")).toBeNull();
   });

   it("o item leva o foco ao campo e o aviso continua", () => {
      push({
         title: "Revise 1 item",
         type: "error",
         duration: 0,
         itens: [{ texto: "Falta a cidade", campo: "cidade" }],
      });
      fireEvent.click(screen.getByRole("button", { name: "Falta a cidade" }));
      expect(document.activeElement).toBe(screen.getByLabelText("Cidade"));
      expect(aviso("Revise 1 item")).not.toBeNull();
   });

   it("recolhe a lista que ficou por cima do campo", () => {
      push({
         title: "Revise 1 item",
         duration: 0,
         itens: [{ texto: "Falta a cidade", campo: "cidade" }],
      });
      // No jsdom tudo mede zero: aqui, o aviso e o campo se cruzam.
      const medida = vi
         .spyOn(HTMLElement.prototype, "getBoundingClientRect")
         .mockReturnValue(new DOMRect(0, 0, 10, 10));
      fireEvent.click(screen.getByRole("button", { name: "Falta a cidade" }));
      medida.mockRestore();
      expect(screen.queryByText("Falta a cidade")).toBeNull();
      act(() => screen.getByText("Ver 1").click());
      expect(screen.queryByText("Falta a cidade")).not.toBeNull();
   });

   it("lista com mais de 3 itens nasce recolhida", () => {
      push({
         title: "Revise",
         duration: 0,
         itens: ["a1", "a2", "a3", "a4"].map((texto) => ({ texto })),
      });
      expect(screen.queryByText("a1")).toBeNull();
      act(() => screen.getByText("Ver 4").click());
      expect(screen.queryByText("a4")).not.toBeNull();
   });

   it("remove também pela key", () => {
      push({ key: "x", title: "Revise", duration: 0 });
      act(() => avisos.remove("x"));
      expect(aviso("Revise")).toBeNull();
   });
});
