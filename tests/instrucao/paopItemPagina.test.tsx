// @vitest-environment jsdom

import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
   within,
} from "@testing-library/react";
import {
   onlineManager,
   QueryClient,
   QueryClientProvider,
} from "@tanstack/react-query";
import { queryClientDoApp } from "../helpers/queryClientDoApp";

const api = vi.hoisted(() => ({
   getPaop: vi.fn(),
   setItemTripulantes: vi.fn(),
   getAllTrips: vi.fn(),
   push: vi.fn(),
}));
vi.mock("services/routes/instrucao/paops", async (original) => ({
   ...(await original<object>()),
   getPaop: api.getPaop,
   setItemTripulantes: api.setItemTripulantes,
}));
vi.mock("services/routes/trips", async (original) => ({
   ...(await original<object>()),
   getAllTrips: api.getAllTrips,
}));
vi.mock("next/navigation", () => ({
   useParams: () => ({ paopId: "1", itemId: "10" }),
   useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
   useSearchParams: () => new URLSearchParams(),
   usePathname: () => "/instrucao/paop/1/10",
}));
vi.mock("@/app/context/auth", () => ({ useAuth: () => ({ activeOrg: "x" }) }));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: api.push }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: (p: { children: React.ReactNode }) => p.children,
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/hooks/queries/useFuncoes", () => ({
   useFuncoes: () => ({
      label: (f: string) => f,
      labelShort: (f: string) => f,
      colors: () => ({ badge: "" }),
      funcoes: [],
   }),
}));

import PaopItemPage from "@/app/(home)/instrucao/paop/[paopId]/[itemId]/page";

const NOMES: Record<number, string> = { 7: "ana", 8: "bia", 9: "caio" };
const plano = (...trips: number[]) => ({
   id: 1,
   ano: 2026,
   data_ini: "2026-01-01",
   data_fim: "2026-12-31",
   status: "vigente",
   subprogramas: [
      {
         id: 10,
         subprograma: {
            id: 1,
            codigo: "SP-1",
            descricao: "Voo local",
            tipo: "voo",
            func: "pil",
         },
         tripulantes: trips.map((id) => ({
            id: id * 100,
            trip_id: id,
            trig: NOMES[id],
            p_g: "cb",
            nome_guerra: NOMES[id],
            nome_completo: null,
            data_inclusao: "2026-02-01",
         })),
      },
   ],
});

let client: QueryClient;
beforeEach(() => {
   client = queryClientDoApp();
   api.getPaop.mockReset().mockResolvedValue(plano(7));
   api.getAllTrips.mockResolvedValue(
      [7, 8, 9].map((id) => ({
         id,
         trig: `T${id}`,
         user: { p_g: "cb", nome_guerra: NOMES[id] },
      }))
   );
   api.setItemTripulantes.mockReset().mockResolvedValue({ ok: true });
});
afterEach(() => {
   cleanup();
   onlineManager.setOnline(true);
});

const abrirPagina = () =>
   render(
      <QueryClientProvider client={client}>
         <PaopItemPage />
      </QueryClientProvider>
   );
const matricular = () => screen.getByRole("button", { name: "Matricular" });
const desmatricular = () => screen.getByTitle("Desmatricular");
const habilitados = (valor: boolean) =>
   waitFor(() => {
      expect(matricular()).toHaveProperty("disabled", !valor);
      expect(desmatricular()).toHaveProperty("disabled", !valor);
   });
const marcado = (nome: string) =>
   screen
      .getByRole("checkbox", { name: RegExp(nome) })
      .getAttribute("aria-checked") === "true";

describe("PAOP: matrículas partem do plano atual", () => {
   it("a janela mantém as marcações quando o item recarrega", async () => {
      abrirPagina();
      await screen.findByTitle("Desmatricular");
      await habilitados(true);
      fireEvent.click(matricular());
      await screen.findByText("T8");
      fireEvent.click(screen.getByRole("checkbox", { name: /bia/ }));

      api.getPaop.mockResolvedValue(plano(7, 9));
      await act(() => client.refetchQueries());
      await waitFor(() => expect(marcado("caio")).toBe(true));
      expect(marcado("bia")).toBe(true);
      expect(marcado("ana")).toBe(true);

      fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
      await waitFor(() =>
         expect(api.setItemTripulantes).toHaveBeenCalledWith(
            1,
            10,
            expect.arrayContaining([7, 8, 9]),
            [7, 9]
         )
      );
   });

   it("quem saiu do critério fica à vista, com o motivo, e sai ao desmarcar", async () => {
      // A 7 está matriculada e não vem mais entre os ativos da função.
      api.getAllTrips.mockResolvedValue([
         { id: 8, trig: "T8", user: { p_g: "cb", nome_guerra: "bia" } },
      ]);
      abrirPagina();
      await screen.findByTitle("Desmatricular");
      await habilitados(true);
      fireEvent.click(matricular());
      await screen.findByText("Inativo, transferido ou de outra função");
      expect(marcado("ana")).toBe(true);
      fireEvent.click(screen.getByRole("checkbox", { name: /ana/ }));
      // Dois cliques no mesmo instante, antes de o botão desabilitar.
      const salvar = screen.getByRole("button", { name: "Salvar" });
      await act(async () => {
         salvar.click();
         salvar.click();
      });
      expect(api.setItemTripulantes.mock.calls).toEqual([[1, 10, [], [7]]]);
   });

   it("marcar ou reler não muda a pessoa de grupo", async () => {
      abrirPagina();
      await screen.findByTitle("Desmatricular");
      await habilitados(true);
      fireEvent.click(matricular());
      await screen.findByText("T8");
      const disponiveis = () =>
         within(
            screen.getByRole("region", { name: "Disponíveis" })
         ).getAllByRole("checkbox").length;
      expect(disponiveis()).toBe(2);
      fireEvent.click(screen.getByRole("checkbox", { name: /bia/ }));
      api.getPaop.mockResolvedValue(plano(7, 9));
      await act(() => client.refetchQueries());
      await waitFor(() => expect(marcado("caio")).toBe(true));
      expect(disponiveis()).toBe(2);
   });

   it("atualização que falha bloqueia até tentar novamente", async () => {
      abrirPagina();
      await screen.findByTitle("Desmatricular");
      await habilitados(true);

      api.getPaop.mockRejectedValue(new Error("fora"));
      await act(() => client.refetchQueries());
      await screen.findByText(/Não foi possível atualizar o plano/);
      await habilitados(false);

      api.getPaop.mockResolvedValue(plano(7));
      fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
      await habilitados(true);
   });

   it("com a conexão caída não desmatricula pelo plano do cache", async () => {
      abrirPagina();
      await screen.findByTitle("Desmatricular");
      await habilitados(true);
      act(() => onlineManager.setOnline(false));
      api.getPaop.mockRejectedValue(new TypeError("Failed to fetch"));
      act(() => {
         void client.invalidateQueries();
      });
      await habilitados(false);
   });

   it("desmatricular envia o conjunto lido; no 409 atualiza o plano", async () => {
      api.setItemTripulantes.mockResolvedValueOnce({
         ok: false,
         status: 409,
         message: "As matrículas mudaram",
      });
      abrirPagina();
      await screen.findByTitle("Desmatricular");
      await habilitados(true);
      fireEvent.click(desmatricular());
      api.getPaop.mockResolvedValue(plano(7, 9));
      const confirmar = () =>
         within(screen.getByRole("dialog")).getByRole("button", {
            name: "Desmatricular",
         });
      fireEvent.click(confirmar());

      await screen.findByText("caio", { selector: "span.capitalize" });
      expect(api.setItemTripulantes).toHaveBeenLastCalledWith(1, 10, [], [7]);
      expect(api.push).toHaveBeenCalledWith({
         type: "error",
         message: "As matrículas mudaram",
      });

      await waitFor(() =>
         expect(confirmar()).toHaveProperty("disabled", false)
      );
      fireEvent.click(confirmar());
      await waitFor(() =>
         expect(api.setItemTripulantes).toHaveBeenLastCalledWith(
            1,
            10,
            [9],
            [7, 9]
         )
      );
   });

   it("janela de matrícula: releitura falha trava o Salvar até tentar de novo", async () => {
      abrirPagina();
      await screen.findByTitle("Desmatricular");
      await habilitados(true);
      fireEvent.click(matricular());
      await screen.findByText("T8");
      // Sem mudança o Salvar fica travado por si: marca alguém para medir.
      fireEvent.click(screen.getByRole("checkbox", { name: /bia/ }));
      const salvar = () => screen.getByRole("button", { name: "Salvar" });

      api.getPaop.mockRejectedValue(new TypeError("Failed to fetch"));
      await act(() => client.refetchQueries());
      await screen.findByText("Plano desatualizado");
      expect(salvar()).toHaveProperty("disabled", true);
      expect(screen.getByRole("button", { name: "Cancelar" })).toHaveProperty(
         "disabled",
         false
      );

      api.getPaop.mockResolvedValue(plano(7));
      fireEvent.click(
         screen.getByRole("button", { name: /Plano desatualizado/ })
      );
      await waitFor(() => expect(salvar()).toHaveProperty("disabled", false));
   });

   it("sem conexão e sem cache mostra erro, não 'não encontrado'", async () => {
      act(() => onlineManager.setOnline(false));
      api.getPaop.mockRejectedValue(new TypeError("Failed to fetch"));
      abrirPagina();
      await screen.findByText("Não foi possível carregar o subprograma");
      expect(
         screen.queryByText("Subprograma não encontrado neste PAOP")
      ).toBeNull();
   });
});
