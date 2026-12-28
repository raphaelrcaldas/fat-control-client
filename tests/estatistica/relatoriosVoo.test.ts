import { describe, it, expect, vi, afterEach } from "vitest";
import { formatDiaSemana } from "utils/dateHandler";
import {
   periodoPadrao,
   agruparPorDia,
   executarComLimite,
} from "@/app/(home)/estatistica/relatorios-voo/utils/relatorios";
import type { RelatorioVoo } from "services/routes/estatistica/relatoriosVoo";

const rel = (id: number, data: string): RelatorioVoo => ({
   id,
   anv: "2850",
   data,
   seq: 1,
   file_path: `11gt/2026/2850_${data}.pdf`,
   file_name: "scan.pdf",
   file_size: 1000,
   num_paginas: 1,
   obs: null,
   uploaded_by: 1,
   uploaded_by_p_g: "1t",
   uploaded_by_nome_guerra: "costa",
   created_at: "2026-09-21T12:00:00+00:00",
});

describe("formatDiaSemana", () => {
   it("usa o dia da semana da data, sem fuso", () => {
      expect(formatDiaSemana("2026-09-20")).toBe("Domingo, 20/09/2026");
      expect(formatDiaSemana("2026-09-22")).toBe("Terça, 22/09/2026");
   });
});

describe("periodoPadrao", () => {
   afterEach(() => {
      vi.useRealTimers();
   });

   it("devolve os últimos 15 dias (hoje - 14 até hoje, inclusivo)", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 8, 23)); // 2026-09-23
      expect(periodoPadrao()).toEqual({
         data_ini: "2026-09-09",
         data_fim: "2026-09-23",
      });
   });

   it("cruza o mês corretamente", () => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2026, 2, 5)); // 2026-03-05
      expect(periodoPadrao()).toEqual({
         data_ini: "2026-02-19",
         data_fim: "2026-03-05",
      });
   });
});

describe("agruparPorDia", () => {
   it("preserva a ordem da API e agrupa dias iguais", () => {
      const grupos = agruparPorDia([
         rel(3, "2026-09-20"),
         rel(2, "2026-09-20"),
         rel(1, "2026-09-18"),
      ]);
      expect(grupos.map((g) => [g.data, g.itens.map((i) => i.id)])).toEqual([
         ["2026-09-20", [3, 2]],
         ["2026-09-18", [1]],
      ]);
   });
});

describe("executarComLimite", () => {
   it("processa todos sem passar do limite de concorrência", async () => {
      let ativos = 0;
      let pico = 0;
      const feitos: number[] = [];
      await executarComLimite([1, 2, 3, 4, 5], 2, async (n) => {
         ativos += 1;
         pico = Math.max(pico, ativos);
         await new Promise((r) => setTimeout(r, 5));
         feitos.push(n);
         ativos -= 1;
      });
      expect(pico).toBe(2);
      expect(feitos.sort()).toEqual([1, 2, 3, 4, 5]);
   });
});
