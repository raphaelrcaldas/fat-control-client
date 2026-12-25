// @vitest-environment jsdom

// CRM e Passaportes: falha sem dado não conta "0 de 0"; lista vazia já
// carregada continua contando.

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const api = vi.hoisted(() => ({ getCrm: vi.fn(), getPassaportes: vi.fn() }));
vi.mock("services/routes/seg-voo/crm", async (original) => ({
   ...(await original<object>()),
   getCrm: api.getCrm,
}));
vi.mock("services/routes/inteligencia/passaportes", async (original) => ({
   ...(await original<object>()),
   getPassaportes: api.getPassaportes,
}));
vi.mock("next/navigation", () => ({
   useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
   usePathname: () => "/",
   useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));
vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({ activeOrg: "11gt" }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => false }),
   PermBased: () => null,
}));
vi.mock("@/hooks/queries/useFuncoes", () => ({
   useFuncoes: () => ({
      principais: [],
      label: (f: string) => f,
      colors: () => ({ badge: "" }),
   }),
}));

import CrmPage from "@/app/(home)/seg-voo/crm/page";
import PassaportesPage from "@/app/(home)/inteligencia/passaportes/page";

afterEach(cleanup);

function montar(tela: React.ReactNode) {
   const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   });
   render(<QueryClientProvider client={client}>{tela}</QueryClientProvider>);
   return client;
}

describe.each([
   ["CRM", CrmPage, api.getCrm],
   ["Passaportes", PassaportesPage, api.getPassaportes],
])("%s", (_, Pagina, get) => {
   it("sem dado, mostra o erro sem contagem", async () => {
      get.mockRejectedValue(new Error("fora"));
      montar(<Pagina />);
      await screen.findByRole("alert");
      expect(screen.queryByText(/Exibindo/)).toBeNull();
   });

   it("lista vazia carregada segue na tela quando a atualização falha", async () => {
      get.mockResolvedValue([]);
      const client = montar(<Pagina />);
      await screen.findByText(/Exibindo/);

      get.mockRejectedValue(new Error("fora"));
      await client.refetchQueries();

      await screen.findByText("Não foi possível atualizar a lista");
      screen.getByText(/Exibindo/);
      expect(screen.queryByRole("alert")).toBeNull();
   });
});
