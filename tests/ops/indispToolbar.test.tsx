// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { IndispBoardToolbar } from "@/app/(home)/ops/indisp/components/board/IndispBoardToolbar";

afterEach(cleanup);

describe("barra da grade", () => {
   it("marca a função, navega e mantém focável a seta no limite", () => {
      // jsdom não implementa a rolagem.
      Element.prototype.scrollIntoView = vi.fn();
      const trocar = vi.fn();
      const passar = vi.fn();
      const hoje = vi.fn();
      render(
         <IndispBoardToolbar
            func="mc"
            funcOptions={[
               { value: "pil", label: "Piloto" },
               { value: "mc", label: "Mecânico" },
            ]}
            onFuncChange={trocar}
            onToday={hoje}
            onShiftDays={passar}
            canBack={false}
            canForward
         />
      );

      const chip = (name: string) => screen.getByRole("button", { name });
      expect(chip("mc").getAttribute("aria-pressed")).toBe("true");
      expect(chip("pil").getAttribute("aria-pressed")).toBe("false");
      expect(Element.prototype.scrollIntoView).toHaveBeenCalled();
      fireEvent.click(chip("pil"));
      expect(trocar).toHaveBeenCalledWith("pil");

      fireEvent.click(chip("Hoje"));
      expect(hoje).toHaveBeenCalled();

      const anterior = chip(
         "Semana anterior indisponível: início da janela carregada"
      );
      anterior.focus();
      expect(document.activeElement).toBe(anterior);
      expect(anterior.getAttribute("aria-disabled")).toBe("true");
      fireEvent.click(anterior);
      expect(passar).not.toHaveBeenCalled();
      fireEvent.click(chip("Mostrar próxima semana"));
      expect(passar).toHaveBeenCalledWith(7);
   });
});
