// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const api = vi.hoisted(() => ({
   getIndicadores: vi.fn(),
   getOrgProjetos: vi.fn(),
}));
vi.mock("services/routes/estatistica/indicadores", () => ({
   getIndicadores: api.getIndicadores,
}));
vi.mock("services/routes/aeronaves", async (original) => ({
   ...(await original<object>()),
   getOrgProjetos: api.getOrgProjetos,
}));

import IndicadoresPage from "@/app/(home)/estatistica/indicadores/page";

const ANO = 2027;
const KC = { id_projeto: "C8", modelo: "KC-390", is_sim: false };
const SIM = { id_projeto: "S8", modelo: "SIM KC-390", is_sim: true };
const C105 = { id_projeto: "C1", modelo: "C-105", is_sim: false };

const metricas = (tvoo: number) => ({
   etapas: tvoo ? 8 : 0,
   tvoo,
   pousos: 5,
   pax: 40,
   carga: 2500,
   comb: 900,
   lub: 2.5,
   pqd: 30,
   comb_transf: 0,
   heavy_qtd: 1,
   cds_qtd: 2,
   peso_lancado: 700,
});

function painel(ano: number, tvoo = 6000, tipos = 8) {
   return {
      ano_ref: ano,
      totais: metricas(tvoo),
      mensal: Array.from({ length: 12 }, (_, i) => ({
         ...metricas(i === 2 ? tvoo : 0),
         carga: i === 4 ? 2500 : 0,
         mes: i + 1,
      })),
      por_regime: tvoo ? [{ reg: "d", tvoo }] : [],
      por_tipo_missao: Array.from({ length: tvoo ? tipos : 0 }, (_, i) => ({
         cod: `T${i}`,
         desc: "MISSAO",
         tvoo: tvoo / tipos,
         etapas: 1,
      })),
      por_aeronave: [
         {
            anv: "2850",
            projeto: "C8",
            etapas: 7,
            tvoo: tvoo / 4,
            pousos: 6,
            carga: 1234,
            pax: 41,
         },
      ],
      pqd_por_tipo: [],
      lancamentos: [],
   };
}

function montar() {
   const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   });
   render(
      <QueryClientProvider client={client}>
         <IndicadoresPage />
      </QueryClientProvider>
   );
   return client;
}

const secao = (titulo: string) =>
   within(screen.getByRole("heading", { name: titulo }).closest("section")!);

beforeEach(() => {
   vi.useFakeTimers({ toFake: ["Date"], now: new Date(ANO, 5, 10) });
   api.getOrgProjetos.mockResolvedValue([KC, SIM]);
   api.getIndicadores.mockImplementation(({ ano_ref }) =>
      Promise.resolve(painel(ano_ref))
   );
});
afterEach(() => {
   cleanup();
   vi.useRealTimers();
   vi.resetAllMocks();
});

describe("filtro de projeto", () => {
   it("some quando só há um projeto real: simulador não entra no painel", async () => {
      montar();
      await screen.findByText("100:00", { selector: "span span" });
      await vi.waitFor(() => expect(api.getOrgProjetos).toHaveBeenCalled());
      expect(screen.queryByLabelText("Projeto")).toBeNull();
   });

   it("com dois projetos reais, filtra e não oferece o simulador", async () => {
      api.getOrgProjetos.mockResolvedValue([KC, SIM, C105]);
      montar();
      const filtro = await screen.findByLabelText("Projeto");
      expect(
         within(filtro)
            .getAllByRole("option")
            .map((o) => o.textContent)
      ).toEqual(["Todos", "KC-390", "C-105"]);
      fireEvent.change(filtro, { target: { value: "C1" } });
      await vi.waitFor(() =>
         expect(api.getIndicadores).toHaveBeenLastCalledWith(
            { ano_ref: ANO, projeto: "C1" },
            expect.anything()
         )
      );
   });

   it("falha ao carregar os projetos avisa, sem esconder o painel", async () => {
      api.getOrgProjetos.mockRejectedValue(new Error("falhou"));
      montar();
      await screen.findByText("Não foi possível carregar o filtro de projeto");
      await screen.findByRole("heading", { name: "Regime de voo" });
   });
});

describe("conteúdo", () => {
   it("regime tem sempre as três linhas, com percentual em vírgula", async () => {
      montar();
      await screen.findByRole("region", { name: "Indicadores mês a mês" });
      expect(
         secao("Regime de voo")
            .getAllByRole("listitem")
            .map((li) => li.textContent)
      ).toEqual(["Diurno100:00100,0%", "Noturno00:000,0%", "NVG00:000,0%"]);
   });

   it("resumo, total do ano e aeronave mostram cada um o seu número", async () => {
      montar();
      const tabela = within(
         await screen.findByRole("region", { name: "Indicadores mês a mês" })
      );
      const resumo = screen
         .getAllByRole("listitem")
         .slice(0, 9)
         .map((li) => li.textContent?.trim());
      expect(resumo).toEqual([
         "Horas voadas100:00",
         "Etapas8",
         "Carga transportada2,5 t",
         "Passageiros40",
         "PQD lançados30",
         "Combustível900 L",
         "Lubrificante2,5 L",
         "Comb. transferido0 L",
         "Cargas lançadas3",
      ]);
      const total = (nome: RegExp) =>
         within(tabela.getByRole("row", { name: nome }))
            .getAllByRole("cell")
            .at(-1)?.textContent;
      expect([
         total(/^Horas voadas/),
         total(/^Carga kg/),
         total(/^Comb\. transferido/),
      ]).toEqual(["100:00", "2.500", "–"]);

      const frota = secao("Produção por aeronave");
      expect(
         within(frota.getByRole("row", { name: /^2850/ }))
            .getAllByRole("cell")
            .map((c) => c.textContent)
      ).toEqual(["2850", "C8", "7", "25:00", "6", "1.234", "41", "25,0%"]);
      expect(frota.getByRole("listitem").textContent).toBe(
         "2850 C825:0025,0%7 etapas · 6 pousos · 41 PAX · 1.234 kg"
      );
   });

   it.each([
      [6, "T5 MISSAO"],
      [7, "Outros (2)"],
   ])("com %i tipos de missão, o sexto item é %s", async (tipos, ultimo) => {
      api.getIndicadores.mockResolvedValue(painel(ANO, 4200, tipos));
      montar();
      await screen.findByRole("region", { name: "Indicadores mês a mês" });
      const itens = secao("Tipo de missão").getAllByRole("listitem");
      expect(itens).toHaveLength(6);
      expect(itens[5].textContent).toContain(ultimo);
      if (tipos === 7) expect(itens[5].textContent).toContain("20:00");
   });

   it("no celular, as barras do mês seguem o indicador escolhido", async () => {
      montar();
      const seletor = await screen.findByLabelText("Indicador");
      const mes = (i: number) =>
         secao("Mês a mês").getAllByRole("listitem")[i].textContent;
      expect([mes(2), mes(4)]).toEqual(["mar100:00", "mai–"]);
      const carga = within(seletor).getByText<HTMLOptionElement>("Carga (kg)");
      fireEvent.change(seletor, { target: { value: carga.value } });
      expect([mes(2), mes(4)]).toEqual(["mar–", "mai2.500"]);
   });
});

describe("carga", () => {
   it("ao sair de ano vazio, não diz que o novo está vazio", async () => {
      api.getIndicadores.mockImplementation(({ ano_ref }) =>
         ano_ref === ANO
            ? Promise.resolve(painel(ANO, 0))
            : new Promise(() => {})
      );
      montar();
      await screen.findByText(`Nenhum voo registrado em ${ANO}`);
      fireEvent.change(screen.getByLabelText("Ano"), {
         target: { value: "2026" },
      });
      await vi.waitFor(() =>
         expect(api.getIndicadores).toHaveBeenCalledTimes(2)
      );
      expect(screen.queryByText("Nenhum voo registrado em 2026")).toBeNull();
      // O anterior continua em tela, esmaecido.
      const anterior = screen.getByText(`Nenhum voo registrado em ${ANO}`);
      expect(anterior.closest('[aria-busy="true"]')).not.toBeNull();
   });

   it("falha sem dado é erro, com nova tentativa", async () => {
      api.getIndicadores.mockRejectedValueOnce(new Error("Sem conexão"));
      montar();
      await screen.findByText("Sem conexão");
      fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
      await screen.findByRole("heading", { name: "Regime de voo" });
   });

   it("falha na atualização mantém o painel e avisa", async () => {
      const client = montar();
      await screen.findByRole("region", { name: "Indicadores mês a mês" });
      api.getIndicadores.mockRejectedValue(new Error("falhou"));
      await client.invalidateQueries();
      await screen.findByText("Não foi possível atualizar os indicadores");
      screen.getByRole("heading", { name: "Regime de voo" });
   });
});
