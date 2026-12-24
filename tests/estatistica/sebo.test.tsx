// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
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
   getDateBadgeClasses,
   getDateTooltip,
   getDsvBadgeClasses,
   renderSeboTooltip,
} from "@/app/(home)/estatistica/sebo/utils";
import { useSeboFilters } from "@/app/(home)/estatistica/sebo/hooks/useSeboFilters";
import SeboPage from "@/app/(home)/estatistica/sebo/page";
import { seboKeys } from "@/hooks/queries/useSebo";
import type { SeboTripItem } from "services/routes/estatistica/sebo";

const mocks = vi.hoisted(() => ({
   getSebo: vi.fn(),
}));
vi.mock("services/routes/estatistica/sebo", () => ({ getSebo: mocks.getSebo }));
vi.mock("next/dynamic", () => ({ default: () => () => null }));
vi.mock("@/app/(home)/estatistica/sebo/hooks/useSeboDesktop", () => ({
   useSeboDesktop: () => false,
}));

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
   vi.clearAllMocks();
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
      const caixa = ["inline-block", "rounded", "px-1.5", "py-1", "font-mono"];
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
   it("renderiza os campos do tooltip como texto sem criar elementos injetados", () => {
      const payload = '<img src=x onerror="alert(1)"> & \"teste\"';
      const container = document.createElement("div");
      container.innerHTML = renderSeboTooltip(
         { ...trip, trig: payload, nome_guerra: payload, oper: payload },
         "",
         "01:00"
      );
      expect(container.querySelector("img")).toBeNull();
      expect(container.textContent).toContain(payload.toUpperCase());
      container.innerHTML = renderSeboTooltip(undefined, payload, payload);
      expect(container.querySelector("img")).toBeNull();
      expect(container.textContent).toContain(payload);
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
         result.current.setOpIn(false);
         result.current.setOpOp(false);
         result.current.setOpBa(false);
         result.current.setOpAl(false);
      });
      await waitFor(() => expect(result.current.trips).toHaveLength(0));
      act(() => result.current.setOpOp(true));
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
      expect(screen.queryByText("INATIVO")).toBeNull();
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
      const botao = within(
         screen.getByRole("group", { name: "Gráfico" })
      ).getByRole("button", { name: "Ocultar" });
      expect(botao.getAttribute("aria-controls")).toBeNull();
      expect(botao.getAttribute("aria-expanded")).toBeNull();
      expect(document.getElementById("sebo-grafico")).toBeNull();
   });
   it("alterna o gráfico pelo painel e guarda a preferência", async () => {
      mocks.getSebo.mockResolvedValue([trip]);
      renderPage();
      await screen.findByText("Pessoa");
      const grafico = document.getElementById("sebo-grafico")!;
      const botao = within(
         screen.getByRole("group", { name: "Gráfico" })
      ).getByRole("button", { name: "Ocultar" });
      expect(botao.getAttribute("aria-controls")).toBe("sebo-grafico");
      expect(botao.getAttribute("aria-expanded")).toBe("true");
      expect(grafico.className).toContain("xl:block");

      fireEvent.click(botao);
      expect(
         screen
            .getByRole("button", { name: "Exibir" })
            .getAttribute("aria-expanded")
      ).toBe("false");
      expect(grafico.className).not.toContain("xl:block");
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
      const tooltips = within(row).getAllByTestId("flowbite-tooltip");
      expect(tooltips).toHaveLength(1);
      expect(tooltips[0].textContent).toContain("20/09/26");
      expect(row.textContent).toContain("INATIVO");
      // O acompanhamento acabou: DSV alto e cartão vencido ficam sem cor.
      expect(row.innerHTML).not.toMatch(/bg-(red-600|yellow-400|slate-600)/);
      const ativa = screen.getByText("Pessoa").closest("tr")!;
      expect(ativa.textContent).not.toContain("INATIVO");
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
      expect(row.textContent).not.toContain("INATIVO");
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
