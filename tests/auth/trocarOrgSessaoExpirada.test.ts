// @vitest-environment jsdom

// O 401 da troca de organização leva ao login depois de a pessoa já ter
// aceitado sair: sem segunda pergunta. Os demais 401 seguem perguntando.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createEvent, fireEvent, renderHook } from "@testing-library/react";
import { useUnsavedChangesGuard } from "@/hooks/useUnsavedChangesGuard";
import { trocarOrg } from "@/lib/trocarOrg";
import request from "services/Api";

vi.mock("cookies-next", () => ({
   setCookie: vi.fn(),
   getCookie: () => "t",
   deleteCookie: vi.fn(),
}));

/** `true` = o navegador perguntaria antes de sair. */
let perguntaria: boolean[];
function fecharAbaBloqueado() {
   const evento = createEvent("beforeunload", window, { cancelable: true });
   fireEvent(window, evento);
   return evento.defaultPrevented;
}

beforeEach(() => {
   perguntaria = [];
   vi.stubGlobal("location", {
      assign: vi.fn(),
      set href(_: string) {
         perguntaria.push(fecharAbaBloqueado());
      },
   });
   vi.stubGlobal(
      "fetch",
      vi.fn(async () => new Response("{}", { status: 401 }))
   );
});
afterEach(() => vi.unstubAllGlobals());

describe("401", () => {
   it("na troca de organização, sai sem perguntar de novo", async () => {
      const guarda = renderHook(() =>
         useUnsavedChangesGuard({ enabled: true })
      );
      await trocarOrg({
         organizacao_id: "o",
         sigla: "o",
         nome: "O",
         role: "admin",
         tema: "red",
         saudacao: "",
      });
      expect(perguntaria).toEqual([false]);
      guarda.unmount();
   });

   it("em qualquer outro pedido, continua perguntando", async () => {
      const guarda = renderHook(() =>
         useUnsavedChangesGuard({ enabled: true })
      );
      await request("GET", "x");
      expect(perguntaria).toEqual([true]);
      guarda.unmount();
   });
});
