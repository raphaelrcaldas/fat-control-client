// @vitest-environment jsdom

// Totais da aba Pagamentos com `QueryClient` de verdade e a rota simulada.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   renderHook,
   screen,
   waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const rota = vi.hoisted(() => ({ lista: vi.fn(), totais: vi.fn() }));
vi.mock("services/routes/cegep/financeiro", () => ({
   getPgts: rota.lista,
   getPgtsTotais: rota.totais,
}));

import {
   pagamentoKeys,
   usePagamentos,
   usePagamentosTotais,
} from "@/hooks/queries/usePagamentos";
import { Indicadores } from "@/app/(home)/cegep/missoes/pagamentos/components/Indicadores";

const totais = (valor: number) => ({
   diarias: { quantidade: 1, valor, diarias: 1 },
   representacao: { quantidade: 0, valor: 0 },
   comissionados: { quantidade: 0 },
   custo: { invalidos: 0, desatualizados: 0 },
});

let cliente: QueryClient;
const Provedor = ({ children }: { children: React.ReactNode }) => (
   <QueryClientProvider client={cliente}>{children}</QueryClientProvider>
);
/** Promessa resolvida por quem testa. */
function adiada<T>() {
   let resolver!: (valor: T) => void;
   const promessa = new Promise<T>((ok) => (resolver = ok));
   return { promessa, resolver };
}

beforeEach(() => {
   cliente = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   });
   rota.lista.mockReset().mockResolvedValue({ items: [], total: 0 });
   rota.totais.mockReset().mockResolvedValue(totais(10));
});
afterEach(cleanup);

describe("usePagamentosTotais", () => {
   it("a chave não leva página e é invalidada junto com a lista", async () => {
      const filtros = { sit: ["d"] };
      const { result } = renderHook(
         () => ({
            lista: usePagamentos({ ...filtros, page: 2, limit: 50 }),
            totais: usePagamentosTotais(filtros),
         }),
         { wrapper: Provedor }
      );
      await waitFor(() => expect(result.current.totais.data).toBeTruthy());

      const chaves = cliente
         .getQueryCache()
         .getAll()
         .map((q) => q.queryKey);
      expect(chaves).toContainEqual(pagamentoKeys.totais(filtros));
      expect(JSON.stringify(pagamentoKeys.totais(filtros))).not.toMatch(
         /page|limit/
      );

      await act(() =>
         cliente.invalidateQueries({ queryKey: pagamentoKeys.all })
      );
      expect(rota.lista).toHaveBeenCalledTimes(2);
      expect(rota.totais).toHaveBeenCalledTimes(2);
   });

   it("filtro novo não mostra o valor do anterior", async () => {
      const { result, rerender } = renderHook(
         (sit: string) => usePagamentosTotais({ sit: [sit] }),
         { wrapper: Provedor, initialProps: "d" }
      );
      await waitFor(() => expect(result.current.data).toEqual(totais(10)));

      const novo = adiada<ReturnType<typeof totais>>();
      rota.totais.mockReturnValue(novo.promessa);
      rerender("g");
      expect(result.current.data).toBeUndefined();

      await act(async () => novo.resolver(totais(20)));
      await waitFor(() => expect(result.current.data).toEqual(totais(20)));
   });
});

function Bloco() {
   return <Indicadores consulta={usePagamentosTotais({})} />;
}

describe("Indicadores — tentar de novo", () => {
   it("mantém o foco no botão e, ao dar certo, no bloco", async () => {
      rota.totais.mockRejectedValue(new Error("falha"));
      render(<Bloco />, { wrapper: Provedor });
      const botao = await screen.findByRole("button", {
         name: "Tentar de novo",
      });

      const resposta = adiada<ReturnType<typeof totais>>();
      rota.totais.mockReturnValue(resposta.promessa);
      botao.focus();
      fireEvent.click(botao);
      await waitFor(() => expect(botao.getAttribute("aria-busy")).toBe("true"));
      expect(document.activeElement).toBe(botao);

      await act(async () => resposta.resolver(totais(10)));
      const bloco = screen.getByRole("region", { name: "Totais do filtro" });
      await waitFor(() => expect(document.activeElement).toBe(bloco));
      expect(screen.queryByRole("alert")).toBeNull();
   });
});
