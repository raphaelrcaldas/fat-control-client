// @vitest-environment jsdom

import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClientDoApp } from "../helpers/queryClientDoApp";

const api = vi.hoisted(() => ({ gravar: vi.fn() }));
vi.mock("services/routes/funcs", async (original) => ({
   ...(await original<object>()),
   setFuncaoPosicoes: api.gravar,
}));
vi.mock("services/routes/tenants", async (original) => ({
   ...(await original<object>()),
   updateTenant: api.gravar,
}));
vi.mock("services/routes/organizacoes", async (original) => ({
   ...(await original<object>()),
   updateOrganizacao: api.gravar,
}));
vi.mock("@/app/context/auth", () => ({ useAuth: () => ({ activeOrg: null }) }));

import { useSetFuncaoPosicoes } from "@/hooks/queries/useFuncoes";
import { useUpdateOrganizacao } from "@/hooks/queries/useOrganizacoes";
import { useUpdateTenant } from "@/hooks/queries/useTenants";

afterEach(cleanup);

const casos = [
   ["posições", useSetFuncaoPosicoes, { cod: "mc", posicoes: [] }],
   ["organização", useUpdateOrganizacao, { sigla: "x", data: {} }],
   ["tenant", useUpdateTenant, { organizacaoId: "x", data: {} }],
] as const;

it.each(casos)("%s: a gravação espera a releitura", async (_, hook, dados) => {
   const client = queryClientDoApp();
   let reler = () => {};
   vi.spyOn(client, "invalidateQueries").mockReturnValue(
      new Promise<void>((ok) => (reler = ok))
   );
   const usar = hook as () => { mutateAsync: (d: unknown) => Promise<unknown> };
   const { result } = renderHook(usar, {
      wrapper: (p) => (
         <QueryClientProvider client={client}>{p.children}</QueryClientProvider>
      ),
   });
   api.gravar.mockResolvedValueOnce({ ok: true });
   let terminou = false;
   await act(async () => {
      void result.current.mutateAsync(dados).then(() => (terminou = true));
      await new Promise((r) => setTimeout(r, 20));
   });
   expect(terminou).toBe(false);
   await act(async () => {
      reler();
      await new Promise((r) => setTimeout(r, 20));
   });
   expect(terminou).toBe(true);

   const errors = { "body.x": "ruim" };
   api.gravar.mockResolvedValueOnce({ ok: false, message: "não", errors });
   await act(async () => {
      await expect(result.current.mutateAsync(dados)).rejects.toMatchObject({
         message: "não",
         errors,
      });
   });
});
