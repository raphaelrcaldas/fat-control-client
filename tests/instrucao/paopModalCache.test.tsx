// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const api = vi.hoisted(() => ({
   getSubprogramas: vi.fn(),
   getAllTrips: vi.fn(),
}));
vi.mock("services/routes/instrucao/subprogramas", async (original) => ({
   ...(await original<object>()),
   getSubprogramas: api.getSubprogramas,
}));
vi.mock("services/routes/trips", async (original) => ({
   ...(await original<object>()),
   getAllTrips: api.getAllTrips,
}));
vi.mock("@/app/context/auth", () => ({ useAuth: () => ({ activeOrg: "x" }) }));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: vi.fn() }) }));
vi.mock("@/hooks/queries/useFuncoes", () => ({
   useFuncoes: () => ({
      label: (f: string) => f,
      labelShort: (f: string) => f,
      colors: () => ({ badge: "" }),
   }),
}));

import { MatricularModal } from "@/app/(home)/instrucao/paop/components/MatricularModal";
import { MontarPlanoModal } from "@/app/(home)/instrucao/paop/components/MontarPlanoModal";

const planoAtual = {
   atualizado: true,
   falhou: false,
   buscando: false,
   tentar: () => {},
};

const paop = { id: 1, ano: 2026, subprogramas: [] } as never;
const cadastro = [
   {
      id: 1,
      codigo: "SP-1",
      descricao: "Voo local",
      tipo: "Formação",
      func: "pil",
   },
];

afterEach(() => {
   cleanup();
   vi.unstubAllGlobals();
});

function montar(janela: React.ReactNode) {
   const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   });
   render(<QueryClientProvider client={client}>{janela}</QueryClientProvider>);
   return client;
}

const salvar = () => screen.getByRole("button", { name: "Salvar" });

describe("janelas do PAOP: atualização que falha", () => {
   it("subprogramas continuam em tela, com aviso e Salvar ativo", async () => {
      api.getSubprogramas.mockResolvedValue(cadastro);
      const client = montar(
         <MontarPlanoModal paop={paop} plano={planoAtual} onClose={() => {}} />
      );
      await screen.findByText("SP-1");
      fireEvent.click(screen.getByRole("checkbox", { name: /SP-1/ }));

      api.getSubprogramas.mockRejectedValue(new Error("fora"));
      await client.refetchQueries();

      await screen.findByText("Lista desatualizada");
      screen.getByText("SP-1");
      expect(salvar()).toHaveProperty("disabled", false);
   });

   it("tripulantes continuam em tela, com aviso e Salvar ativo", async () => {
      api.getAllTrips.mockResolvedValue([
         {
            id: 7,
            trig: "ABC",
            user: { p_g: "cb", nome_guerra: "fulano" },
         },
      ]);
      const client = montar(
         <MatricularModal
            paopId={1}
            item={
               {
                  subprograma: { codigo: "SP-1", func: "pil" },
                  tripulantes: [],
               } as never
            }
            plano={planoAtual}
            onClose={() => {}}
         />
      );
      await screen.findByText("ABC");
      fireEvent.click(screen.getByRole("checkbox", { name: /ABC/ }));

      api.getAllTrips.mockRejectedValue(new Error("fora"));
      await client.refetchQueries();

      await screen.findByText("Lista desatualizada");
      screen.getByText("ABC");
      expect(salvar()).toHaveProperty("disabled", false);
   });
});

describe("fechar com marcação não salva", () => {
   it("Esc, X e Cancelar perguntam; sem alteração fecham direto", async () => {
      api.getSubprogramas.mockResolvedValue(cadastro);
      const onClose = vi.fn();
      montar(
         <MontarPlanoModal paop={paop} plano={planoAtual} onClose={onClose} />
      );
      await screen.findByText("SP-1");
      const esc = () => fireEvent.keyDown(document.body, { key: "Escape" });
      const x = () =>
         fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
      const cancelar = () =>
         fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
      const pergunta = () => screen.findByText("Descartar alterações?");
      const continuar = async () => {
         fireEvent.click(
            screen.getByRole("button", { name: "Continuar editando" })
         );
         await waitFor(() =>
            expect(screen.queryByText("Descartar alterações?")).toBeNull()
         );
      };

      esc();
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(screen.queryByText("Descartar alterações?")).toBeNull();

      fireEvent.click(screen.getByRole("checkbox", { name: /SP-1/ }));
      for (const sair of [esc, x, cancelar]) {
         sair();
         await pergunta();
         await continuar();
      }
      expect(onClose).toHaveBeenCalledTimes(1);

      x();
      await pergunta();
      fireEvent.click(screen.getByRole("button", { name: "Descartar" }));
      expect(onClose).toHaveBeenCalledTimes(2);
   });
});
