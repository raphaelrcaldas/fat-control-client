// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   renderHook,
   screen,
} from "@testing-library/react";

// `replace` NÃO comita na hora: simula a transição do App Router, em que
// `useSearchParams` só reflete a URL nova depois do commit
// (`tests/helpers/navegacaoPendente.ts`).
vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/estatistica/esfaer/historico"
   )
);
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: () => null,
   usePermBased: () => ({ hasPerm: () => true }),
}));

import { useRouter, useSearchParams } from "next/navigation";
import { EsfAerHeader } from "@/app/(home)/estatistica/esfaer/components/EsfAerHeader";
import { HistoricoHeader } from "@/app/(home)/estatistica/esfaer/historico/components/HistoricoHeader";
import { useHistoricoFilters } from "@/app/(home)/estatistica/esfaer/historico/hooks/useHistoricoFilters";
import {
   comitarEAguardar,
   escritas,
   irPara,
   reiniciar,
} from "../helpers/navegacaoPendente";

function ultimaUrl() {
   return new URL(String(escritas[escritas.length - 1]), "http://x");
}

// `act` assíncrono: o consumidor da URL suspende enquanto a transição está
// pendente e o `act` síncrono deixaria o render seguinte para depois.
const agir = (fn: () => void) => act(async () => fn());

beforeEach(() => {
   reiniciar();
});

afterEach(() => {
   cleanup();
   vi.useRealTimers();
});

describe("cabeçalho do esforço aéreo", () => {
   // Pai ligado à URL, como a tela: `ano` e `simulador` vêm de `useSearchParams`
   // e as escolhas gravam por `router.replace`.
   function EsfAerNaUrl() {
      const router = useRouter();
      const sp = useSearchParams();
      const ano = Number(sp.get("ano") ?? "2025");
      const simulador = sp.get("simulador") === "1";
      return (
         <EsfAerHeader
            anoRef={ano}
            onAnoRefChange={(a) =>
               router.replace(`/p?ano=${a}${simulador ? "&simulador=1" : ""}`)
            }
            showSimulador={simulador}
            onShowSimuladorChange={(v) =>
               router.replace(`/p?ano=${ano}${v ? "&simulador=1" : ""}`)
            }
            onImport={vi.fn()}
         />
      );
   }
   const select = () =>
      screen.getByLabelText("Ano Referência") as HTMLSelectElement;
   const caixa = () =>
      screen.getByLabelText("Exibir simulador") as HTMLInputElement;

   it("ano: o select exibe a escolha na hora, depois do commit, e acompanha a URL por fora", async () => {
      render(<EsfAerNaUrl />);
      expect(select().value).toBe("2025");

      await agir(() =>
         fireEvent.change(select(), { target: { value: "2026" } })
      );
      expect(select().value).toBe("2026");
      expect(ultimaUrl().searchParams.get("ano")).toBe("2026");

      await comitarEAguardar();
      expect(select().value).toBe("2026");

      await agir(() => irPara("ano=2024"));
      expect(select().value).toBe("2024");
   });

   it("simulador: a caixa marca na hora, depois do commit, e acompanha a URL por fora", async () => {
      reiniciar("ano=2026");
      render(<EsfAerNaUrl />);
      expect(caixa().checked).toBe(false);

      await agir(() => fireEvent.click(caixa()));
      expect(caixa().checked).toBe(true);
      expect(ultimaUrl().searchParams.get("simulador")).toBe("1");

      await comitarEAguardar();
      expect(caixa().checked).toBe(true);

      // O usuário volta no histórico: realinha.
      await agir(() => irPara("ano=2026"));
      expect(caixa().checked).toBe(false);
   });

   it("simulador marcado e depois a URL volta ao que era: a caixa desmarca", async () => {
      reiniciar("ano=2026");
      render(<EsfAerNaUrl />);

      await agir(() => fireEvent.click(caixa()));
      // Outra escrita devolve a URL ao valor anterior antes do commit.
      await agir(() => irPara("ano=2026"));
      await comitarEAguardar();

      expect(caixa().checked).toBe(false);
   });
});

describe("cabeçalho do histórico", () => {
   function HistoricoNaUrl() {
      const router = useRouter();
      const sp = useSearchParams();
      return (
         <HistoricoHeader
            anoRef={Number(sp.get("ano") ?? "2025")}
            onAnoRefChange={(a) => router.replace(`/p?ano=${a}`)}
         />
      );
   }

   it("ano: o select exibe a escolha na hora, depois do commit, e acompanha a URL por fora", async () => {
      render(<HistoricoNaUrl />);
      const select = () => screen.getByLabelText("Ano") as HTMLSelectElement;

      await agir(() =>
         fireEvent.change(select(), { target: { value: "2026" } })
      );
      expect(select().value).toBe("2026");

      await comitarEAguardar();
      expect(select().value).toBe("2026");

      await agir(() => irPara("ano=2024"));
      expect(select().value).toBe("2024");
   });
});

describe("useHistoricoFilters escreve pelo setParams compartilhado", () => {
   it("ano ausente é normalizado e a escolha seguinte não desfaz a normalização", async () => {
      const ano = String(new Date().getFullYear());
      const { result } = renderHook(() => useHistoricoFilters());

      // A normalização do efeito escreveu `ano`; a URL ainda não comitou.
      expect(ultimaUrl().searchParams.get("ano")).toBe(ano);

      await agir(() => result.current.setAnoRef(2026));
      expect(ultimaUrl().searchParams.get("ano")).toBe("2026");
   });

   it("a busca escreve sem perder o ano", async () => {
      // Só os timers do debounce: o `act` assíncrono precisa do resto vivo.
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      reiniciar("ano=2026");
      const { result } = renderHook(() => useHistoricoFilters());

      await agir(() => result.current.setQuery("abc"));
      await act(async () => {
         vi.advanceTimersByTime(400);
      });
      vi.useRealTimers();

      expect(ultimaUrl().searchParams.get("search")).toBe("abc");
      expect(ultimaUrl().searchParams.get("ano")).toBe("2026");
   });
});
