// @vitest-environment jsdom

// A sugestão de rota chega depois da digitação: só preenche o que a pessoa não
// digitou desde a última mudança de rota.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { EtapaModal } from "@/app/(home)/ops/om/components/OrdemDetail/EtapaModal";
import type { EtapaOut, RouteSuggestion } from "services/routes/om/ordens";

const mocks = vi.hoisted(() => ({
   sugestoes: {} as Record<string, unknown>,
}));

vi.mock("@/hooks/queries", () => ({
   useRouteSuggestion: (origem: string, dest: string) => ({
      data: mocks.sugestoes[`${origem}-${dest}`],
      isFetching: false,
   }),
}));

afterEach(cleanup);

const anterior: EtapaOut = {
   id: 1,
   ordem_id: 1,
   dt_dep: "2026-10-02T10:00:00Z",
   dt_arr: "2026-10-02T11:00:00Z",
   origem: "SBCO",
   dest: "SBGL",
   alternativa: "SBGO",
   tvoo_etp: 60,
   tvoo_alt: 30,
   qtd_comb: 15,
   esf_aer: "PEO",
};

const sugestao = (dest: string, extra: Partial<RouteSuggestion> = {}) =>
   ({
      origem: "SBGL",
      dest,
      has_route_data: true,
      has_destination_data: true,
      alternativa: "SBAN",
      tvoo_alt: 40,
      qtd_comb: 12,
      tvoo_etp: 90,
      ...extra,
   }) as RouteSuggestion;

function montar(etapa: EtapaOut | null = null) {
   const tela = () => (
      <EtapaModal
         onClose={vi.fn()}
         onSave={vi.fn()}
         etapa={etapa}
         etapaIndex={etapa && 0}
         referenceEtapa={anterior}
      />
   );
   const r = render(tela());
   return { atualizar: () => r.rerender(tela()) };
}

const campo = (id: string) => document.getElementById(id) as HTMLInputElement;
const digitar = (id: string, value: string) =>
   fireEvent.input(campo(id), { target: { value }, inputType: "insertText" });

const valores = () => ({
   alternativa: campo("alternativa").value,
   tvoo_alt: campo("tvoo_alt").value,
   qtd_comb: campo("qtd_comb").value,
   pouso: campo("dt_arr_time").value,
});

const sugeridos = {
   alternativa: "SBAN",
   tvoo_alt: "00:40",
   qtd_comb: "12",
   // decolagem 13:00 (pouso anterior + 2h) + 90 min
   pouso: "14:30",
};

beforeEach(() => {
   mocks.sugestoes = {};
});

describe("sugestão de rota que chega tarde", () => {
   it("preenche tudo quando nada foi digitado, inclusive sobre o pré-preenchido", () => {
      const { atualizar } = montar();
      digitar("dest", "SBBR");
      mocks.sugestoes["SBGL-SBBR"] = sugestao("SBBR");
      atualizar();
      expect(valores()).toEqual(sugeridos);
   });

   it.each([
      ["alternativa", "alternativa", "SBSP", "SBSP"],
      ["tvoo_alt", "tvoo_alt", "00:20", "00:20"],
      ["qtd_comb", "qtd_comb", "9", "9"],
      ["pouso", "dt_arr_time", "18:00", "18:00"],
   ] as const)("não sobrescreve %s digitado", (chave, id, valor, esperado) => {
      const { atualizar } = montar();
      digitar("dest", "SBBR");
      // O pouso precisa de data para a hora valer
      if (chave === "pouso") digitar("dt_arr_date", "2026-10-02");
      digitar(id, valor);
      mocks.sugestoes["SBGL-SBBR"] = sugestao("SBBR");
      atualizar();
      expect(valores()).toEqual({ ...sugeridos, [chave]: esperado });
   });

   it("mudar a rota de novo libera a sugestão para a rota nova", () => {
      const { atualizar } = montar();
      digitar("dest", "SBBR");
      digitar("qtd_comb", "9");
      digitar("dest", "SBSP");
      mocks.sugestoes["SBGL-SBSP"] = sugestao("SBSP");
      atualizar();
      expect(valores()).toEqual(sugeridos);
   });

   it.each([null, { ...anterior, origem: "SBGL", dest: "SBBR" }])(
      "redigitar a mesma rota não troca o que já estava (%#)",
      (etapa) => {
         mocks.sugestoes["SBGL-SBBR"] = sugestao("SBBR");
         montar(etapa);
         if (!etapa) digitar("dest", "SBBR");
         digitar("qtd_comb", "9");
         digitar("alternativa", "SBSP");
         const antes = valores();
         digitar("dest", "SBB");
         digitar("dest", "SBBR");
         expect(valores()).toEqual(antes);
      }
   );

   it("em edição, errar uma letra do destino e corrigir mantém o gravado", () => {
      mocks.sugestoes["SBGL-SBBR"] = sugestao("SBBR");
      montar({ ...anterior, origem: "SBGL", dest: "SBBR" });
      const antes = valores();
      digitar("dest", "SBBX");
      digitar("dest", "SBBR");
      expect(valores()).toEqual(antes);
   });

   it("errar e corrigir a rota nova mantém a sugestão aplicada na faixa", () => {
      mocks.sugestoes["SBGL-SBBR"] = sugestao("SBBR");
      montar();
      digitar("dest", "SBBR");
      digitar("dest", "SBBX");
      expect(screen.queryByText(/Sugestão aplicada/)).toBeNull();
      digitar("dest", "SBBR");
      expect(screen.getByText(/Sugestão aplicada/)).toBeTruthy();
      expect(valores()).toEqual(sugeridos);
   });

   it.each([
      ["dt_dep", "10:00"],
      ["dt_arr", "11:00"],
   ])("%s: data esvaziada durante a digitação não perde a hora", (id, hora) => {
      montar(anterior);
      digitar(`${id}_date`, "");
      digitar(`${id}_date`, "2026-10-05");
      expect(campo(`${id}_date`).value).toBe("2026-10-05");
      expect(campo(`${id}_time`).value).toBe(hora);
   });

   it("o que foi digitado antes da primeira rota vale", () => {
      mocks.sugestoes["SBGL-SBBR"] = sugestao("SBBR");
      montar();
      digitar("qtd_comb", "9");
      digitar("dt_arr_time", "18:00");
      digitar("dest", "SBBR");
      expect(valores()).toEqual({
         ...sugeridos,
         qtd_comb: "9",
         pouso: "18:00",
      });
   });

   it("adiar um voo do mesmo dia mantém a hora do pouso", () => {
      montar(anterior);
      digitar("dt_dep_date", "2026-10-03");
      expect(campo("dt_arr_date").value).toBe("2026-10-03");
      expect(campo("dt_arr_time").value).toBe("11:00");
   });

   it("em edição, rota nova recebe a sugestão", () => {
      mocks.sugestoes["SBGL-SBBR"] = sugestao("SBBR");
      montar({ ...anterior, origem: "SBGL", dest: "SBCO" });
      expect(valores().alternativa).toBe("SBGO");
      digitar("dest", "SBBR");
      expect(valores()).toEqual({ ...sugeridos, pouso: "11:30" });
   });

   it("hora do pouso sem data assume o dia da decolagem", () => {
      montar();
      digitar("dt_arr_date", "");
      digitar("dt_arr_time", "18:00");
      expect(campo("dt_arr_date").value).toBe("2026-10-02");
      expect(campo("dt_arr_time").value).toBe("18:00");
   });

   it.each([
      ["2026-12-20", "2026-12-22"],
      ["2026-12-22", "2026-12-23"],
      ["2026-12-23", "2026-12-24"],
      ["2026-12-24", "2026-12-25"],
   ])("voo da madrugada com decolagem em %s pousa em %s", (dep, arr) => {
      montar({
         ...anterior,
         dt_dep: "2026-12-21T23:00:00Z",
         dt_arr: "2026-12-22T01:00:00Z",
      });
      digitar("dt_dep_date", dep);
      expect(campo("dt_arr_date").value).toBe(arr);
      expect(campo("dt_arr_time").value).toBe("01:00");
   });

   it("releitura da consulta não repete a sugestão já resolvida", () => {
      const { atualizar } = montar();
      digitar("dest", "SBBR");
      mocks.sugestoes["SBGL-SBBR"] = sugestao("SBBR");
      atualizar();
      digitar("qtd_comb", "9");
      mocks.sugestoes["SBGL-SBBR"] = sugestao("SBBR", { qtd_comb: 20 });
      atualizar();
      expect(campo("qtd_comb").value).toBe("9");
      expect(screen.getByText(/Sugestão aplicada/)).toBeTruthy();
   });

   it("o pouso continua se ajustando à decolagem", () => {
      montar();
      digitar("dt_arr_date", "2026-10-02");
      digitar("dt_arr_time", "14:00");
      digitar("dt_dep_time", "15:00");
      expect(campo("dt_arr_time").value).toBe("15:05");
   });

   it("Enter na hora arredonda antes de enviar", () => {
      montar();
      digitar("dt_dep_time", "13:07");
      fireEvent.keyDown(campo("dt_dep_time"), { key: "Enter" });
      expect(campo("dt_dep_time").value).toBe("13:05");
   });
});
