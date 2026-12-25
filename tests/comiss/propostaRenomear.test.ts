// @vitest-environment jsdom

import { describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { usePropostaDraft } from "@/app/(home)/cegep/comiss/propostas/[id]/usePropostaDraft";

const proposta = vi.hoisted(() => ({
   id: 1,
   nome: "Original",
   ano_ref: 2026,
   status: "rascunho",
   updated_at: "2026-01-01T00:00:00",
   cenarios: [
      { id: 1, nome: "A", cor: "sky", linhas: [] },
      { id: 2, nome: "B", cor: "rose", linhas: [] },
   ],
}));
vi.mock("@/hooks/queries/usePropostas", () => ({
   useProposta: () => ({ data: proposta }),
   useUpdateProposta: () => ({ isPending: false }),
}));

describe("usePropostaDraft", () => {
   it("voltar ao nome original não é alteração", () => {
      const { result } = renderHook(() => usePropostaDraft(1));
      act(() => result.current.actions.renameProposta("Outro"));
      expect(result.current.isDirty).toBe(true);
      act(() => result.current.actions.renameProposta("Original"));
      expect(result.current.isDirty).toBe(false);
   });

   it("remover cenário segue como alteração", () => {
      const { result } = renderHook(() => usePropostaDraft(1));
      act(() =>
         result.current.actions.removeCenario(
            result.current.draft!.cenarios[1].localId
         )
      );
      expect(result.current.isDirty).toBe(true);
   });
});
