// @vitest-environment jsdom

import { expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const api = vi.hoisted(() => ({ updateOrdem: vi.fn(), getOrdem: vi.fn() }));
vi.mock("services/routes/om/ordens", async (original) => ({
   ...(await original<object>()),
   ...api,
}));

import { ordemKeys, useUpdateOrdem } from "@/hooks/queries/useOrdens";

it("a OM salva aparece na hora, sem esperar a releitura", async () => {
   const client = new QueryClient();
   client.setQueryData(ordemKeys.detail(10), { id: 10, doc_ref: "ANTIGO" });
   api.updateOrdem.mockResolvedValue({ id: 10, doc_ref: "NOVO" });
   const { result } = renderHook(() => useUpdateOrdem(), {
      wrapper: ({ children }) => (
         <QueryClientProvider client={client}>{children}</QueryClientProvider>
      ),
   });
   await act(() => result.current.mutateAsync({ id: 10, data: {} }));
   expect(client.getQueryData(ordemKeys.detail(10))).toEqual({
      id: 10,
      doc_ref: "NOVO",
   });
   // Continua marcada para reler
   expect(client.getQueryState(ordemKeys.detail(10))?.isInvalidated).toBe(true);
});
