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
vi.mock("services/routes/admin/soldos", async (original) => ({
   ...(await original<object>()),
   updateSoldo: api.gravar,
}));
vi.mock("services/routes/admin/diarias", async (original) => ({
   ...(await original<object>()),
   updateDiariaValor: api.gravar,
}));
vi.mock("services/routes/aeronaves", async (original) => ({
   ...(await original<object>()),
   createAeronave: api.gravar,
   updateAeronave: api.gravar,
}));
vi.mock("@/app/context/auth", () => ({ useAuth: () => ({ activeOrg: null }) }));

import {
   useCreateAeronave,
   useUpdateAeronave,
} from "@/hooks/queries/useAeronaves";
import { useUpdateDiariaValor } from "@/hooks/queries/useDiariaValores";
import { useUpdateSoldo } from "@/hooks/queries/useSoldos";
import { useSetFuncaoPosicoes } from "@/hooks/queries/useFuncoes";
import { useUpdateOrganizacao } from "@/hooks/queries/useOrganizacoes";
import { useUpdateTenant } from "@/hooks/queries/useTenants";

afterEach(cleanup);

const casos = [
   ["soldo", useUpdateSoldo, { id: 1, data: {} }],
   ["diária", useUpdateDiariaValor, { id: 1, data: {} }],
   ["posições", useSetFuncaoPosicoes, { cod: "mc", posicoes: [] }],
   ["organização", useUpdateOrganizacao, { sigla: "x", data: {} }],
   ["tenant", useUpdateTenant, { organizacaoId: "x", data: {} }],
   ["aeronave nova", useCreateAeronave, {}],
   ["aeronave", useUpdateAeronave, { matricula: "2857", data: {} }],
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

   // O serviço de soldo e o de diária já lançam a recusa.
   if (hook === useUpdateSoldo || hook === useUpdateDiariaValor) return;
   const errors = { "body.x": "ruim" };
   api.gravar.mockResolvedValueOnce({ ok: false, message: "não", errors });
   await act(async () => {
      await expect(result.current.mutateAsync(dados)).rejects.toMatchObject({
         message: "não",
         errors,
      });
   });
});
