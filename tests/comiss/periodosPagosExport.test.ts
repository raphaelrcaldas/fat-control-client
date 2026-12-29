// Planilha (uma linha por período pago) e apostila (um trecho por sequência de
// pernoites encadeados) do comissionamento.
// Os arquivos gerados são lidos de volta. Rodar também com TZ=UTC.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import ExcelJS from "exceljs";
import PizZip from "pizzip";
import { gerarRelatorio } from "utils/planilhaComiss";
import { gerarRelatorioDocx } from "utils/apostilaComiss";
import { periodosPagos } from "utils/periodosPagos";
import type { ComissWithMiss } from "services/routes/cegep/comiss";
import type { Missao, Pernoite } from "services/routes/cegep/missoes";

const VALOR = 400;

// `meia` paga mais 0,5 diária na data final, como a API.
function pnt(
   cidade: string,
   data_ini: string,
   data_fim: string,
   { meia = false, ac = false } = {}
): Pernoite {
   const inteiras = (Date.parse(data_fim) - Date.parse(data_ini)) / 86_400_000;
   const diarias = inteiras + (meia ? 0.5 : 0);
   return {
      cidade: { nome: cidade, uf: "XX" },
      data_ini,
      data_fim,
      meia_diaria: meia,
      acrec_desloc: ac,
      custo: {
         subtotal: diarias * VALOR + (ac ? 95 : 0),
         ac_desloc: ac ? 95 : 0,
         vals: diarias ? [{ valor: VALOR, qtd: diarias }] : [],
         dias: inteiras + (meia ? 1 : 0),
      },
   } as Pernoite;
}

function missao(
   afast: string,
   regres: string,
   pernoites: Pernoite[],
   extra: Partial<Missao> = {}
): Missao {
   return {
      tipo_doc: "om",
      n_doc: "001",
      obs: "apoio",
      tipo: "tal",
      afast: `${afast}T08:00:00`,
      regres: `${regres}T18:00:00`,
      acrec_desloc: false,
      dias: pernoites.reduce((s, p) => s + p.custo.dias, 0),
      diarias: pernoites.reduce(
         (s, p) => s + p.custo.vals.reduce((t, v) => t + v.qtd, 0),
         0
      ),
      pernoites,
      ...extra,
   } as Missao;
}

const comiss = (missoes: Missao[]) =>
   ({
      user: {
         p_g: "3s",
         posto: { short: "3s" },
         quadro: "QSS",
         esp: "XXX",
         nome_completo: "Fulano de Tal",
         saram: "0000000",
      },
      dep: false,
      qtd_aj_ab: 1,
      qtd_aj_fc: 1,
      valor_aj_ab: 1000,
      valor_aj_fc: 900,
      dias_comp: 0,
      missoes,
   }) as unknown as ComissWithMiss;

async function planilha(missoes: Missao[]) {
   const blob = await gerarRelatorio(comiss(missoes));
   const wb = new ExcelJS.Workbook();
   await wb.xlsx.load(await blob.arrayBuffer());
   return wb.worksheets[0];
}

// O Excel mostra a parte de data do instante em UTC (serial), não a local.
const dia = (v: unknown) => (v as Date).toISOString().slice(0, 10);
const formula = (s: ExcelJS.Worksheet, ref: string) =>
   (s.getCell(ref).value as ExcelJS.CellFormulaValue).formula;
const calcular = (f: string) => Function(`return ${f}`)() as number;

async function linhas(missoes: Missao[]) {
   const s = await planilha(missoes);
   const saida = [];
   for (let r = 4; r <= s.rowCount; r++) {
      const inicio = s.getCell(r, 5).value as Date;
      const fim = s.getCell(r, 6).value as Date;
      const dias = Math.round((+fim - +inicio) / 86_400_000) + 1;
      expect(formula(s, `G${r}`)).toBe(`F${r}-E${r}+1`);
      const meias = Number(formula(s, `I${r}`).replace(`G${r}-`, ""));
      saida.push({
         inicio: dia(inicio),
         fim: dia(fim),
         dias,
         diarias: dias - meias,
         valor: calcular(formula(s, `P${r}`)),
         texto: s.getCell(r, 11).value as string,
      });
   }
   return saida;
}

const soma = (l: Awaited<ReturnType<typeof linhas>>) =>
   l.reduce(
      (t, x) => [t[0] + x.dias, t[1] + x.diarias, t[2] + x.valor],
      [0, 0, 0]
   );

const comIntervalo = () =>
   missao(
      "2026-03-04",
      "2026-03-10",
      [
         pnt("Recife", "2026-03-04", "2026-03-06", { ac: true }),
         pnt("Natal", "2026-03-10", "2026-03-10", { meia: true }),
      ],
      { acrec_desloc: true }
   );

describe("planilha do comissionamento", () => {
   it("missão sem intervalo sai como antes (valores gravados da versão anterior)", async () => {
      const s = await planilha([
         missao(
            "2026-12-14",
            "2026-12-17",
            [
               {
                  ...pnt("Manaus", "2026-12-14", "2026-12-15", { ac: true }),
                  custo: {
                     subtotal: 520,
                     ac_desloc: 95,
                     vals: [{ valor: 425, qtd: 1 }],
                     dias: 1,
                  },
               },
               {
                  ...pnt("Belém", "2026-12-15", "2026-12-17", { meia: true }),
                  custo: {
                     subtotal: 950,
                     ac_desloc: 0,
                     vals: [{ valor: 380, qtd: 2.5 }],
                     dias: 3,
                  },
               },
            ],
            { n_doc: "002", acrec_desloc: true }
         ),
      ]);

      expect(s.rowCount).toBe(4);
      expect(s.getCell("A4").value).toBe("3S QSS XXX");
      expect(s.getCell("B4").value).toBe("FULANO DE TAL");
      expect(s.getCell("C4").value).toBe("0000000");
      expect(s.getCell("D4").value).toBe("NÃO");
      expect(dia(s.getCell("E4").value)).toBe("2026-12-14");
      expect(dia(s.getCell("F4").value)).toBe("2026-12-17");
      expect(formula(s, "G4")).toBe("F4-E4+1");
      expect(formula(s, "H4")).toBe("SUM(G4:G4)");
      expect(formula(s, "I4")).toBe("G4-0.5");
      expect(formula(s, "J4")).toBe("SUM(I4:I4)");
      expect(s.getCell("K4").value).toBe(
         "OM 002 - APOIO- MISSÃO TAL - MANAUS-XX (1.0), BELÉM-XX (2.5)"
      );
      expect(s.getCell("L4").value).toBe(2);
      expect(s.getCell("M4").value).toBe(1000);
      expect(s.getCell("N4").value).toBe(900);
      expect(formula(s, "O4")).toBe("M4+N4");
      expect(formula(s, "P4")).toBe("95+((1*425)+95)+((2.5*380))");
      expect(formula(s, "Q4")).toBe("SUM(P4:P4)");
   });

   it("intervalo no meio vira duas linhas e mantém dias, diárias e valor", async () => {
      const m = comIntervalo();
      const l = await linhas([m]);

      expect(l.map((x) => [x.inicio, x.fim, x.dias, x.diarias])).toEqual([
         ["2026-03-04", "2026-03-05", 2, 2],
         ["2026-03-10", "2026-03-10", 1, 0.5],
      ]);
      expect(soma(l)).toEqual([3, 2.5, 2.5 * VALOR + 95 + 95]);
      expect(l[0].texto).toBe("OM 001 - APOIO- MISSÃO TAL - RECIFE-XX (2.0)");
      expect(l[1].texto).toBe("OM 001 - APOIO- MISSÃO TAL - NATAL-XX (0.5)");
   });

   it("intervalo no início: a linha começa no primeiro dia pago", async () => {
      const l = await linhas([
         missao("2026-03-01", "2026-03-05", [
            pnt("Recife", "2026-03-03", "2026-03-05", { meia: true }),
         ]),
      ]);
      expect(l.map((x) => [x.inicio, x.fim, x.dias])).toEqual([
         ["2026-03-03", "2026-03-05", 3],
      ]);
   });

   it("intervalo só no fim não muda a linha", async () => {
      const l = await linhas([
         missao("2026-03-01", "2026-03-09", [
            pnt("Recife", "2026-03-01", "2026-03-03", { meia: true }),
         ]),
      ]);
      expect(l.map((x) => [x.inicio, x.fim, x.dias])).toEqual([
         ["2026-03-01", "2026-03-03", 3],
      ]);
   });

   it("o acréscimo da missão entra só na primeira linha dela", async () => {
      const l = await linhas([comIntervalo()]);
      expect(l.map((x) => x.valor)).toEqual([95 + 2 * VALOR + 95, 0.5 * VALOR]);
   });

   it("duas meias diárias: cada linha e cada bloco contam a sua", async () => {
      const duas = await linhas([
         missao("2026-03-01", "2026-03-06", [
            pnt("Recife", "2026-03-01", "2026-03-02", { meia: true }),
            pnt("Natal", "2026-03-05", "2026-03-06", { meia: true }),
         ]),
      ]);
      expect(duas.map((x) => [x.dias, x.diarias])).toEqual([
         [2, 1.5],
         [2, 1.5],
      ]);

      // datas pagas contíguas com meia no meio: uma linha, desconto de 1
      const uma = await linhas([
         missao("2026-03-01", "2026-03-04", [
            pnt("Recife", "2026-03-01", "2026-03-02", { meia: true }),
            pnt("Natal", "2026-03-03", "2026-03-04", { meia: true }),
         ]),
      ]);
      expect(uma.map((x) => [x.dias, x.diarias])).toEqual([[4, 3]]);
   });

   it("ordena pernoites e leva o de 0 dia para o bloco vizinho", async () => {
      const l = await linhas([
         missao("2026-03-01", "2026-03-12", [
            pnt("Natal", "2026-03-10", "2026-03-12"),
            pnt("Semdia", "2026-03-07", "2026-03-07", { ac: true }),
            pnt("Recife", "2026-03-02", "2026-03-04"),
            pnt("Antes", "2026-03-01", "2026-03-01", { ac: true }),
         ]),
      ]);
      expect(l.map((x) => [x.inicio, x.fim, x.valor])).toEqual([
         // sem anterior, o "Antes" vai para o seguinte
         ["2026-03-02", "2026-03-03", 2 * VALOR + 95 + 95],
         ["2026-03-10", "2026-03-11", 2 * VALOR],
      ]);
      expect(l[0].texto).toContain("SEMDIA-XX (0.0), RECIFE-XX");
      expect(l[0].texto).toContain("ANTES-XX (0.0)");
   });

   it.each<[string, (m: Missao) => void]>([
      ["dias divergem", (m) => (m.dias = 9)],
      ["diárias divergem", (m) => (m.diarias = 1)],
      [
         "custo zerado",
         (m) => {
            m.dias = 0;
            m.diarias = 0;
            m.pernoites.forEach(
               (p) =>
                  (p.custo = {
                     subtotal: 0,
                     ac_desloc: 0,
                     vals: [],
                     dias: 0,
                  })
            );
         },
      ],
   ])(
      "%s: uma linha só, do afastamento com os dias da missão",
      async (_, estragar) => {
         const m = comIntervalo();
         estragar(m);
         const s = await planilha([m]);
         expect(s.rowCount).toBe(4);
         expect(dia(s.getCell("E4").value)).toBe("2026-03-04");
         const fim = new Date(Date.UTC(2026, 2, 4 + m.dias - 1));
         expect(dia(s.getCell("F4").value)).toBe(dia(fim));
         expect(s.getCell("K4").value).toContain("RECIFE-XX");
         expect(s.getCell("K4").value).toContain("NATAL-XX");
         expect(JSON.stringify(s.getCell("P4").value)).not.toContain("()");
      }
   );

   it.each<[string, (m: Missao) => void]>([
      ["cache antigo", (m) => (m.pernoites[0].custo.vals = [])],
      ["cache inválido", (m) => (m.situacao_custo = "estrutura_invalida")],
   ])("%s: avisa em vez de sair com R$ 0,00", async (_, estragar) => {
      const m = comIntervalo();
      estragar(m);
      await expect(planilha([m])).rejects.toThrow(
         /Custo da missão OM 001 .*Acione o suporte/
      );
   });

   it("dois valores vigentes no mesmo pernoite entram na fórmula", async () => {
      const m = comIntervalo();
      m.pernoites[0].custo.vals = [
         { valor: 400, qtd: 1 },
         { valor: 450, qtd: 1 },
      ];
      const l = await linhas([m]);
      expect(l.map((x) => x.diarias)).toEqual([2, 0.5]);
      expect(l[0].valor).toBe(95 + 400 + 450 + 95);
   });

   it("sem custo calculado não gera documento com valor errado", async () => {
      const m = comIntervalo();
      delete m.pernoites[1].custo;
      await expect(planilha([m])).rejects.toThrow();
   });

   it("mescla e soma pelo número de linhas; diárias com uma casa", async () => {
      const s = await planilha([
         comIntervalo(),
         missao("2026-04-01", "2026-04-02", [
            pnt("Recife", "2026-04-01", "2026-04-02", { meia: true }),
         ]),
      ]);
      expect(s.rowCount).toBe(6);
      for (const col of ["A", "B", "C", "D", "H", "J", "L", "M", "N", "O", "Q"])
         expect(s.getCell(`${col}6`).master.address).toBe(`${col}4`);
      for (const col of ["E", "F", "G", "I", "K", "P"])
         expect(s.getCell(`${col}5`).isMerged).toBe(false);
      expect(formula(s, "H4")).toBe("SUM(G4:G6)");
      expect(formula(s, "J4")).toBe("SUM(I4:I6)");
      expect(formula(s, "Q4")).toBe("SUM(P4:P6)");
      expect(s.getCell("J4").numFmt).toBe("0.0");
      expect(s.getCell("J4").numFmt).toBe(s.getCell("I4").numFmt);
      expect(s.getCell("J4").alignment).toEqual(s.getCell("I4").alignment);
   });

   it("não desloca datas na virada de mês e de ano", async () => {
      const l = await linhas([
         missao("2026-12-31", "2027-01-05", [
            pnt("Recife", "2026-12-31", "2027-01-01", { meia: true }),
            pnt("Natal", "2027-01-05", "2027-01-05", { meia: true }),
         ]),
      ]);
      expect(l.map((x) => [x.inicio, x.fim])).toEqual([
         ["2026-12-31", "2027-01-01"],
         ["2027-01-05", "2027-01-05"],
      ]);
   });

   it("data paga duas vezes abre outro período, sem perder dia", () => {
      const p = periodosPagos(
         missao("2026-08-28", "2026-08-29", [
            pnt("Recife", "2026-08-28", "2026-08-29", { meia: true }),
            pnt("Natal", "2026-08-29", "2026-08-29", { meia: true }),
         ])
      );
      expect(p.map((x) => [x.inicio, x.fim, x.dias])).toEqual([
         ["2026-08-28", "2026-08-29", 2],
         ["2026-08-29", "2026-08-29", 1],
      ]);
   });
});

describe("apostila do comissionamento", () => {
   beforeEach(() => {
      const modelo = readFileSync(
         resolve(import.meta.dirname, "../../public/templates/apostila.docx")
      );
      vi.stubGlobal(
         "fetch",
         vi.fn(async () => new Response(new Uint8Array(modelo)))
      );
      // o formato segue o navegador; o teste fixa pt-BR
      vi.spyOn(Date.prototype, "toLocaleDateString").mockImplementation(
         function (this: Date) {
            return new Intl.DateTimeFormat("pt-BR").format(this);
         }
      );
   });
   afterEach(() => {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
   });

   async function texto(m: Missao) {
      const blob = await gerarRelatorioDocx(comiss([m]));
      const zip = new PizZip(await blob.arrayBuffer());
      return zip
         .file("word/document.xml")
         .asText()
         .replace(/<[^>]+>/g, "");
   }

   it.each<[string, Missao, string]>([
      [
         "um período",
         missao("2026-03-04", "2026-03-06", [
            pnt("Recife", "2026-03-04", "2026-03-06", { meia: true }),
         ]),
         "de 04/03/2026 a 06/03/2026 (3 dias);",
      ],
      [
         "dois períodos",
         comIntervalo(),
         "de 04/03/2026 a 06/03/2026 e em 10/03/2026 (3 dias);",
      ],
      [
         "três períodos",
         missao("2026-03-01", "2026-03-12", [
            pnt("Recife", "2026-03-01", "2026-03-03"),
            pnt("Natal", "2026-03-05", "2026-03-06"),
            pnt("Belém", "2026-03-10", "2026-03-12"),
         ]),
         "de 01/03/2026 a 03/03/2026, de 05/03/2026 a 06/03/2026 e de 10/03/2026 a 12/03/2026 (5 dias);",
      ],
      [
         "um dia só",
         missao("2026-03-04", "2026-03-04", [
            pnt("Recife", "2026-03-04", "2026-03-04", { meia: true }),
         ]),
         ", de 04/03/2026 a 04/03/2026 (1 dia);",
      ],
      [
         "regresso não pago",
         missao("2026-03-04", "2026-03-07", [
            pnt("Recife", "2026-03-04", "2026-03-07"),
         ]),
         "de 04/03/2026 a 07/03/2026 (3 dias);",
      ],
      [
         "volta não paga depois de um dia só",
         missao("2026-11-13", "2026-11-22", [
            pnt("Recife", "2026-11-13", "2026-11-14"),
            pnt("Natal", "2026-11-21", "2026-11-22"),
         ]),
         "de 13/11/2026 a 14/11/2026 e de 21/11/2026 a 22/11/2026 (2 dias);",
      ],
      [
         "dia pago duas vezes não repete a data",
         missao("2025-08-28", "2025-08-29", [
            pnt("Recife", "2025-08-28", "2025-08-29", { meia: true }),
            pnt("Natal", "2025-08-29", "2025-08-29", { meia: true }),
         ]),
         "de 28/08/2025 a 29/08/2025 (3 dias);",
      ],
      [
         "pernoites encadeados fora de ordem são um período só",
         missao("2026-03-04", "2026-03-10", [
            pnt("Natal", "2026-03-07", "2026-03-10"),
            pnt("Recife", "2026-03-04", "2026-03-07"),
         ]),
         "de 04/03/2026 a 10/03/2026 (6 dias);",
      ],
      [
         "pernoite nacional só no início termina no pernoite, não no regresso",
         missao("2026-09-27", "2026-10-03", [
            pnt("Recife", "2026-09-27", "2026-09-28"),
         ]),
         "de 27/09/2026 a 28/09/2026 (1 dia);",
      ],
   ])("%s", async (_, m, esperado) => {
      expect(await texto(m)).toContain(esperado);
   });
});
