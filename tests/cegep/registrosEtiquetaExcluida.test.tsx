// @vitest-environment jsdom

/** Etiqueta excluída que ficou na URL de Registros. */

import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { QueryClientProvider, type QueryClient } from "@tanstack/react-query";
import { queryClientDoApp } from "../helpers/queryClientDoApp";
import { comitar, escritas, reiniciar } from "../helpers/navegacaoPendente";

const getEtiquetas = vi.hoisted(() => vi.fn());
vi.mock("services/routes/cegep/missoes", async (original) => ({
   ...(await original<object>()),
   getEtiquetas,
}));
vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/cegep/missoes"
   )
);

import { etiquetaMissaoKeys } from "@/hooks/queries/useEtiquetasMissoes";
import { useRegistrosFilters } from "@/app/(home)/cegep/missoes/registros/hooks/useRegistrosFilters";

const VALIDA = { id: 2, nome: "BRAVO", cor: "#00aa00" };
const EXCLUIDA = { id: 1, nome: "ALFA", cor: "#aa0000" };

let cliente: QueryClient;
beforeEach(() => {
   reiniciar("etiquetas=1,2&user=abc&page=2");
   cliente = queryClientDoApp();
   getEtiquetas.mockReset().mockResolvedValue([VALIDA]);
});
afterEach(cleanup);

/** Guarda o que cada render mandaria à API. */
function montar() {
   const consultas: string[] = [];
   const { result } = renderHook(
      () => {
         const filtros = useRegistrosFilters();
         if (!filtros.aguardandoEtiquetas) {
            consultas.push(filtros.selectedEtiquetaIds.join());
         }
         return filtros;
      },
      {
         wrapper: ({ children }) => (
            <QueryClientProvider client={cliente}>
               {children}
            </QueryClientProvider>
         ),
      }
   );
   return { result, consultas };
}

it("a excluída sai da consulta, do contador e da URL; o resto fica", async () => {
   // Cache de antes da exclusão: ainda a tem.
   cliente.setQueryData(etiquetaMissaoKeys.list(), [EXCLUIDA, VALIDA]);
   const { result, consultas } = montar();

   await waitFor(() => expect(escritas).toHaveLength(1));
   await act(async () => comitar());

   const url = new URLSearchParams(escritas[0].split("?")[1]);
   expect(url.get("etiquetas")).toBe("2");
   expect(url.get("user")).toBe("abc");
   expect(url.get("page")).toBe("2");
   expect([...new Set(consultas)]).toEqual(["2"]);
   expect(result.current.etiquetasExibidas).toEqual([2]);
   expect(result.current.activeFilterCount).toBe(2);
});

it("etiqueta nova, fora do cache velho, não é apagada", async () => {
   cliente.setQueryData(etiquetaMissaoKeys.list(), [VALIDA]);
   getEtiquetas.mockResolvedValue([EXCLUIDA, VALIDA]);
   const { consultas } = montar();

   await waitFor(() => expect(consultas.length).toBeGreaterThan(0));
   expect([...new Set(consultas)]).toEqual(["1,2"]);
   expect(escritas).toHaveLength(0);
});

it.each([
   ["sem cache", false],
   ["com cache velho", true],
])("catálogo com erro (%s) não apaga filtro", async (_, comCache) => {
   if (comCache) {
      cliente.setQueryData(etiquetaMissaoKeys.list(), [VALIDA]);
   }
   getEtiquetas.mockRejectedValue(new Error("falhou"));
   const { result, consultas } = montar();

   await waitFor(() => expect(consultas.length).toBeGreaterThan(0));
   expect([...new Set(consultas)]).toEqual(["1,2"]);
   expect(result.current.activeFilterCount).toBe(3);
   expect(escritas).toHaveLength(0);
});
