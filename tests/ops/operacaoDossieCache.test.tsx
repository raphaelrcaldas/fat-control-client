// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const api = vi.hoisted(() => ({
   getOperacao: vi.fn(),
   getOperacaoEtapas: vi.fn(),
   getPessoal: vi.fn(),
}));
vi.mock("services/routes/ops/operacoes", async (original) => ({
   ...(await original<object>()),
   ...api,
}));
vi.mock("next/navigation", () => ({
   useParams: () => ({ id: "8" }),
   useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
   usePathname: () => "/ops/operacoes/8",
   useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/hooks/queries/useFuncoes", () => ({
   useFuncoes: () => ({
      funcoes: [],
      codigos: [],
      isLoading: false,
      label: (f: string) => f,
      colors: () => ({ badge: "" }),
   }),
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: vi.fn() }) }));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
   PermBased: ({ children }: { children: React.ReactNode }) => children,
}));

import OperacaoDetailPage from "@/app/(home)/ops/operacoes/[id]/page";

const operacao = {
   id: 8,
   numero: 1,
   nome: "Operação Teste",
   tipo: "operacao",
   status: "andamento",
   documento_referencia: null,
   cidade: null,
   data_inicio: "2026-03-01",
   data_fim: "2026-03-10",
   dias: 10,
   obs: null,
   created_at: "2026-03-01T00:00:00",
   kpis: {
      horas: 60,
      etapas: 1,
      anv: 1,
      pax: 0,
      carga: 0,
      comb: 0,
      lub: 0,
      pqd: 0,
      comb_transf: 0,
      heavy_qtd: 0,
      cds_qtd: 0,
      peso_lancado: 0,
      missoes: 1,
      modelos: 1,
   },
   esforco: { rows: [], total_etapas: 0, total_horas: 0 },
   sebo: [],
};
const periodo = {
   id: 1,
   user: { id: 1, p_g: "cb", nome_guerra: "fulano", posto: { ant: 1 } },
   func: "Apoio",
   sit: "d",
   data_ingresso: "2026-03-01",
   data_regresso: "2026-03-02",
   dias: 2,
};

beforeEach(() => {
   api.getOperacao.mockResolvedValue(operacao);
   api.getOperacaoEtapas.mockResolvedValue([]);
   api.getPessoal.mockResolvedValue([periodo]);
});
afterEach(cleanup);

describe("dossiê da operação: atualização que falha", () => {
   it("mantém etapas, efetivo e indicadores e avisa", async () => {
      const client = new QueryClient({
         defaultOptions: { queries: { retry: false } },
      });
      render(
         <QueryClientProvider client={client}>
            <OperacaoDetailPage />
         </QueryClientProvider>
      );
      await screen.findAllByText(/fulano/);
      await screen.findByText("Nenhuma etapa associada");

      api.getOperacaoEtapas.mockRejectedValue(new Error("fora"));
      api.getPessoal.mockRejectedValue(new Error("fora"));
      await client.refetchQueries();

      await waitFor(() => {
         screen.getByText("Não foi possível atualizar as etapas");
         screen.getByText("Não foi possível atualizar o efetivo");
      });
      // lista vazia em cache continua dizendo que está vazia
      screen.getByText("Nenhuma etapa associada");
      expect(screen.getAllByText(/fulano/).length).toBeGreaterThan(0);
      expect(screen.queryByText("Indisponível")).toBeNull();
      expect(screen.queryByText(/Não foi possível carregar/)).toBeNull();
   });
});
