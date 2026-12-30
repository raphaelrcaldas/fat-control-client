// @vitest-environment jsdom

// Troca de exercício: o vazio de um ano não vale para o outro.

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const m = vi.hoisted(() => ({ lista: vi.fn() }));
vi.mock("services/routes/cegep/propostas", async (original) => ({
   ...(await original<object>()),
   getPropostas: m.lista,
}));
vi.mock("next/navigation", () => ({
   useRouter: () => ({ push: vi.fn() }),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: ({ children }: { children: React.ReactNode }) => children,
}));

import { PropostasTab } from "@/app/(home)/cegep/comiss/propostas/PropostasTab";
import { getDefaultFiscalYear } from "@/app/(home)/cegep/comiss/fiscalYears";

const padrao = getDefaultFiscalYear();
const outro = padrao + 1;

afterEach(cleanup);

describe("exercício das propostas", () => {
   it("sem a resposta do ano escolhido, não afirma que ele está vazio", async () => {
      let soltar!: (v: unknown[]) => void;
      m.lista.mockImplementation(({ ano_ref }: { ano_ref: number }) =>
         ano_ref === padrao
            ? Promise.resolve([])
            : new Promise((r) => (soltar = r))
      );
      render(
         <QueryClientProvider client={new QueryClient()}>
            <PropostasTab />
         </QueryClientProvider>
      );
      await screen.findByText(`Nenhuma proposta para ${padrao}.`);
      await act(async () => {
         fireEvent.change(screen.getByLabelText("Exercício"), {
            target: { value: String(outro) },
         });
      });
      expect(screen.queryByText(/Nenhuma proposta para/)).toBeNull();
      screen.getByText("Carregando propostas…");
      await act(async () => soltar([]));
      await screen.findByText(`Nenhuma proposta para ${outro}.`);
   });
});
