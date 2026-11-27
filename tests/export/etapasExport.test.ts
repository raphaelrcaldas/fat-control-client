import { describe, expect, it } from "vitest";
import {
   etapasExportColumns,
   sortEtapasForExport,
} from "@/app/(home)/estatistica/etapas/exportColumns";
import type { EtapaExportItem } from "services/routes/estatistica/etapas";

const col = (key: string) => {
   const c = etapasExportColumns.find((c) => c.key === key);
   if (!c) throw new Error(`coluna ${key} ausente`);
   return c;
};

const base: EtapaExportItem = {
   id: 1,
   missao_id: 1,
   missao_titulo: null,
   data: "2026-09-06",
   origem: "SBGL",
   destino: "SBAN",
   dep: "08:00:00",
   arr: "09:30:00",
   tvoo: 90,
   anv: "2853",
   pousos: 1,
   sagem: false,
   parte1: false,
   obs: null,
   tow: null,
   pax: null,
   carga: null,
   comb: null,
   lub: null,
   nivel: null,
   oi_etapas: [],
   tripulantes: [],
   pqd: [],
   revo: [],
   heavy_cds: [],
};

const ESPECIFICOS = [
   "pqd_tipo",
   "qtd_pqd",
   "revo_comb_transf",
   "heavy_cds_tipo",
   "heavy_cds_total_lancado",
];

describe("sortEtapasForExport", () => {
   it("ordena por data, DEP e ID sem alterar o carrinho", () => {
      const selecionadas = [
         { id: 30, data: "2026-09-07", dep: "08:00:00" },
         { id: 20, data: "2026-09-06", dep: "10:00:00" },
         { id: 11, data: "2026-09-06", dep: "08:00:00" },
         { id: 10, data: "2026-09-06", dep: "08:00:00" },
      ];

      const ordenadas = sortEtapasForExport(selecionadas);

      expect(ordenadas.map((etapa) => etapa.id)).toEqual([10, 11, 20, 30]);
      expect(selecionadas.map((etapa) => etapa.id)).toEqual([30, 20, 11, 10]);
   });
});

describe("colunas de Específicos", () => {
   it("saem vazias na etapa sem lançamento", () => {
      for (const key of ESPECIFICOS) {
         expect(col(key).get(base)).toBeNull();
      }
   });

   it("com um lançamento, totais saem como número e o tipo com detalhe", () => {
      const etapa: EtapaExportItem = {
         ...base,
         pqd: [{ tipo: "VTC", qtd: 12 }],
         revo: [{ comb_transf: 15000 }],
         heavy_cds: [{ tipo: "heavy", peso: 4500, dist: 50, radial: 120 }],
      };

      expect(col("pqd_tipo").get(etapa)).toBe("VTC(12)");
      expect(col("qtd_pqd").get(etapa)).toBe(12);
      expect(col("revo_comb_transf").get(etapa)).toBe(15000);
      expect(col("heavy_cds_tipo").get(etapa)).toBe("heavy(120°/50)");
      expect(col("heavy_cds_total_lancado").get(etapa)).toBe(4500);
   });

   it("com vários lançamentos, totais somam e o resto sai posicional", () => {
      const etapa: EtapaExportItem = {
         ...base,
         pqd: [
            { tipo: "VTC", qtd: 10 },
            { tipo: "LV", qtd: 4 },
         ],
         revo: [{ comb_transf: 9000 }, { comb_transf: 6000 }],
         heavy_cds: [
            { tipo: "heavy", peso: 3800, dist: 80, radial: 270 },
            { tipo: "cds", peso: 900, dist: 40, radial: 5 },
         ],
      };

      // Totais sempre numéricos: o SUM da planilha ignora célula de texto.
      expect(col("qtd_pqd").get(etapa)).toBe(14);
      expect(col("revo_comb_transf").get(etapa)).toBe(15000);
      expect(col("heavy_cds_total_lancado").get(etapa)).toBe(4700);

      expect(col("pqd_tipo").get(etapa)).toBe("VTC(10) / LV(4)");
      expect(col("heavy_cds_tipo").get(etapa)).toBe(
         "heavy(270°/80) / cds(005°/40)"
      );
   });

   it("lançamento em branco conta zero e não tem ponto de impacto", () => {
      const branco: EtapaExportItem = {
         ...base,
         pqd: [{ tipo: "LV", qtd: 0 }],
         heavy_cds: [{ tipo: "cds", peso: 0, dist: 0, radial: 0 }],
      };

      expect(col("qtd_pqd").get(branco)).toBe(0);
      expect(col("pqd_tipo").get(branco)).toBe("LV(0)");
      expect(col("heavy_cds_total_lancado").get(branco)).toBe(0);
      expect(col("heavy_cds_tipo").get(branco)).toBe("cds");

      const misto: EtapaExportItem = {
         ...base,
         heavy_cds: [
            { tipo: "heavy", peso: 3800, dist: 80, radial: 270 },
            { tipo: "cds", peso: 0, dist: 0, radial: 0 },
         ],
      };
      expect(col("heavy_cds_tipo").get(misto)).toBe("heavy(270°/80) / cds");
      expect(col("heavy_cds_total_lancado").get(misto)).toBe(3800);
   });
});
