// @vitest-environment jsdom

import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { getQueryClient } from "@/lib/queryClient";
import {
   useSimulacao,
   type PernoiteRow,
} from "@/app/(home)/cegep/missoes/calculadora/hooks/useSimulacao";
import { useImpactoComissoes } from "@/app/(home)/cegep/missoes/calculadora/hooks/useImpactoComissoes";
import type { ComissList } from "services/routes/cegep/comiss";

/**
 * Regressão do TI-12: a calculadora não guarda resultado entre montagens.
 * O cálculo depende das tabelas de diária e soldo, que podem mudar a qualquer
 * momento, então o mesmo payload refeito depois de sair e voltar à aba tem de
 * ir de novo à API, e não pode vir do cache do QueryClient.
 */

const mocks = vi.hoisted(() => ({ simularMissao: vi.fn() }));
vi.mock("services/routes/cegep/missoes", async (importOriginal) => ({
   ...(await importOriginal<typeof import("services/routes/cegep/missoes")>()),
   simularMissao: mocks.simularMissao,
}));
// A lista de comissionamentos abertos não importa aqui: o teste acopla direto.
vi.mock("@/hooks/queries/useComiss", async (importOriginal) => ({
   ...(await importOriginal<typeof import("@/hooks/queries/useComiss")>()),
   useComissList: () => ({ data: [], isLoading: false, isError: false }),
}));

// O QueryClient real do app: os defaults globais (staleTime de 60 s) são
// justamente o que a calculadora precisa sobrescrever.
const queryClient = getQueryClient();
const wrapper = ({ children }: { children: ReactNode }) => (
   <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
);

const PERNOITE: PernoiteRow = {
   _key: "p1",
   data_ini: "2026-11-10",
   data_fim: "2026-11-12",
   cidade_id: 42,
   cidade: undefined,
   meia_diaria: false,
   acrec_desloc: false,
   obs: "",
};

/** Comissionamento comparativo: o delta é o `valor_unitario` da simulação. */
const COMISS = {
   id: 7,
   user: { p_g: "1s" },
   dias_cumprir: null,
   dias_comp: 0,
   vals_comp: 0,
   valor_aj_ab: 1000,
   valor_aj_fc: 0,
   completude: 0,
   modulo: false,
} as unknown as ComissList;

function tarifa(valor: number) {
   return {
      ok: true,
      data: {
         total_dias: 3,
         combinacoes: [{ p_g: "1s", sit: "c", valor_unitario: valor }],
         valor: valor,
      },
   };
}

/** Só as chamadas com o pernoite completo. */
const chamadasCompletas = () =>
   mocks.simularMissao.mock.calls.filter((c) => c[0].pernoites.length === 1)
      .length;

afterEach(() => {
   cleanup();
   queryClient.clear();
   vi.clearAllMocks();
});

describe("calculadora sem cache entre montagens", () => {
   async function montarSimulacao() {
      const hook = renderHook(() => useSimulacao(), { wrapper });
      act(() => hook.result.current.setPnts([PERNOITE]));
      await waitFor(() => {
         expect(hook.result.current.resultado).not.toBeNull();
         expect(hook.result.current.atualizando).toBe(false);
      });
      return hook;
   }

   it("useSimulacao refaz o mesmo payload na API ao remontar", async () => {
      mocks.simularMissao.mockResolvedValue(tarifa(100));
      const antes = await montarSimulacao();
      expect(antes.result.current.resultado).toMatchObject({ valor: 100 });
      expect(chamadasCompletas()).toBe(1);
      antes.unmount();

      mocks.simularMissao.mockResolvedValue(tarifa(999));
      const depois = await montarSimulacao();
      expect(depois.result.current.resultado).toMatchObject({ valor: 999 });
      expect(chamadasCompletas()).toBe(2);
   });

   it("useSimulacao só consulta a API com o formulário já completo", async () => {
      mocks.simularMissao.mockResolvedValue(tarifa(100));
      await montarSimulacao();

      // Nenhuma chamada com o payload de antes do último ajuste (sem pernoite).
      const pernoitesEnviados = mocks.simularMissao.mock.calls.map(
         (c) => c[0].pernoites.length
      );
      expect(pernoitesEnviados).toEqual([1]);
   });

   async function montarImpacto() {
      const hook = renderHook(
         () => useImpactoComissoes({ pnts: [PERNOITE], acrecDesloc: false }),
         { wrapper }
      );
      act(() => hook.result.current.acoplar(COMISS));
      await waitFor(() => {
         expect(hook.result.current.impactos).toHaveLength(1);
         expect(hook.result.current.projetando).toBe(false);
      });
      return hook;
   }

   it("useImpactoComissoes refaz o mesmo payload na API ao remontar", async () => {
      mocks.simularMissao.mockResolvedValue(tarifa(100));
      const antes = await montarImpacto();
      expect(antes.result.current.impactos[0].deltaValor).toBe(100);
      expect(chamadasCompletas()).toBe(1);
      antes.unmount();

      mocks.simularMissao.mockResolvedValue(tarifa(999));
      const depois = await montarImpacto();
      expect(depois.result.current.impactos[0].deltaValor).toBe(999);
      expect(chamadasCompletas()).toBe(2);
   });
});
