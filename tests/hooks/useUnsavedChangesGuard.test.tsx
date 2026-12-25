// @vitest-environment jsdom

// Voltar/avançar do navegador (Navigation API, que o jsdom não tem) e o menu
// lateral, que precisa ser link para cair no guarda.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   renderHook,
   screen,
} from "@testing-library/react";
import { HiHome } from "react-icons/hi";
import { useUnsavedChangesGuard } from "@/hooks/useUnsavedChangesGuard";
import SidebarItem from "@/app/(home)/components/layout/sidebarItem";

const confirmar = vi.fn();
let navegacao: EventTarget;

beforeEach(() => {
   confirmar.mockReset().mockReturnValue(false);
   vi.stubGlobal("confirm", confirmar);
   navegacao = new EventTarget();
   vi.stubGlobal("navigation", navegacao);
   window.history.replaceState(null, "", "/tela?tab=a");
});
afterEach(() => {
   cleanup();
   vi.unstubAllGlobals();
});

/** `true` se a navegação foi barrada. */
function navegar(
   extra: object = {},
   destino = "/origem",
   sameDocument = true
): boolean {
   const evento = Object.assign(new Event("navigate", { cancelable: true }), {
      navigationType: "traverse",
      userInitiated: true,
      destination: {
         url: new URL(destino, window.location.href).href,
         sameDocument,
      },
      ...extra,
   });
   navegacao.dispatchEvent(evento);
   return evento.defaultPrevented;
}

const guardar = (enabled: boolean) =>
   renderHook(() => useUnsavedChangesGuard({ enabled }));

describe("voltar e avançar do navegador", () => {
   it("com alteração, pergunta; recusar fica, aceitar sai", () => {
      guardar(true);
      expect(navegar()).toBe(true);
      confirmar.mockReturnValue(true);
      expect(navegar()).toBe(false);
      expect(confirmar).toHaveBeenCalledTimes(2);
   });

   it("mesmo caminho com outra busca também pergunta", () => {
      guardar(true);
      expect(navegar({}, "/tela?tab=b")).toBe(true);
   });

   it.each([
      ["sem alteração", false, {}, "/origem", true],
      ["history.go do app", true, { userInitiated: false }, "/origem", true],
      ["push e replace", true, { navigationType: "push" }, "/origem", true],
      ["mesma URL (só o hash)", true, {}, "/tela?tab=a#x", true],
      ["outro documento (beforeunload)", true, {}, "/origem", false],
   ])("%s não pergunta", (_, ligado, extra, destino, sameDocument) => {
      guardar(ligado as boolean);
      expect(navegar(extra as object, destino as string, sameDocument)).toBe(
         false
      );
      expect(confirmar).not.toHaveBeenCalled();
   });

   it("navegador sem a Navigation API não quebra", () => {
      vi.stubGlobal("navigation", undefined);
      expect(() => guardar(true).unmount()).not.toThrow();
   });
});

describe("item do menu lateral", () => {
   const item = { icon: HiHome, label: "Missões", path: "/cegep/missoes" };
   const fechar = vi.fn();
   function Menu({ sujo = false, isMobile = true, isActive = false }) {
      useUnsavedChangesGuard({ enabled: sujo });
      return (
         <SidebarItem
            item={item}
            isActive={isActive}
            onClick={fechar}
            isMobile={isMobile}
         />
      );
   }
   const link = () => screen.getByRole("link", { name: "Missões" });
   beforeEach(() => fechar.mockReset());

   it("é link para a tela, com a ativa marcada", () => {
      render(<Menu isActive />);
      expect(link().getAttribute("href")).toBe("/cegep/missoes");
      expect(link().getAttribute("aria-current")).toBe("page");
   });

   it("fecha a gaveta só no celular", () => {
      const { rerender } = render(<Menu isMobile={false} />);
      fireEvent.click(link());
      expect(fechar).not.toHaveBeenCalled();
      rerender(<Menu />);
      fireEvent.click(link());
      expect(fechar).toHaveBeenCalledTimes(1);
      expect(confirmar).not.toHaveBeenCalled();
   });

   it("com alteração pergunta, e recusar mantém a gaveta aberta", () => {
      render(<Menu sujo />);
      expect(fireEvent.click(link())).toBe(false);
      expect(confirmar).toHaveBeenCalledTimes(1);
      expect(fechar).not.toHaveBeenCalled();
      confirmar.mockReturnValue(true);
      fireEvent.click(link());
      expect(fechar).toHaveBeenCalledTimes(1);
   });
});
