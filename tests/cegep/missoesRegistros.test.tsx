// @vitest-environment jsdom

// Lista de Registros de /cegep/missoes: janela de filtros abaixo de `lg`, link
// da missão, selo do militar, Nº da Ordem, página além do fim e alternador.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   within,
} from "@testing-library/react";
import {
   comitarEAguardar,
   escritas,
   reiniciar,
} from "../helpers/navegacaoPendente";

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/cegep/missoes"
   )
);

const consultas = vi.hoisted(() => ({ missoes: vi.fn() }));
vi.mock("@/hooks/queries/useMissoes", () => ({
   useMissoes: consultas.missoes,
   useMissoesPendentes: () => ({
      data: undefined,
      isError: false,
      isFetching: false,
      refetch: () => {},
   }),
}));
vi.mock("@/hooks/queries/useEtiquetasMissoes", () => {
   const resultado = {
      data: [],
      isError: false,
      isFetching: false,
      refetch: () => {},
   };
   return { useEtiquetasMissoes: () => resultado };
});

import { RegisPage } from "@/app/(home)/cegep/missoes/registros/register";

const MISSAO = {
   id: 7,
   n_doc: "179",
   tipo_doc: "om",
   tipo: "opr",
   desc: "Apoio",
   obs: "",
   internacional: false,
   afast: "2026-12-12T20:35:00",
   regres: "2026-12-13T07:25:00",
   pernoites: [],
   etiquetas: [],
   users: [
      {
         id: 1,
         p_g: "cp",
         sit: "c",
         user: { nome_guerra: "BRUNO cesar" },
      },
   ],
};

const resposta = (extra: Record<string, unknown> = {}) => ({
   data: { items: [MISSAO], pages: 1, total: 37, page: 1, per_page: 20 },
   isLoading: false,
   isFetching: false,
   isPlaceholderData: false,
   isError: false,
   error: null,
   refetch: () => {},
   ...extra,
});

/** `false`: abaixo de `lg`. Chamada de novo, avisa quem assina a mudança. */
let telaLarga = true;
const assinantes = new Set<() => void>();
const tela = (larga: boolean) => {
   telaLarga = larga;
   window.matchMedia = (() => ({
      get matches() {
         return telaLarga;
      },
      addEventListener: (_: string, f: () => void) => assinantes.add(f),
      removeEventListener: (_: string, f: () => void) => assinantes.delete(f),
   })) as unknown as typeof window.matchMedia;
   assinantes.forEach((avisar) => avisar());
};

beforeEach(() => {
   // A tabela mede os selos com `ResizeObserver`, que o jsdom não tem.
   vi.stubGlobal(
      "ResizeObserver",
      class {
         observe() {}
         disconnect() {}
      }
   );
   tela(true);
   reiniciar();
   window.localStorage.clear();
   consultas.missoes.mockReturnValue(resposta());
});

afterEach(() => {
   cleanup();
   vi.restoreAllMocks();
   vi.unstubAllGlobals();
});

const clicar = (nome: string | RegExp) =>
   act(async () => {
      fireEvent.click(screen.getByRole("button", { name: nome }));
   });

describe("cegep/missoes registros — filtros abaixo de lg", () => {
   beforeEach(() => tela(false));

   it("a janela começa fechada mesmo com o painel gravado como aberto, e monta um só conjunto de campos", async () => {
      window.localStorage.setItem("missoes-filtros-expanded", "true");
      render(<RegisPage />);
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.getElementById("reg-n-ordem")).toBeNull();

      await clicar("Filtros");

      expect(screen.getByRole("dialog")).not.toBeNull();
      expect(document.querySelectorAll("#reg-n-ordem")).toHaveLength(1);
      expect(
         within(screen.getByRole("dialog")).getByRole("button", {
            name: "Ver 37 missões",
         })
      ).not.toBeNull();
   });

   it.each([
      ["busca em andamento", { isFetching: true }],
      ["resposta da consulta anterior", { isPlaceholderData: true }],
   ])("sem número: %s", async (_caso, extra) => {
      consultas.missoes.mockReturnValue(resposta(extra));
      render(<RegisPage />);
      await clicar("Filtros");

      expect(
         screen.getByRole("button", { name: "Ver missões" })
      ).not.toBeNull();
   });

   it("sem número enquanto o texto digitado não chegou à URL", async () => {
      render(<RegisPage />);
      await clicar("Filtros");

      await act(async () => {
         fireEvent.change(screen.getByLabelText("Militar"), {
            target: { value: "ana" },
         });
      });

      expect(
         screen.getByRole("button", { name: "Ver missões" })
      ).not.toBeNull();
   });

   it("Limpar zera os filtros numa escrita só", async () => {
      reiniciar("tipo=tal&n_doc=12");
      render(<RegisPage />);
      await clicar(/^Filtros/);

      await clicar("Limpar");

      expect(escritas).toHaveLength(1);
      expect(escritas[0]).toBe("/cegep/missoes");
   });
});

describe.each(["cards", "table"])(
   "cegep/missoes registros — link da missão (%s)",
   (modo) => {
      beforeEach(() => {
         window.localStorage.setItem("missoes-view-mode", `"${modo}"`);
      });

      const link = () => screen.getByRole("link", { name: /om 179/i });
      /** Cliques que chegam ao link, sem deixar o jsdom navegar. */
      const cliques = () => {
         const recebidos: MouseEvent[] = [];
         link().addEventListener("click", (e) => {
            recebidos.push(e as MouseEvent);
            e.preventDefault();
         });
         return recebidos;
      };
      const area = () =>
         link().closest(modo === "cards" ? "h3" : "td")!.parentElement!;

      it("é um link, o único ponto de Tab da missão", () => {
         render(<RegisPage />);
         expect(link().getAttribute("href")).toBe("/cegep/missoes/7");
         const item = link().closest(modo === "cards" ? "article" : "tr")!;
         expect(
            item.querySelectorAll(
               'a,button,input,[tabindex]:not([tabindex="-1"])'
            )
         ).toHaveLength(1);
      });

      it("clique fora do link o aciona, com o Ctrl", () => {
         render(<RegisPage />);
         const recebidos = cliques();

         fireEvent.click(area(), { ctrlKey: true });

         expect(recebidos).toHaveLength(1);
         expect(recebidos[0].ctrlKey).toBe(true);
      });

      it("quem selecionou um texto não navega", () => {
         render(<RegisPage />);
         const recebidos = cliques();
         vi.spyOn(window, "getSelection").mockReturnValue({
            toString: () => "Apoio",
         } as Selection);

         fireEvent.click(area());

         expect(recebidos).toHaveLength(0);
      });

      it("o selo do militar diz a situação além da cor", () => {
         render(<RegisPage />);
         const selo = screen.getAllByTitle("CP Bruno Cesar · Comissionado")[0];
         expect(selo.textContent).toBe("cp Bruno Cesar, Comissionado");
      });
   }
);

describe("cegep/missoes registros — Nº da Ordem", () => {
   it("aceita atalhos e navegação, e só os dígitos ficam no valor", async () => {
      render(<RegisPage />);
      const campo = screen.getByLabelText("Nº da Ordem") as HTMLInputElement;

      for (const tecla of [
         { key: "v", ctrlKey: true },
         { key: "a", ctrlKey: true },
         { key: "Home" },
         { key: "End" },
         { key: "Enter" },
      ]) {
         expect(fireEvent.keyDown(campo, tecla)).toBe(true);
      }
      await act(async () => {
         fireEvent.change(campo, { target: { value: "OM 17-9" } });
      });

      expect(campo.value).toBe("179");
   });
});

describe("cegep/missoes registros — página além do fim", () => {
   const alem = (extra = {}) =>
      resposta({
         data: { items: [], pages: 3, total: 50, page: 99, per_page: 20 },
         ...extra,
      });

   it("vai à última página, sem afirmar que não há missão", async () => {
      consultas.missoes.mockReturnValue(alem());
      reiniciar("page=99");
      render(<RegisPage />);

      expect(escritas).toEqual(["/cegep/missoes?page=3"]);
      expect(screen.queryByText("Nenhuma missão encontrada")).toBeNull();
      expect(screen.getByText("Carregando missões…")).not.toBeNull();
      await comitarEAguardar();
      expect(escritas).toHaveLength(1);
   });

   it("não decide com a resposta da consulta anterior", () => {
      consultas.missoes.mockReturnValue(alem({ isPlaceholderData: true }));
      reiniciar("page=99");
      render(<RegisPage />);

      expect(escritas).toHaveLength(0);
   });
});

describe("cegep/missoes registros — alternador", () => {
   it("informa qual modo está ativo", async () => {
      render(<RegisPage />);
      const estado = (nome: string) =>
         screen
            .getByRole("button", { name: nome })
            .getAttribute("aria-pressed");

      expect(estado("Ver em cards")).toBe("true");
      expect(estado("Ver em tabela")).toBe("false");

      await clicar("Ver em tabela");

      expect(estado("Ver em tabela")).toBe("true");
      expect(estado("Ver em cards")).toBe("false");
   });
});

describe("cegep/missoes registros — erro com a lista em tela", () => {
   it("mantém a lista e avisa", () => {
      consultas.missoes.mockReturnValue(resposta({ isError: true }));
      render(<RegisPage />);

      expect(screen.getByRole("link", { name: /om 179/i })).not.toBeNull();
      expect(
         screen.queryByText("Não foi possível carregar as missões")
      ).toBeNull();
      expect(
         screen.getByRole("button", { name: "Tentar novamente" })
      ).not.toBeNull();
   });
});

describe("cegep/missoes registros — janela: fechar, redimensionar e Esc", () => {
   beforeEach(() => tela(false));

   const dataEmPausa = async () => {
      render(<RegisPage />);
      await clicar("Filtros");
      const campo = screen.getByLabelText("Afastamento") as HTMLInputElement;
      await act(async () => {
         campo.focus();
         fireEvent.change(campo, { target: { value: "2026-10-01" } });
      });
      expect(escritas).toHaveLength(0);
   };

   it("fechar com a data ainda em pausa a grava", async () => {
      await dataEmPausa();

      await clicar("Ver 37 missões");

      expect(screen.queryByRole("dialog")).toBeNull();
      expect(escritas).toEqual(["/cegep/missoes?ini=2026-10-01"]);
   });

   it("alargar a tela fecha a janela, que não reabre ao estreitar", async () => {
      render(<RegisPage />);
      await clicar("Filtros");

      await act(async () => tela(true));
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.querySelectorAll("#reg-n-ordem")).toHaveLength(1);

      await act(async () => tela(false));
      expect(screen.queryByRole("dialog")).toBeNull();
   });

   it("alargar a tela com a data em pausa a grava", async () => {
      await dataEmPausa();

      await act(async () => tela(true));

      expect(escritas).toEqual(["/cegep/missoes?ini=2026-10-01"]);
   });

   it("Esc com o MultiSelect aberto fecha só a lista", async () => {
      render(<RegisPage />);
      await clicar("Filtros");
      await clicar("Tipo de Missão");
      const lista = screen.getByRole("listbox");

      await act(async () => {
         lista.focus();
         fireEvent.keyDown(lista, { key: "Escape" });
      });

      expect(screen.queryByRole("listbox")).toBeNull();
      expect(screen.queryByRole("dialog")).not.toBeNull();
   });
});

describe("cegep/missoes registros — Nº da Ordem com letra no meio", () => {
   it("o cursor fica onde estava", async () => {
      render(<RegisPage />);
      const campo = screen.getByLabelText("Nº da Ordem") as HTMLInputElement;
      const digitar = (valor: string, cursor: number) =>
         act(async () => {
            fireEvent.input(campo, {
               target: {
                  value: valor,
                  selectionStart: cursor,
                  selectionEnd: cursor,
               },
            });
         });
      await digitar("9155", 4);

      await digitar("9x155", 2);

      expect(campo.value).toBe("9155");
      expect(campo.selectionStart).toBe(1);
   });
});

describe("cegep/missoes registros — nome composto", () => {
   it("capitaliza também depois do hífen", () => {
      consultas.missoes.mockReturnValue(
         resposta({
            data: {
               items: [
                  {
                     ...MISSAO,
                     users: [
                        {
                           ...MISSAO.users[0],
                           user: { nome_guerra: "SAINT-CLAIR" },
                        },
                     ],
                  },
               ],
               pages: 1,
               total: 1,
            },
         })
      );
      render(<RegisPage />);

      expect(screen.getByTitle("CP Saint-Clair · Comissionado")).not.toBeNull();
   });
});
