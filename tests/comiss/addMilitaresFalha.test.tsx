// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";

const m = vi.hoisted(() => ({
   data: undefined as unknown,
   refetch: vi.fn(),
}));
vi.mock("@/hooks/queries", () => ({
   useUserSearch: () => ({
      data: m.data,
      isFetching: false,
      isError: true,
      refetch: m.refetch,
   }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
}));

import { AddMilitaresModal } from "@/app/(home)/cegep/comiss/propostas/[id]/components/AddMilitaresModal";

afterEach(() => {
   cleanup();
   vi.useRealTimers();
});

function buscar() {
   vi.useFakeTimers();
   render(
      <AddMilitaresModal
         show
         onClose={() => {}}
         selecionadosIds={new Set()}
         onToggle={() => {}}
         buscandoRemunIds={new Set()}
         conflitosIds={new Set()}
         cenarioNome="A"
      />
   );
   fireEvent.change(screen.getByPlaceholderText(/nome do militar/), {
      target: { value: "ana" },
   });
   act(() => vi.advanceTimersByTime(400));
}

describe("busca de militar na proposta que falha", () => {
   it("com resultado em mãos, mantém a lista e avisa", () => {
      m.data = { items: [{ id: 1, p_g: "cb", nome_guerra: "ana" }] };
      buscar();
      expect(screen.getByRole("button", { name: /ana/ })).toBeTruthy();
      screen.getByText(/Não foi possível atualizar a busca/);
      fireEvent.click(screen.getByRole("button", { name: /Tentar/ }));
      expect(m.refetch).toHaveBeenCalled();
   });

   it("sem resultado, mostra o erro", () => {
      m.data = undefined;
      buscar();
      screen.getByText("Erro ao buscar militares. Tente novamente.");
      expect(screen.queryByText(/atualizar a busca/)).toBeNull();
   });
});
