// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   within,
} from "@testing-library/react";

import { NovaMissaoSimulador } from "@/app/(home)/instrucao/simulador/missao/components/NovaMissaoSimulador";
import {
   ComQuery,
   campoPiloto,
   digitarPiloto,
   janelaLarga,
} from "../helpers/simulador";

const mocks = vi.hoisted(() => ({
   createMissaoWithEtapas: vi.fn(),
   replace: vi.fn(),
   push: vi.fn(),
   toast: vi.fn(),
}));

vi.mock("next/navigation", () => ({
   useRouter: () => ({ replace: mocks.replace, push: mocks.push }),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: mocks.toast }),
}));
vi.mock("@/hooks/queries/useEsfAer", () => ({
   useEsfAerList: () => ({
      data: [{ id: 1, descricao: "SML" }],
      isLoading: false,
   }),
}));
vi.mock("@/hooks/queries/useTiposMissao", () => ({
   useTiposMissao: () => ({
      data: [{ id: 2, cod: "SIM", desc: "Simulador" }],
      isLoading: false,
   }),
}));
vi.mock("@/hooks/queries/useEtapas", () => ({
   useCreateMissaoWithEtapas: () => ({
      mutateAsync: mocks.createMissaoWithEtapas,
      isPending: false,
   }),
}));
vi.mock("@/hooks/queries/useTrips", () => ({
   tripListOptions: (params: object) => ({
      queryKey: ["trips", params],
      queryFn: async () => ({
         items: [
            {
               id: 7,
               trig: "SIL",
               user: { nome_guerra: "Silva", p_g: "CAP" },
            },
         ],
      }),
   }),
}));

beforeEach(() => {
   vi.clearAllMocks();
   HTMLElement.prototype.scrollTo = vi.fn();
   HTMLElement.prototype.scrollIntoView = vi.fn();
   janelaLarga();
});
afterEach(() => {
   cleanup();
   vi.unstubAllGlobals();
});

const abrir = () =>
   render(<NovaMissaoSimulador anoRef={2026} />, { wrapper: ComQuery });
const criar = () =>
   act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Criar dupla" }));
   });
const invalido = (rotulo: string) =>
   screen.getByLabelText(rotulo).getAttribute("aria-invalid") === "true";

describe("criação de dupla no celular", () => {
   it("edita a observação no conteúdo móvel e a envia ao criar a dupla", async () => {
      mocks.createMissaoWithEtapas.mockResolvedValue({
         ok: true,
         data: { id: 12 },
      });
      abrir();

      const obs = within(
         screen.getByRole("region", { name: "Observações da missão" })
      ).getByRole<HTMLTextAreaElement>("textbox", {
         name: "Observações da missão",
      });
      fireEvent.change(obs, { target: { value: "Treino noturno" } });
      expect(obs.value).toBe("Treino noturno");

      digitarPiloto("si");
      fireEvent.click(
         await screen.findByRole("option", { name: /CAP.*Silva/ })
      );
      expect(campoPiloto()).toBeNull();
      expect(screen.getByText("1P")).not.toBeNull();

      for (const [label, value] of [
         ["Data", "2026-09-20"],
         ["Origem", "SBGL"],
         ["Destino", "SBBR"],
         ["Decolagem", "10:00"],
         ["Pouso", "11:00"],
      ]) {
         fireEvent.change(screen.getByLabelText(label), { target: { value } });
      }
      await criar();

      expect(mocks.createMissaoWithEtapas).toHaveBeenCalledOnce();
      expect(mocks.createMissaoWithEtapas.mock.calls[0][0]).toMatchObject({
         obs: "Treino noturno",
         etapas: [
            expect.objectContaining({
               tripulantes: [expect.objectContaining({ trip_id: 7 })],
            }),
         ],
      });
      expect(mocks.replace).toHaveBeenCalledWith(
         "/instrucao/simulador/missao/12"
      );
   });

   it("com campo faltando não cria, avisa e marca os campos", async () => {
      abrir();
      // sem nada preenchido nunca aparece "Salvo"
      expect(screen.queryByText("Salvo")).toBeNull();
      expect(invalido("Data")).toBe(false);

      await criar();

      expect(mocks.createMissaoWithEtapas).not.toHaveBeenCalled();
      expect(mocks.toast).toHaveBeenCalledWith({
         type: "warning",
         title: "Atenção",
         message: "Sessão 1 incompleta: data",
      });
      for (const rotulo of ["Data", "Origem", "Destino", "Decolagem", "Pouso"])
         expect(invalido(rotulo)).toBe(true);
      expect(campoPiloto()!.getAttribute("aria-invalid")).toBe("true");
   });
});
