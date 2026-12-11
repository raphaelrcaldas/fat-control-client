import { describe, expect, it } from "vitest";
import type { Pernoite } from "services/routes/cegep/missoes";
import { coresPorCidade } from "@/app/(home)/cegep/missoes/coresPernoites";
import {
   classificarDias,
   lacunaEm,
   lacunas,
   MAX_DIAS,
   motivoSemFaixa,
   resumoTrechos,
} from "@/app/(home)/cegep/missoes/periodoPernoites";

const SP = { codigo: 3550308, nome: "São Paulo", uf: "SP" };
const RJ = { codigo: 3304557, nome: "Rio de Janeiro", uf: "RJ" };

function pernoite(
   cid: typeof SP,
   data_ini: string,
   data_fim: string,
   meia_diaria = false
): Pernoite {
   return {
      data_ini,
      data_fim,
      meia_diaria,
      acrec_desloc: false,
      obs: "",
      cidade_id: cid.codigo,
      cidade: cid as Pernoite["cidade"],
   };
}

const AFAST = "2026-03-10T09:00";
const REGRES = "2026-03-13T18:00";

function classificar(pnts: Pernoite[], afast = AFAST, regres = REGRES) {
   return classificarDias(pnts, afast, regres, coresPorCidade(pnts));
}

describe("coresPorCidade", () => {
   it("dá cor pela ordem do primeiro pernoite e repete na volta da cidade", () => {
      const pnts = [
         pernoite(RJ, "2026-03-12", "2026-03-13"),
         pernoite(SP, "2026-03-10", "2026-03-12"),
         pernoite(SP, "2026-03-13", "2026-03-13"),
      ];
      const cores = coresPorCidade(pnts);
      expect(cores.size).toBe(2);
      expect(cores.get(SP.codigo)?.fundo).toBe("bg-sky-700");
      expect(cores.get(RJ.codigo)).not.toEqual(cores.get(SP.codigo));
   });
});

describe("classificarDias", () => {
   it("segue o cálculo das diárias: transição é do próximo, meia no fim", () => {
      const dias = classificar([
         pernoite(SP, "2026-03-10", "2026-03-12"),
         pernoite(RJ, "2026-03-12", "2026-03-13", true),
      ]);
      expect(dias.map((d) => [d.iso, d.estado, d.rotulo])).toEqual([
         ["2026-03-10", "pago", "São Paulo, SP"],
         ["2026-03-11", "pago", "São Paulo, SP"],
         ["2026-03-12", "pago", "Rio de Janeiro, RJ"],
         ["2026-03-13", "meia", "Rio de Janeiro, RJ · meia diária"],
      ]);
      expect(dias.some((d) => d.alerta)).toBe(false);
   });

   it("liga cada data aos próprios objetos de pernoite (destaque no hover)", () => {
      const sp = pernoite(SP, "2026-03-10", "2026-03-12");
      const rj = pernoite(RJ, "2026-03-12", "2026-03-13", true);
      const dias = classificar([sp, rj]);
      expect(dias.map((d) => d.pernoites)).toEqual([[sp], [sp], [rj], [rj]]);
      expect(dias[0].pernoites[0]).toBe(sp);
      expect(dias[3].pernoites[0]).toBe(rj);
   });

   it("marca lacuna e regresso sem meia diária", () => {
      const dias = classificar([pernoite(SP, "2026-03-11", "2026-03-12")]);
      expect(dias.map((d) => d.estado)).toEqual([
         "lacuna",
         "pago",
         "lacuna",
         "regresso",
      ]);
   });

   it("alerta em sobreposição", () => {
      const dias = classificar([
         pernoite(SP, "2026-03-10", "2026-03-13"),
         pernoite(RJ, "2026-03-11", "2026-03-13"),
      ]);
      expect(dias.map((d) => d.alerta)).toEqual([false, true, true, false]);
      expect(dias[1].rotulo).toBe("São Paulo, SP + Rio de Janeiro, RJ");
   });

   it("alerta na cidade repetida, inclusive no dia do regresso", () => {
      const dias = classificar([
         pernoite(RJ, "2026-03-10", "2026-03-13"),
         pernoite(RJ, "2026-03-13", "2026-03-13"),
      ]);
      expect(dias[3]).toMatchObject({ estado: "regresso", alerta: true });
   });

   it("internacional só alerta sobreposição", () => {
      const pnts = [
         pernoite(RJ, "2026-03-10", "2026-03-11"),
         pernoite(RJ, "2026-03-13", "2026-03-13", true),
      ];
      const dias = classificarDias(pnts, AFAST, REGRES, coresPorCidade(pnts), {
         internacional: true,
      });
      expect(dias.some((d) => d.alerta)).toBe(false);
      expect(dias.map((d) => d.estado)).toEqual([
         "pago",
         "lacuna",
         "lacuna",
         "meia",
      ]);
   });

   it("alerta no pernoite sem noite fora do último", () => {
      const dias = classificar([
         pernoite(SP, "2026-03-10", "2026-03-12"),
         pernoite(RJ, "2026-03-12", "2026-03-12"),
         pernoite(SP, "2026-03-12", "2026-03-13"),
      ]);
      expect(dias[2].alerta).toBe(true);
   });

   it("não desenha período vazio, invertido ou longo demais", () => {
      expect(classificar([], "", REGRES)).toEqual([]);
      expect(classificar([], REGRES, AFAST)).toEqual([]);
      const longe = new Date(2026, 2, 10 + MAX_DIAS);
      const iso = `${longe.getFullYear()}-${String(longe.getMonth() + 1).padStart(2, "0")}-${String(longe.getDate()).padStart(2, "0")}`;
      expect(classificar([], AFAST, `${iso}T00:00`)).toEqual([]);
   });
});

describe("lacunaEm", () => {
   it("devolve do primeiro dia sem pernoite ao dia de transição", () => {
      const dias = classificar([
         pernoite(SP, "2026-03-10", "2026-03-11"),
         pernoite(RJ, "2026-03-13", "2026-03-13", true),
      ]);
      expect(lacunaEm(dias, "2026-03-12")).toEqual({
         data_ini: "2026-03-11",
         data_fim: "2026-03-13",
      });
      expect(lacunaEm(dias, "2026-03-10")).toBeNull();
   });
});

describe("resumoTrechos", () => {
   it("agrupa datas seguidas com o mesmo conteúdo", () => {
      const dias = classificar([pernoite(SP, "2026-03-10", "2026-03-12")]);
      expect(resumoTrechos(dias)).toBe(
         "10 mar a 11 mar: São Paulo, SP. 12 mar: sem pernoite. 13 mar: regresso."
      );
   });
});

describe("lacunas", () => {
   it("agrupa dias seguidos sem pernoite e devolve as datas do pernoite", () => {
      const dias = classificar([pernoite(SP, "2026-03-11", "2026-03-12")]);
      expect(lacunas(dias)).toEqual([
         {
            de: "2026-03-10",
            ate: "2026-03-10",
            data_ini: "2026-03-10",
            data_fim: "2026-03-11",
         },
         {
            de: "2026-03-12",
            ate: "2026-03-12",
            data_ini: "2026-03-12",
            data_fim: "2026-03-13",
         },
      ]);
   });
});

describe("motivoSemFaixa", () => {
   it("explica por que não há faixa", () => {
      expect(motivoSemFaixa("", REGRES)).toContain("Informe");
      expect(motivoSemFaixa(REGRES, AFAST)).toContain("antes do afastamento");
      expect(motivoSemFaixa(AFAST, "2026-12-31T00:00")).toContain(
         "a faixa mostra até 120"
      );
      expect(motivoSemFaixa(AFAST, REGRES)).toBeNull();
   });
});
