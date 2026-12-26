// @vitest-environment jsdom

/** Edição do tripulante: só o que mudou vai no PATCH, num envio só. */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import type { TripDetail } from "services/routes/trips";

const { patch, push, estado } = vi.hoisted(() => ({
   patch: vi.fn(),
   push: vi.fn(),
   estado: { carregando: false },
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push }) }));
vi.mock("@/hooks/queries/useTrips", () => ({
   usePatchTrip: () => ({ mutateAsync: patch, isPending: false }),
}));
vi.mock("@/hooks/queries", () => ({
   useFuncoes: () => ({
      funcoes: estado.carregando ? [] : [{ cod: "oe", nome: "OE-3" }],
      isLoading: estado.carregando,
   }),
}));
vi.mock("@/hooks/queries/useAeronaves", () => ({
   useOrgProjetos: () => ({
      data: estado.carregando
         ? undefined
         : [{ id_projeto: "C8", modelo: "kc-390", is_sim: false }],
      isLoading: estado.carregando,
   }),
}));

import { TripEditModal } from "@/app/(home)/ops/trip/[id]/components/TripEditModal";

const ALUNO = {
   id: 1,
   trig: "abc",
   func: "oe",
   oper: "al",
   proj: "kc-390",
   data_op: null,
   active: true,
} as unknown as TripDetail;

const fechar = vi.fn();
const tela = () => (
   <TripEditModal show onClose={fechar} trip={ALUNO} tripId={1} />
);
const campo = (rotulo: RegExp) =>
   screen.getByLabelText<HTMLInputElement>(rotulo);
const digitar = (rotulo: RegExp, value: string) =>
   fireEvent.change(campo(rotulo), { target: { value } });
const salvar = () =>
   fireEvent.click(screen.getByRole("button", { name: "Salvar" }));

beforeEach(() => {
   estado.carregando = false;
   patch.mockReset().mockResolvedValue({});
   fechar.mockReset();
});
afterEach(cleanup);

describe("Editar tripulante", () => {
   it("promover aluno pede a data e envia os dois juntos", async () => {
      render(tela());
      digitar(/^Operacionalidade/, "in");
      salvar();
      await screen.findByText("Data operacional é obrigatória");
      expect(patch).not.toHaveBeenCalled();

      digitar(/^Data Operacional/, "2026-12-01");
      salvar();
      await waitFor(() => expect(fechar).toHaveBeenCalled());
      expect(patch.mock.calls).toEqual([
         [{ id: 1, data: { oper: "in", data_op: "2026-12-01" } }],
      ]);
   });

   it("voltar a aluno tira o erro da data, que deixa de ser obrigatória", async () => {
      render(tela());
      digitar(/^Operacionalidade/, "in");
      salvar();
      await screen.findByText("Data operacional é obrigatória");
      digitar(/^Operacionalidade/, "al");
      expect(await screen.findByText("Opcional para alunos")).toBeTruthy();
      expect(campo(/^Data Operacional/).getAttribute("aria-invalid")).not.toBe(
         "true"
      );
   });

   it("trigrama vai em maiúsculas; sem mudança fecha sem gravar", async () => {
      render(tela());
      digitar(/^Trigrama/, "ABC");
      salvar();
      await waitFor(() => expect(fechar).toHaveBeenCalledTimes(1));
      expect(patch).not.toHaveBeenCalled();

      digitar(/^Trigrama/, "xyz");
      salvar();
      await waitFor(() => expect(patch).toHaveBeenCalledTimes(1));
      expect(patch.mock.calls[0][0].data).toEqual({ trig: "XYZ" });
   });

   it("opções que chegam depois não apagam função nem projeto", async () => {
      estado.carregando = true;
      const { rerender } = render(tela());
      estado.carregando = false;
      rerender(tela());

      expect(campo(/^Função/).value).toBe("oe");
      expect(campo(/^Projeto/).value).toBe("kc-390");
      digitar(/^Trigrama/, "xyz");
      salvar();
      await waitFor(() => expect(patch).toHaveBeenCalled());
      expect(patch.mock.calls[0][0].data).toEqual({ trig: "XYZ" });
   });
});
