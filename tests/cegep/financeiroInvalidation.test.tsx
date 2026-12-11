// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
   missaoKeys,
   useCreateUpdateMissao,
   useDeleteMissao,
} from "@/hooks/queries/useMissoes";
import {
   comissKeys,
   useDeleteComiss,
   useCreateComiss,
   useUpdateComiss,
   useComissDetail,
} from "@/hooks/queries/useComiss";
import {
   diariaValorKeys,
   useCreateDiariaValor,
   useUpdateDiariaValor,
   useDeleteDiariaValor,
} from "@/hooks/queries/useDiariaValores";
import {
   soldoKeys,
   useCreateSoldo,
   useUpdateSoldo,
   useDeleteSoldo,
} from "@/hooks/queries/useSoldos";
import { pagamentoKeys } from "@/hooks/queries/usePagamentos";
import type { Missao } from "services/routes/cegep/missoes";

const missao: Missao = {
   id: 101,
   tipo_doc: "FRAG",
   n_doc: "1",
   desc: "Missão",
   afast: "2026-01-01",
   regres: "2026-01-02",
   indenizavel: true,
   acrec_desloc: false,
   internacional: false,
   obs: "",
   tipo: "FRAG",
};
const commission = {
   id: 201,
   user_id: 1,
   status: "aberto",
   dep: false,
   data_ab: "2026-01-01",
   qtd_aj_ab: 1,
   valor_aj_ab: 850,
   data_fc: "2026-01-02",
   qtd_aj_fc: 0,
   valor_aj_fc: 0,
   dias_cumprir: 2,
   doc_prop: "",
   doc_aut: "",
   doc_enc: null,
};
const diaria = {
   grupo_pg: 1,
   grupo_cid: 1,
   valor: 850,
   data_inicio: "2026-01-01",
};
const soldo = { pg: "CP", valor: 850, data_inicio: "2026-01-01" };
const financialKeys = [
   missaoKeys.list(),
   missaoKeys.list({ page: 2 }),
   missaoKeys.detail(101),
   missaoKeys.detail(102),
   comissKeys.list(),
   [...comissKeys.lists(), "records", { status: "fechado" }],
   comissKeys.detail(201),
   comissKeys.detail(202),
   [...comissKeys.all, "summary", 2026],
   pagamentoKeys.list(),
   pagamentoKeys.list({}),
];
const catalogKeys = [
   diariaValorKeys.list(),
   diariaValorKeys.detail(301),
   soldoKeys.list(),
   soldoKeys.detail(401),
   soldoKeys.stats(),
];
const oldData = { valor_total: 850 };
const clients: QueryClient[] = [];

beforeEach(() => {
   vi.stubGlobal(
      "fetch",
      vi.fn(async () => Response.json({ data: null }))
   );
});
afterEach(() => {
   cleanup();
   clients.forEach((client) => client.clear());
   clients.length = 0;
   vi.unstubAllGlobals();
});

function context() {
   const client = new QueryClient({
      defaultOptions: {
         queries: { staleTime: Infinity, retry: false },
         mutations: { retry: false },
      },
   });
   clients.push(client);
   const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
   );
   for (const key of [...financialKeys, ...catalogKeys])
      client.setQueryData(key, oldData);
   client.setQueryData(["unrelated"], oldData);
   return { client, wrapper };
}

const cases: {
   name: string;
   useMutation: () => { isPending: boolean; execute: () => Promise<unknown> };
   catalogs: readonly (readonly unknown[])[];
   /** Chaves que a mutation não deve invalidar (ex.: detalhe da missão excluída). */
   fresh?: readonly (readonly unknown[])[];
}[] = [
   {
      name: "salvar missão",
      useMutation: () => {
         const mutation = useCreateUpdateMissao();
         return {
            isPending: mutation.isPending,
            execute: () => mutation.mutateAsync(missao),
         };
      },
      catalogs: [],
   },
   {
      name: "excluir missão",
      useMutation: () => {
         const mutation = useDeleteMissao();
         return {
            isPending: mutation.isPending,
            execute: () => mutation.mutateAsync(101),
         };
      },
      catalogs: [],
      fresh: [missaoKeys.detail(101), missaoKeys.detail(102)],
   },
   {
      name: "criar comissionamento",
      useMutation: () => {
         const mutation = useCreateComiss();
         return {
            isPending: mutation.isPending,
            execute: () => mutation.mutateAsync(commission),
         };
      },
      catalogs: [],
   },
   {
      name: "atualizar comissionamento (fechar/reabrir)",
      useMutation: () => {
         const mutation = useUpdateComiss();
         return {
            isPending: mutation.isPending,
            execute: () => mutation.mutateAsync(commission),
         };
      },
      catalogs: [],
   },
   {
      name: "excluir comissionamento confirmado",
      useMutation: () => {
         const mutation = useDeleteComiss();
         return {
            isPending: mutation.isPending,
            execute: () => mutation.mutateAsync({ id: 201, confirm: true }),
         };
      },
      catalogs: [],
   },
   {
      name: "excluir comissionamento sem preview",
      useMutation: () => {
         const mutation = useDeleteComiss();
         return {
            isPending: mutation.isPending,
            execute: () => mutation.mutateAsync({ id: 201 }),
         };
      },
      catalogs: [],
   },
   {
      name: "criar diária",
      useMutation: () => {
         const mutation = useCreateDiariaValor();
         return {
            isPending: mutation.isPending,
            execute: () => mutation.mutateAsync(diaria),
         };
      },
      catalogs: catalogKeys.slice(0, 2),
   },
   {
      name: "atualizar diária",
      useMutation: () => {
         const mutation = useUpdateDiariaValor();
         return {
            isPending: mutation.isPending,
            execute: () =>
               mutation.mutateAsync({ id: 301, data: { valor: 900 } }),
         };
      },
      catalogs: catalogKeys.slice(0, 2),
   },
   {
      name: "excluir diária",
      useMutation: () => {
         const mutation = useDeleteDiariaValor();
         return {
            isPending: mutation.isPending,
            execute: () => mutation.mutateAsync(301),
         };
      },
      catalogs: catalogKeys.slice(0, 2),
   },
   {
      name: "criar soldo",
      useMutation: () => {
         const mutation = useCreateSoldo();
         return {
            isPending: mutation.isPending,
            execute: () => mutation.mutateAsync(soldo),
         };
      },
      catalogs: catalogKeys.slice(2),
   },
   {
      name: "atualizar soldo",
      useMutation: () => {
         const mutation = useUpdateSoldo();
         return {
            isPending: mutation.isPending,
            execute: () =>
               mutation.mutateAsync({ id: 401, data: { valor: 900 } }),
         };
      },
      catalogs: catalogKeys.slice(2),
   },
   {
      name: "excluir soldo",
      useMutation: () => {
         const mutation = useDeleteSoldo();
         return {
            isPending: mutation.isPending,
            execute: () => mutation.mutateAsync(401),
         };
      },
      catalogs: catalogKeys.slice(2),
   },
];

it.each(cases)(
   "$name invalida consumidores financeiros inativos e preserva dados",
   async ({ useMutation, catalogs, fresh = [] }) => {
      const { client, wrapper } = context();
      const { result } = renderHook(useMutation, { wrapper });
      await act(async () => {
         await result.current.execute();
      });
      const isFresh = (key: readonly unknown[]) =>
         fresh.some((f) => JSON.stringify(f) === JSON.stringify(key));
      for (const key of [...financialKeys, ...catalogs]) {
         expect(
            client.getQueryState(key)?.isInvalidated,
            JSON.stringify(key)
         ).toBe(!isFresh(key));
         expect(client.getQueryData(key)).toEqual(oldData);
      }
      expect(client.getQueryState(["unrelated"])?.isInvalidated).toBe(false);
   }
);

it("preview de exclusão mantém todos os caches frescos sem remover dados", async () => {
   vi.mocked(fetch).mockResolvedValue(
      Response.json({ data: { missoes_count: 1, missoes: [{ id: 101 }] } })
   );
   const { client, wrapper } = context();
   const { result } = renderHook(useDeleteComiss, { wrapper });
   await act(async () => {
      await result.current.mutateAsync({ id: 201 });
   });
   for (const key of [...financialKeys, ...catalogKeys]) {
      expect(client.getQueryState(key)?.isInvalidated).toBe(false);
      expect(client.getQueryData(key)).toEqual(oldData);
   }
});

it("excluir missão não refaz o detalhe da missão excluída", async () => {
   const { client, wrapper } = context();
   const { result } = renderHook(useDeleteMissao, { wrapper });
   await act(async () => {
      await result.current.mutateAsync(101);
   });
   expect(client.getQueryState(missaoKeys.detail(101))?.isInvalidated).toBe(
      false
   );
   expect(client.getQueryState(missaoKeys.list())?.isInvalidated).toBe(true);
});

it("não bloqueia a mutation aguardando o refetch das queries ativas", async () => {
   const { wrapper } = context();
   const gate = Promise.withResolvers<Response>();
   vi.mocked(fetch).mockImplementation(async (_url, init) =>
      init?.method === "GET" ? gate.promise : Response.json({ data: null })
   );
   renderHook(() => useComissDetail(201), { wrapper });
   const { result } = renderHook(useUpdateComiss, { wrapper });
   await act(async () => {
      await result.current.mutateAsync(commission);
   });
   expect(result.current.isSuccess).toBe(true);
   gate.resolve(Response.json({ data: null }));
});
