// @vitest-environment jsdom

// /cegep/missoes: cada aba começa limpa. As abas Registros e Pagamentos leem as
// mesmas chaves de URL; trocar de aba zera filtros e página numa escrita só e
// deixa apenas o `tab`.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import {
   comitarEAguardar,
   escritas,
   irPara,
   reiniciar,
} from "../helpers/navegacaoPendente";

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/cegep/missoes"
   )
);

const consultas = vi.hoisted(() => ({
   missoes: [] as Record<string, unknown>[],
   pagamentos: [] as Record<string, unknown>[],
}));
const resultado = vi.hoisted(() => ({
   missoes: {
      data: { items: [], pages: 3, total: 0 },
      isLoading: false,
      isFetching: false,
      isPlaceholderData: false,
      isError: false,
      error: null,
      refetch: () => {},
   },
   pagamentos: {
      data: { items: [], total: 0, total_pages: 1 },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null,
      refetch: () => {},
   },
   etiquetas: {
      data: [{ id: 1, nome: "Alfa", cor: "#aa0000" }],
      isError: false,
      isFetching: false,
      refetch: () => {},
   },
}));
vi.mock("@/hooks/queries/useMissoes", () => ({
   useMissoesPendentes: () => ({
      data: undefined,
      isError: false,
      isFetching: false,
      refetch: () => {},
   }),
   useMissoes: (params: Record<string, unknown>) => {
      consultas.missoes.push(params);
      return resultado.missoes;
   },
}));
vi.mock("@/hooks/queries/usePagamentos", () => ({
   usePagamentosTotais: () => ({ data: undefined }),
   usePagamentos: (params: Record<string, unknown>) => {
      consultas.pagamentos.push(params);
      return resultado.pagamentos;
   },
}));
vi.mock("@/hooks/queries/useEtiquetasMissoes", () => ({
   useEtiquetasMissoes: () => resultado.etiquetas,
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: () => null,
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/app/(home)/cegep/missoes/calculadora/calculadoraPage", () => ({
   CalculadoraPage: () => (
      <label>
         calculadora montada
         <input defaultValue="" />
      </label>
   ),
}));

import MissPage from "@/app/(home)/cegep/missoes/page";

const consulta = (url: string) => new URLSearchParams(url.split("?")[1] ?? "");
const aba = (nome: string) =>
   act(async () => {
      fireEvent.click(screen.getByRole("tab", { name: nome }));
   });
const valor = (id: string) =>
   (document.getElementById(id) as HTMLInputElement).value;
// Só a aba visível monta o painel de filtros: lê os rascunhos que existem.
const rascunhos = () =>
   ["reg-n-ordem", "reg-militar", "reg-cidade", "pg-n-ordem", "pg-militar"]
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLInputElement => el !== null)
      .map((el) => el.value);
const chips = () =>
   screen.queryAllByRole("button", { name: /^Remover filtro/ });

const FILTROS =
   "tipo_doc=om&n_doc=12&tipo=tal&user=abc&city=Natal&etiquetas=1" +
   "&ini=2026-01-02&fim=2026-02-03&page=3&per_page=20";

beforeEach(() => {
   // O jsdom não implementa `matchMedia`, que `useAbaixoDe` lê: desktop.
   window.matchMedia = (() => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
   })) as unknown as typeof window.matchMedia;
   reiniciar();
   consultas.missoes.length = 0;
   consultas.pagamentos.length = 0;
});

afterEach(() => {
   cleanup();
});

describe("cegep/missoes — aba Configurações removida", () => {
   it("?tab=configuracoes abre Registros, com três abas na faixa", () => {
      reiniciar("tab=configuracoes");
      render(<MissPage />);

      expect(screen.getAllByRole("tab").map((t) => t.textContent)).toEqual([
         "Registros",
         "Pagamentos",
         "Calculadora",
      ]);
      expect(
         screen
            .getByRole("tab", { name: "Registros" })
            .getAttribute("aria-selected")
      ).toBe("true");
      expect(document.getElementById("reg-n-ordem")).not.toBeNull();
      expect(escritas).toHaveLength(0);
   });
});

describe("cegep/missoes — cada aba começa limpa", () => {
   it("filtro e página 3 em registros, troca para pagamentos: só `tab` na URL e nenhum chip", async () => {
      reiniciar(FILTROS);
      render(<MissPage />);
      expect(chips().length).toBeGreaterThan(5);

      await aba("Pagamentos");

      // Uma escrita só, com a URL só com o `tab`.
      expect(escritas).toHaveLength(1);
      expect([...consulta(escritas[0]).keys()]).toEqual(["tab"]);
      expect(consulta(escritas[0]).get("tab")).toBe("pagamentos");

      await comitarEAguardar();
      expect(chips()).toHaveLength(0);
      expect(rascunhos().length).toBeGreaterThan(0);
      expect(rascunhos().every((v) => v === "")).toBe(true);
   });

   it("filtro de pagamentos (sit, per_page) não vai para registros na volta", async () => {
      reiniciar("tab=pagamentos&sit=d&user=abc&page=2&per_page=50");
      render(<MissPage />);

      await aba("Registros");
      expect(escritas).toHaveLength(1);
      // Registros é a aba padrão: sem `tab` e sem nenhum filtro.
      expect([...consulta(escritas[0]).keys()]).toEqual([]);

      await comitarEAguardar();
      expect(chips()).toHaveLength(0);
      expect(rascunhos().length).toBeGreaterThan(0);
      expect(rascunhos().every((v) => v === "")).toBe(true);
   });
});

describe("cegep/missoes — só a aba visível fica montada", () => {
   beforeEach(() => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
   });
   afterEach(() => {
      vi.useRealTimers();
   });

   it("digitar em registros e trocar de aba antes do debounce não grava o filtro na aba nova", async () => {
      render(<MissPage />);

      await act(async () => {
         fireEvent.change(document.getElementById("reg-n-ordem")!, {
            target: { value: "77" },
         });
      });
      // Troca em menos que a pausa de digitação do campo (400 ms).
      await act(async () => {
         vi.advanceTimersByTime(100);
      });
      await aba("Pagamentos");
      await comitarEAguardar();
      await act(async () => {
         vi.advanceTimersByTime(2000);
      });
      await comitarEAguardar();

      // Nenhuma escrita além da troca de aba: a URL final só tem o `tab`.
      expect(escritas).toHaveLength(1);
      expect([...consulta(escritas.at(-1)!).keys()]).toEqual(["tab"]);
      expect(chips()).toHaveLength(0);
      expect(document.getElementById("pg-n-ordem")).not.toBeNull();
      expect(
         (document.getElementById("pg-n-ordem") as HTMLInputElement).value
      ).toBe("");
      expect(document.getElementById("reg-n-ordem")).toBeNull();
   });

   it("registros e pagamentos montam só quando ativos; a calculadora segue montada", async () => {
      render(<MissPage />);
      expect(document.getElementById("reg-n-ordem")).not.toBeNull();
      expect(document.getElementById("pg-n-ordem")).toBeNull();

      await aba("Pagamentos");
      expect(document.getElementById("reg-n-ordem")).toBeNull();
      // Até a URL comitar, a aba nova mostra o esqueleto.
      expect(document.getElementById("pg-n-ordem")).toBeNull();
      await comitarEAguardar();
      expect(document.getElementById("pg-n-ordem")).not.toBeNull();
      // Inativos mas montados: as abas sem filtro na URL.
      expect(screen.getByText("calculadora montada")).not.toBeNull();
   });
});

describe("cegep/missoes — a aba nova não monta com a URL da anterior", () => {
   it("registros → pagamentos: antes do commit, nenhuma consulta de pagamentos e nenhum chip", async () => {
      reiniciar(FILTROS);
      render(<MissPage />);
      consultas.pagamentos.length = 0;

      await aba("Pagamentos");

      // A navegação ainda não comitou: a URL vigente é a da aba anterior.
      expect(consultas.pagamentos).toHaveLength(0);
      expect(chips()).toHaveLength(0);
      expect(document.getElementById("pg-n-ordem")).toBeNull();
      expect(screen.getByText("Carregando pagamentos…")).not.toBeNull();

      await comitarEAguardar();
      expect(document.getElementById("pg-n-ordem")).not.toBeNull();
      expect(consultas.pagamentos.length).toBeGreaterThan(0);
      for (const c of consultas.pagamentos) {
         expect(c.page).toBe(1);
         expect(c.n_doc).toBeUndefined();
         expect(c.user).toBeUndefined();
         expect(c.tipo_doc).toBeUndefined();
      }
      expect(screen.queryByText("Carregando pagamentos…")).toBeNull();
   });

   it("pagamentos → registros: antes do commit, nenhuma consulta de registros e nenhum chip", async () => {
      reiniciar("tab=pagamentos&n_doc=1&user=abc&page=2");
      render(<MissPage />);
      consultas.missoes.length = 0;

      await aba("Registros");

      expect(consultas.missoes).toHaveLength(0);
      expect(chips()).toHaveLength(0);
      expect(document.getElementById("reg-n-ordem")).toBeNull();

      await comitarEAguardar();
      expect(document.getElementById("reg-n-ordem")).not.toBeNull();
      expect(consultas.missoes.length).toBeGreaterThan(0);
      for (const c of consultas.missoes) {
         expect(c.page).toBe(1);
         expect(c.n_doc).toBeUndefined();
         expect(c.user_search).toBeUndefined();
      }
   });
});

describe("cegep/missoes — URL que muda por fora", () => {
   it("link do menu para /cegep/missoes estando em pagamentos: a aba e o painel seguem a URL, sem esqueleto preso", async () => {
      reiniciar("tab=pagamentos&user=abc");
      render(<MissPage />);
      expect(document.getElementById("pg-n-ordem")).not.toBeNull();

      await act(async () => irPara(""));

      expect(
         screen
            .getByRole("tab", { name: "Registros" })
            .getAttribute("aria-selected")
      ).toBe("true");
      expect(document.getElementById("reg-n-ordem")).not.toBeNull();
      expect(document.getElementById("pg-n-ordem")).toBeNull();
      expect(screen.queryByText("Carregando pagamentos…")).toBeNull();
      // O sincronismo não escreve na URL.
      expect(escritas).toHaveLength(0);
   });

   it("o que foi preenchido na Calculadora sobrevive à ida e volta", async () => {
      render(<MissPage />);
      await aba("Calculadora");
      await comitarEAguardar();
      const campo = () =>
         screen.getByLabelText("calculadora montada") as HTMLInputElement;
      fireEvent.change(campo(), { target: { value: "3" } });

      await aba("Registros");
      await comitarEAguardar();
      await aba("Calculadora");
      await comitarEAguardar();

      expect(campo().value).toBe("3");
   });

   it("voltar/avançar depois de trocar pelo clique: a aba segue a URL nos dois sentidos", async () => {
      render(<MissPage />);
      await aba("Pagamentos");
      await comitarEAguardar();
      const selecionada = () =>
         screen.getByRole("tab", { selected: true }).textContent;

      await act(async () => irPara(""));
      expect(selecionada()).toBe("Registros");
      expect(document.getElementById("reg-n-ordem")).not.toBeNull();

      await act(async () => irPara("tab=pagamentos"));
      expect(selecionada()).toBe("Pagamentos");
      expect(document.getElementById("pg-n-ordem")).not.toBeNull();
      expect(escritas).toHaveLength(1);
   });
});

describe("cegep/missoes — botão que abre e fecha o painel de filtros", () => {
   it("registros: aria-expanded segue o estado e aria-controls aponta o painel", async () => {
      localStorage.clear();
      render(<MissPage />);
      const botao = () =>
         screen.getByRole("button", { name: /^(Ocultar|Filtros)/ });

      expect(botao().textContent).toContain("Ocultar");
      expect(botao().getAttribute("aria-expanded")).toBe("true");
      const painel = document.getElementById(
         botao().getAttribute("aria-controls")!
      );
      expect(painel).not.toBeNull();
      expect(painel!.querySelector("#reg-n-ordem")).not.toBeNull();
      expect(painel!.hasAttribute("inert")).toBe(false);

      await act(async () => {
         fireEvent.click(botao());
      });
      expect(botao().textContent).toContain("Filtros");
      expect(botao().getAttribute("aria-expanded")).toBe("false");
      // Recolhido: fora do Tab e da árvore de acessibilidade.
      expect(painel!.hasAttribute("inert")).toBe(true);
   });

   it("pagamentos: aria-expanded segue o estado e aria-controls aponta o painel", async () => {
      reiniciar("tab=pagamentos");
      render(<MissPage />);
      await aba("Pagamentos");
      await comitarEAguardar();
      const botao = () =>
         screen.getByRole("button", { name: /^(Ocultar|Filtros)/ });

      expect(botao().getAttribute("aria-expanded")).toBe("false");
      const painel = document.getElementById(
         botao().getAttribute("aria-controls")!
      );
      expect(painel!.querySelector("#pg-n-ordem")).not.toBeNull();
      expect(painel!.hasAttribute("inert")).toBe(true);

      await act(async () => {
         fireEvent.click(botao());
      });
      expect(botao().getAttribute("aria-expanded")).toBe("true");
      expect(painel!.hasAttribute("inert")).toBe(false);
   });
});

describe("cegep/missoes — esqueleto de Registros", () => {
   it("segue a visão e o painel de como estavam ao trocar de aba, não de quando a página montou", async () => {
      localStorage.clear();
      reiniciar("tab=pagamentos");
      render(<MissPage />);
      localStorage.setItem("missoes-view-mode", '"table"');
      localStorage.setItem("missoes-filtros-expanded", "false");

      await aba("Registros");

      const esqueleto = screen.getByRole("status");
      expect(esqueleto.querySelector("table")).not.toBeNull();
      expect(esqueleto.querySelector(".grid-cols-4")).toBeNull();
      localStorage.clear();
   });
});
