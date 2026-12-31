// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { cleanup, render, screen, within } from "@testing-library/react";
import { RelatorioMensalConteudo } from "@/app/(home)/estatistica/tripulante/components/RelatorioMensalConteudo";
import {
   relatorioMensalFixture,
   metricasVazias,
} from "./fixtures/relatorioMensal";

afterEach(cleanup);
describe("relatório mensal", () => {
   it("mostra uma etapa com suas funções e o NVG como parcela do noturno", () => {
      render(<RelatorioMensalConteudo relatorio={relatorioMensalFixture} />);
      const etapas = within(
         screen.getByRole("region", { name: "Aeronaves: etapas do mês" })
      );
      expect(etapas.getAllByRole("row")).toHaveLength(2);
      expect(etapas.queryByText("lm, ml")).toBeNull();
      expect(etapas.getByText("AC, IN")).toBeTruthy();
      expect(etapas.queryByText("Loadmaster")).toBeNull();
      expect(etapas.getByText("SBGL")).toBeTruthy();
      expect(etapas.getByText("SBBR")).toBeTruthy();
      expect(etapas.getByText("2870")).toBeTruthy();
      expect(etapas.getByText("10/05/26")).toBeTruthy();
      const cells = etapas.getAllByRole("row")[1].querySelectorAll("td");
      const headers = etapas
         .getAllByRole("columnheader")
         .map((cell) => cell.textContent);
      const value = (header: string) =>
         cells[headers.indexOf(header)].textContent;
      // Ordem do relatório do SAGEM, para conferir lado a lado; DEP e PSO não
      // existem lá.
      expect(headers).toEqual([
         "Data",
         "Tipo",
         "Matrícula",
         "Origem",
         "Destino",
         "Função",
         "Diurno",
         "Noturno",
         "NVG",
         "Horas",
         "Pousos",
         "DEP",
         "PSO",
      ]);
      expect(value("Data")).toContain("10/05/26");
      expect(value("Tipo")).toBe("kc-390");
      expect(value("Matrícula")).toBe("2870");
      expect(value("Origem")).toBe("SBGL");
      expect(value("Destino")).toBe("SBBR");
      expect(value("DEP")).toBe("10:00");
      expect(value("PSO")).toBe("12:00");
      expect(value("Função")).toBe("AC, IN");
      expect(value("Noturno")).toBe("01:00");
      expect(value("Diurno")).toBe("01:00");
      expect(value("NVG")).toBe("00:30");
      expect(value("Horas")).toBe("02:00");
      expect(value("Pousos")).toBe("2");
      const resumo = screen.getByRole("region", { name: "Resumo do mês" });
      expect(within(resumo).queryByText("Último voo (ANV)")).toBeNull();
      expect(resumo.querySelectorAll("dt")).toHaveLength(2);
   });
   it("preserva identificação e acumulados quando não há etapas no mês", () => {
      render(
         <RelatorioMensalConteudo
            relatorio={{
               ...relatorioMensalFixture,
               aeronaves: {
                  ...relatorioMensalFixture.aeronaves,
                  total: metricasVazias,
                  etapas: [],
                  por_aeronave_funcao: [],
               },
            }}
         />
      );
      expect(screen.getByText("Fulano da Silva")).toBeTruthy();
      expect(
         screen.getAllByText("Nenhuma etapa registrada neste mês.")
      ).toHaveLength(2);
      const totais = within(
         screen.getByRole("region", { name: "Aeronaves: totais por período" })
      );
      expect(totais.getByText("10:00")).toBeTruthy();
      expect(totais.getByText("500:00")).toBeTruthy();
      expect(totais.getByText("Geral")).toBeTruthy();
   });
   it("põe os totais antes das etapas e recua só o tempo zerado", () => {
      render(<RelatorioMensalConteudo relatorio={relatorioMensalFixture} />);
      const totais = screen.getByRole("region", {
         name: "Aeronaves: totais por período",
      });
      const etapas = screen.getByRole("region", {
         name: "Aeronaves: etapas do mês",
      });
      expect(
         totais.compareDocumentPosition(etapas) &
            Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
      expect(within(etapas).getByText("02:00").className).toBe("");
      const zerados = within(
         screen.getByRole("region", {
            name: "Simuladores: totais por período",
         })
      ).getAllByText("00:00");
      expect(zerados[0].className).toContain("text-slate-500");
   });
});
