// @vitest-environment jsdom

// "Adicionar militares": o aviso de comissionamento aberto, com o formato que a
// API manda (militar só em `user`), e o aviso de que há mais resultados.

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";

const m = vi.hoisted(() => ({ total: 2 }));
vi.mock("next/navigation", () => ({
   useParams: () => ({ id: "1" }),
   useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@/hooks/useSearchParamsState", () => ({
   useSearchParamsUpdater: () => ({
      searchParams: new URLSearchParams(),
      setParams: vi.fn(),
   }),
   getStringParam: () => "",
}));
vi.mock("@tanstack/react-query", () => ({ useQueryClient: () => ({}) }));
vi.mock("@/hooks/queries", () => ({
   useComissList: () => ({
      data: [{ id: 9, status: "aberto", user: { id: 7 } }],
   }),
   useComissSummary: () => ({}),
   useUserSearch: () => ({
      data: {
         items: [
            { id: 7, p_g: "cb", nome_guerra: "ocupado" },
            { id: 8, p_g: "cb", nome_guerra: "livre" },
         ],
         total: m.total,
      },
   }),
}));
vi.mock("@/hooks/queries/useDadosBancarios", () => ({
   remuneracaoQueryOptions: vi.fn(),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/app/(home)/cegep/comiss/propostas/[id]/usePropostaDraft", () => {
   const draft = {
      nome: "P",
      ano_ref: 2026,
      cenarios: [{ localId: "c1", nome: "A", cor: "sky", linhas: [] }],
   };
   return {
      usePropostaDraft: () => ({
         status: "ready",
         draft,
         dirtyCenarioIds: new Set(),
         actions: {},
      }),
   };
});
vi.mock(
   "@/app/(home)/cegep/comiss/propostas/[id]/components/CenarioChipsBar",
   () => ({ CenarioChipsBar: () => null })
);
vi.mock(
   "@/app/(home)/cegep/comiss/propostas/[id]/components/PlanoMetricCards",
   () => ({ PlanoMetricCards: () => null })
);

import Pagina from "@/app/(home)/cegep/comiss/propostas/[id]/page";

afterEach(() => {
   cleanup();
   vi.useRealTimers();
   m.total = 2;
});

function buscar() {
   vi.useFakeTimers();
   render(<Pagina />);
   fireEvent.click(screen.getByRole("button", { name: "Adicionar militares" }));
   fireEvent.change(screen.getByPlaceholderText(/nome do militar/), {
      target: { value: "cb" },
   });
   act(() => vi.advanceTimersByTime(400));
}

const item = (nome: string) =>
   screen.getByRole("button", { name: new RegExp(nome) }).textContent;

describe("adicionar militares à proposta", () => {
   it("marca quem já tem comissionamento aberto", () => {
      buscar();
      expect(item("ocupado")).toContain("Comiss. aberto");
      expect(item("livre")).not.toContain("Comiss. aberto");
   });

   it("diz quando há mais resultados do que os mostrados", () => {
      m.total = 37;
      buscar();
      screen.getByText(/Mostrando 2 de 37 militares/);
   });

   it("com todos na lista, só conta", () => {
      buscar();
      screen.getByText("2 militares encontrados");
      expect(screen.queryByText(/Mostrando/)).toBeNull();
   });
});
