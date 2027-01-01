// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   render,
   renderHook,
   screen,
   fireEvent,
   waitFor,
   within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
   compararComMedia,
   eixoHoras,
   getDateBadgeClasses,
   getDateTooltip,
   getDsvBadgeClasses,
} from "@/app/(home)/estatistica/sebo/utils";
import { useSeboFilters } from "@/app/(home)/estatistica/sebo/hooks/useSeboFilters";
import SeboPage from "@/app/(home)/estatistica/sebo/page";
import { seboKeys } from "@/hooks/queries/useSebo";
import type { SeboTripItem } from "services/routes/estatistica/sebo";

const mocks = vi.hoisted(() => ({
   getSebo: vi.fn(),
   funcoes: vi.fn(),
}));
vi.mock("services/routes/estatistica/sebo", () => ({ getSebo: mocks.getSebo }));
vi.mock("@/hooks/queries/useFuncoes", () => ({ useFuncoes: mocks.funcoes }));

/** Catálogo da organização, como o hook o entrega. */
function catalogo(cods = ["pil", "mc"], extra = {}) {
   const funcoes = cods.map((cod) => ({ cod }));
   return {
      funcoes: [...funcoes, { cod: "md" }],
      principais: funcoes,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
      ...extra,
   };
}

/** Largura da janela, em rem, que o `matchMedia` de teste enxerga. */
let larguraRem = 90;

beforeEach(() => {
   larguraRem = 90;
   mocks.funcoes.mockReturnValue(catalogo());
   vi.stubGlobal("matchMedia", (query: string) => ({
      matches: larguraRem >= Number(/\d+/.exec(query)![0]),
      addEventListener: () => {},
      removeEventListener: () => {},
   }));
});

const trip: SeboTripItem = {
   trip_id: 1,
   p_g: "CAP",
   trig: "ABC",
   nome_guerra: "Pessoa",
   func: "mc",
   oper: "op",
   active: true,
   elegivel_desadaptacao: true,
   voo: { h_ano: 60, dsv: 35, data_ult_voo: null },
   cartoes: {
      cemal: null,
      tovn: null,
      imae: null,
      crm: null,
      val_pass: null,
      val_visa: null,
      cvi: null,
      ptai: null,
   },
};

afterEach(() => {
   cleanup();
   localStorage.clear();
   vi.useRealTimers();
   vi.unstubAllEnvs();
   vi.unstubAllGlobals();
   vi.resetAllMocks();
});

describe("Sebo — validade e conteúdo externo", () => {
   it("mantém o cartão válido no vencimento e alerta até 60 dias", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 8, 25, 12));
      expect(getDateBadgeClasses("2026-09-25")).toContain("bg-yellow");
      expect(getDateTooltip("2026-09-25", "CVI")).toContain("vence hoje");
      expect(getDateBadgeClasses("2026-11-24")).toContain("bg-yellow");
      // Em dia fica sem fundo: só a exceção ganha badge preenchido.
      expect(getDateBadgeClasses("2026-11-25")).not.toMatch(/\bbg-/);
      expect(getDateBadgeClasses("2026-09-24")).toContain("bg-red");
   });
   it("dá ao inativo a mesma caixa do badge, sem cor nem cursor de tooltip", () => {
      const caixa = ["inline-block", "rounded", "px-1.5", "py-0.5"];
      const neutro = getDateBadgeClasses("2020-01-01", true).split(" ");
      expect(neutro).toEqual(expect.arrayContaining(caixa));
      expect(neutro).not.toContain("cursor-help");
      expect(neutro.some((c) => c.startsWith("bg-"))).toBe(false);
      // O badge acompanhado mantém a mesma caixa e o cursor do tooltip.
      const vencido = getDateBadgeClasses("2020-01-01").split(" ");
      expect(vencido).toEqual(
         expect.arrayContaining([...caixa, "cursor-help"])
      );
   });
   it("não deixa a classe branca disputar a cor de alerta", () => {
      expect(getDsvBadgeClasses(35).split(" ")).not.toContain("text-white");
   });
   it("só preenche o DSV fora da faixa normal", () => {
      expect(getDsvBadgeClasses(30)).not.toMatch(/\bbg-/);
      expect(getDsvBadgeClasses(31)).toContain("bg-yellow");
      expect(getDsvBadgeClasses(46)).toContain("bg-red");
   });
   it("compara as horas com a média, sem dividir por zero", () => {
      expect(compararComMedia(211, 100)).toBe("111% acima da média");
      expect(compararComMedia(40, 100)).toBe("60% abaixo da média");
      expect(compararComMedia(100, 100)).toBe("na média");
      expect(compararComMedia(0, 0)).toBe("na média");
   });
   it("marca o eixo em horas cheias, cobrindo barras e tolerância", () => {
      expect(eixoHoras([15035], 7113, 25)).toEqual({
         max: 18000,
         passo: 3000,
      });
      expect(eixoHoras([0], 0, 25)).toEqual({ max: 60, passo: 60 });
   });
});

function renderFilters() {
   const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   });
   const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
   );
   return { ...renderHook(() => useSeboFilters(), { wrapper }), client };
}

describe("Sebo — filtros e falhas", () => {
   it("esvazia o resultado ao desligar todas as operacionalidades, inclusive com cache preenchido", async () => {
      mocks.getSebo.mockResolvedValue([trip]);
      const { result } = renderFilters();
      await waitFor(() => expect(result.current.trips).toHaveLength(1));
      act(() => {
         result.current.opers[0].set(false);
         result.current.opers[1].set(false);
         result.current.opers[2].set(false);
         result.current.opers[3].set(false);
      });
      await waitFor(() => expect(result.current.trips).toHaveLength(0));
      act(() => result.current.opers[1].set(true));
      await waitFor(() => expect(result.current.trips).toHaveLength(1));
   });
   it("expõe a falha inicial para diferenciá-la de resultado vazio", async () => {
      mocks.getSebo.mockRejectedValue(new Error("Servidor indisponível"));
      const { result } = renderFilters();
      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(result.current.trips).toHaveLength(0);
   });
});

function renderPage() {
   const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   });
   render(
      <QueryClientProvider client={client}>
         <SeboPage />
      </QueryClientProvider>
   );
   return client;
}

describe("Sebo — comportamento da página", () => {
   it("mostra erro com nova tentativa em vez de orientar a mudar filtros", async () => {
      mocks.getSebo
         .mockRejectedValueOnce(new Error("Indisponível"))
         .mockResolvedValueOnce([trip]);
      renderPage();
      const retry = await screen.findByRole("button", {
         name: "Tentar novamente",
      });
      expect(screen.queryByText("Nenhum resultado encontrado")).toBeNull();
      fireEvent.click(retry);
      expect(await screen.findByText("Pessoa")).not.toBeNull();
   });
   it("preserva dados e seleção por pessoa após refetch, reordenação e erro", async () => {
      const second = {
         ...trip,
         trip_id: 2,
         trig: "DEF",
         nome_guerra: "Segunda pessoa",
         voo: { ...trip.voo, h_ano: 30 },
      };
      mocks.getSebo.mockResolvedValueOnce([trip, second]);
      const client = renderPage();
      const row = (await screen.findByText("Segunda pessoa")).closest("tr")!;
      fireEvent.keyDown(row, { key: "Enter" });
      expect(row.getAttribute("aria-current")).toBe("true");
      let resolve!: (data: SeboTripItem[]) => void;
      mocks.getSebo.mockImplementationOnce(
         () =>
            new Promise<SeboTripItem[]>((done) => {
               resolve = done;
            })
      );
      let fetching!: Promise<void>;
      act(() => {
         fetching = client.refetchQueries({ queryKey: seboKeys.all });
      });
      expect(
         screen
            .getByText("Segunda pessoa")
            .closest("[aria-busy]")
            ?.getAttribute("aria-busy")
      ).toBe("false");
      await act(async () => {
         resolve([second, trip]);
         await fetching;
      });
      await waitFor(() =>
         expect(
            screen
               .getByText("Segunda pessoa")
               .closest("tr")
               ?.getAttribute("aria-current")
         ).toBe("true")
      );
      mocks.getSebo.mockRejectedValueOnce(new Error("Indisponível"));
      await act(async () => {
         await client.refetchQueries({ queryKey: seboKeys.all });
      });
      expect(
         await screen.findByRole("button", { name: "Tentar novamente" })
      ).not.toBeNull();
      expect(screen.getByText("Segunda pessoa")).not.toBeNull();
   });
   it("no ano anterior troca o DSV pelo último voo e esconde os cartões, que voltam no ano corrente", async () => {
      // Só o relógio é falso: em 2027 o seletor já oferece 2026 como anterior.
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date(2027, 2, 10, 12));
      const anterior: SeboTripItem = {
         ...trip,
         active: false,
         voo: { h_ano: 60, dsv: null, data_ult_voo: "2026-11-20" },
      };
      mocks.getSebo.mockImplementation(async ({ ano }) =>
         ano === 2026 ? [anterior] : [trip]
      );
      renderPage();
      await screen.findByText("Pessoa");
      expect(screen.getByRole("columnheader", { name: "DSV" })).not.toBeNull();
      expect(
         screen.getByRole("columnheader", { name: "CEMAL" })
      ).not.toBeNull();
      expect(screen.getByRole("group", { name: "Cartões" })).not.toBeNull();

      fireEvent.change(screen.getByLabelText("Ano"), {
         target: { value: "2026" },
      });
      expect(
         await screen.findByRole("columnheader", { name: "ÚLT. VOO" })
      ).not.toBeNull();
      expect(await screen.findByText("20/11/26")).not.toBeNull();
      // Num ano anterior a lista já é só de quem voou: sem selo de inativo.
      expect(screen.queryByText("inativo")).toBeNull();
      expect(screen.queryByRole("columnheader", { name: "DSV" })).toBeNull();
      expect(screen.queryByRole("columnheader", { name: "CEMAL" })).toBeNull();
      expect(screen.queryByRole("group", { name: "Cartões" })).toBeNull();

      fireEvent.change(screen.getByLabelText("Ano"), {
         target: { value: "2027" },
      });
      expect(
         await screen.findByRole("columnheader", { name: "CEMAL" })
      ).not.toBeNull();
      expect(screen.getByRole("group", { name: "Cartões" })).not.toBeNull();
   });
   it("às 21h de 31/12 em Brasília já abre no ano novo, que é o do dia Zulu", async () => {
      vi.stubEnv("TZ", "America/Sao_Paulo");
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date("2027-01-01T00:36:00Z"));
      expect(new Date().getFullYear()).toBe(2026);
      mocks.getSebo.mockResolvedValue([trip]);
      renderPage();

      const ano = (await screen.findByLabelText("Ano")) as HTMLSelectElement;
      expect(ano.value).toBe("2027");
      expect([...ano.options].map((o) => o.value)).toEqual(["2027", "2026"]);
      expect(await screen.findByText(/DSV: dias sem voar/)).toBeTruthy();
      expect(mocks.getSebo.mock.calls[0][0]).toMatchObject({ ano: 2027 });

      // 2026, ainda o ano local, já é ano anterior
      fireEvent.change(ano, { target: { value: "2026" } });
      expect(
         await screen.findByRole("columnheader", { name: "ÚLT. VOO" })
      ).toBeTruthy();
   });
   it("só troca para o modo de ano anterior quando os dados daquele ano chegam", async () => {
      vi.useFakeTimers({ toFake: ["Date"] });
      vi.setSystemTime(new Date(2027, 2, 10, 12));
      let liberar2026: (v: SeboTripItem[]) => void = () => {};
      mocks.getSebo.mockImplementation(({ ano }) =>
         ano === 2026
            ? new Promise<SeboTripItem[]>((resolve) => {
                 liberar2026 = resolve;
              })
            : Promise.resolve([trip])
      );
      renderPage();
      await screen.findByText("Pessoa");

      fireEvent.change(screen.getByLabelText("Ano"), {
         target: { value: "2026" },
      });
      // A lista de 2027 continua na tela até a de 2026 chegar: o modo também.
      await waitFor(() =>
         expect(mocks.getSebo).toHaveBeenCalledWith(
            expect.objectContaining({ ano: 2026 }),
            expect.anything()
         )
      );
      expect(screen.getByRole("columnheader", { name: "DSV" })).not.toBeNull();
      expect(
         screen.getByRole("columnheader", { name: "CEMAL" })
      ).not.toBeNull();
      expect(
         screen.queryByRole("columnheader", { name: "ÚLT. VOO" })
      ).toBeNull();

      act(() =>
         liberar2026([
            {
               ...trip,
               voo: { h_ano: 60, dsv: null, data_ult_voo: "2026-11-20" },
            },
         ])
      );
      expect(
         await screen.findByRole("columnheader", { name: "ÚLT. VOO" })
      ).not.toBeNull();
      expect(screen.queryByRole("columnheader", { name: "CEMAL" })).toBeNull();
   });
   it("sem o gráfico na página, o botão não aponta para ele", async () => {
      mocks.getSebo.mockReturnValue(new Promise(() => {}));
      renderPage();
      const botao = screen.getByRole("button", { name: "Gráfico" });
      expect(botao.getAttribute("aria-controls")).toBeNull();
      expect(document.getElementById("sebo-grafico")).toBeNull();
   });
   it("alterna o gráfico pelo botão e guarda a preferência", async () => {
      mocks.getSebo.mockResolvedValue([trip]);
      renderPage();
      await screen.findByText("Pessoa");
      const botao = screen.getByRole("button", { name: "Gráfico" });
      expect(botao.getAttribute("aria-controls")).toBe("sebo-grafico");
      expect(botao.getAttribute("aria-pressed")).toBe("true");
      expect(document.getElementById("sebo-grafico")).not.toBeNull();

      fireEvent.click(botao);
      expect(botao.getAttribute("aria-pressed")).toBe("false");
      expect(botao.getAttribute("aria-controls")).toBeNull();
      expect(document.getElementById("sebo-grafico")).toBeNull();
      // As médias continuam à vista, e a linha deixa de ser interativa.
      expect(screen.getByText("Média")).not.toBeNull();
      const linha = screen.getByText("Pessoa").closest("tr")!;
      expect(linha.getAttribute("tabindex")).toBeNull();
      expect(linha.getAttribute("aria-current")).toBeNull();
      expect(localStorage.getItem("estatistica.seboMostrarGrafico")).toBe(
         "false"
      );
   });
   it("marca com texto o tripulante inativo, e só ele, sem alerta nas datas dele", async () => {
      const vencido = { ...trip.cartoes, cemal: "2020-01-01" };
      mocks.getSebo.mockResolvedValue([
         { ...trip, cartoes: vencido },
         {
            ...trip,
            trip_id: 2,
            nome_guerra: "Inativa",
            active: false,
            voo: { h_ano: 60, dsv: 80, data_ult_voo: "2026-09-20" },
            cartoes: vencido,
         },
      ]);
      renderPage();
      const row = (await screen.findByText("Inativa")).closest("tr")!;
      // O cartão do inativo perde o tooltip de vencimento; o do DSV (data do
      // último voo) fica.
      expect(row.textContent).not.toMatch(/vencido há|não informado/);
      const dicas = row.querySelectorAll(".sr-only");
      expect(dicas).toHaveLength(1);
      expect(dicas[0].textContent).toContain("20/09/26");
      expect(row.textContent).toContain("inativo");
      // O acompanhamento acabou: DSV alto e cartão vencido ficam sem cor.
      expect(row.innerHTML).not.toMatch(/bg-(red-600|yellow-400|slate-200)/);
      const ativa = screen.getByText("Pessoa").closest("tr")!;
      expect(ativa.textContent).not.toContain("inativo");
      expect(ativa.innerHTML).toMatch(/bg-yellow-400/);
      expect(ativa.innerHTML).toMatch(/bg-red-600/);
      expect(ativa.textContent).toMatch(/vencido há/);
   });
   it("tira a cor do DSV de quem não desadapta, mas mantém a dos cartões", async () => {
      const vencido = { ...trip.cartoes, cemal: "2020-01-01" };
      mocks.getSebo.mockResolvedValue([
         { ...trip, voo: { h_ano: 60, dsv: 80, data_ult_voo: null } },
         {
            ...trip,
            trip_id: 2,
            nome_guerra: "Aluna",
            oper: "al",
            elegivel_desadaptacao: false,
            voo: { h_ano: 30, dsv: 81, data_ult_voo: null },
            cartoes: vencido,
         },
         {
            ...trip,
            trip_id: 3,
            nome_guerra: "Novata",
            oper: "al",
            elegivel_desadaptacao: false,
            voo: { h_ano: 0, dsv: null, data_ult_voo: null },
         },
      ]);
      renderPage();
      const row = (await screen.findByText("Aluna")).closest("tr")!;
      // Ativa: não é o selo de inativo que tira a cor.
      expect(row.textContent).not.toContain("inativo");
      expect(within(row).getByText("81").className).not.toMatch(/bg-/);
      // Nem o cinza de "nunca voou": decisão do usuário em 2026-12-12.
      const novata = screen.getByText("Novata").closest("tr")!;
      expect(within(novata).getByText("—").className).not.toMatch(/bg-/);
      // Cartão vencido continua alertando: a isenção é só da recência.
      expect(row.innerHTML).toMatch(/bg-red-600/);
      const ativa = screen.getByText("Pessoa").closest("tr")!;
      expect(within(ativa).getByText("80").className).toMatch(/bg-red-600/);
   });
});

describe("Sebo — filtros, gráfico e celular", () => {
   const botao = (nome: string) => screen.getByRole("button", { name: nome });
   const ultimaConsulta = () => mocks.getSebo.mock.lastCall![0];
   const escolherFuncao = (value: string) =>
      fireEvent.change(screen.getByLabelText("Função"), {
         target: { value },
      });

   it("oferece O3 só ao piloto, envia a posição e desliga ao trocar de função", async () => {
      mocks.getSebo.mockResolvedValue([trip]);
      renderPage();
      await screen.findByText("Pessoa");
      expect(screen.queryByRole("group", { name: "OE" })).toBeNull();

      escolherFuncao("pil");
      fireEvent.click(botao("O3"));
      await waitFor(() => expect(ultimaConsulta().pos).toEqual(["O3"]));
      expect(botao("O3").getAttribute("aria-pressed")).toBe("true");

      escolherFuncao("mc");
      await waitFor(() => expect(ultimaConsulta().func).toBe("mc"));
      expect(ultimaConsulta().pos).toBeUndefined();
      escolherFuncao("pil");
      expect(botao("O3").getAttribute("aria-pressed")).toBe("false");
   });
   it("lista só as siglas das não esporádicas e troca a guardada fora delas pela primeira", async () => {
      localStorage.setItem("estatistica.seboFunc", JSON.stringify("md"));
      mocks.getSebo.mockResolvedValue([trip]);
      renderPage();
      await screen.findByText("Pessoa");
      const funcao = screen.getByLabelText("Função") as HTMLSelectElement;
      expect([...funcao.options].map((o) => o.text)).toEqual(["PIL", "MC"]);
      expect(funcao.value).toBe("pil");
      expect(ultimaConsulta().func).toBe("pil");
      expect(mocks.getSebo).toHaveBeenCalledTimes(1);
   });
   it("segue com a função guardada e avisa quando o catálogo falha", async () => {
      const refetch = vi.fn();
      mocks.funcoes.mockReturnValue(catalogo([], { isError: true, refetch }));
      mocks.getSebo.mockResolvedValue([trip]);
      renderPage();
      await screen.findByText("Pessoa");
      expect(ultimaConsulta().func).toBe("mc");
      expect(
         screen.getByText("Não foi possível carregar as funções")
      ).not.toBeNull();
      fireEvent.click(botao("Tentar novamente"));
      expect(refetch).toHaveBeenCalled();
      // Relendo o catálogo, a lista carregada continua na tela.
      mocks.funcoes.mockReturnValue(catalogo([], { isLoading: true }));
      fireEvent.click(botao("Gráfico"));
      expect(screen.getByText("Pessoa")).not.toBeNull();
      expect(screen.queryByRole("status")).toBeNull();
   });
   it("espera o catálogo antes da primeira consulta", () => {
      mocks.funcoes.mockReturnValue(catalogo([], { isLoading: true }));
      renderPage();
      expect(screen.getByRole("status")).not.toBeNull();
      expect(mocks.getSebo).not.toHaveBeenCalled();
   });
   it("no tablet leva os filtros para o painel e mantém as médias", async () => {
      larguraRem = 64;
      mocks.getSebo.mockResolvedValue([trip]);
      renderPage();
      await screen.findByText("Pessoa");
      expect(screen.getByText("Média")).not.toBeNull();
      expect(screen.queryByRole("group", { name: "Cartões" })).toBeNull();
      fireEvent.click(
         screen.getByRole("button", { name: /^Filtros:\s*IN, OP, BA$/ })
      );
      expect(
         within(await screen.findByRole("dialog")).getByRole("group", {
            name: "Cartões",
         })
      ).not.toBeNull();
   });
   it("no celular mostra só a tabela, com o resumo, o painel e o Limpar", async () => {
      larguraRem = 22;
      localStorage.setItem("estatistica.seboFunc", JSON.stringify("pil"));
      mocks.getSebo.mockResolvedValue([trip]);
      renderPage();
      await screen.findByText("Pessoa");
      expect(screen.queryByText("Média")).toBeNull();
      expect(document.getElementById("sebo-grafico")).toBeNull();
      expect(
         screen.getByText("Pessoa").closest("tr")!.getAttribute("tabindex")
      ).toBeNull();
      expect(screen.queryByRole("group", { name: "Cartões" })).toBeNull();

      fireEvent.click(
         screen.getByRole("button", { name: /^Filtros:\s*IN, PO, PB$/ })
      );
      const painel = within(await screen.findByRole("dialog"));
      const limpar = painel.getByRole("button", { name: "Limpar" });
      expect(limpar.hasAttribute("disabled")).toBe(true);
      expect(
         painel.getByRole("button", { name: "Ver 1 tripulante" })
      ).not.toBeNull();
      for (const nome of ["O3", "AL", "IN", "PASS"])
         fireEvent.click(painel.getByRole("button", { name: nome }));
      // Com o painel aberto, o botão atrás dele sai da árvore acessível.
      expect(document.body.textContent).toContain("PO, PB, AL, O3");

      fireEvent.click(limpar);
      expect(document.body.textContent).toContain("IN, PO, PB");
      for (const [nome, ligado] of [
         ["IN", "true"],
         ["AL", "false"],
         ["O3", "false"],
         ["PASS", "false"],
         ["CEMAL", "true"],
      ])
         expect(
            painel
               .getByRole("button", { name: nome })
               .getAttribute("aria-pressed")
         ).toBe(ligado);
   });
   it("diz onde o selecionado está na média e seleciona pelo clique na barra", async () => {
      mocks.getSebo.mockResolvedValue([
         trip,
         {
            ...trip,
            trip_id: 2,
            trig: "DEF",
            nome_guerra: "Segunda",
            voo: { ...trip.voo, h_ano: 20 },
         },
      ]);
      renderPage();
      await screen.findByText("Pessoa");
      const grafico = document.getElementById("sebo-grafico")!;
      expect(grafico.textContent).toContain("ABC 01:00, 50% acima da média");

      fireEvent.click(grafico.querySelector('[data-barra="2"]')!);
      expect(grafico.textContent).toContain("DEF 00:20, 50% abaixo da média");
      expect(
         screen.getByText("Segunda").closest("tr")!.getAttribute("aria-current")
      ).toBe("true");
      // O desenho não cria paradas de Tab.
      expect(grafico.querySelectorAll("[tabindex], button")).toHaveLength(0);
   });
});
