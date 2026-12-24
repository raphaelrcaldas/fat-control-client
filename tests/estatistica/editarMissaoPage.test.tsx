// @vitest-environment jsdom

// Com a missão aberta, uma atualização em segundo plano que falha não pode
// trocar o editor pela tela de erro: o rascunho não salvo se perderia.

import { act } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const mocks = vi.hoisted(() => ({ getMissao: vi.fn() }));
vi.mock("next/navigation", () => ({
   useParams: () => ({ id: "160" }),
   useSearchParams: () => new URLSearchParams(),
   useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
}));
vi.mock("services/routes/estatistica/etapas", async (original) => ({
   ...(await original<object>()),
   getMissao: mocks.getMissao,
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock(
   "@/app/(home)/estatistica/etapas/missao/components/MissaoEditor",
   () => ({ MissaoEditor: () => <input aria-label="rascunho" /> })
);

import EditarMissaoPage from "@/app/(home)/estatistica/etapas/missao/[id]/page";

function montar() {
   const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   });
   render(
      <QueryClientProvider client={client}>
         <EditarMissaoPage />
      </QueryClientProvider>
   );
   return client;
}

afterEach(() => {
   cleanup();
   mocks.getMissao.mockReset();
});

describe("EditarMissaoPage", () => {
   it("mantém o editor quando a atualização falha", async () => {
      mocks.getMissao.mockResolvedValueOnce({ id: 160, etapas: [] });
      mocks.getMissao.mockRejectedValue(new Error("rede"));
      const client = montar();
      const campo = await screen.findByLabelText<HTMLInputElement>("rascunho");
      fireEvent.change(campo, { target: { value: "não salvo" } });

      await act(async () => {
         await client.refetchQueries();
         // O aviso aos observadores sai num `setTimeout(0)`
         await new Promise((r) => setTimeout(r, 20));
      });

      expect(mocks.getMissao).toHaveBeenCalledTimes(2);
      expect(client.getQueryCache().getAll()[0].state.status).toBe("error");
      expect(screen.getByLabelText<HTMLInputElement>("rascunho").value).toBe(
         "não salvo"
      );
   });

   it("mostra o erro quando a missão nunca carregou", async () => {
      mocks.getMissao.mockRejectedValue(new Error("rede"));
      montar();
      await waitFor(() => screen.getByRole("alert"));
      expect(screen.queryByLabelText("rascunho")).toBeNull();
   });
});
