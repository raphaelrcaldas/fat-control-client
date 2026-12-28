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

const api = vi.hoisted(() => ({ getHorasAnv: vi.fn() }));
vi.mock("services/routes/estatistica/horasAnv", () => api);

import HorasAnvPage from "@/app/(home)/estatistica/horas-anv/page";

const ANO = 2027;
const zero = { tvoo: 0, pousos: 0 };

/** `voos` é o que cada aeronave voou, por índice do mês (0 a 11). */
function frota(voos: Record<string, Record<number, [number, number]>>) {
   const items = Object.entries(voos).map(([matricula, porMes]) => {
      const meses = Array.from({ length: 12 }, (_, i) => {
         const [tvoo, pousos] = porMes[i] ?? [0, 0];
         return { tvoo, pousos };
      });
      return {
         matricula,
         meses,
         total_tvoo: meses.reduce((s, m) => s + m.tvoo, 0),
         total_pousos: meses.reduce((s, m) => s + m.pousos, 0),
      };
   });
   const total_meses = Array.from({ length: 12 }, (_, i) =>
      items.reduce(
         (s, a) => ({
            tvoo: s.tvoo + a.meses[i].tvoo,
            pousos: s.pousos + a.meses[i].pousos,
         }),
         zero
      )
   );
   return {
      items,
      total_meses,
      total_tvoo: items.reduce((s, a) => s + a.total_tvoo, 0),
      total_pousos: items.reduce((s, a) => s + a.total_pousos, 0),
   };
}

const PADRAO = () =>
   frota({
      "2854": { 0: [2195, 28], 2: [0, 3] },
      "2857": { 4: [600, 1] },
      "2858": {},
   });

function montar() {
   const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   });
   render(
      <QueryClientProvider client={client}>
         <HorasAnvPage />
      </QueryClientProvider>
   );
   return client;
}

const tabela = async () =>
   within(
      await screen.findByRole("region", {
         name: "Horas de voo por aeronave e mês",
      })
   );
const celulas = (linha: HTMLElement) =>
   within(linha)
      .getAllByRole("cell")
      .map((c) => c.textContent);
const trocarAno = (ano: number) =>
   fireEvent.change(screen.getByLabelText("Ano"), {
      target: { value: String(ano) },
   });

beforeEach(() => {
   vi.useFakeTimers({ toFake: ["Date"], now: new Date(ANO, 5, 10) });
   vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
   }));
   api.getHorasAnv.mockImplementation(() => Promise.resolve(PADRAO()));
});
afterEach(() => {
   cleanup();
   vi.useRealTimers();
   vi.unstubAllGlobals();
   vi.resetAllMocks();
});

describe("conteúdo", () => {
   it("totais contam quem voou ou pousou, e o pico é o mês de mais horas", async () => {
      montar();
      await tabela();
      expect(
         screen
            .getAllByRole("listitem")
            .slice(0, 4)
            .map((li) => li.textContent?.trim())
      ).toEqual([
         "Horas voadas46:35",
         "Pousos32",
         "Aeronaves2 de 3 voaram",
         "Mês de picoJan 36:35",
      ]);
   });

   it("sem voo no ano, não há mês de pico", async () => {
      api.getHorasAnv.mockResolvedValue(frota({ "2854": {} }));
      montar();
      await tabela();
      expect(screen.getByText("Mês de pico").parentElement?.textContent).toBe(
         "Mês de pico– "
      );
   });

   it("célula diz o que é cada número; zerada tem um traço só; pouso sem hora aparece", async () => {
      montar();
      const t = await tabela();
      const anv = celulas(t.getByRole("row", { name: /^2854/ }));
      expect(anv.slice(0, 3)).toEqual([
         "36:35 de voo, 28 pousos",
         "sem voo nem pouso–",
         "00:00 de voo, 3 pousos",
      ]);
      expect(anv.at(-1)).toBe("36:35 de voo, 31 pousos");
      expect(celulas(t.getByRole("row", { name: /^2857/ }))[4]).toBe(
         "10:00 de voo, 1 pouso"
      );
      expect(celulas(t.getByRole("row", { name: /^Total/ })).at(-1)).toBe(
         "46:35 de voo, 32 pousos"
      );
   });

   it("no celular, as barras seguem a aeronave; sem ela no ano novo, a frota", async () => {
      api.getHorasAnv.mockImplementation((ano) =>
         Promise.resolve(
            ano === ANO ? PADRAO() : frota({ "2860": { 0: [60, 2] } })
         )
      );
      montar();
      const seletor = await screen.findByLabelText<HTMLSelectElement>(
         "Aeronave",
         {
            selector: "select",
         }
      );
      const janeiro = () => screen.getAllByRole("listitem")[4].textContent;
      expect(
         within(seletor)
            .getAllByRole("option")
            .map((o) => o.textContent)
      ).toEqual([
         "Toda a frota",
         "2854 (36:35)",
         "2857 (10:00)",
         "2858 (00:00)",
      ]);
      fireEvent.change(seletor, { target: { value: "2857" } });
      expect(janeiro()).toBe("jansem voo nem pouso––");
      fireEvent.change(seletor, { target: { value: "2854" } });
      expect(janeiro()).toBe("jan36:35 de voo, 28 pousos");

      trocarAno(ANO - 1);
      await vi.waitFor(() =>
         expect(janeiro()).toBe("jan01:00 de voo, 2 pousos")
      );
      expect(seletor.value).toBe("");
   });
});

describe("carga", () => {
   it("durante a troca de ano, legenda e mês em destaque são do ano em tela", async () => {
      api.getHorasAnv.mockImplementation((ano) =>
         ano === ANO ? Promise.resolve(PADRAO()) : new Promise(() => {})
      );
      montar();
      const t = await tabela();
      trocarAno(ANO - 1);
      await vi.waitFor(() => expect(api.getHorasAnv).toHaveBeenCalledTimes(2));
      expect(t.getByRole("table").querySelector("caption")?.textContent).toBe(
         `Horas de voo e pousos por aeronave, por mês, em ${ANO}`
      );
      expect(t.getByRole("columnheader", { name: "jun" }).className).toContain(
         "bg-primary-50"
      );
      expect(t.getByRole("table").closest('[aria-busy="true"]')).not.toBeNull();
   });

   it("ano passado não destaca mês", async () => {
      montar();
      const t = await tabela();
      trocarAno(ANO - 1);
      await vi.waitFor(() =>
         expect(
            t.getByRole("table").querySelector("caption")?.textContent
         ).toContain(String(ANO - 1))
      );
      expect(
         t.getByRole("columnheader", { name: "jun" }).className
      ).not.toContain("bg-primary-50");
   });

   it("falha sem dado é erro, com nova tentativa", async () => {
      api.getHorasAnv.mockRejectedValueOnce(new Error("Sem conexão"));
      montar();
      await screen.findByText("Sem conexão");
      fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
      await tabela();
   });

   it("falha na atualização mantém os dados e avisa", async () => {
      const client = montar();
      const t = await tabela();
      api.getHorasAnv.mockRejectedValue(new Error("falhou"));
      await client.invalidateQueries();
      await screen.findByText(
         "Não foi possível atualizar as horas por aeronave"
      );
      t.getByRole("row", { name: /^2854/ });
   });

   it("frota vazia diz que não há aeronave", async () => {
      api.getHorasAnv.mockResolvedValue(frota({}));
      montar();
      await screen.findByText("Nenhuma aeronave na frota");
      expect(screen.queryByRole("region")).toBeNull();
   });
});
