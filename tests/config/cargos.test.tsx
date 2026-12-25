// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const api = vi.hoisted(() => ({
   getCargos: vi.fn(),
   setCargo: vi.fn(),
   deleteCargo: vi.fn(),
   getUsers: vi.fn(),
   toast: vi.fn(),
}));
vi.mock("services/routes/config", async (original) => ({
   ...(await original<object>()),
   getCargos: api.getCargos,
   setCargo: api.setCargo,
   deleteCargo: api.deleteCargo,
}));
vi.mock("services/routes/users", async (original) => ({
   ...(await original<object>()),
   getUsers: api.getUsers,
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: api.toast }),
}));
vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({ activeOrg: "11gt" }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
}));

import { CargosSection } from "@/app/(home)/config/components/CargosSection";

const militar = (nome_guerra: string) => ({
   id: 5,
   nome_guerra,
   quadro: null,
   esp: null,
   posto: { short: "cb", mid: "Cb" },
});

let client: QueryClient;
function montar() {
   client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   });
   render(
      <QueryClientProvider client={client}>
         <CargosSection />
      </QueryClientProvider>
   );
}

/** Abre a janela, busca pelo nome e devolve o resultado. */
async function buscar(nome: string) {
   fireEvent.click(
      (await screen.findAllByRole("button", { name: "Definir" }))[0]
   );
   fireEvent.change(screen.getByPlaceholderText(/nome do militar/), {
      target: { value: nome },
   });
   return screen.findByRole("button", { name: new RegExp(nome, "i") });
}

beforeEach(() => {
   vi.clearAllMocks();
   vi.spyOn(console, "error").mockImplementation(() => {});
   api.getCargos.mockResolvedValue([]);
   api.getUsers.mockResolvedValue({ items: [militar("fulano")] });
});
afterEach(() => {
   cleanup();
   vi.restoreAllMocks();
});

describe("definir titular", () => {
   it("recusado: mostra o motivo e a janela continua aberta", async () => {
      api.setCargo.mockResolvedValue({
         ok: false,
         message: "Militar sem nome completo",
      });
      montar();
      fireEvent.click(await buscar("fulano"));

      await waitFor(() =>
         expect(api.toast).toHaveBeenCalledWith({
            type: "error",
            message: "Militar sem nome completo",
         })
      );
      expect(api.toast).toHaveBeenCalledOnce();
      screen.getByRole("dialog");
   });

   it("aceito: fecha, e a próxima abertura vem sem a busca antiga", async () => {
      api.setCargo.mockResolvedValue({ ok: true });
      montar();
      fireEvent.click(await buscar("fulano"));

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      fireEvent.click(screen.getAllByRole("button", { name: "Definir" })[0]);
      expect(
         screen.getByPlaceholderText<HTMLInputElement>(/nome do militar/).value
      ).toBe("");
   });

   it("remoção recusada é avisada como erro", async () => {
      api.getCargos.mockResolvedValue([
         {
            cargo: "comandante",
            label: "Comandante",
            user: { ...militar("fulano"), nome_completo: "Fulano de Tal" },
         },
      ]);
      api.deleteCargo.mockResolvedValue({ ok: false, message: "Sem acesso" });
      montar();
      await screen.findByRole("button", { name: "Trocar" });
      fireEvent.click(
         screen
            .getAllByRole("button")
            .find((b) => b.textContent === "" && !b.getAttribute("aria-label"))!
      );
      await waitFor(() =>
         expect(api.toast).toHaveBeenCalledWith({
            type: "error",
            message: "Sem acesso",
         })
      );
   });
});

describe("busca de militar com falha", () => {
   it("atualização do mesmo termo mantém o resultado e avisa", async () => {
      montar();
      await buscar("fulano");

      api.getUsers.mockRejectedValue(new Error("fora"));
      await client.refetchQueries({ queryKey: ["users"] });

      await screen.findByText("Não foi possível atualizar a busca");
      screen.getByRole("button", { name: /fulano/i });
   });

   it("termo novo que falha não mostra o resultado do anterior", async () => {
      montar();
      await buscar("fulano");

      api.getUsers.mockRejectedValue(new Error("fora"));
      fireEvent.change(screen.getByPlaceholderText(/nome do militar/), {
         target: { value: "beltrano" },
      });

      await screen.findByText(/Erro ao buscar militares/);
      expect(screen.queryByRole("button", { name: /fulano/i })).toBeNull();
   });
});
