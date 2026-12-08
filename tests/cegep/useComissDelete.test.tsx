// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import type {
   ComissWithMiss,
   DeletePreview,
} from "services/routes/cegep/comiss";

type MutateVars = { id: number; confirm?: boolean; preview?: boolean };
type MutateOpts = {
   onSuccess?: (result: {
      data: DeletePreview | null;
      message?: string;
   }) => void;
   onError?: (err: Error) => void;
};

// A mutation é simulada: cada teste resolve (ou rejeita) a chamada à mão.
const mutate = vi.fn<(vars: MutateVars, opts: MutateOpts) => void>();
const mutationState = { isPending: false };
const push = vi.fn();

vi.mock("@/hooks/queries", () => ({
   useDeleteComiss: () => ({ mutate, isPending: mutationState.isPending }),
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push }) }));

const { useComissDelete } =
   await import("@/app/(home)/cegep/comiss/components/detail/useComissDelete");

const comiss = { id: 5 } as unknown as ComissWithMiss;

function previewCom(bloqueios: number[][]): DeletePreview {
   return {
      missoes_count: bloqueios.length,
      missoes: bloqueios.map((b, i) => ({
         id: i + 1,
         tipo_doc: "NOTAM",
         n_doc: String(i + 1),
         desc: "",
         afast: "2026-01-01",
         regres: "2026-01-02",
         bloqueada_por: b,
      })),
   };
}

/** Resolve a última chamada à mutation com o resultado dado. */
function resolver(data: DeletePreview | null, message?: string) {
   const [, opts] = mutate.mock.calls.at(-1)!;
   act(() => opts.onSuccess?.({ data, message }));
}

beforeEach(() => {
   mutate.mockReset();
   push.mockReset();
   mutationState.isPending = false;
});

afterEach(cleanup);

function setup() {
   const onDeleted = vi.fn();
   const hook = renderHook(() => useComissDelete(comiss, onDeleted));
   return { onDeleted, ...hook };
}

describe("useComissDelete", () => {
   it("recheck chama a mutation no modo só-prévia", () => {
      const { result } = setup();
      act(() => result.current.recheck());

      expect(mutate).toHaveBeenCalledTimes(1);
      expect(mutate.mock.calls[0][0]).toEqual({ id: 5, preview: true });
   });

   it("recheck com prévia ainda recusada atualiza a prévia e marca a verificação", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 8, 8, 14, 32));
      try {
         const { result, onDeleted } = setup();
         act(() => result.current.recheck());

         const nova = previewCom([[12], []]);
         resolver(nova);

         expect(result.current.deletePreview).toBe(nova);
         expect(result.current.verifiedAt).toBe("14:32");
         expect(onDeleted).not.toHaveBeenCalled();
         expect(result.current.isOpen).toBe(false);
      } finally {
         vi.useRealTimers();
      }
   });

   it("recheck limpa a verificação anterior enquanto revalida", () => {
      const { result } = setup();
      act(() => result.current.recheck());
      resolver(previewCom([[12]]));
      expect(result.current.verifiedAt).not.toBeNull();

      act(() => result.current.recheck());
      expect(result.current.verifiedAt).toBeNull();
   });

   it("recheck com prévia liberada atualiza a prévia sem fechar nem excluir", () => {
      const { result, onDeleted } = setup();
      act(() => result.current.open());
      act(() => result.current.recheck());

      const liberada = previewCom([[], []]);
      resolver(liberada);

      expect(result.current.deletePreview).toBe(liberada);
      expect(result.current.isOpen).toBe(true);
      expect(onDeleted).not.toHaveBeenCalled();
   });

   it("recheck com missoes_count 0 zera a prévia e NÃO conta como exclusão", () => {
      const { result, onDeleted } = setup();
      act(() => result.current.open());
      act(() => result.current.submit());
      resolver(previewCom([[12]]));
      expect(result.current.deletePreview).not.toBeNull();

      act(() => result.current.recheck());
      resolver({ missoes_count: 0, missoes: [] });

      expect(result.current.deletePreview).toBeNull();
      expect(result.current.verifiedAt).toBeNull();
      expect(result.current.isOpen).toBe(true);
      expect(onDeleted).not.toHaveBeenCalled();
      expect(push).not.toHaveBeenCalled();
   });

   it("recheck com erro avisa por toast e mantém a prévia", () => {
      const { result, onDeleted } = setup();
      act(() => result.current.submit());
      const atual = previewCom([[12]]);
      resolver(atual);

      act(() => result.current.recheck());
      const [, opts] = mutate.mock.calls.at(-1)!;
      act(() => opts.onError?.(new Error("falhou")));

      expect(result.current.deletePreview).toBe(atual);
      expect(push).toHaveBeenCalledWith(
         expect.objectContaining({ type: "error", message: "falhou" })
      );
      expect(onDeleted).not.toHaveBeenCalled();
   });

   it("submit sem prévia e resposta sem data é exclusão: fecha e chama onDeleted", () => {
      const { result, onDeleted } = setup();
      act(() => result.current.open());
      act(() => result.current.submit());

      expect(mutate.mock.calls[0][0]).toEqual({ id: 5 });
      resolver(null, "Excluído");

      expect(onDeleted).toHaveBeenCalledTimes(1);
      expect(result.current.isOpen).toBe(false);
      expect(result.current.deletePreview).toBeNull();
      expect(push).toHaveBeenCalledWith(
         expect.objectContaining({ type: "success", message: "Excluído" })
      );
   });

   it("submit sem prévia e resposta com data só mostra a prévia", () => {
      const { result, onDeleted } = setup();
      act(() => result.current.open());
      act(() => result.current.submit());
      const prev = previewCom([[]]);
      resolver(prev);

      expect(result.current.deletePreview).toBe(prev);
      expect(result.current.isOpen).toBe(true);
      expect(onDeleted).not.toHaveBeenCalled();
   });

   it("submit com prévia em tela confirma a exclusão", () => {
      const { result, onDeleted } = setup();
      act(() => result.current.open());
      act(() => result.current.submit());
      resolver(previewCom([[]]));

      act(() => result.current.submit());
      expect(mutate.mock.calls[1][0]).toEqual({ id: 5, confirm: true });
      resolver(null);

      expect(onDeleted).toHaveBeenCalledTimes(1);
      expect(result.current.isOpen).toBe(false);
   });

   it("cancel durante a requisição não fecha; fora dela fecha e zera a prévia", () => {
      mutationState.isPending = true;
      const { result, rerender } = setup();
      act(() => result.current.open());

      act(() => result.current.cancel());
      expect(result.current.isOpen).toBe(true);

      mutationState.isPending = false;
      rerender();
      act(() => result.current.cancel());
      expect(result.current.isOpen).toBe(false);
      expect(result.current.deletePreview).toBeNull();
   });
});
