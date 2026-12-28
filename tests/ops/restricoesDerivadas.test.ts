import { describe, expect, it } from "vitest";
import { RestricoesDerivadasEntrySchema } from "services/routes/ops/restricoes";
import { filterRestricoesForDate } from "@/app/(home)/ops/indisp/utils/indispStatus";

const cemalVencido = {
   origem: "cemal" as const,
   codigo: "cemal_vencido" as const,
   inicio: "2026-09-08",
   fim: null,
   efeito: "bloqueio" as const,
};

const desadaptacao = {
   origem: "recencia_voo" as const,
   codigo: "desadaptacao" as const,
   inicio: "2026-09-10",
   fim: null,
   efeito: "aviso" as const,
};

describe("restrições derivadas operacionais", () => {
   it("rejeita campo derivado ausente ou datas inválidas", () => {
      expect(() => RestricoesDerivadasEntrySchema.parse({})).toThrow();
      expect(() =>
         RestricoesDerivadasEntrySchema.parse({
            restricoes_derivadas: [],
         })
      ).toThrow();
      expect(() =>
         RestricoesDerivadasEntrySchema.parse({
            restricoes_derivadas: [{ ...cemalVencido, inicio: "08/09/2026" }],
            elegivel_desadaptacao: true,
         })
      ).toThrow();
   });

   it("preserva validade inclusiva e aplica o bloqueio no dia seguinte", () => {
      expect(
         filterRestricoesForDate([cemalVencido], new Date(2026, 8, 7))
      ).toEqual([]);
      expect(
         filterRestricoesForDate([cemalVencido], new Date(2026, 8, 8))
      ).toEqual([cemalVencido]);
   });
});
