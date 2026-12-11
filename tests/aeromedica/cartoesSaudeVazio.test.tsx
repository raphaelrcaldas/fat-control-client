// @vitest-environment jsdom

// Estado vazio e "Não Trip." dos cartões de saúde com a navegação pendente
// (`replace` só comita depois, como a transição do App Router): o texto do
// vazio diz o que a LISTA em tela representa (a consulta), não o que o
// "Limpar" já zerou nos controles; depois do commit, com a resposta nova a
// caminho, a lista vazia que sobrou é a do filtro antigo (skeleton).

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
      "/aeromedica/cartoes-saude"
   )
);
vi.mock("@/hooks/queries", () => ({
   useCartoesSaude: () => ({
      data: [],
      isLoading: false,
      isFetching: consulta.placeholder,
      isPlaceholderData: consulta.placeholder,
      isError: false,
      error: null,
      refetch: vi.fn(),
   }),
   useFuncoes: () => ({
      principais: [{ cod: "pil", nome: "Piloto" }],
   }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: () => null,
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/components/export/ExportColumnsModal", () => ({
   ExportColumnsModal: () => null,
}));
vi.mock("@/components/export/ExportCartDrawer", () => ({
   ExportCartDrawer: () => null,
}));
vi.mock(
   "@/app/(home)/aeromedica/cartoes-saude/components/EditCartaoDrawer",
   () => ({ default: () => null })
);
vi.mock(
   "@/app/(home)/aeromedica/cartoes-saude/components/CartoesSaudeTableSkeleton",
   () => ({ default: () => <div data-testid="skeleton" /> })
);
vi.mock(
   "@/app/(home)/aeromedica/cartoes-saude/components/CartoesSaudeCardListSkeleton",
   () => ({ default: () => null })
);

import CartoesSaudePage from "@/app/(home)/aeromedica/cartoes-saude/page";
import {
   comitarEAguardar,
   escritas,
   reiniciar,
} from "../helpers/navegacaoPendente";

// `act` assíncrono: o consumidor da URL suspende enquanto a transição está
// pendente e o `act` síncrono deixaria o render seguinte para depois.
const clicar = (nome: RegExp) =>
   act(async () => {
      fireEvent.click(screen.getByRole("button", { name: nome }));
   });
const botao = (nome: RegExp) =>
   screen.getByRole("button", { name: nome }) as HTMLButtonElement;
const query = () => new URLSearchParams(escritas.at(-1)!.split("?")[1]);
// A lista de cards e a tabela ficam montadas juntas (uma é escondida por CSS).
const vazio = (t: string) => screen.queryAllByText(t).length > 0;

const COM_FILTROS = "Nenhum militar corresponde aos filtros aplicados.";
const SEM_FILTROS = "Nenhum militar cadastrado nesta organização.";

beforeEach(() => {
   consulta.placeholder = false;
   reiniciar();
});

afterEach(cleanup);

describe("cartões de saúde — estado vazio com a navegação pendente", () => {
   it("sem filtro na URL, o vazio é 'cadastrado'", () => {
      render(<CartoesSaudePage />);
      expect(vazio(SEM_FILTROS)).toBe(true);
   });

   it("Limpar não troca o texto do vazio antes do commit; depois dele, skeleton até a resposta", async () => {
      reiniciar("pg=1T&func=pil");
      const { rerender } = render(<CartoesSaudePage />);
      expect(vazio(COM_FILTROS)).toBe(true);

      await clicar(/Limpar filtros/);

      // Os controles já estão limpos, mas a lista em tela segue a do filtro
      // antigo: dizer "cadastrado" aqui seria mentira.
      expect(botao(/^Filtros/).textContent).not.toMatch(/\d/);
      expect(vazio(COM_FILTROS)).toBe(true);
      expect(vazio(SEM_FILTROS)).toBe(false);

      // A URL comita e a consulta nova ainda não respondeu (o dado anterior,
      // vazio, segue como placeholder).
      consulta.placeholder = true;
      await comitarEAguardar();
      expect(screen.getAllByTestId("skeleton").length).toBeGreaterThan(0);
      expect(vazio(COM_FILTROS)).toBe(false);
      expect(vazio(SEM_FILTROS)).toBe(false);

      consulta.placeholder = false;
      rerender(<CartoesSaudePage />);
      expect(screen.queryAllByTestId("skeleton")).toHaveLength(0);
      expect(vazio(SEM_FILTROS)).toBe(true);
   });
});

describe("cartões de saúde — 'Não Trip.' a partir de uma URL sem filtro", () => {
   // Os seletores de lista só se distinguem pelo texto de espera (o rótulo
   // some quando há escolha): guardar o elemento antes de escolher.
   const seletor = (placeholder: string) =>
      screen.getByText(placeholder).closest("button") as HTMLButtonElement;

   // Abre a lista, marca a opção e a fecha de novo.
   async function escolher(trigger: HTMLButtonElement, opcao: string) {
      await act(async () => void fireEvent.click(trigger));
      await act(
         async () =>
            void fireEvent.click(screen.getByRole("option", { name: opcao }))
      );
      await act(async () => void fireEvent.click(trigger));
   }

   it("função escolhida e 'Não Trip.' antes do commit: o seletor de função volta ao vazio na hora e depois do commit, numa escrita", async () => {
      render(<CartoesSaudePage />);
      const funcao = seletor("Função");

      await escolher(funcao, "Piloto");
      expect(funcao.textContent).toContain("Piloto");
      expect(escritas).toHaveLength(1);

      await clicar(/Não Trip\./);

      // A transição da escolha da função segue pendente: o resíduo dela não
      // segura o seletor no valor antigo.
      expect(funcao.textContent).toBe("Função");
      expect(botao(/Não Trip\./).getAttribute("aria-pressed")).toBe("true");
      expect(escritas).toHaveLength(2);
      expect(query().get("trip")).toBe("naoTrip");
      expect(query().has("func")).toBe(false);

      await comitarEAguardar();
      expect(funcao.textContent).toBe("Função");
      expect(botao(/Não Trip\./).getAttribute("aria-pressed")).toBe("true");
   });

   it("função e P/G escolhidos e Limpar antes do commit: os seletores voltam ao vazio na hora e depois do commit", async () => {
      render(<CartoesSaudePage />);
      const funcao = seletor("Função");
      const pg = seletor("P/G");

      await escolher(funcao, "Piloto");
      await escolher(pg, "Ten Brig");
      expect(botao(/^Filtros/).textContent).toContain("(2)");
      expect(pg.textContent).toBe("Ten Brig");

      await clicar(/Limpar filtros/);
      expect(funcao.textContent).toBe("Função");
      expect(pg.textContent).toBe("P/G");
      expect(botao(/^Filtros/).textContent).not.toMatch(/\d/);

      await comitarEAguardar();
      expect(funcao.textContent).toBe("Função");
      expect(pg.textContent).toBe("P/G");
   });
});

describe("cartões de saúde — barra de KPIs com 0 resultados", () => {
   // Os quinze contadores se anunciam como "<DOC>: <status>, <n> — filtrar".
   const contadores = () =>
      screen.queryAllByRole("button", { name: /^CEMAL:/ });

   it("sem filtro na URL (org vazia), a barra fica oculta", () => {
      render(<CartoesSaudePage />);
      expect(contadores()).toHaveLength(0);
   });

   it.each(["search=zzzz", "pg=1T", "func=pil", "trip=todos", "trip=naoTrip"])(
      "com filtro de servidor na URL (%s), a barra fica zerada e sem recorte a plantar",
      (q) => {
         reiniciar(q);
         render(<CartoesSaudePage />);
         const cemal = contadores();
         expect(cemal).toHaveLength(5);
         for (const b of cemal) {
            expect(b.textContent).toMatch(/0$/);
            expect(b.getAttribute("aria-disabled")).toBe("true");
         }
      }
   );

   it("o recorte de validade ativo continua clicável para desligar", () => {
      reiniciar("search=zzzz&status=expired&doc=cemal");
      render(<CartoesSaudePage />);
      const ativo = screen.getByRole("button", {
         pressed: true,
         name: /^CEMAL:/,
      });
      expect(ativo.hasAttribute("aria-disabled")).toBe(false);
   });

   it("placeholder vazio (troca de filtro, Limpar): skeleton no lugar da barra, sem sumir nem mostrar os zeros da consulta anterior", () => {
      consulta.placeholder = true;
      render(<CartoesSaudePage />);
      expect(contadores()).toHaveLength(0);
      expect(
         screen.getByText(/Carregando resumo dos cartões de saúde/)
      ).toBeTruthy();
   });
});
