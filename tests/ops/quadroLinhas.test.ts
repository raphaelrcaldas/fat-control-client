import { describe, expect, it } from "vitest";
import {
   indexarEtapas,
   linhasDoQuadro,
} from "@/app/(home)/ops/quadro/components/MissionList/utils/quadroLinhas";
import type { OrdemMissaoList } from "services/routes/om/ordens";
import type { AeronavePublic } from "services/routes/aeronaves";

// Recorte em tela: 07/09/2026 a 13/09/2026. A janela buscada é bem maior,
// então `ordens` traz voos fora do recorte — foi isso que vazou em produção.
function recorte(diaInicial: number): Date[] {
   return Array.from(
      { length: 7 },
      (_, i) => new Date(2026, 8, diaInicial + i)
   );
}
const dates = recorte(7);

function anv(matricula: string, active: boolean): AeronavePublic {
   return { matricula, active } as AeronavePublic;
}

function om(id: number, matricula: string, deps: string[]): OrdemMissaoList {
   return {
      id,
      numero: String(id),
      matricula_anv: matricula,
      tipo: "TRANSPORTE",
      status: "aprovada",
      etapas: deps.map((dt_dep) => ({ dt_dep, origem: "SBGL", dest: "SBBR" })),
   } as OrdemMissaoList;
}

function matriculas(
   ordens: OrdemMissaoList[],
   frota: AeronavePublic[],
   dias: Date[] = dates
) {
   return linhasDoQuadro(frota, indexarEtapas(ordens), dias).map(
      (a) => a.matricula
   );
}

describe("linhas do quadro", () => {
   it("inativa com voo só fora do recorte não vira linha", () => {
      const ordens = [om(1, "2900", ["2026-08-20T12:00:00Z"])];
      expect(matriculas(ordens, [anv("2900", false)])).toEqual([]);
   });

   it("inativa com voo dentro do recorte vira linha", () => {
      const ordens = [om(1, "2900", ["2026-09-09T12:00:00Z"])];
      expect(matriculas(ordens, [anv("2900", false)])).toEqual(["2900"]);
   });

   it("vale qualquer etapa da OM, não só a primeira", () => {
      const ordens = [
         om(1, "2900", ["2026-09-05T12:00:00Z", "2026-09-07T10:00:00Z"]),
      ];
      expect(matriculas(ordens, [anv("2900", false)])).toEqual(["2900"]);
   });

   it("borda do recorte segue o dia Zulu do dt_dep, igual à grade", () => {
      const ultimoDia = [om(1, "2900", ["2026-09-13T23:30:00Z"])];
      const diaSeguinte = [om(2, "2901", ["2026-09-14T00:30:00Z"])];
      expect(matriculas(ultimoDia, [anv("2900", false)])).toEqual(["2900"]);
      expect(matriculas(diaSeguinte, [anv("2901", false)])).toEqual([]);
   });

   it("borda inicial do recorte também segue o dia Zulu", () => {
      const vespera = [om(1, "2900", ["2026-09-06T23:30:00Z"])];
      const primeiroDia = [om(2, "2901", ["2026-09-07T00:30:00Z"])];
      expect(matriculas(vespera, [anv("2900", false)])).toEqual([]);
      expect(matriculas(primeiroDia, [anv("2901", false)])).toEqual(["2901"]);
   });

   it("mesmo dado, recorte diferente: a linha da inativa entra e sai", () => {
      const ordens = [om(1, "2900", ["2026-09-09T12:00:00Z"])];
      const frota = [anv("2900", false)];
      expect(matriculas(ordens, frota, recorte(7))).toEqual(["2900"]);
      expect(matriculas(ordens, frota, recorte(14))).toEqual([]);
   });

   it("ativa com voo fora do recorte continua uma linha só", () => {
      const ordens = [om(1, "2850", ["2026-10-01T12:00:00Z"])];
      expect(matriculas(ordens, [anv("2850", true)])).toEqual(["2850"]);
   });

   it("ativa é linha mesmo sem voo", () => {
      expect(matriculas([], [anv("2850", true)])).toEqual(["2850"]);
   });

   it("inativas em missão vão para o fim, cada grupo na ordem recebida", () => {
      const frota = [
         anv("2850", true),
         anv("2851", false),
         anv("2852", true),
         anv("2853", false),
         anv("2854", true),
      ];
      const ordens = [
         om(1, "2853", ["2026-09-08T12:00:00Z"]),
         om(2, "2851", ["2026-09-10T12:00:00Z"]),
      ];
      expect(matriculas(ordens, frota)).toEqual([
         "2850",
         "2852",
         "2854",
         "2851",
         "2853",
      ]);
   });
});
