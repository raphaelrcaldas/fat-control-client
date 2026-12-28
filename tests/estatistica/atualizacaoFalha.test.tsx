// @vitest-environment jsdom

// Atualização que falha com o dado em cache mantém o conteúdo e avisa.

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const api = vi.hoisted(() => ({
   getEtapasPendentes: vi.fn(),
   urlDoArquivo: vi.fn(),
}));
vi.mock("services/Api", async (original) => ({
   ...(await original<typeof import("services/Api")>()),
   default: api.getEtapasPendentes,
}));
vi.mock("services/routes/estatistica/relatoriosVoo", async (original) => ({
   ...(await original<object>()),
   urlDoArquivo: api.urlDoArquivo,
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => false }),
}));

import { EtapasPendentesAlert } from "@/app/(home)/estatistica/etapas/components/EtapasPendentesAlert";
import { RelatorioPainel } from "@/app/(home)/estatistica/relatorios-voo/components/RelatorioPainel";

afterEach(cleanup);

function montar(tela: React.ReactNode) {
   const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   });
   render(<QueryClientProvider client={client}>{tela}</QueryClientProvider>);
   return client;
}

const resposta = (total: number) =>
   Promise.resolve(
      Response.json({
         data: {
            total,
            total_missoes: total,
            missoes: total
               ? [
                    {
                       missao_id: 1,
                       titulo: "Voo antigo",
                       etapa_id: 9,
                       primeira_data: "2024-01-01",
                       ultima_data: "2024-01-01",
                       total,
                    },
                 ]
               : [],
         },
      })
   );

describe("pendências", () => {
   it.each([
      [1, () => screen.getByRole("link", { name: /Voo antigo/ })],
      [0, () => expect(screen.queryByRole("alert")).toBeNull()],
   ])("com %i em cache, mantém e avisa", async (total, conferir) => {
      api.getEtapasPendentes.mockImplementation(() => resposta(total));
      const client = montar(
         <EtapasPendentesAlert dataIni="2026-01-01" dataFim="2026-12-31" />
      );
      await vi.waitFor(() =>
         expect(client.getQueryCache().getAll()[0].state.data).toBeDefined()
      );

      api.getEtapasPendentes.mockRejectedValue(new Error("fora"));
      await client.refetchQueries();

      await screen.findByText("Não foi possível atualizar as pendências");
      conferir();
   });
});

describe("prévia do relatório", () => {
   it("mantém o PDF e avisa", async () => {
      api.urlDoArquivo.mockResolvedValue("https://exemplo.invalid/a.pdf");
      const client = montar(
         <RelatorioPainel
            relatorio={
               {
                  id: 1,
                  anv: "2853",
                  data: "2026-03-05",
                  seq: 1,
                  obs: null,
                  file_size: 10,
                  file_path: "2026/a.pdf",
                  num_paginas: 1,
                  uploaded_by_p_g: "cb",
                  uploaded_by_nome_guerra: "fulano",
                  created_at: "2026-03-05T10:00:00",
               } as never
            }
            onExcluido={() => {}}
            onFechar={() => {}}
         />
      );
      await screen.findByTitle("Relatório 2853 2026-03-05");

      api.urlDoArquivo.mockRejectedValue(new Error("fora"));
      await client.refetchQueries();

      await screen.findByText("Não foi possível atualizar o PDF");
      screen.getByTitle("Relatório 2853 2026-03-05");
      expect(screen.queryByText("Não foi possível abrir o PDF")).toBeNull();
   });

   it("sem PDF, mostra o erro e tenta de novo", async () => {
      api.urlDoArquivo.mockReset();
      api.urlDoArquivo.mockRejectedValue(new Error("fora"));
      montar(
         <RelatorioPainel
            relatorio={
               {
                  id: 1,
                  anv: "2853",
                  data: "2026-03-05",
                  seq: 1,
                  obs: null,
                  file_size: 10,
                  file_path: "2026/a.pdf",
                  num_paginas: 1,
                  uploaded_by_p_g: "cb",
                  uploaded_by_nome_guerra: "fulano",
                  created_at: "2026-03-05T10:00:00",
               } as never
            }
            onExcluido={() => {}}
            onFechar={() => {}}
         />
      );
      await screen.findByText("Não foi possível abrir o PDF");

      api.urlDoArquivo.mockResolvedValue("https://exemplo.invalid/a.pdf");
      fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
      await screen.findByTitle("Relatório 2853 2026-03-05");
   });
});
