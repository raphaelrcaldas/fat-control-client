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

function Tela() {
   const { push } = useToast();
   return (
      <>
         <button onClick={() => push({ message: "primeiro" })}>um</button>
         <button onClick={() => push({ message: "segundo", duration: 0 })}>
            dois
         </button>
         <button onClick={() => push({ message: "falhou", type: "error" })}>
            erro
         </button>
      </>
   );
}

const passar = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const clicar = (texto: string) => act(() => screen.getByText(texto).click());
const recolhido = (texto: string) =>
   screen.getByText(texto).closest("[inert]") !== null;

beforeEach(() => {
   vi.useFakeTimers();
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

describe("Contagem do aviso", () => {
   it("fecha sozinho no fim do prazo", () => {
      clicar("um");
      passar(5900);
      expect(screen.queryByText("primeiro")).not.toBeNull();
      passar(100);
      passar(300);
      expect(screen.queryByText("primeiro")).toBeNull();
   });

   it("para com o ponteiro em cima e continua de onde parou", () => {
      clicar("um");
      passar(4000);
      fireEvent.pointerOver(screen.getByText("primeiro"));
      passar(20000);
      expect(screen.queryByText("primeiro")).not.toBeNull();

      fireEvent.pointerMove(document.body);
      passar(180);
      passar(1900);
      expect(screen.queryByText("primeiro")).not.toBeNull();
      passar(100);
      passar(300);
      expect(screen.queryByText("primeiro")).toBeNull();
   });
});

describe("Pilha de avisos", () => {
   it("recolhe os antigos atrás do mais novo e abre com o ponteiro", () => {
      clicar("um");
      clicar("dois");
      expect(recolhido("segundo")).toBe(false);
      expect(recolhido("primeiro")).toBe(true);

      fireEvent.pointerOver(screen.getByText("segundo"));
      expect(recolhido("primeiro")).toBe(false);

      fireEvent.pointerMove(document.body);
      passar(180);
      expect(recolhido("primeiro")).toBe(true);
   });

   it("no toque, continua aberta depois de levantar o dedo", () => {
      clicar("um");
      clicar("dois");
      fireEvent.pointerOver(screen.getByText("segundo"));
      fireEvent.pointerLeave(document.documentElement, {
         pointerType: "touch",
      });
      passar(1000);
      expect(recolhido("primeiro")).toBe(false);

      fireEvent.pointerDown(document.body);
      passar(180);
      expect(recolhido("primeiro")).toBe(true);
   });

   it("fecha mesmo com o ponteiro andando fora dela", () => {
      clicar("um");
      clicar("dois");
      fireEvent.pointerOver(screen.getByText("segundo"));
      for (let i = 0; i < 5; i++) {
         fireEvent.pointerMove(document.body);
         passar(50);
      }
      expect(recolhido("primeiro")).toBe(true);
   });

   it("erro escondido não conta o prazo até voltar à frente", () => {
      clicar("erro");
      passar(2000);
      clicar("um");
      passar(6000);
      passar(300);
      expect(screen.queryByText("primeiro")).toBeNull();
      expect(recolhido("falhou")).toBe(false);

      passar(3900);
      expect(screen.queryByText("falhou")).not.toBeNull();
      passar(100);
      passar(300);
      expect(screen.queryByText("falhou")).toBeNull();
   });

   it("fechar pelo teclado não deixa a contagem dos outros parada", () => {
      clicar("um");
      clicar("dois");
      const fechar = screen
         .getByText("segundo")
         .closest("[role=alert]")!
         .querySelector<HTMLElement>("[aria-label=Fechar]")!;
      act(() => fechar.focus());
      act(() => fechar.click());
      passar(300);
      passar(50);
      expect(screen.queryByText("segundo")).toBeNull();
      passar(6000);
      passar(300);
      expect(screen.queryByText("primeiro")).toBeNull();
   });
});
