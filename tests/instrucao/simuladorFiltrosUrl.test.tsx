// @vitest-environment jsdom

// Filtros do simulador com a navegação pendente (`replace` só comita depois,
// como a transição do App Router): piloto não ressuscita ao ser apagado e
// "Limpar" zera ano e piloto na hora, numa só escrita.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/instrucao/simulador"
   )
);
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: ({ children }: { children: React.ReactNode }) => children,
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/app/(home)/instrucao/simulador/hooks/useSimuladorDuplas", () => ({
   useSimuladorDuplas: () => ({
      duplas: [],
      isLoading: false,
      isFetching: false,
      isError: false,
      refetch: vi.fn(),
   }),
}));
vi.mock("@/app/(home)/instrucao/simulador/hooks/useSimuladorActions", () => ({
   useSimuladorActions: () => ({
      deleteDupla: vi.fn(),
      isDeletingDupla: false,
   }),
}));
vi.mock(
   "@/app/(home)/estatistica/etapas/components/EtapasPendentesAlert",
   () => ({ EtapasPendentesAlert: () => null })
);

import SimuladorPage from "@/app/(home)/instrucao/simulador/page";
import {
   comitarEAguardar,
   escritas,
   irPara,
   reiniciar,
} from "../helpers/navegacaoPendente";

// Relógio fixo: o select oferece do ano atual até 2026, então "hoje" precisa
// estar ao menos um ano à frente para haver um segundo ano a escolher.
const HOJE = new Date(2028, 5, 15, 12);
const ANO_ATUAL = "2028";
const ANO_ANTIGO = "2027";

const piloto = () => screen.getByLabelText("Piloto") as HTMLInputElement;
const ano = () => screen.getByLabelText("Ano") as HTMLSelectElement;
const agir = (fn: () => void | Promise<void>) => act(async () => fn());
const digitar = (el: HTMLElement, value: string) =>
   agir(() => void fireEvent.change(el, { target: { value } }));
const avancar = (ms: number) => agir(() => void vi.advanceTimersByTime(ms));
const ultimaQuery = () => new URLSearchParams(escritas.at(-1)!.split("?")[1]);
const contador = () =>
   screen.getByRole("button", { name: /Filtros/ }).textContent;

beforeEach(() => {
   reiniciar(`ano=${ANO_ATUAL}`);
   vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
   vi.setSystemTime(HOJE);
});

afterEach(() => {
   cleanup();
   vi.useRealTimers();
});

describe("simulador — busca de piloto com a navegação pendente", () => {
   it("apagar o campo antes do commit da gravação anterior não devolve o texto", async () => {
      render(<SimuladorPage />);

      await digitar(piloto(), "ab");
      await avancar(350);
      expect(ultimaQuery().get("piloto")).toBe("ab");

      // O commit de "ab" ainda não chegou e o operador apaga tudo.
      await digitar(piloto(), "");
      await avancar(350);

      await comitarEAguardar();
      expect(piloto().value).toBe("");
      expect(ultimaQuery().has("piloto")).toBe(false);
   });

   it("não perde caractere digitado entre a gravação e o commit", async () => {
      render(<SimuladorPage />);

      await digitar(piloto(), "ab");
      await avancar(350);
      await digitar(piloto(), "abc");

      await comitarEAguardar();
      expect(piloto().value).toBe("abc");
   });

   it("voltar/avançar troca o texto do campo", async () => {
      render(<SimuladorPage />);
      await digitar(piloto(), "ab");
      await avancar(350);
      await comitarEAguardar();

      await agir(() => irPara(`ano=${ANO_ATUAL}&piloto=xyz`));
      expect(piloto().value).toBe("xyz");
   });
});

describe("simulador — Limpar com a navegação pendente", () => {
   it("zera ano e piloto na hora, em uma só escrita", async () => {
      reiniciar(`ano=${ANO_ANTIGO}&piloto=abc`);
      render(<SimuladorPage />);
      expect(ano().value).toBe(ANO_ANTIGO);
      expect(piloto().value).toBe("abc");
      expect(contador()).toContain("2");

      await agir(() => {
         fireEvent.click(screen.getByRole("button", { name: "Limpar todos" }));
      });

      // A URL ainda não comitou: o que o operador vê já é o estado limpo.
      expect(ano().value).toBe(ANO_ATUAL);
      expect(piloto().value).toBe("");
      expect(contador()).not.toMatch(/\d/);
      expect(escritas).toHaveLength(1);
      expect(ultimaQuery().get("ano")).toBe(ANO_ATUAL);
      expect(ultimaQuery().has("piloto")).toBe(false);

      await comitarEAguardar();
      expect(ano().value).toBe(ANO_ATUAL);
      expect(piloto().value).toBe("");
   });

   it("o contador acende pelo ano escolhido, sem esperar a URL", async () => {
      render(<SimuladorPage />);
      expect(contador()).not.toMatch(/\d/);

      await agir(
         () => void fireEvent.change(ano(), { target: { value: ANO_ANTIGO } })
      );
      expect(contador()).toContain("1");

      await comitarEAguardar();
      expect(ano().value).toBe(ANO_ANTIGO);
      expect(contador()).toContain("1");
   });

   it("trocar o ano pelo select apaga o piloto na hora, na mesma escrita", async () => {
      reiniciar(`ano=${ANO_ATUAL}&piloto=abc`);
      render(<SimuladorPage />);

      await agir(
         () => void fireEvent.change(ano(), { target: { value: ANO_ANTIGO } })
      );
      expect(piloto().value).toBe("");
      expect(escritas).toHaveLength(1);
      expect(ultimaQuery().get("ano")).toBe(ANO_ANTIGO);
      expect(ultimaQuery().has("piloto")).toBe(false);
   });

   it("remover o chip do ano mantém o piloto", async () => {
      reiniciar(`ano=${ANO_ANTIGO}&piloto=abc`);
      render(<SimuladorPage />);

      await agir(() => {
         fireEvent.click(
            screen.getByRole("button", { name: "Remover filtro de ano" })
         );
      });
      expect(ano().value).toBe(ANO_ATUAL);
      expect(piloto().value).toBe("abc");
      expect(ultimaQuery().get("piloto")).toBe("abc");
   });
});
