// @vitest-environment jsdom

// Estado vazio do simulador e troca de ano com a navegação pendente
// (`replace` só comita depois, como a transição do App Router): o texto do
// vazio diz o que a LISTA em tela representa (o ano da URL), não o que o
// "Limpar" já zerou nos controles; depois do commit, com a resposta a
// caminho, vale o skeleton. Escolher o ano apaga o piloto digitado na hora.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";

const consulta = vi.hoisted(() => ({ placeholder: false }));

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
      isFetching: consulta.placeholder,
      isPlaceholderData: consulta.placeholder,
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
vi.mock(
   "@/app/(home)/instrucao/simulador/components/DuplasList/DuplasListSkeleton",
   () => ({ DuplasListSkeleton: () => <div data-testid="skeleton" /> })
);

import SimuladorPage from "@/app/(home)/instrucao/simulador/page";
import {
   comitarEAguardar,
   escritas,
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
const avancar = (ms: number) => agir(() => void vi.advanceTimersByTime(ms));
const ultimaQuery = () => new URLSearchParams(escritas.at(-1)!.split("?")[1]);

const ENCONTRADA = "Nenhuma dupla encontrada";
const DISPONIVEL = "Nenhuma dupla disponível";

beforeEach(() => {
   consulta.placeholder = false;
   reiniciar(`ano=${ANO_ATUAL}`);
   vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "Date"] });
   vi.setSystemTime(HOJE);
});

afterEach(() => {
   cleanup();
   vi.useRealTimers();
});

describe("simulador — estado vazio com a navegação pendente", () => {
   it("sem filtro na URL, o vazio é 'disponível'", () => {
      render(<SimuladorPage />);
      expect(screen.queryByText(DISPONIVEL)).not.toBeNull();
   });

   it("Limpar não troca o texto do vazio antes do commit; depois dele, skeleton até a resposta", async () => {
      reiniciar(`ano=${ANO_ANTIGO}`);
      const { rerender } = render(<SimuladorPage />);
      expect(screen.queryByText(ENCONTRADA)).not.toBeNull();

      await agir(() => {
         fireEvent.click(screen.getByRole("button", { name: "Limpar todos" }));
      });

      // O ano já voltou ao atual, mas a lista em tela é a do ano antigo:
      // dizer "disponível" aqui seria mentira.
      expect(ano().value).toBe(ANO_ATUAL);
      expect(screen.queryByText(ENCONTRADA)).not.toBeNull();
      expect(screen.queryByText(DISPONIVEL)).toBeNull();

      // A URL comita e a consulta do ano novo ainda não respondeu (a lista
      // anterior, vazia, segue como placeholder).
      consulta.placeholder = true;
      await comitarEAguardar();
      expect(screen.getByTestId("skeleton")).not.toBeNull();
      expect(screen.queryByText(ENCONTRADA)).toBeNull();
      expect(screen.queryByText(DISPONIVEL)).toBeNull();

      consulta.placeholder = false;
      rerender(<SimuladorPage />);
      expect(screen.queryByTestId("skeleton")).toBeNull();
      expect(screen.queryByText(DISPONIVEL)).not.toBeNull();
   });
});

describe("simulador — escolher o ano com piloto digitado", () => {
   it("apaga o campo na hora, numa só escrita, e o texto digitado não volta", async () => {
      render(<SimuladorPage />);

      await agir(
         () => void fireEvent.change(piloto(), { target: { value: "abc" } })
      );
      expect(piloto().value).toBe("abc");

      await agir(
         () => void fireEvent.change(ano(), { target: { value: ANO_ANTIGO } })
      );

      // A gravação adiada do piloto foi cancelada; ano e piloto saem juntos.
      expect(piloto().value).toBe("");
      expect(escritas).toHaveLength(1);
      expect(ultimaQuery().get("ano")).toBe(ANO_ANTIGO);
      expect(ultimaQuery().has("piloto")).toBe(false);

      await avancar(350);
      expect(escritas).toHaveLength(1);

      await comitarEAguardar();
      expect(piloto().value).toBe("");
      expect(ano().value).toBe(ANO_ANTIGO);
   });

   it("remover o chip do ano com a escolha pendente volta ao ano atual e não mexe no piloto", async () => {
      render(<SimuladorPage />);

      await agir(
         () => void fireEvent.change(ano(), { target: { value: ANO_ANTIGO } })
      );
      await agir(
         () => void fireEvent.change(piloto(), { target: { value: "abc" } })
      );
      await agir(() => {
         fireEvent.click(
            screen.getByRole("button", { name: "Remover filtro de ano" })
         );
      });

      expect(ano().value).toBe(ANO_ATUAL);
      expect(piloto().value).toBe("abc");
      expect(ultimaQuery().get("ano")).toBe(ANO_ATUAL);

      await comitarEAguardar();
      expect(ano().value).toBe(ANO_ATUAL);
      expect(piloto().value).toBe("abc");
   });
});
