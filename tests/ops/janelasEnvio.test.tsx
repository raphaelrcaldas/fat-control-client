// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClientDoApp } from "../helpers/queryClientDoApp";

const api = vi.hoisted(() => ({
   getQuadById: vi.fn(),
   deleteQuad: vi.fn(),
   addQuad: vi.fn(),
   updateQuad: vi.fn(),
}));
vi.mock("services/routes/quads", async (original) => ({
   ...(await original<object>()),
   getQuadById: api.getQuadById,
   deleteQuad: api.deleteQuad,
   addQuad: api.addQuad,
   updateQuad: api.updateQuad,
}));
vi.mock("@/app/context/auth", () => ({ useAuth: () => ({ activeOrg: "x" }) }));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: vi.fn() }) }));
vi.mock("@/app/(home)/context/quads", () => ({
   useQuadsContext: () => ({ quadType: 1 }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: (p: { children: React.ReactNode }) => p.children,
   usePermBased: () => ({ hasPerm: () => true }),
}));

import { QuadsTrip } from "@/app/(home)/ops/quads/components/QuadsTrip";
import { QuadForm } from "@/app/(home)/ops/quads/components/QuadForm";

afterEach(cleanup);

const montar = (janela: React.ReactNode) =>
   render(
      <QueryClientProvider client={queryClientDoApp()}>
         {janela}
      </QueryClientProvider>
   );
const esc = () => fireEvent.keyDown(document.body, { key: "Escape" });
const semX = () => expect(screen.queryByLabelText("Fechar")).toBeNull();

describe("lista não fecha com a remoção em andamento", () => {
   it("quadrinhos do tripulante", async () => {
      api.getQuadById.mockResolvedValue([
         { id: 3, value: "2026-01-02", description: "obs", type_id: 1 },
      ]);
      let falhar!: (erro: Error) => void;
      api.deleteQuad.mockReturnValue(new Promise((_, r) => (falhar = r)));
      montar(
         <QuadsTrip
            trip={
               {
                  id: 1,
                  trig: "abc",
                  user: { posto: { short: "cb" }, nome_guerra: "fulano" },
               } as never
            }
            totalQuads={1}
            groupName="Grupo"
            typeName="Tipo"
         />
      );
      fireEvent.click(screen.getByRole("button", { name: /ver lista/ }));
      await screen.findByText("obs");
      fireEvent.click(
         screen.getByRole("checkbox", { name: /Selecionar todos/ })
      );
      fireEvent.click(screen.getByRole("button", { name: "Excluir (1)" }));
      fireEvent.click(await screen.findByRole("button", { name: "Excluir" }), {
         detail: 0,
      });
      await screen.findByText("Processando…");

      esc();
      semX();
      screen.getByText("obs");

      await act(async () => falhar(new Error("falhou")));
      await screen.findAllByLabelText("Fechar");
      esc();
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
   });
});

describe("edição de quadrinho aberta sobre a lista", () => {
   it("Esc no envio não fecha nenhuma; sem envio, só a edição", async () => {
      api.getQuadById.mockResolvedValue([
         { id: 3, value: "2026-01-02", description: "obs", type_id: 1 },
      ]);
      let falhar!: (erro: Error) => void;
      api.updateQuad.mockReturnValue(new Promise((_, r) => (falhar = r)));
      montar(
         <QuadsTrip
            trip={
               {
                  id: 1,
                  trig: "abc",
                  user: { posto: { short: "cb" }, nome_guerra: "fulano" },
               } as never
            }
            totalQuads={1}
            groupName="Grupo"
            typeName="Tipo"
         />
      );
      const formulario = () => screen.queryByText("Editar quadrinho");
      fireEvent.click(screen.getByRole("button", { name: /ver lista/ }));
      await screen.findByText("obs");
      fireEvent.click(screen.getByRole("button", { name: /^Editar quadr/ }));
      await waitFor(() => expect(formulario()).not.toBeNull());
      fireEvent.change(screen.getByDisplayValue("obs"), {
         target: { value: "outra" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Salvar" }));
      await waitFor(() => expect(api.updateQuad).toHaveBeenCalled());
      esc();
      expect(formulario()).not.toBeNull();
      expect(document.body.textContent).toContain("Observações");

      await act(async () => falhar(new Error("falhou")));
      await screen.findByRole("button", { name: "Salvar" });
      esc();
      fireEvent.click(
         await screen.findByRole("button", { name: "Descartar" }),
         { detail: 0 }
      );
      await waitFor(() => expect(formulario()).toBeNull());
      await screen.findByText("obs");
      await screen.findAllByLabelText("Fechar");
   });
});

describe("formulário de quadrinho", () => {
   it("trava no envio e volta depois da falha", async () => {
      let falhar!: (erro: Error) => void;
      api.addQuad.mockReturnValue(new Promise((_, r) => (falhar = r)));
      const onClose = vi.fn();
      montar(
         <QuadForm tripId={1} tipoId={1} descricao="cb" onClose={onClose} />
      );
      fireEvent.change(screen.getByLabelText(/^Início/), {
         target: { value: "2026-01-02" },
      });
      fireEvent.click(screen.getByRole("button", { name: "Adicionar" }));
      await screen.findByText("Salvando…");
      semX();
      esc();
      expect(onClose).not.toHaveBeenCalled();

      await act(async () => falhar(new Error("falhou")));
      await screen.findByLabelText("Fechar");
      expect(onClose).not.toHaveBeenCalled();
   });
});
