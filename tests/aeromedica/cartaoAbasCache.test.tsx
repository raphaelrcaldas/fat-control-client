// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const api = vi.hoisted(() => ({
   getAtasByUser: vi.fn(),
   getCartaoSaudeHistorico: vi.fn(),
}));
vi.mock("services/routes/aeromedica/atas", async (original) => ({
   ...(await original<object>()),
   getAtasByUser: api.getAtasByUser,
}));
vi.mock("services/routes/aeromedica/cartoesSaude", async (original) => ({
   ...(await original<object>()),
   getCartaoSaudeHistorico: api.getCartaoSaudeHistorico,
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: vi.fn() }) }));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
}));

import { AtasSecao } from "@/app/(home)/aeromedica/cartoes-saude/components/AtasSecao";
import HistoricoTab from "@/app/(home)/aeromedica/cartoes-saude/components/HistoricoTab";

afterEach(cleanup);

async function falharDepoisDeCarregar(
   aba: React.ReactNode,
   vazio: string | RegExp
) {
   const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   });
   render(<QueryClientProvider client={client}>{aba}</QueryClientProvider>);
   await screen.findByText(vazio);
   api.getAtasByUser.mockRejectedValue(new Error("fora"));
   api.getCartaoSaudeHistorico.mockRejectedValue(new Error("fora"));
   await client.refetchQueries();
}

describe("abas do cartão: atualização que falha", () => {
   it("Atas mantém o que carregou e avisa", async () => {
      api.getAtasByUser.mockResolvedValue([]);
      await falharDepoisDeCarregar(
         <AtasSecao
            item={{ user: { id: 1 }, cartao: null } as never}
            conferindo={null}
            setConferindo={vi.fn()}
            leitura={{ isPending: false } as never}
            envio={{ isPending: false } as never}
            onCemal={vi.fn()}
         />,
         /Nenhuma ata anexada/
      );

      await screen.findByText("Atas desatualizadas");
      screen.getByText(/Nenhuma ata anexada/);
      expect(screen.queryByText(/Não foi possível carregar/)).toBeNull();
   });

   it("Histórico mantém o que carregou e avisa", async () => {
      api.getCartaoSaudeHistorico.mockResolvedValue([]);
      await falharDepoisDeCarregar(
         <HistoricoTab userId={1} />,
         "Sem registros de alteração"
      );

      await screen.findByText("Histórico defasado");
      screen.getByText("Sem registros de alteração");
      expect(screen.queryByText(/Não foi possível carregar/)).toBeNull();
   });

   it("sem nada em cache, a falha é erro e não vazio", async () => {
      api.getCartaoSaudeHistorico.mockRejectedValue(new Error("fora"));
      const client = new QueryClient({
         defaultOptions: { queries: { retry: false } },
      });
      render(
         <QueryClientProvider client={client}>
            <HistoricoTab userId={1} />
         </QueryClientProvider>
      );

      await screen.findByText("Não foi possível carregar o histórico");
      expect(screen.queryByText("Sem registros de alteração")).toBeNull();
   });
});
