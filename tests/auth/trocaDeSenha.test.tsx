// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, waitFor } from "@testing-library/react";

const { setCookie, getCookie, deleteCookie, refreshToken, push, navegar } =
   vi.hoisted(() => ({
      setCookie: vi.fn(),
      deleteCookie: vi.fn(),
      getCookie: vi.fn(),
      refreshToken: vi.fn(),
      push: vi.fn(),
      navegar: vi.fn(),
   }));
vi.mock("cookies-next", () => ({ setCookie, getCookie, deleteCookie }));
vi.mock("services/routes/auth", () => ({ refreshToken }));
vi.mock("services/routes/users", () => ({
   changePassword: async () => ({ ok: true, message: "ok" }),
}));
vi.mock("next/navigation", () => ({
   useRouter: () => ({ push: navegar }),
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push }) }));

import { ChangePassword } from "@/app/change-password/changePassword";

const location = { assign: vi.fn() };

beforeEach(() => {
   vi.clearAllMocks();
   vi.stubGlobal("location", location);
   getCookie.mockReturnValue("velho");
});
afterEach(() => {
   cleanup();
   vi.useRealTimers();
   vi.unstubAllGlobals();
});

/** Envia o formulário; o cookie passa a ser `depois` durante o refresh. */
async function trocarSenha(
   depois: string | undefined,
   resposta: "ok" | "recusado" | "rede" | "semToken" = "ok"
) {
   refreshToken.mockImplementation(async () => {
      getCookie.mockReturnValue(depois);
      if (resposta === "rede") throw new TypeError("rede");
      if (resposta === "semToken") return Response.json({ data: {} });
      return resposta === "ok"
         ? Response.json({ data: { access_token: "novo" } })
         : new Response(null, { status: 401 });
   });
   const { container } = render(<ChangePassword />);
   for (const campo of container.querySelectorAll("input[type=password]"))
      fireEvent.change(campo, { target: { value: "Senha@123x" } });
   fireEvent.submit(container.querySelector("form")!);
   await waitFor(() => expect(refreshToken).toHaveBeenCalled());
   await new Promise((r) => setTimeout(r));
   return container;
}

const erros = () => push.mock.calls.filter(([t]) => t.type === "error");

describe("troca de senha: cookie durante o refresh", () => {
   it("igual: grava o token novo e navega", async () => {
      await trocarSenha("velho");
      expect(setCookie).toHaveBeenCalledWith("token", "novo", {
         maxAge: 86400,
         path: "/",
      });
      expect(navegar).toHaveBeenCalledWith("/");
      expect(location.assign).not.toHaveBeenCalled();
   });

   it.each(["ok", "recusado", "rede"] as const)(
      "saiu (refresh %s): não grava nem acusa erro, e vai ao login",
      async (resposta) => {
         await trocarSenha(undefined, resposta);
         expect(setCookie).not.toHaveBeenCalled();
         expect(navegar).not.toHaveBeenCalled();
         expect(location.assign).toHaveBeenCalledWith("/");
         expect(erros()).toHaveLength(0);
      }
   );

   it.each(["ok", "recusado", "rede"] as const)(
      "mudou (refresh %s): não grava, navega e não acusa erro",
      async (resposta) => {
         await trocarSenha("de outra aba", resposta);
         expect(setCookie).not.toHaveBeenCalled();
         expect(navegar).toHaveBeenCalledWith("/");
         expect(erros()).toHaveLength(0);
      }
   );

   it.each(["recusado", "rede", "semToken"] as const)(
      "mesma sessão sem token novo (%s): avisa e só depois vai ao login",
      async (resposta) => {
         vi.useFakeTimers({ shouldAdvanceTime: true });
         const container = await trocarSenha("velho", resposta);

         expect(erros()).toHaveLength(1);
         expect(erros()[0][0].message).toContain("Faça login novamente");
         expect(deleteCookie).toHaveBeenCalledWith("token", { path: "/" });
         expect(setCookie).not.toHaveBeenCalled();
         expect(navegar).not.toHaveBeenCalled();
         const botao = container.querySelector("button[type=submit]");
         expect(botao.getAttribute("aria-disabled")).toBe("true");
         expect(botao.textContent).toBe("Saindo…");

         await vi.advanceTimersByTimeAsync(4000);
         expect(location.assign).not.toHaveBeenCalled();
         await vi.advanceTimersByTimeAsync(1000);
         expect(location.assign).toHaveBeenCalledWith("/");
      }
   );
});
