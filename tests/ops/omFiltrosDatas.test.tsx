// @vitest-environment jsdom

import {
   afterEach,
   beforeEach,
   describe,
   expect,
   it,
   vi,
   type Mock,
} from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { FiltrosOrdemComponent } from "@/app/(home)/ops/om/components/FiltrosOrdem";
import type { FiltrosOrdem } from "@/app/(home)/ops/om/types";

vi.mock("@/hooks/queries", () => ({
   useEtiquetas: () => ({ data: [] }),
}));

const DEFAULTS = { dataInicio: "2026-01-01", dataFim: "2026-12-31" };

const base: FiltrosOrdem = {
   busca: "",
   status: [],
   dataInicio: DEFAULTS.dataInicio,
   dataFim: DEFAULTS.dataFim,
   etiquetas_ids: [],
};

let onFiltrosChange: Mock<(filtros: FiltrosOrdem) => void>;

beforeEach(() => {
   // Janela larga: as datas moram no balão do período.
   vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
   }));
   vi.useFakeTimers();
   onFiltrosChange = vi.fn();
});

afterEach(() => {
   cleanup();
   vi.useRealTimers();
   vi.unstubAllGlobals();
});

function abrir(filtros: FiltrosOrdem = base) {
   const ui = (f: FiltrosOrdem) => (
      <QueryClientProvider client={new QueryClient()}>
         <FiltrosOrdemComponent
            filtros={f}
            onFiltrosChange={onFiltrosChange}
            onClearFiltros={() => {}}
            defaultDates={DEFAULTS}
            resultado="Ver 0 ordens"
         />
      </QueryClientProvider>
   );
   const view = render(ui(filtros));
   fireEvent.click(screen.getByRole("button", { name: /^Período/ }));
   return { rerender: (f: FiltrosOrdem) => view.rerender(ui(f)) };
}

const inicio = () => screen.getByLabelText("De") as HTMLInputElement;
const fim = () => screen.getByLabelText("Até") as HTMLInputElement;

describe("ops/om — datas do filtro", () => {
   it("apagar um segmento não vai à URL e o campo não volta ao default", () => {
      abrir({ ...base, dataInicio: "2026-03-10" });

      // O input de data emite "" quando um segmento é apagado.
      fireEvent.change(inicio(), { target: { value: "" } });
      act(() => {
         vi.advanceTimersByTime(1000);
      });

      expect(onFiltrosChange).not.toHaveBeenCalled();
      expect(inicio().value).toBe("2026-03-10");
   });

   it("data completa vai à URL uma única vez, depois da pausa na digitação", () => {
      abrir();

      fireEvent.change(inicio(), { target: { value: "2026-03-01" } });
      fireEvent.change(inicio(), { target: { value: "2026-03-15" } });
      expect(onFiltrosChange).not.toHaveBeenCalled();
      // Rascunho já exibe o que foi digitado, sem esperar a URL.
      expect(inicio().value).toBe("2026-03-15");

      act(() => {
         vi.advanceTimersByTime(500);
      });
      expect(onFiltrosChange).toHaveBeenCalledTimes(1);
      // Só o campo que mudou: o objeto completo regravaria os outros.
      expect(onFiltrosChange).toHaveBeenCalledWith({
         dataInicio: "2026-03-15",
      });
   });

   it("ano parcial (digitação em andamento) não é gravado", () => {
      abrir();
      fireEvent.change(fim(), { target: { value: "0002-06-01" } });
      act(() => {
         vi.advanceTimersByTime(1000);
      });
      expect(onFiltrosChange).not.toHaveBeenCalled();
   });

   it("a URL nova por fora (voltar/avançar) realinha o campo", () => {
      const { rerender } = abrir();

      fireEvent.change(fim(), { target: { value: "2026-11-01" } });
      // Pai re-renderiza com a URL ainda antiga (navegação pendente).
      rerender(base);
      expect(fim().value).toBe("2026-11-01");

      rerender({ ...base, dataFim: "2026-09-30" });
      expect(fim().value).toBe("2026-09-30");
   });

   it("período invertido avisa e os limites do calendário seguem a URL", () => {
      abrir({ ...base, dataInicio: "2026-08-01", dataFim: "2026-02-01" });
      expect(screen.getByText("Data fim anterior à data início")).toBeTruthy();
      expect(inicio().max).toBe("2026-02-01");
      expect(fim().min).toBe("2026-08-01");
   });
});
