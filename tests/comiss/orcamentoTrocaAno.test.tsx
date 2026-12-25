// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";

vi.mock("next/navigation", () => ({
   useRouter: () => ({ push: vi.fn() }),
   useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/hooks/useVoltar", () => ({
   useVoltar: () => ({ voltar: vi.fn() }),
}));
vi.mock("@/components/header/DetailHeader", () => ({
   DetailHeader: () => null,
}));
// Dois exercícios sem teto, ambos já em cache: trocar entre eles não muda
// `data` (null) nem `isPlaceholderData`.
vi.mock("@/hooks/queries/useOrcamento", () => ({
   useOrcamento: () => ({ data: null, isPlaceholderData: false }),
   useOrcamentoLogs: () => ({}),
   useCreateOrcamento: () => ({ mutateAsync: async () => ({}) }),
   useUpdateOrcamento: () => ({}),
}));

import Pagina from "@/app/(home)/cegep/comiss/orcamento/page";

afterEach(cleanup);

describe("teto orçamentário", () => {
   it("o salvo num exercício não preenche o outro", async () => {
      render(<Pagina />);
      const campo = (rotulo: RegExp) =>
         screen.getByLabelText<HTMLInputElement>(rotulo);
      fireEvent.change(campo(/Orçamento Total/), {
         target: { value: "100" },
      });
      fireEvent.change(campo(/Cota para Aberturas/), {
         target: { value: "100" },
      });
      await act(async () => {
         fireEvent.click(screen.getByRole("button", { name: /Salvar/ }));
      });
      const ano = campo(/Exercício Fiscal/);
      const outro = [...ano.querySelectorAll("option")].find(
         (o) => o.value !== ano.value
      )!.value;
      fireEvent.change(ano, { target: { value: outro } });
      expect(campo(/Orçamento Total/).value).toBe("0,00");
   });
});
