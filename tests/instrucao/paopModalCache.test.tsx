// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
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
vi.mock("@/hooks/queries/useFuncoes", () => ({
   useFuncoes: () => ({
      label: (f: string) => f,
      colors: () => ({ badge: "" }),
   }),
}));

import { MatriculaModal } from "@/app/(home)/instrucao/paop/components/MatriculaModal";
import { PaopSubprogramasModal } from "@/app/(home)/instrucao/paop/components/PaopSubprogramasModal";

const planoAtual = {
   atualizado: true,
   falhou: false,
   buscando: false,
   tentar: () => {},
};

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
      api.getSubprogramas.mockResolvedValue([
         {
            id: 1,
            codigo: "SP-1",
            descricao: "Voo local",
            tipo: "voo",
            func: "pil",
         },
      ]);
      const client = montar(
         <PaopSubprogramasModal
            show
            ano={2026}
            selecionadosIniciais={[]}
            bloqueados={[]}
            isSaving={false}
            plano={planoAtual}
            onClose={() => {}}
            onSubmit={() => {}}
         />
      );
      await screen.findByText("SP-1");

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
         <MatriculaModal
            show
            item={
               {
                  subprograma: { codigo: "SP-1", func: "pil" },
                  tripulantes: [],
               } as never
            }
            isSaving={false}
            plano={planoAtual}
            onClose={() => {}}
            onSubmit={() => {}}
         />
      );
      await screen.findByText("ABC");

      api.getAllTrips.mockRejectedValue(new Error("fora"));
      await client.refetchQueries();

      await screen.findByText("Lista desatualizada");
      screen.getByText("ABC");
      expect(salvar()).toHaveProperty("disabled", false);
   });
});

describe("fechar com marcação não salva", () => {
   it("Esc e X perguntam; sem alteração fecham direto; Cancelar não pergunta", async () => {
      api.getSubprogramas.mockResolvedValue([
         {
            id: 1,
            codigo: "SP-1",
            descricao: "Voo local",
            tipo: "voo",
            func: "pil",
         },
      ]);
      const confirmar = vi.fn().mockReturnValue(false);
      vi.stubGlobal("confirm", confirmar);
      const onClose = vi.fn();
      montar(
         <PaopSubprogramasModal
            show
            ano={2026}
            selecionadosIniciais={[]}
            bloqueados={[]}
            isSaving={false}
            plano={planoAtual}
            onClose={onClose}
            onSubmit={() => {}}
         />
      );
      await screen.findByText("SP-1");
      const esc = () => fireEvent.keyDown(document.body, { key: "Escape" });
      const x = () => fireEvent.click(screen.getByLabelText("Close"));

      esc();
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(confirmar).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole("checkbox"));
      esc();
      x();
      expect(confirmar).toHaveBeenCalledTimes(2);
      expect(onClose).toHaveBeenCalledTimes(1);

      confirmar.mockReturnValue(true);
      x();
      expect(onClose).toHaveBeenCalledTimes(2);

      confirmar.mockClear();
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(confirmar).not.toHaveBeenCalled();
      expect(onClose).toHaveBeenCalledTimes(3);
   });
});
