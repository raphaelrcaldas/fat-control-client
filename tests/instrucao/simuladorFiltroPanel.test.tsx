// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import { SimuladorFilterPanel } from "@/app/(home)/instrucao/simulador/components/SimuladorFilterPanel";

afterEach(cleanup);

// O painel é controlado: o ano exibido (otimista) vem do hook da tela
// (`useSimuladorFilters`, coberto em `simuladorFiltrosUrl.test.tsx`).
function renderPainel(anoExibido: number, onAnoChange = vi.fn()) {
   const view = render(
      <SimuladorFilterPanel
         ano={anoExibido}
         yearOptions={[2026, 2025, 2024]}
         filterPiloto=""
         onAnoChange={onAnoChange}
         onPilotoChange={() => {}}
      />
   );
   return { ...view, onAnoChange };
}

const ano = () => screen.getByLabelText("Ano") as HTMLSelectElement;

describe("instrucao/simulador — select de ano", () => {
   it("exibe o ano recebido e entrega a escolha como string", async () => {
      const { onAnoChange } = renderPainel(2026);
      expect(ano().value).toBe("2026");

      await act(async () => {
         fireEvent.change(ano(), { target: { value: "2024" } });
      });
      expect(onAnoChange).toHaveBeenCalledWith("2024");
   });

   it("acompanha o ano quando o pai o muda (Limpar, chip, voltar/avançar)", () => {
      const { rerender, onAnoChange } = renderPainel(2024);
      expect(ano().value).toBe("2024");

      rerender(
         <SimuladorFilterPanel
            ano={2026}
            yearOptions={[2026, 2025, 2024]}
            filterPiloto=""
            onAnoChange={onAnoChange}
            onPilotoChange={() => {}}
         />
      );
      expect(ano().value).toBe("2026");
   });
});
