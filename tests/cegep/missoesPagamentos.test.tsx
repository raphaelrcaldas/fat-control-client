// @vitest-environment jsdom

// Aba Pagamentos de /cegep/missoes: seleção da página, linha que abre o custo,
// janela de filtros abaixo de `lg` e Nº da Ordem (nas duas abas).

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
   irPara,
   reiniciar,
} from "../helpers/navegacaoPendente";

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/cegep/missoes"
   )
);

const consultas = vi.hoisted(() => ({
   pagamentos: vi.fn(),
   totais: vi.fn(),
   missoes: vi.fn(),
}));
vi.mock("@/hooks/queries/usePagamentos", () => ({
   usePagamentos: consultas.pagamentos,
   usePagamentosTotais: consultas.totais,
}));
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
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: ({ children }: { children: React.ReactNode }) => children,
}));

import { FilterPage } from "@/app/(home)/cegep/missoes/pagamentos/filterPage";
import { RegisPage } from "@/app/(home)/cegep/missoes/registros/register";

const registro = (id: number, sit: string, valor: number, diarias: number) => ({
   user_mis: {
      id,
      p_g: "cp",
      sit,
      user: { nome_guerra: `MILITAR ${id}` },
   },
   missao: {
      id: 100 + id,
      tipo_doc: "om",
      n_doc: id,
      desc: "apoio",
      afast: "2026-12-12T20:35:00",
      regres: "2026-12-13T07:25:00",
      dias: 2,
      diarias,
      valor_total: valor,
      situacao_custo: "ok",
      pernoites: [],
   },
});
const TRES = [
   registro(1, "c", 0.1, 1.5),
   registro(2, "d", 0.2, 2.5),
   registro(3, "g", 239.52, 0),
];

const resposta = (items = TRES, extra: Record<string, unknown> = {}) => ({
   data: { items, total: items.length, total_pages: 3, pages: 3 },
   isLoading: false,
   isFetching: false,
   isPlaceholderData: false,
   isError: false,
   error: null,
   refetch: () => {},
   ...extra,
});

const VALORES = {
   diarias: { quantidade: 40, valor: 50807.5, diarias: 124 },
   representacao: { quantidade: 17, valor: 9272.4 },
   comissionados: { quantidade: 79 },
   custo: { invalidos: 0, desatualizados: 0 },
};
const totais = (
   extra: Partial<typeof VALORES> = {},
   consulta: Record<string, unknown> = {}
) => ({
   data: { ...VALORES, ...extra },
   isError: false,
   isFetching: false,
   refetch: () => {},
   ...consulta,
});

/** Largura da tela em px; chamada de novo, avisa quem assina a mudança. */
let largura = 1280;
const assinantes = new Set<() => void>();
const tela = (px: number) => {
   largura = px;
   window.matchMedia = ((consulta: string) => ({
      get matches() {
         return largura >= parseFloat(consulta.split(":")[1]) * 16;
      },
      addEventListener: (_: string, f: () => void) => assinantes.add(f),
      removeEventListener: (_: string, f: () => void) => assinantes.delete(f),
   })) as unknown as typeof window.matchMedia;
   assinantes.forEach((avisar) => avisar());
};

beforeEach(() => {
   tela(1280);
   reiniciar();
   window.localStorage.clear();
   consultas.pagamentos.mockReturnValue(resposta());
   consultas.totais.mockReturnValue(totais());
   consultas.missoes.mockReturnValue({
      ...resposta([]),
      data: { items: [], pages: 3, total: 50, page: 3, per_page: 20 },
   });
});

afterEach(() => {
   cleanup();
   vi.useRealTimers();
   vi.restoreAllMocks();
});

const clicar = (elemento: Element) =>
   act(async () => {
      fireEvent.click(elemento);
   });
const botao = (nome: string | RegExp) =>
   screen.getByRole("button", { name: nome });
const caixa = (n: number) =>
   screen.getByRole("checkbox", {
      name: `Selecionar OM ${n} de CP Militar ${n}`,
   });
const todos = () => screen.getByRole("checkbox", { name: /Selecionar todos/ });
const marcadas = () =>
   [1, 2, 3].filter(
      (n) =>
         screen.queryByRole<HTMLInputElement>("checkbox", {
            name: new RegExp(`OM ${n} de`),
         })?.checked === true
   );
/** Texto da região viva com a soma. */
const soma = () =>
   document
      .querySelector('[aria-live="polite"][aria-atomic]')!
      .textContent!.replace(/\s+/g, " ");

describe.each([
   ["tabela", 1280],
   ["lista no celular", 360],
])("pagamentos — seleção (%s)", (_, px) => {
   beforeEach(() => tela(px));

   it("soma o marcado, em centavos e com vírgula", async () => {
      render(<FilterPage />);
      expect(soma()).toBe("");

      await clicar(caixa(1));
      await clicar(caixa(2));

      expect(soma()).toBe("2 selecionados nesta páginaR$ 0,304,0 diárias");
   });

   it("reserva de antemão o lugar da soma com a página toda marcada", async () => {
      render(<FilterPage />);
      const reserva = document.querySelector("[data-reserva]")!;
      const toda = "3 selecionados nesta páginaR$ 239,824,0 diárias";

      expect(reserva.getAttribute("aria-hidden")).toBe("true");
      expect(reserva.textContent!.replace(/\s+/g, " ")).toBe(toda);

      await clicar(caixa(1));
      expect(reserva.textContent!.replace(/\s+/g, " ")).toBe(toda);
      await clicar(todos());
      expect(soma()).toBe(toda);
   });

   it("lista recarregada mantém os marcados que seguem nela, com os valores novos", async () => {
      const { rerender } = render(<FilterPage />);
      await clicar(caixa(1));
      await clicar(caixa(2));

      consultas.pagamentos.mockReturnValue(
         resposta([registro(2, "d", 50, 3), TRES[2]])
      );
      rerender(<FilterPage />);
      expect(marcadas()).toEqual([2]);
      expect(soma()).toBe("1 selecionado nesta páginaR$ 50,003,0 diárias");

      // Quem saiu da lista não volta marcado.
      consultas.pagamentos.mockReturnValue(resposta());
      rerender(<FilterPage />);
      expect(marcadas()).toEqual([2]);
   });

   it.each([
      ["de página", "page=2"],
      ["de filtro", "sit=d"],
      ["de registros por página", "per_page=100"],
   ])("troca %s limpa", async (_caso, query) => {
      render(<FilterPage />);
      await clicar(todos());
      expect(marcadas()).toEqual([1, 2, 3]);

      await act(async () => irPara(query));

      expect(marcadas()).toEqual([]);
      expect(soma()).toBe("");
      // Voltar à consulta anterior não ressuscita a seleção.
      await act(async () => irPara(""));
      expect(marcadas()).toEqual([]);
   });

   it("'todos' tem três estados, saídos do que está marcado", async () => {
      render(<FilterPage />);
      const estado = () => todos().getAttribute("aria-checked");
      expect(estado()).toBe("false");

      await clicar(todos());
      expect(estado()).toBe("true");

      await clicar(caixa(2));
      expect(estado()).toBe("mixed");
      expect(marcadas()).toEqual([1, 3]);

      // Parcial: marca os que faltam, em vez de limpar.
      await clicar(todos());
      expect(estado()).toBe("true");
      await clicar(todos());
      expect(marcadas()).toEqual([]);

      for (const n of [1, 2, 3]) await clicar(caixa(n));
      expect(estado()).toBe("true");
   });

   it("o X limpa e devolve o foco ao 'todos'", async () => {
      render(<FilterPage />);
      await clicar(caixa(1));

      await clicar(botao("Limpar seleção"));

      expect(marcadas()).toEqual([]);
      expect(document.activeElement).toBe(todos());
   });
});

describe.each([
   ["tabela", 1280, "tr"],
   ["lista no celular", 360, "li"],
])("pagamentos — linha (%s)", (_, px, item) => {
   beforeEach(() => tela(px));

   const abrir = (n: number) =>
      botao(`Ver custo da OM ${n} de CP Militar ${n}`);
   const linha = (n: number) => abrir(n).closest(item)!;

   it("tem dois pontos de Tab: a caixa e o botão do custo", () => {
      render(<FilterPage />);
      const focaveis = linha(1).querySelectorAll(
         'a,button,input,[tabindex]:not([tabindex="-1"])'
      );
      expect(
         [...focaveis].filter((el) => el.getAttribute("tabindex") !== "-1")
      ).toHaveLength(2);
   });

   it("clique na linha abre o custo e o foco volta ao botão dela", async () => {
      render(<FilterPage />);

      await clicar(linha(1).querySelector("span")!);
      expect(screen.getByRole("dialog")).toBeTruthy();

      await clicar(botao("Fechar"));
      await act(() => new Promise((ok) => setTimeout(ok, 50)));
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.activeElement).toBe(abrir(1));
   });

   it("a caixa e a sobra em volta dela marcam sem abrir", async () => {
      render(<FilterPage />);

      await clicar(caixa(1));
      expect(marcadas()).toEqual([1]);
      await clicar(caixa(1).closest("label")!);
      expect(marcadas()).toEqual([]);

      expect(screen.queryByRole("dialog")).toBeNull();
   });

   it("marcar muda só a caixa: a linha não ganha fundo nem outro cinza", async () => {
      render(<FilterPage />);
      const classes = () =>
         [linha(3), ...linha(3).querySelectorAll("*")]
            .filter((el) => el !== caixa(3))
            .map((el) => el.getAttribute("class"));
      const antes = classes();

      await clicar(caixa(3));

      expect(marcadas()).toEqual([3]);
      expect(classes()).toEqual(antes);
   });

   it("quem selecionou um texto não abre", async () => {
      render(<FilterPage />);
      vi.spyOn(window, "getSelection").mockReturnValue({
         toString: () => "apoio",
      } as Selection);

      await clicar(linha(1).querySelector("span")!);

      expect(screen.queryByRole("dialog")).toBeNull();
   });

   it("a situação é só a letra, com o nome no title e para o leitor de tela", () => {
      render(<FilterPage />);
      const letra = within(linha(3) as HTMLElement).getByTitle("Grat Rep");
      expect(letra.textContent).toBe("GGrat Rep");
      expect(letra.className).not.toMatch(/\bbg-|\bborder/);
   });

   it("Grat Rep abre a janela, sem o total de diárias", async () => {
      render(<FilterPage />);

      await clicar(abrir(3));

      const janela = within(screen.getByRole("dialog"));
      expect(janela.queryByText("Diárias", { selector: "dt" })).toBeNull();
      expect(janela.getByText("Dias", { selector: "dt" })).toBeTruthy();
   });
});

describe.each([
   ["tabela", 1280, "tr"],
   ["lista no celular", 360, "li"],
])("pagamentos — lista da consulta anterior (%s)", (_, px, item) => {
   beforeEach(() => tela(px));

   it("não aceita marcação e não tira o foco da caixa", async () => {
      const { rerender } = render(<FilterPage />);
      caixa(1).focus();

      consultas.pagamentos.mockReturnValue(
         resposta(TRES, { isPlaceholderData: true })
      );
      rerender(<FilterPage />);

      expect(document.activeElement).toBe(caixa(1));
      for (const c of [caixa(1), todos()]) {
         expect(c.getAttribute("aria-disabled")).toBe("true");
         await clicar(c);
      }
      await clicar(caixa(2).closest("label")!);
      expect(marcadas()).toEqual([]);
      expect(soma()).toBe("");
   });
});

describe.each([
   ["tabela", 1280],
   ["lista no celular", 360],
])("pagamentos — totais do filtro (%s)", (_, px) => {
   beforeEach(() => tela(px));

   const regiao = () =>
      screen.queryByRole("region", { name: "Totais do filtro" });
   /** O texto que se vê: sem o que só reserva altura. */
   const texto = () => {
      const copia = regiao()!.cloneNode(true) as HTMLElement;
      copia.querySelectorAll('[aria-hidden="true"]').forEach((e) => e.remove());
      return copia.textContent!.replace(/\s+/g, " ");
   };
   const pedidos = () => consultas.totais.mock.calls.map(([f]) => f);
   const anuncio = () =>
      screen
         .getAllByRole("status")
         .map((e) => e.textContent)
         .join("");
   /** A forma do bloco, sem os textos. */
   const forma = () =>
      [...regiao()!.querySelectorAll("dl, dt, dd, p")]
         .map((e) => e.tagName)
         .join();

   it("mostra os dois valores, sem total, e o que fica de fora", () => {
      render(<FilterPage />);

      expect(texto()).toBe(
         "DiáriasR$ 50.807,5040 registros · 124,0 diárias" +
            "Gratificação de RepresentaçãoR$ 9.272,4017 registros" +
            "Valores de todos os registros do filtro, em todas as páginas, não só desta. Comissionados (79) não entram."
      );
   });

   it("singular, e sem a frase quando não há comissionado", () => {
      consultas.totais.mockReturnValue(
         totais({
            diarias: { quantidade: 1, valor: 10, diarias: 1 },
            representacao: { quantidade: 1, valor: 5 },
            comissionados: { quantidade: 0 },
         })
      );
      render(<FilterPage />);

      expect(texto()).toContain("1 registro · 1,0 diária");
      expect(texto()).toContain("R$ 5,001 registro");
      expect(texto()).not.toContain("Comissionados");
   });

   it("página e seleção não mudam os valores nem a consulta", async () => {
      render(<FilterPage />);
      const antes = texto();

      await clicar(caixa(2));
      await act(async () => irPara("page=2&per_page=100"));
      await clicar(todos());

      expect(texto()).toBe(antes);
      // Uma só chave: os filtros da lista, sem página nem limite.
      expect(new Set(pedidos().map((f) => JSON.stringify(f))).size).toBe(1);
      expect(pedidos()[0]).not.toHaveProperty("page");
      expect(pedidos()[0]).not.toHaveProperty("limit");
   });

   it("troca de filtro consulta de novo e mostra carregando", async () => {
      render(<FilterPage />);
      consultas.totais.mockReturnValue(
         totais({}, { data: undefined, isFetching: true })
      );

      await act(async () => irPara("sit=d"));

      expect(pedidos().at(-1)).toMatchObject({ sit: ["d"] });
      // Nem número do filtro anterior, nem o do lugar reservado.
      expect(texto()).toBe(
         "DiáriasGratificação de RepresentaçãoSomando o filtro inteiro…"
      );
      expect(regiao()!.getAttribute("aria-busy")).toBe("true");
   });

   it("só comissionados: uma frase, sem os indicadores", () => {
      consultas.totais.mockReturnValue(
         totais({
            diarias: { quantidade: 0, valor: 0, diarias: 0 },
            representacao: { quantidade: 0, valor: 0 },
         })
      );
      render(<FilterPage />);

      expect(texto()).toBe(
         "DiáriasR$ 0,000 registros · 0,0 diárias" +
            "Gratificação de RepresentaçãoR$ 0,000 registros" +
            "Os 79 registros do filtro são de comissionados, que não entram nestes valores."
      );
   });

   it("o bloco tem a mesma forma em todos os estados", () => {
      render(<FilterPage />);
      const normal = forma();
      const vazio = { quantidade: 0, valor: 0, diarias: 0 };

      for (const estado of [
         totais({}, { data: undefined, isFetching: true }),
         totais({ diarias: vazio, representacao: vazio }),
         totais({ custo: { invalidos: 1, desatualizados: 1 } }),
      ]) {
         cleanup();
         consultas.totais.mockReturnValue(estado);
         render(<FilterPage />);
         expect(forma()).toBe(normal);
      }
   });

   it("anuncia os valores, sem repetir ao trocar de página", async () => {
      consultas.totais.mockReturnValue(
         totais({}, { data: undefined, isFetching: true })
      );
      const { rerender } = render(<FilterPage />);
      expect(anuncio()).toBe("");

      consultas.totais.mockReturnValue(totais());
      rerender(<FilterPage />);
      const dito = anuncio();
      expect(dito).toContain("Diárias: R$\u00a050.807,50, 40 registros.");

      await act(async () => irPara("page=2"));
      expect(anuncio()).toBe(dito);
   });

   it("pede os totais já enquanto a lista carrega", () => {
      consultas.pagamentos.mockReturnValue(
         resposta(TRES, { data: undefined, isLoading: true })
      );
      render(<FilterPage />);

      expect(consultas.totais).toHaveBeenCalled();
      expect(regiao()).toBeNull();
   });

   it("refaz os totais só quando deixam de bater com a lista", async () => {
      const refetch = vi.fn();
      // Contam três linhas, como a lista.
      consultas.totais.mockReturnValue(
         totais(
            {
               diarias: { quantidade: 2, valor: 1, diarias: 1 },
               representacao: { quantidade: 1, valor: 1 },
               comissionados: { quantidade: 0 },
            },
            { refetch }
         )
      );
      const { rerender } = render(<FilterPage />);

      await act(async () => irPara("page=2"));
      await act(async () => irPara("sit=d"));
      expect(refetch).not.toHaveBeenCalled();

      // Outra pessoa gravou: a página seguinte volta com um total diferente.
      consultas.pagamentos.mockReturnValue(resposta([TRES[1], TRES[2]]));
      await act(async () => irPara("sit=d&page=2"));
      rerender(<FilterPage />);
      rerender(<FilterPage />);

      expect(refetch).toHaveBeenCalledTimes(1);
   });

   it("erro é só dos totais: tenta de novo e a lista segue", async () => {
      const refetch = vi.fn();
      consultas.totais.mockReturnValue(
         totais({}, { data: undefined, isError: true, refetch })
      );
      render(<FilterPage />);

      expect(screen.getByRole("alert").textContent).toContain(
         "Não foi possível somar o filtro"
      );
      await clicar(botao("Tentar de novo"));
      expect(refetch).toHaveBeenCalled();
      expect(caixa(1)).toBeTruthy();
   });

   it.each([
      [
         1,
         0,
         "Valores de todo o filtro, sem comissionados. 1 com custo inválido conta como zero.",
      ],
      [
         2,
         1,
         "Todo o filtro, sem comissionados. Custo inválido em 2 (contam como zero), desatualizado em 1.",
      ],
      [
         0,
         5,
         "Valores de todo o filtro, sem comissionados. 5 com custo desatualizado entram como gravados.",
      ],
   ])(
      "avisa o custo com problema (%i inválido, %i desatualizado)",
      (invalidos, desatualizados, aviso) => {
         consultas.totais.mockReturnValue(
            totais({ custo: { invalidos, desatualizados } })
         );
         render(<FilterPage />);

         expect(texto()).toContain(aviso);
         expect(regiao()!.querySelector("svg")).toBeTruthy();
      }
   );

   it("lista vazia não mostra totais", () => {
      consultas.pagamentos.mockReturnValue(resposta([]));
      render(<FilterPage />);

      expect(regiao()).toBeNull();
   });

   it("Nº da Ordem que não é número, vindo da URL, não vale", () => {
      reiniciar();
      irPara("n_doc=abc");
      render(<FilterPage />);

      expect(screen.queryByText("Nº abc")).toBeNull();
      expect(pedidos().at(-1).n_doc).toBeUndefined();
      expect(consultas.pagamentos.mock.lastCall![0].n_doc).toBeUndefined();
   });
});

// Só em tela larga: abaixo de `lg` os filtros são uma janela modal.
describe("pagamentos — lista de filtro aberta sobre a tabela", () => {
   it("o clique que fecha a lista de um filtro não abre o custo", async () => {
      render(<FilterPage />);
      await clicar(botao("Filtros"));
      await clicar(botao("Situação"));
      const alvo = () =>
         botao("Ver custo da OM 1 de CP Militar 1")
            .closest("tr")!
            .querySelector("span")!;
      const tocar = () =>
         act(async () => {
            fireEvent.pointerDown(alvo());
            fireEvent.mouseDown(alvo());
            fireEvent.click(alvo());
         });

      await tocar();
      expect(screen.queryByRole("listbox")).toBeNull();
      expect(screen.queryByRole("dialog")).toBeNull();

      await tocar();
      expect(screen.getByRole("dialog")).toBeTruthy();
   });
});

describe("pagamentos — cartão no leitor de tela", () => {
   it("o botão é descrito pela descrição da missão", () => {
      tela(360);
      render(<FilterPage />);

      const id = botao("Ver custo da OM 1 de CP Militar 1").getAttribute(
         "aria-describedby"
      )!;
      expect(document.getElementById(id)!.textContent).toBe("apoio");
   });
});

describe("pagamentos — filtros abaixo de lg", () => {
   beforeEach(() => tela(800));

   const abrirJanela = () => clicar(botao("Filtros"));

   it("monta um só conjunto de campos, na janela", async () => {
      render(<FilterPage />);
      expect(document.getElementById("pg-n-ordem")).toBeNull();

      await abrirJanela();

      expect(document.querySelectorAll("#pg-n-ordem")).toHaveLength(1);
      expect(botao("Ver 3 registros")).toBeTruthy();
   });

   it.each([
      ["busca em andamento", { isFetching: true }],
      ["resposta da consulta anterior", { isPlaceholderData: true }],
   ])("sem número: %s", async (_caso, extra) => {
      consultas.pagamentos.mockReturnValue(resposta(TRES, extra));
      render(<FilterPage />);
      await abrirJanela();

      expect(botao("Ver registros")).toBeTruthy();
   });

   it("alargar a tela fecha a janela gravando a data em digitação", async () => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      render(<FilterPage />);
      await abrirJanela();
      const campo = screen.getByLabelText("Afastamento de") as HTMLInputElement;
      await act(async () => {
         campo.focus();
         fireEvent.change(campo, { target: { value: "2026-10-01" } });
      });
      expect(escritas).toHaveLength(0);

      await act(async () => tela(1280));

      expect(screen.queryByRole("dialog")).toBeNull();
      expect(escritas).toEqual(["/cegep/missoes?ini=2026-10-01"]);
      await act(async () => tela(800));
      expect(screen.queryByRole("dialog")).toBeNull();
   });

   it("Esc com o MultiSelect aberto fecha só a lista", async () => {
      render(<FilterPage />);
      await abrirJanela();
      await clicar(botao("Situação"));
      const lista = screen.getByRole("listbox");

      await act(async () => {
         lista.focus();
         fireEvent.keyDown(lista, { key: "Escape" });
      });

      expect(screen.queryByRole("listbox")).toBeNull();
      expect(screen.queryByRole("dialog")).not.toBeNull();
   });
});

describe.each([
   ["registros", RegisPage],
   ["pagamentos", FilterPage],
])("%s — Nº da Ordem", (_, Pagina) => {
   const campo = () => screen.getByLabelText("Nº da Ordem") as HTMLInputElement;
   const digitar = (valor: string) =>
      act(async () => {
         fireEvent.change(campo(), { target: { value: valor } });
      });
   const pausa = () =>
      act(async () => {
         vi.advanceTimersByTime(1000);
      });

   beforeEach(() => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      reiniciar("page=3&n_doc=9");
   });

   it("caractere recusado não escreve na URL (a lista não volta à página 1)", async () => {
      render(<Pagina />);

      await digitar("9x");
      await pausa();

      expect(campo().value).toBe("9");
      expect(escritas).toEqual([]);
   });

   it("colar com letras grava só os dígitos", async () => {
      render(<Pagina />);

      await digitar("OM 17-9");
      await pausa();
      await comitarEAguardar();

      expect(campo().value).toBe("179");
      expect(escritas).toEqual(["/cegep/missoes?n_doc=179"]);
      expect(fireEvent.keyDown(campo(), { key: "v", ctrlKey: true })).toBe(
         true
      );
   });
});
