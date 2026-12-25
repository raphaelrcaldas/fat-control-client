// @vitest-environment jsdom

import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const getQuadsType = vi.hoisted(() => vi.fn());
vi.mock("services/routes/quads", () => ({ getQuadsType }));

import { QuadTipoSelect } from "@/app/(home)/ops/escala/components/filters/QuadTipoSelect";

const montar = () =>
   render(
      <QueryClientProvider
         client={
            new QueryClient({ defaultOptions: { queries: { retry: false } } })
         }
      >
         <QuadTipoSelect value={{} as never} onChange={() => {}} />
      </QueryClientProvider>
   );
const campo = () => screen.getByLabelText<HTMLSelectElement>("Quadrinho");

beforeEach(() => vi.resetAllMocks());
afterEach(cleanup);

it("sem os tipos, o campo fica e o aviso não some ao tentar de novo", async () => {
   getQuadsType.mockRejectedValueOnce(new Error("x"));
   montar();
   const tentar = await screen.findByRole("button", {
      name: "Tentar novamente",
   });
   expect(campo().disabled).toBe(true);

   let responder!: (tipos: unknown[]) => void;
   getQuadsType.mockReturnValue(new Promise((r) => (responder = r)));
   tentar.focus();
   fireEvent.click(tentar);
   await waitFor(() =>
      expect(tentar.getAttribute("aria-disabled")).toBe("true")
   );
   expect(tentar.isConnected).toBe(true);
   expect(document.activeElement).toBe(tentar);

   responder([]);
   await waitFor(() => expect(screen.queryByRole("status")).toBeNull());
   expect(campo().disabled).toBe(false);
});

it("lista vazia já carregada é o seletor, sem aviso", async () => {
   getQuadsType.mockResolvedValue([]);
   montar();
   await waitFor(() => expect(campo().disabled).toBe(false));
   expect(screen.queryByRole("status")).toBeNull();
});
