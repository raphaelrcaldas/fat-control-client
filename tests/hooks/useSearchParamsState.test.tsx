// @vitest-environment jsdom

import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const navigation = vi.hoisted(() => ({
   pathname: "/x",
   current: new URLSearchParams("a=1&b=2"),
   listeners: new Set<() => void>(),
   calls: [] as { method: "push" | "replace"; url: string }[],
}));

vi.mock("next/navigation", async () => {
   const { useSyncExternalStore } = await import("react");
   const router = {
      replace: (url: string) =>
         navigation.calls.push({ method: "replace", url }),
      push: (url: string) => navigation.calls.push({ method: "push", url }),
   };
   return {
      useRouter: () => router,
      usePathname: () => navigation.pathname,
      useSearchParams: () =>
         useSyncExternalStore(
            (listener) => {
               navigation.listeners.add(listener);
               return () => navigation.listeners.delete(listener);
            },
            () => navigation.current
         ),
   };
});

import { useSearchParamsUpdater } from "@/hooks/useSearchParamsState";

function commit(url: string) {
   navigation.current = new URLSearchParams(url.split("?")[1] ?? "");
   navigation.listeners.forEach((listener) => listener());
}

describe("useSearchParamsUpdater", () => {
   beforeEach(() => {
      navigation.pathname = "/x";
      navigation.current = new URLSearchParams("a=1&b=2");
      navigation.calls = [];
   });
   afterEach(cleanup);

   it("compõe escritas feitas antes de a primeira navegação comitar", () => {
      const { result } = renderHook(() => useSearchParamsUpdater());
      const setParams = result.current.setParams;

      act(() => {
         result.current.setParams({ a: undefined });
         result.current.setParams({ c: "3" });
      });

      expect(navigation.calls).toEqual([
         { method: "replace", url: "/x?b=2" },
         { method: "replace", url: "/x?b=2&c=3" },
      ]);

      act(() => commit("/x?b=2&c=3"));
      expect(result.current.searchParams.toString()).toBe("b=2&c=3");
      expect(result.current.setParams).toBe(setParams);
   });

   it("usa a URL externa após voltar ou navegar e preserva a opção push", () => {
      const { result } = renderHook(() => useSearchParamsUpdater());
      const setParams = result.current.setParams;

      act(() => commit("/x?z=9"));
      act(() => result.current.setParams({ y: "8" }, { push: true }));

      expect(navigation.calls).toEqual([{ method: "push", url: "/x?z=9&y=8" }]);
      expect(result.current.setParams).toBe(setParams);
   });

   it("a forma funcional recebe a query pretendida, não a do render", () => {
      const { result } = renderHook(() => useSearchParamsUpdater());
      const recebidas: string[] = [];

      act(() => {
         result.current.setParams({ c: "3" });
         // O render ainda vê "a=1&b=2": a função precisa ver "a=1&b=2&c=3".
         result.current.setParams((atual) => {
            recebidas.push(atual.toString());
            return { n: String(Number(atual.get("c")) + 1) };
         });
         result.current.setParams((atual) => {
            recebidas.push(atual.toString());
            return { n: String(Number(atual.get("n")) + 1) };
         });
      });

      expect(recebidas).toEqual(["a=1&b=2&c=3", "a=1&b=2&c=3&n=4"]);
      expect(navigation.calls.at(-1)).toEqual({
         method: "replace",
         url: "/x?a=1&b=2&c=3&n=5",
      });
   });

   it("a forma funcional não deixa a função alterar a query pretendida", () => {
      const { result } = renderHook(() => useSearchParamsUpdater());

      act(() => {
         result.current.setParams((atual) => {
            atual.delete("a");
            return {};
         });
      });

      expect(navigation.calls.at(-1)?.url).toBe("/x?a=1&b=2");
   });

   it("a forma funcional aceita undefined para remover e a opção push", () => {
      const { result } = renderHook(() => useSearchParamsUpdater());

      act(() =>
         result.current.setParams(
            (atual) => ({ a: atual.has("a") ? undefined : "1" }),
            { push: true }
         )
      );

      expect(navigation.calls).toEqual([{ method: "push", url: "/x?b=2" }]);
   });

   it("duas instâncias escrevendo antes do commit não se desfazem", () => {
      // Duas instâncias na mesma página (ex.: página e hook de filtro do
      // painel): cada uma grava um parâmetro antes de a URL comitar.
      const { result } = renderHook(() => ({
         pagina: useSearchParamsUpdater(),
         painel: useSearchParamsUpdater(),
      }));

      act(() => {
         result.current.pagina.setParams({ tab: "pg" });
         result.current.painel.setParams({ ano: "2026" });
      });

      expect(navigation.calls.at(-1)).toEqual({
         method: "replace",
         url: "/x?a=1&b=2&tab=pg&ano=2026",
      });

      act(() => commit("/x?a=1&b=2&tab=pg&ano=2026"));
      act(() => result.current.pagina.setParams({ b: undefined }));
      expect(navigation.calls.at(-1)?.url).toBe("/x?a=1&tab=pg&ano=2026");
   });

   it("instância montada durante escrita pendente não a desfaz", () => {
      const pagina = renderHook(() => useSearchParamsUpdater());
      act(() => pagina.result.current.setParams({ c: "3" }));

      // Monta com a URL comitada ainda antiga ("a=1&b=2").
      const painel = renderHook(() => useSearchParamsUpdater());
      expect(painel.result.current.searchParams.toString()).toBe("a=1&b=2");

      act(() => painel.result.current.setParams({ d: "4" }));
      expect(navigation.calls.at(-1)?.url).toBe("/x?a=1&b=2&c=3&d=4");
   });

   it("a query pretendida de uma rota não vaza para outra", () => {
      const { result } = renderHook(() => useSearchParamsUpdater());
      act(() => result.current.setParams({ c: "3" }));

      // Troca de rota com a mesma query comitada; a escrita pendente em /x
      // foi superada e não pode aparecer em /y.
      navigation.pathname = "/y";
      act(() => commit("/y?a=1&b=2"));
      act(() => result.current.setParams({ d: "4" }));

      expect(navigation.calls.at(-1)?.url).toBe("/y?a=1&b=2&d=4");
   });

   it("ao desmontar a última instância, a escrita não comitada é esquecida", () => {
      const primeira = renderHook(() => useSearchParamsUpdater());
      // Escrita que o App Router descartou: a URL comitada continua igual.
      act(() => primeira.result.current.setParams({ c: "3" }));
      primeira.unmount();

      const segunda = renderHook(() => useSearchParamsUpdater());
      act(() => segunda.result.current.setParams({ d: "4" }));

      expect(navigation.calls.at(-1)?.url).toBe("/x?a=1&b=2&d=4");
   });
});
