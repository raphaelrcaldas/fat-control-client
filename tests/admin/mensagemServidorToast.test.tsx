// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";

const mocks = vi.hoisted(() => ({
   push: vi.fn(),
   createSoldo: vi.fn(),
   updateDiaria: vi.fn(),
}));

vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: mocks.push }),
}));

vi.mock("@/hooks/queries", () => {
   const idle = { mutateAsync: vi.fn(), isPending: false };
   return {
      useCreateSoldo: () => ({
         mutateAsync: mocks.createSoldo,
         isPending: false,
      }),
      useUpdateSoldo: () => idle,
      useDeleteSoldo: () => idle,
      useCreateDiariaValor: () => idle,
      useUpdateDiariaValor: () => ({
         mutateAsync: mocks.updateDiaria,
         isPending: false,
      }),
      useDeleteDiariaValor: () => idle,
   };
});

import { useSoldoMutations } from "@/app/(home)/admin/soldos/hooks/useSoldoMutations";
import { useDiariaForm } from "@/app/(home)/admin/diarias/hooks/useDiariaForm";

const LISTA =
   "Soldo criado com sucesso\nMissões que continuam sem valor vigente (não recalculadas):\n- OS 12 (11GT)";

beforeEach(() => vi.clearAllMocks());

describe("soldos: mensagem do servidor no sucesso", () => {
   const form = {
      pg: "cp",
      data_inicio: "2026-01-01",
      data_fim: "",
      valor: 10000,
   } as never;

   it("mostra a mensagem do servidor, não o texto fixo", async () => {
      mocks.createSoldo.mockResolvedValue({
         data: {},
         message: "Soldo criado com sucesso",
      });
      const { result } = renderHook(() => useSoldoMutations());
      await result.current.save(form, null);
      expect(mocks.push).toHaveBeenCalledWith(
         expect.objectContaining({
            message: "Soldo criado com sucesso",
            type: "success",
         })
      );
   });

   it("lista de missões sem valor vigente aparece inteira e persistente", async () => {
      mocks.createSoldo.mockResolvedValue({ data: {}, message: LISTA });
      const { result } = renderHook(() => useSoldoMutations());
      await result.current.save(form, null);
      expect(mocks.push).toHaveBeenCalledWith(
         expect.objectContaining({
            message: LISTA,
            type: "warning",
            duration: 0,
         })
      );
   });
});

describe("diárias: mensagem do servidor no sucesso", () => {
   it("atualização mostra a lista multilinha do servidor", async () => {
      const msg = LISTA.replace("Soldo criado", "Valor de diária atualizado");
      mocks.updateDiaria.mockResolvedValue({ data: {}, message: msg });
      const { result } = renderHook(() => useDiariaForm());
      act(() => {
         result.current.handleOpenModal({
            id: 1,
            grupo_pg: 1,
            grupo_cid: 1,
            valor: 100,
            data_inicio: "2026-01-01",
            data_fim: null,
            status: "ativo",
         } as never);
      });
      await act(async () => {
         await result.current.handleSubmit({
            preventDefault() {},
         } as never);
      });
      expect(mocks.push).toHaveBeenCalledWith(
         expect.objectContaining({ message: msg, type: "warning" })
      );
   });
});
