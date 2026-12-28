// @vitest-environment jsdom

import type { ReactNode } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useMissaoActions } from "@/app/(home)/estatistica/etapas/missao/hooks/useMissaoActions";
import { useSaveMissaoDraft } from "@/app/(home)/estatistica/etapas/missao/hooks/useSaveMissaoDraft";
import { useUpdateMissaoDraft } from "@/app/(home)/estatistica/etapas/missao/hooks/useUpdateMissaoDraft";
import {
   useBulkUpdateEtapas,
   useCreateMissaoWithEtapas,
   useDeleteEtapa,
   useDeleteMissaoComEtapas,
   useUpdateMissaoWithEtapas,
} from "@/hooks/queries/useEtapas";

const ok = vi.hoisted(() => async () => ({ ok: true, data: { id: 1 } }));
vi.mock("services/routes/estatistica/etapas", () => ({
   bulkUpdateEtapas: ok,
   createMissaoWithEtapas: ok,
   deleteEtapa: ok,
   deleteMissaoComEtapas: ok,
   updateMissaoWithEtapas: ok,
}));
vi.mock("@/app/(home)/estatistica/etapas/missao/context/missaoPayload", () => ({
   buildMissaoPayload: () => ({}),
   buildUpdatePayload: () => ({}),
}));
vi.mock(
   "@/app/(home)/estatistica/etapas/missao/context/MissaoDraftContext",
   () => ({ useMissaoDraftDispatch: () => vi.fn() })
);
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: vi.fn() }) }));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

afterEach(cleanup);

const draft = { serverId: 1, etapas: [], initialEtapaServerIds: [] } as never;

/** Raiz das chaves de tudo o que se calcula a partir das etapas. */
const PAINEIS = [
   ["etapas"],
   ["esfAer"],
   ["sebo"],
   ["relatorio-anual"],
   ["relatorio-mensal"],
   ["indicadores"],
   ["horasAnv"],
   ["operacoes"],
   ["gle", "pesquisa"],
   ["indisps"],
   ["escala"],
];

describe("gravar etapa atualiza todos os painéis", () => {
   it.each([
      ["criar missão", useSaveMissaoDraft, draft],
      ["editar missão", useUpdateMissaoDraft, draft],
      [
         "excluir missão",
         () => useMissaoActions({ draft, mode: "edit" }).deleteMutation,
         undefined,
      ],
      ["criar sessão de simulador", useCreateMissaoWithEtapas, {}],
      ["editar sessão de simulador", useUpdateMissaoWithEtapas, { id: 1 }],
      ["excluir missão de simulador", useDeleteMissaoComEtapas, 1],
      ["alterar em lote", useBulkUpdateEtapas, {}],
      ["excluir etapa", useDeleteEtapa, { id: 7, missaoId: 1 }],
   ] as [
      string,
      () => { mutateAsync: (v: never) => Promise<unknown> },
      never,
   ][])("%s", async (_, useGravar, variaveis) => {
      const client = new QueryClient();
      PAINEIS.forEach((p) => client.setQueryData([...p, "x"], 1));
      const { result } = renderHook(() => useGravar(), {
         wrapper: ({ children }: { children: ReactNode }) => (
            <QueryClientProvider client={client}>
               {children}
            </QueryClientProvider>
         ),
      });
      await act(() => result.current.mutateAsync(variaveis));
      expect(
         PAINEIS.filter(
            (p) => !client.getQueryState([...p, "x"])?.isInvalidated
         )
      ).toEqual([]);
   });
});
