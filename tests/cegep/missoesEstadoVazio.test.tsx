// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import { comitarEAguardar, reiniciar } from "../helpers/navegacaoPendente";

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/cegep/missoes"
   )
);

const consultas = vi.hoisted(() => ({
   missoes: vi.fn(),
   pagamentos: vi.fn(),
}));
vi.mock("@/hooks/queries/useMissoes", () => ({
   useMissoes: consultas.missoes,
}));
vi.mock("@/hooks/queries/usePagamentos", () => ({
   usePagamentos: consultas.pagamentos,
}));
vi.mock("@/hooks/queries/useEtiquetasMissoes", () => {
   const resultado = {
      data: [],
      isError: false,
      isFetching: false,
      refetch: () => {},
   };
   return { useEtiquetasMissoes: () => resultado };
});
vi.mock(
   "@/app/(home)/cegep/missoes/registros/components/RegistrosSkeleton",
   () => ({ RegistrosSkeleton: () => <p>Carregando missões…</p> })
);
vi.mock(
   "@/app/(home)/cegep/missoes/pagamentos/components/PagamentosSkeleton",
   () => ({ PagamentosSkeleton: () => <p>Carregando pagamentos…</p> })
);
vi.mock("@/app/(home)/cegep/missoes/registros/components/cardMission", () => ({
   CardMission: () => null,
}));
vi.mock("@/app/(home)/cegep/missoes/registros/components/tableMission", () => ({
   TableMission: () => null,
}));
vi.mock("@/app/(home)/cegep/missoes/pagamentos/components/userRow", () => ({
   UserRow: () => null,
   UserCard: () => null,
}));
vi.mock("@/app/(home)/cegep/components/UserMissionDetailModal", () => ({
   UserMissionDetailModal: () => null,
}));

import { RegisPage } from "@/app/(home)/cegep/missoes/registros/register";
import { FilterPage } from "@/app/(home)/cegep/missoes/pagamentos/filterPage";

// Lista vazia; `isPlaceholderData` é o que o TanStack Query devolve enquanto a
// consulta nova (chave nova) não respondeu e a tela segue com a anterior.
const vazio = (extra: Record<string, unknown> = {}) => ({
   isLoading: false,
   isFetching: false,
   isPlaceholderData: false,
   isError: false,
   error: null,
   refetch: () => {},
   ...extra,
});
const resultadoMissoes = (extra = {}) =>
   vazio({ data: { items: [], pages: 1, total: 0 }, ...extra });
const resultadoPagamentos = (extra = {}) =>
   vazio({ data: { items: [], total: 0, total_pages: 1 }, ...extra });

beforeEach(() => {
   reiniciar();
   window.localStorage.clear();
});

afterEach(() => {
   cleanup();
   vi.clearAllMocks();
});

const limpar = () =>
   act(async () => {
      fireEvent.click(
         screen.getAllByRole("button", { name: "Limpar todos" })[0]
      );
   });

describe("cegep/missoes registros — estado vazio depois do commit do 'Limpar'", () => {
   it("lista filtrada vazia, Limpar e commit: até a resposta nova chegar é skeleton, não 'Nenhuma missão encontrada'", async () => {
      consultas.missoes.mockReturnValue(resultadoMissoes());
      reiniciar("n_doc=999999");
      const { rerender } = render(<RegisPage />);
      expect(screen.getByText("Nenhuma missão encontrada")).toBeTruthy();

      await limpar();
      // A consulta nova ainda não respondeu: o dado em tela é o do filtro antigo.
      consultas.missoes.mockReturnValue(
         resultadoMissoes({ isFetching: true, isPlaceholderData: true })
      );
      await comitarEAguardar();

      expect(screen.queryByText("Nenhuma missão encontrada")).toBeNull();
      expect(screen.getByText("Carregando missões…")).toBeTruthy();

      // A resposta chegou, vazia de verdade.
      consultas.missoes.mockReturnValue(resultadoMissoes());
      rerender(<RegisPage />);
      expect(screen.getByText("Nenhuma missão encontrada")).toBeTruthy();
   });
});

describe("cegep/missoes pagamentos — estado vazio depois do commit do 'Limpar'", () => {
   it("lista filtrada vazia, Limpar e commit: até a resposta nova chegar é skeleton, não 'Nenhum registro encontrado'", async () => {
      consultas.pagamentos.mockReturnValue(resultadoPagamentos());
      reiniciar("n_doc=999999");
      const { rerender } = render(<FilterPage active />);
      expect(screen.getByText("Nenhum registro encontrado")).toBeTruthy();

      await limpar();
      consultas.pagamentos.mockReturnValue(
         resultadoPagamentos({ isFetching: true, isPlaceholderData: true })
      );
      await comitarEAguardar();

      expect(screen.queryByText("Nenhum registro encontrado")).toBeNull();
      expect(screen.getByText("Carregando pagamentos…")).toBeTruthy();

      consultas.pagamentos.mockReturnValue(resultadoPagamentos());
      rerender(<FilterPage active />);
      expect(screen.getByText("Nenhum registro encontrado")).toBeTruthy();
   });
});
