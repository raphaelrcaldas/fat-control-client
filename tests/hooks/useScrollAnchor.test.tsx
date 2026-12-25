// @vitest-environment jsdom

import { useRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import { useScrollAnchor } from "@/hooks/useScrollAnchor";

/** Altura do conteúdo no container de 100px. */
let conteudo = 1000;
const observers: { avisar: () => void }[] = [];

beforeEach(() => {
   observers.length = 0;
   conteudo = 1000;
   vi.stubGlobal(
      "ResizeObserver",
      class {
         observe = vi.fn();
         disconnect = vi.fn();
         constructor(public avisar: () => void) {
            observers.push(this);
         }
      }
   );
});

afterEach(() => {
   cleanup();
   vi.unstubAllGlobals();
   vi.restoreAllMocks();
});

// Controle dentro de um container que rola (jsdom não tem layout: o container
// ganha `scrollHeight > clientHeight` à mão).
function Tela({
   chave,
   aoMontar,
}: {
   chave: number;
   aoMontar: (a: () => void) => void;
}) {
   const alvo = useRef<HTMLButtonElement>(null);
   const ancorar = useScrollAnchor(chave, () => alvo.current);
   aoMontar(ancorar);
   return (
      <div
         data-testid="scroller"
         style={{ overflowY: "auto" }}
         ref={(el) => {
            if (!el) return;
            Object.defineProperty(el, "scrollHeight", {
               get: () => conteudo,
               configurable: true,
            });
            Object.defineProperty(el, "clientHeight", {
               value: 100,
               configurable: true,
            });
         }}
      >
         <button ref={alvo}>alvo</button>
      </div>
   );
}

function montar() {
   let ancorar: () => void = () => {};
   const ui = (chave: number) => (
      <Tela chave={chave} aoMontar={(a) => (ancorar = a)} />
   );
   const view = render(ui(1));
   return {
      ancorar: () => ancorar(),
      mudarChave: (chave: number) => act(() => view.rerender(ui(chave))),
   };
}

describe("useScrollAnchor", () => {
   it("âncora armada e navegação que chega logo: vigia o conteúdo", () => {
      const { ancorar, mudarChave } = montar();
      ancorar();
      mudarChave(2);
      expect(observers).toHaveLength(1);
   });

   it("sem âncora armada, a mudança de chave não é nossa", () => {
      const { mudarChave } = montar();
      mudarChave(2);
      expect(observers).toHaveLength(0);
   });

   it("âncora velha (a navegação nunca veio) é ignorada quando a chave muda depois", () => {
      const agora = vi.spyOn(performance, "now");
      agora.mockReturnValue(1000);
      const { ancorar, mudarChave } = montar();
      ancorar();

      // Clicou em 2 e voltou a 1: sem navegação. Muito depois, outra coisa
      // muda a chave.
      agora.mockReturnValue(1000 + 6000);
      mudarChave(2);
      expect(observers).toHaveLength(0);
   });

   it("a âncora vale uma vez só", () => {
      const { ancorar, mudarChave } = montar();
      ancorar();
      mudarChave(2);
      mudarChave(3);
      expect(observers).toHaveLength(1);
   });

   it("na volta de uma página curta, que não rolava, corrige quando ela cresce", () => {
      conteudo = 50;
      const { ancorar, mudarChave } = montar();
      const topo = vi
         .spyOn(screen.getByText("alvo"), "getBoundingClientRect")
         .mockReturnValue({ top: 60 } as DOMRect);
      ancorar();
      mudarChave(2);
      expect(observers).toHaveLength(1);

      conteudo = 1000;
      topo.mockReturnValue({ top: 360 } as DOMRect);
      observers[0].avisar();
      expect(screen.getByTestId("scroller").scrollTop).toBe(300);
   });
});
