// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
   within,
} from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClientDoApp } from "../helpers/queryClientDoApp";

const api = vi.hoisted(() => ({
   desassociarEtapa: vi.fn(),
   getQuadById: vi.fn(),
   deleteQuad: vi.fn(),
   addQuad: vi.fn(),
   updateQuad: vi.fn(),
}));
vi.mock("services/routes/ops/operacoes", async (original) => ({
   ...(await original<object>()),
   desassociarEtapa: api.desassociarEtapa,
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

import { EtapasModal } from "@/app/(home)/ops/operacoes/components/EtapasModal";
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
const semX = () => expect(screen.queryByLabelText("Close")).toBeNull();

describe("lista não fecha com a remoção em andamento", () => {
   it("etapas da operação", async () => {
      let falhar!: (erro: Error) => void;
      api.desassociarEtapa.mockReturnValue(new Promise((_, r) => (falhar = r)));
      const onClose = vi.fn();
      montar(
         <EtapasModal
            show
            onClose={onClose}
            opId={1}
            opNome="Op"
            opInicio="2026-01-01"
            opFim="2026-01-31"
            etapas={[
               {
                  id: 5,
                  data: "2026-01-02",
                  origem: "SBGL",
                  destino: "SBBR",
                  dep: "10:00",
                  arr: "11:00",
                  tvoo: 60,
                  anv: "2850",
               } as never,
            ]}
            onAssociar={() => {}}
         />
      );
      fireEvent.click(
         screen.getAllByRole("button", { name: /desassociar/i })[0]
      );
      fireEvent.click(screen.getByRole("button", { name: "Sim, desassociar" }));
      await waitFor(() => expect(api.desassociarEtapa).toHaveBeenCalled());

      esc();
      expect(onClose).not.toHaveBeenCalled();
      semX();

      await act(async () => falhar(new Error("falhou")));
      await screen.findByLabelText("Close");
      esc();
      expect(onClose).toHaveBeenCalled();
   });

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
      fireEvent.click(screen.getByRole("button", { name: "Deletar (1)" }));
      fireEvent.click(screen.getByRole("button", { name: "Sim, deletar" }));
      await screen.findByText("Deletando…");

      esc();
      semX();
      within(screen.getByRole("dialog")).getByText("obs");

      await act(async () => falhar(new Error("falhou")));
      await screen.findByLabelText("Close");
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
      const formulario = () => screen.queryByText("Atualizar Quadrinho");
      fireEvent.click(screen.getByRole("button", { name: /ver lista/ }));
      await screen.findByText("obs");
      fireEvent.click(screen.getByRole("button", { name: /^Editar quadr/ }));
      await waitFor(() => expect(formulario()).not.toBeNull());
      fireEvent.change(screen.getByDisplayValue("obs"), {
         target: { value: "outra" },
      });
      fireEvent.click(screen.getByRole("button", { name: /^Atualizar$/ }));
      await waitFor(() => expect(api.updateQuad).toHaveBeenCalled());
      esc();
      expect(formulario()).not.toBeNull();
      expect(document.body.textContent).toContain("Observações");

      await act(async () => falhar(new Error("falhou")));
      await waitFor(() =>
         expect(screen.getByRole("button", { name: "Fechar" })).toHaveProperty(
            "disabled",
            false
         )
      );
      esc();
      await waitFor(() => expect(formulario()).toBeNull());
      await screen.findByText("obs");
      await screen.findByLabelText("Close");
   });
});

describe("formulário de quadrinho", () => {
   it("o X próprio trava no envio e volta depois da falha", async () => {
      let falhar!: (erro: Error) => void;
      api.addQuad.mockReturnValue(new Promise((_, r) => (falhar = r)));
      const setShow = vi.fn();
      montar(
         <QuadForm
            show
            setShow={setShow}
            trip={
               { id: 1, user: { p_g: "cb", nome_guerra: "fulano" } } as never
            }
         />
      );
      fireEvent.change(document.querySelector('input[type="date"]')!, {
         target: { value: "2026-01-02" },
      });
      fireEvent.click(screen.getByRole("button", { name: /Adicionar$/ }));
      const x = () => screen.getByRole("button", { name: "Fechar" });
      await waitFor(() => expect(x()).toHaveProperty("disabled", true));
      fireEvent.click(x());
      esc();
      expect(setShow).not.toHaveBeenCalled();

      await act(async () => falhar(new Error("falhou")));
      await waitFor(() => expect(x()).toHaveProperty("disabled", false));
      fireEvent.click(x());
      expect(setShow).toHaveBeenCalledWith(false);
   });
});
