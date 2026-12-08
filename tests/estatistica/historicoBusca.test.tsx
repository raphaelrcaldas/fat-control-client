// @vitest-environment jsdom

// Busca do histórico do esforço aéreo com a navegação pendente (`replace` só
// comita depois, como a transição do App Router): apagar o campo antes do
// commit da gravação anterior não devolve o texto.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/estatistica/esfaer/historico"
   )
);

import { useHistoricoFilters } from "@/app/(home)/estatistica/esfaer/historico/hooks/useHistoricoFilters";
import {
   comitarEAguardar,
   escritas,
   irPara,
   reiniciar,
} from "../helpers/navegacaoPendente";

const agir = (fn: () => void) => act(async () => fn());
const avancar = (ms: number) => agir(() => void vi.advanceTimersByTime(ms));
const query = () => new URLSearchParams(escritas.at(-1)!.split("?")[1]);

beforeEach(() => {
   reiniciar("ano=2026");
   vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
});

afterEach(() => {
   cleanup();
   vi.useRealTimers();
});

describe("histórico — busca de programas com a navegação pendente", () => {
   it("apagar o campo antes do commit da gravação anterior não devolve o texto", async () => {
      const { result } = renderHook(() => useHistoricoFilters());

      await agir(() => result.current.setQuery("ab"));
      await avancar(350);
      expect(query().get("search")).toBe("ab");

      await agir(() => result.current.setQuery(""));
      await avancar(350);

      await comitarEAguardar();
      expect(result.current.query).toBe("");
      expect(query().has("search")).toBe(false);
      expect(query().get("ano")).toBe("2026");
   });

   it("não perde caractere digitado entre a gravação e o commit", async () => {
      const { result } = renderHook(() => useHistoricoFilters());

      await agir(() => result.current.setQuery("ab"));
      await avancar(350);
      await agir(() => result.current.setQuery("abc"));

      await comitarEAguardar();
      expect(result.current.query).toBe("abc");
   });

   it("voltar/avançar troca o texto do campo", async () => {
      const { result } = renderHook(() => useHistoricoFilters());
      await agir(() => result.current.setQuery("ab"));
      await avancar(350);
      await comitarEAguardar();

      await agir(() => irPara("ano=2026&search=xyz"));
      expect(result.current.query).toBe("xyz");
   });

   it("limpar esvazia o campo e a URL na hora e cancela a gravação pendente", async () => {
      reiniciar("ano=2026&search=ab");
      const { result } = renderHook(() => useHistoricoFilters());
      expect(result.current.query).toBe("ab");

      await agir(() => result.current.setQuery("abc"));
      await agir(() => result.current.clearQuery());

      expect(result.current.query).toBe("");
      expect(query().has("search")).toBe(false);

      // A gravação de "abc" estava agendada: não pode sair depois do Limpar.
      const antes = escritas.length;
      await avancar(350);
      expect(escritas).toHaveLength(antes);
      await comitarEAguardar();
      expect(result.current.query).toBe("");
   });
});
