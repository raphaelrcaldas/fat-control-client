// @vitest-environment jsdom

import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { RelatorioConteudo } from "@/app/(home)/estatistica/tripulante/components/RelatorioConteudo";
import { relatorioAnualSchema } from "services/routes/estatistica/relatorioAnual";

afterEach(cleanup);

const metricas = {
   tvoo: 120,
   diurno: 60,
   noturno: 60,
   nvg: 30,
   sem_regime: 0,
   pousos: 2,
   etapas: 1,
   ultimo_voo: "2025-03-10",
};
const vazio = {
   total: {
      ...metricas,
      tvoo: 0,
      diurno: 0,
      noturno: 0,
      nvg: 0,
      pousos: 0,
      etapas: 0,
      ultimo_voo: null,
   },
   por_aeronave_funcao: [],
};
const relatorio = {
   ano: 2025,
   tripulante: {
      id: 7,
      user_id: 8,
      p_g: "2s",
      nome_guerra: "Fulano",
      nome_completo: "Fulano da Silva",
      trig: "FUL",
   },
   aeronaves: {
      total: {
         ...metricas,
         tvoo: 360,
         diurno: 180,
         noturno: 180,
         nvg: 90,
         pousos: 6,
         etapas: 3,
      },
      por_aeronave_funcao: [
         { ...metricas, modelo: "kc-390", func: "lm" },
         { ...metricas, modelo: "kc-390", func: "ml" },
         { ...metricas, modelo: "kc-390", func: "zz" },
      ],
   },
   simuladores: vazio,
   por_projeto: null,
   por_projeto_motivo: null,
   data_cadastro: null,
};

describe("relatório anual individual", () => {
   it("exibe todas as funções recebidas sem uma função principal", () => {
      render(<RelatorioConteudo relatorio={relatorio} />);
      expect(screen.getByText("Fulano da Silva")).toBeTruthy();
      expect(screen.getAllByText("ml").length).toBeGreaterThan(0);
      expect(screen.getAllByText("zz").length).toBeGreaterThan(0);
      expect(screen.queryByText(/função principal/i)).toBeNull();
      const resumo = screen.getByRole("region", { name: "Resumo do ano" });
      expect(within(resumo).getByText("06:00")).toBeTruthy();
      expect(within(resumo).getByText("Último voo (ANV)")).toBeTruthy();
      expect(within(resumo).getByText("10/03/2025")).toBeTruthy();
      expect(within(resumo).getByText("10/03/25")).toBeTruthy();
      expect(within(resumo).queryByText("Etapas")).toBeNull();
      // Uma tabela só (sem variante de cartões para o celular).
      expect(screen.getAllByRole("table")).toHaveLength(1);
      expect(screen.getAllByText("Total").length).toBe(2);
   });

   it("informa ausência de regime sem apresentar tudo como diurno", () => {
      render(
         <RelatorioConteudo
            relatorio={{
               ...relatorio,
               aeronaves: {
                  ...relatorio.aeronaves,
                  total: {
                     ...metricas,
                     diurno: 0,
                     noturno: 0,
                     nvg: 0,
                     sem_regime: 120,
                  },
               },
            }}
         />
      );
      expect(screen.getByText(/02:00 sem regime informado/)).toBeTruthy();
   });

   const projeto = {
      ...metricas,
      projeto: "kc-390",
      modelo: "kc-390",
      is_sim: false,
      horas_cadastro: 120,
   };
   const comSemRegime = (sem_regime: number) => ({
      ...relatorio.aeronaves,
      total: { ...relatorio.aeronaves.total, sem_regime },
   });

   it("lista por projeto as horas vindas do cadastro de horas anteriores", () => {
      render(
         <RelatorioConteudo
            relatorio={{
               ...relatorio,
               aeronaves: comSemRegime(200),
               data_cadastro: "2025-02-01",
               por_projeto: [
                  projeto,
                  {
                     ...projeto,
                     projeto: "sim",
                     modelo: "sim",
                     is_sim: true,
                     horas_cadastro: 60,
                  },
               ],
            }}
         />
      );
      expect(
         screen.getByText(
            "Horas voadas em 2025 antes de 01/02/2025 (Data de cadastro):"
         )
      ).toBeTruthy();
      // O projeto de simulador não entra no quadro de Aeronaves.
      expect(
         screen.getAllByRole("listitem").map((li) => li.textContent)
      ).toEqual(["kc-390 — 02:00"]);
   });

   it("mantém, depois da lista, o tempo sem regime que sobra das etapas", () => {
      render(
         <RelatorioConteudo
            relatorio={{
               ...relatorio,
               aeronaves: comSemRegime(200),
               data_cadastro: "2025-02-01",
               por_projeto: [projeto],
            }}
         />
      );
      const resto = screen.getByText(/01:20 sem regime informado/);
      expect(
         screen.getByRole("list").compareDocumentPosition(resto) &
            Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
      expect(screen.queryByText(/03:20 sem regime/)).toBeNull();
   });

   it("mostra a nota quando o ano só tem horas do cadastro, sem etapa", () => {
      render(
         <RelatorioConteudo
            relatorio={{
               ...relatorio,
               aeronaves: {
                  total: { ...vazio.total, tvoo: 120, sem_regime: 120 },
                  por_aeronave_funcao: [],
               },
               data_cadastro: "2025-02-01",
               por_projeto: [projeto],
            }}
         />
      );
      expect(screen.getAllByRole("listitem")).toHaveLength(1);
      expect(screen.getByText(/\(Data de cadastro\):/)).toBeTruthy();
      expect(screen.queryByText(/sem regime informado/)).toBeNull();
      expect(screen.queryByRole("table")).toBeNull();
   });

   it("aceita a resposta sem os campos novos", () => {
      const antiga = relatorioAnualSchema.parse({
         ano: relatorio.ano,
         tripulante: relatorio.tripulante,
         aeronaves: relatorio.aeronaves,
         simuladores: relatorio.simuladores,
      });
      expect(antiga.por_projeto).toBeNull();
      expect(antiga.data_cadastro).toBeNull();
   });

   it("um ano vazio conserva a identificação e informa ausência de etapas", () => {
      render(
         <RelatorioConteudo
            relatorio={{ ...relatorio, aeronaves: vazio, simuladores: vazio }}
         />
      );
      expect(screen.getByText("Fulano da Silva")).toBeTruthy();
      expect(screen.getByText(/Nenhuma etapa registrada em 2025/)).toBeTruthy();
      const resumo = screen.getByRole("region", { name: "Resumo do ano" });
      expect(within(resumo).getByText("—")).toBeTruthy();
   });
});
