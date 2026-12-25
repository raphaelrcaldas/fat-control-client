// @vitest-environment jsdom

import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClientDoApp } from "../helpers/queryClientDoApp";

const ler = vi.hoisted(() => vi.fn());
vi.mock("services/routes/funcs", async (original) => ({
   ...(await original<object>()),
   getFuncoesOrg: ler,
}));
vi.mock("@/app/context/auth", () => ({ useAuth: () => ({ activeOrg: "x" }) }));

import { useFuncoes } from "@/hooks/queries/useFuncoes";

afterEach(cleanup);

it("releitura que falha mantém o catálogo; sem catálogo, é erro", async () => {
   const montar = () => {
      const client = queryClientDoApp();
      return renderHook(() => useFuncoes(), {
         wrapper: (p) => (
            <QueryClientProvider client={client}>
               {p.children}
            </QueryClientProvider>
         ),
      }).result;
   };

   ler.mockResolvedValueOnce([{ cod: "mc", posicoes: [] }]);
   const comDado = montar();
   await waitFor(() => expect(comDado.current.funcoes).toHaveLength(1));
   ler.mockRejectedValue(new TypeError("rede"));
   await act(async () => {
      await comDado.current.refetch();
      // O TanStack avisa a tela num temporizador, depois do `refetch`.
      await new Promise((r) => setTimeout(r, 20));
   });
   expect(ler.mock.calls.length).toBeGreaterThan(1);
   expect(comDado.current.funcoes).toHaveLength(1);
   expect(comDado.current.isError).toBe(false);

   const semDado = montar();
   await waitFor(() => expect(semDado.current.isError).toBe(true));
});
