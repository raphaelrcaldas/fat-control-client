// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("cookies-next", () => ({
   getCookie: () => "velho",
   setCookie: vi.fn(),
   deleteCookie: vi.fn(),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: () => {} }) }));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push }) }));

import { ChangePassword } from "@/app/change-password/changePassword";

/** Rede pendurada: o pedido só termina se quem chamou abortar. */
const pendurar = (_: unknown, init?: RequestInit) =>
   new Promise<Response>((_resolve, reject) => {
      const signal = init?.signal;
      signal?.addEventListener("abort", () => reject(signal.reason));
   });

beforeEach(() => {
   vi.clearAllMocks();
   vi.useFakeTimers();
   // O `AbortSignal.timeout` nativo não obedece ao relógio falso.
   vi.spyOn(AbortSignal, "timeout").mockImplementation((ms) => {
      const controle = new AbortController();
      setTimeout(
         () => controle.abort(new DOMException("signal", "TimeoutError")),
         ms
      );
      return controle.signal;
   });
   vi.stubGlobal("location", { assign: vi.fn() });
});
afterEach(() => {
   cleanup();
   vi.useRealTimers();
   vi.restoreAllMocks();
   vi.unstubAllGlobals();
});

const passar = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

async function enviar() {
   render(<ChangePassword onCancel={() => {}} cancelLabel="Voltar" />);
   for (const rotulo of ["Nova senha", "Confirmar nova senha"])
      fireEvent.input(screen.getByLabelText(rotulo), {
         target: { value: "Senha@123x" },
      });
   fireEvent.click(screen.getByRole("button", { name: "Salvar e entrar" }));
   await passar(0);
}

describe("troca de senha: rede pendurada", () => {
   it("no envio: avisa que a senha pode ter mudado e solta os botões", async () => {
      vi.stubGlobal("fetch", vi.fn(pendurar));
      await enviar();
      await passar(14_000);
      expect(screen.getByRole("button", { name: /Salvando/ })).toBeTruthy();
      await passar(1_000);

      expect(push).toHaveBeenCalledTimes(1);
      expect(push.mock.calls[0][0].message).toBe(
         "O servidor demorou a responder e a senha pode já ter sido alterada. Volte ao login e entre com a nova senha; se não funcionar, use a anterior."
      );
      screen.getByRole("button", { name: "Salvar e entrar" });
      expect(
         screen.getByRole<HTMLButtonElement>("button", { name: "Voltar" })
            .disabled
      ).toBe(false);
   });

   it("na renovação da sessão: cai no aviso de novo login", async () => {
      vi.stubGlobal(
         "fetch",
         vi.fn((url: string, init?: RequestInit) =>
            url.includes("change-pwd")
               ? Promise.resolve(Response.json({ message: "ok" }))
               : pendurar(url, init)
         )
      );
      await enviar();
      await passar(15_000);

      expect(push.mock.calls.at(-1)![0].message).toContain(
         "Faça login novamente"
      );
      await passar(5_000);
      expect(window.location.assign).toHaveBeenCalledWith("/");
   });
});
