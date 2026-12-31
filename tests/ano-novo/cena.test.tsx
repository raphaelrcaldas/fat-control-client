// @vitest-environment jsdom

import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SaudacaoAnoNovo } from "@/app/(home)/ano-novo/saudacaoAnoNovo";
import { iniciarCena } from "@/app/(home)/ano-novo/motorCena";

vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({
      userId: 7,
      user: "rômulo",
      userPg: "mj",
      activeOrg: "11gt",
   }),
}));

const BOTAO = { name: "Entrar no sistema" };

/** Contexto 2D de mentira: o jsdom não desenha. */
function contextoFalso() {
   const nada = () => {};
   const base: Record<string, unknown> = {
      measureText: () => ({ width: 100 }),
      getImageData: () => ({ data: new Uint8ClampedArray(4) }),
      createLinearGradient: () => ({ addColorStop: nada }),
      createRadialGradient: () => ({ addColorStop: nada }),
   };
   return new Proxy(base, {
      get: (alvo, nome: string) => (nome in alvo ? alvo[nome] : nada),
      set: () => true,
   }) as unknown as CanvasRenderingContext2D;
}

function imagem(decode: () => Promise<void>) {
   vi.stubGlobal(
      "Image",
      class {
         src = "";
         decode = decode;
      }
   );
}

function canvas(contexto: CanvasRenderingContext2D | null) {
   vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      contexto as never
   );
}

beforeEach(() => {
   vi.useFakeTimers({ toFake: ["Date"] });
   vi.setSystemTime(new Date("2026-12-31T12:00:00-03:00"));
   window.localStorage.clear();
   vi.stubGlobal(
      "Path2D",
      class {
         moveTo() {}
         lineTo() {}
      }
   );
});

afterEach(() => {
   cleanup();
   vi.useRealTimers();
   vi.restoreAllMocks();
   vi.unstubAllGlobals();
});

async function esperaMensagemEBotao() {
   const botao = await screen.findByRole("button", BOTAO);
   expect(screen.getByRole("dialog").textContent).toContain(
      "Obrigado por fazer parte"
   );
   fireEvent.click(botao);
   await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
}

describe("cena", () => {
   it("sem a imagem, mostra a mensagem e o botão", async () => {
      canvas(contextoFalso());
      imagem(() => Promise.reject(new Error("404")));
      render(<SaudacaoAnoNovo />);

      await esperaMensagemEBotao();
   });

   it("sem canvas, mostra a mensagem e o botão", async () => {
      canvas(null);
      imagem(() => Promise.resolve());
      render(<SaudacaoAnoNovo />);

      await esperaMensagemEBotao();
   });

   it("com movimento reduzido, o botão sai na hora, sem animar", async () => {
      canvas(contextoFalso());
      imagem(() => Promise.resolve());
      vi.stubGlobal("matchMedia", () => ({ matches: true }));
      const quadro = vi.spyOn(window, "requestAnimationFrame");
      const onFim = vi.fn();

      const encerrar = iniciarCena(document.createElement("canvas"), {
         varBrilho: "--primary-400",
         onTexto: vi.fn(),
         onFim,
      });

      await waitFor(() => expect(onFim).toHaveBeenCalledOnce());
      expect(quadro).not.toHaveBeenCalled();
      encerrar();
   });

   it("só avisa o fim aos 4,8 s, e encerrar cancela o quadro", async () => {
      canvas(contextoFalso());
      imagem(() => Promise.resolve());
      let proximo: FrameRequestCallback | undefined;
      vi.stubGlobal("requestAnimationFrame", (f: FrameRequestCallback) => {
         proximo = f;
         return 1;
      });
      const cancelar = vi.fn();
      vi.stubGlobal("cancelAnimationFrame", cancelar);
      const onTexto = vi.fn();
      const onFim = vi.fn();
      const encerrar = iniciarCena(document.createElement("canvas"), {
         varBrilho: "--primary-400",
         onTexto,
         onFim,
      });
      await waitFor(() => expect(proximo).toBeDefined());

      let agora = 1000;
      const andar = (segundos: number) => {
         for (let i = 0; i < segundos * 10; i++) proximo!((agora += 100));
      };
      proximo!(agora);
      andar(3.3);
      expect(onTexto).not.toHaveBeenCalled();
      andar(0.4);
      expect(onTexto).toHaveBeenCalledOnce();
      andar(0.9);
      expect(onFim).not.toHaveBeenCalled();
      andar(0.4);
      expect(onFim).toHaveBeenCalledOnce();

      cancelar.mockClear();
      encerrar();
      expect(cancelar).toHaveBeenCalled();
   });

   it("para de agendar aos 60 s e redesenha o quadro final no resize", async () => {
      vi.useFakeTimers({ toFake: ["Date", "setTimeout", "clearTimeout"] });
      const contexto = contextoFalso() as unknown as Record<string, unknown>;
      const desenho = vi.fn();
      canvas(
         new Proxy(contexto, {
            get: (alvo, nome: string) =>
               nome === "clearRect" ? desenho : alvo[nome],
            set: () => true,
         }) as unknown as CanvasRenderingContext2D
      );
      imagem(() => Promise.resolve());
      let proximo: FrameRequestCallback | undefined;
      const pedir = vi.fn((f: FrameRequestCallback) => {
         proximo = f;
         return 1;
      });
      vi.stubGlobal("requestAnimationFrame", pedir);
      const encerrar = iniciarCena(document.createElement("canvas"), {
         varBrilho: "--primary-400",
         onTexto: vi.fn(),
         onFim: vi.fn(),
      });
      await vi.waitFor(() => expect(proximo).toBeDefined());

      let agora = 1000;
      const andar = (quadros: number) => {
         for (let i = 0; i < quadros; i++) {
            const f = proximo;
            proximo = undefined;
            f?.((agora += 100));
         }
      };
      andar(590);
      expect(proximo).toBeDefined();
      andar(20);
      expect(proximo).toBeUndefined();

      pedir.mockClear();
      desenho.mockClear();
      vi.stubGlobal("innerWidth", window.innerWidth + 100);
      window.dispatchEvent(new Event("resize"));
      await vi.advanceTimersByTimeAsync(250);
      expect(desenho).toHaveBeenCalledOnce();
      expect(pedir).not.toHaveBeenCalled();
      encerrar();
   });
});
