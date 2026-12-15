import { describe, expect, it } from "vitest";
import type {
   CustoCombinacaoPernoiteOut,
   CustoMilitarOut,
   CustoParcelaOut,
   CustoPernoiteResumoOut,
   MissaoCustosComValores,
   MissaoCustosInvalido,
   SitMissao,
} from "services/routes/cegep/missoes";
import {
   TEXTOS_CUSTO,
   acrescimosMissao,
   coresPernoitesCusto,
   detalheMilitar,
   estadoCusto,
   faixaDias,
   gruposPorSituacao,
   parcelaCusto,
   pernoitesCusto,
   resumoCusto,
   temValores,
   textoApuradoEm,
   textoDiasContados,
   textoGatilho,
   valorCompacto,
} from "@/app/(home)/cegep/missoes/components/custos/custosMissao";

/** `realCurrency` usa espaço não separável depois de "R$". */
const rs = (s: string) => s.replace(/R\$ /g, "R$ ");
/** O compacto também prende o "mil"/"mi" ao número. */
const compacto = (s: string) => s.replaceAll(" ", " ");

// ============ Fixture: missão 759 (cache v2 local), nomes fictícios ============
// Recife 13–20/11, Porto Alegre 20–21/11, Florianópolis 21–22/11 com meia
// diária no regresso. 3 × 2S comissionados (diária R$ 380 + acréscimo da
// missão R$ 95), 1S e 2S em grat rep (2% do soldo por dia).

const ALVES = 11;
const BRITO = 12;
const CUNHA = 13;
const DUARTE = 14;
const ELIAS = 15;

function militar(
   user_id: number,
   p_g: string,
   nome_guerra: string,
   sit: SitMissao,
   total: number,
   diarias: number,
   acrescimo_missao: number
): CustoMilitarOut {
   return {
      user_id,
      p_g,
      nome_guerra,
      sit,
      chave: `${p_g}|${sit}`,
      situacao: "ok",
      total,
      dias: 10,
      diarias,
      acrescimo_missao,
   };
}

function parcela(
   tipo: CustoParcelaOut["tipo"],
   qtd: number,
   valor_unit: number,
   total: number,
   data_ini: string | null,
   data_fim: string | null
): CustoParcelaOut {
   return {
      tipo,
      qtd,
      valor_unit,
      total,
      data_ini,
      data_fim,
      ref:
         tipo === "acrescimo_pernoite"
            ? null
            : {
                 tabela: tipo === "gratificacao" ? "soldo" : "diaria",
                 id: 1,
              },
   };
}

function comb(
   p_g: string,
   sit: SitMissao,
   qtd: number,
   subtotal: number,
   total: number,
   dia_ini: string,
   dia_fim: string,
   diarias: number,
   parcelas: CustoParcelaOut[]
): CustoCombinacaoPernoiteOut {
   return {
      chave: `${p_g}|${sit}`,
      p_g,
      sit,
      qtd,
      subtotal,
      total,
      dias: parcelas.reduce((n, p) => n + p.qtd, 0),
      diarias,
      dia_ini,
      dia_fim,
      parcelas,
   };
}

const RECIFE: CustoPernoiteResumoOut = {
   id: 101,
   cidade: { nome: "Recife", uf: "PE" },
   data_ini: "2026-11-13",
   data_fim: "2026-11-20",
   grupo_cid: 2,
   acrescimo: 0,
   total: 9771.52,
   combinacoes: [
      comb("1s", "g", 1, 958.08, 958.08, "2026-11-13", "2026-11-20", 0, [
         parcela("gratificacao", 8, 119.76, 958.08, "2026-11-13", "2026-11-20"),
      ]),
      comb("2s", "c", 3, 2660, 7980, "2026-11-13", "2026-11-19", 7, [
         parcela("diaria", 7, 380, 2660, "2026-11-13", "2026-11-19"),
      ]),
      comb("2s", "g", 1, 833.44, 833.44, "2026-11-13", "2026-11-20", 0, [
         parcela("gratificacao", 8, 104.18, 833.44, "2026-11-13", "2026-11-20"),
      ]),
   ],
};

const PORTO_ALEGRE: CustoPernoiteResumoOut = {
   id: 102,
   cidade: { nome: "Porto Alegre", uf: "RS" },
   data_ini: "2026-11-20",
   data_fim: "2026-11-21",
   grupo_cid: 2,
   acrescimo: 0,
   total: 1363.94,
   combinacoes: [
      comb("1s", "g", 1, 119.76, 119.76, "2026-11-21", "2026-11-21", 0, [
         parcela("gratificacao", 1, 119.76, 119.76, "2026-11-21", "2026-11-21"),
      ]),
      comb("2s", "c", 3, 380, 1140, "2026-11-20", "2026-11-20", 1, [
         parcela("diaria", 1, 380, 380, "2026-11-20", "2026-11-20"),
      ]),
      comb("2s", "g", 1, 104.18, 104.18, "2026-11-21", "2026-11-21", 0, [
         parcela("gratificacao", 1, 104.18, 104.18, "2026-11-21", "2026-11-21"),
      ]),
   ],
};

const FLORIANOPOLIS: CustoPernoiteResumoOut = {
   id: 103,
   cidade: { nome: "Florianópolis", uf: "SC" },
   data_ini: "2026-11-21",
   data_fim: "2026-11-22",
   grupo_cid: 2,
   acrescimo: 0,
   total: 1933.94,
   combinacoes: [
      comb("1s", "g", 1, 119.76, 119.76, "2026-11-22", "2026-11-22", 0, [
         parcela("gratificacao", 1, 119.76, 119.76, "2026-11-22", "2026-11-22"),
      ]),
      comb("2s", "c", 3, 570, 1710, "2026-11-21", "2026-11-22", 1.5, [
         parcela("diaria", 1, 380, 380, "2026-11-21", "2026-11-21"),
         parcela("meia_diaria", 1, 190, 190, "2026-11-22", "2026-11-22"),
      ]),
      comb("2s", "g", 1, 104.18, 104.18, "2026-11-22", "2026-11-22", 0, [
         parcela("gratificacao", 1, 104.18, 104.18, "2026-11-22", "2026-11-22"),
      ]),
   ],
};

const MISSAO_759: MissaoCustosComValores = {
   situacao: "ok",
   calculado_em: "2026-11-30T18:02:00Z",
   versao_formula: 2,
   congelada: false,
   legado: false,
   total: 13354.4,
   por_situacao: [
      { sit: "c", qtd: 3, total: 11115, acrescimo: 285 },
      { sit: "g", qtd: 2, total: 2239.4, acrescimo: 0 },
   ],
   militares: [
      militar(ALVES, "1s", "alves", "g", 1197.6, 0, 0),
      militar(BRITO, "2s", "brito", "c", 3705, 9.5, 95),
      militar(CUNHA, "2s", "cunha", "c", 3705, 9.5, 95),
      militar(DUARTE, "2s", "duarte", "c", 3705, 9.5, 95),
      militar(ELIAS, "2s", "elias", "g", 1041.8, 0, 0),
   ],
   pernoites: [RECIFE, PORTO_ALEGRE, FLORIANOPOLIS],
};

const INVALIDO: MissaoCustosInvalido = {
   situacao: "estrutura_invalida",
   calculado_em: null,
   versao_formula: null,
   congelada: false,
   legado: false,
   total: null,
   por_situacao: [],
   militares: [],
   pernoites: [],
};

const SEM_PERNOITES: MissaoCustosComValores = {
   situacao: "ok",
   calculado_em: "2026-11-30T18:02:00Z",
   versao_formula: 2,
   congelada: false,
   legado: false,
   total: 0,
   por_situacao: [{ sit: "d", qtd: 1, total: 0, acrescimo: 0 }],
   militares: [
      {
         ...militar(BRITO, "2s", "brito", "d", 0, 0, 0),
         dias: 0,
      },
   ],
   pernoites: [],
};

// Cache v1 convertido: sem `calculado_em`, parcelas vazias e sem faixa de
// dias; um grat rep com acréscimo da missão (permitido no legado).
const LEGADO: MissaoCustosComValores = {
   situacao: "formula_anterior",
   calculado_em: null,
   versao_formula: 1,
   congelada: false,
   legado: true,
   total: 345,
   por_situacao: [{ sit: "g", qtd: 1, total: 345, acrescimo: 95 }],
   militares: [{ ...militar(ALVES, "1s", "alves", "g", 345, 0, 95), dias: 2 }],
   pernoites: [
      {
         id: 201,
         cidade: { nome: "Recife", uf: "PE" },
         data_ini: "2026-03-08",
         data_fim: "2026-03-10",
         grupo_cid: 2,
         acrescimo: 0,
         total: 250,
         combinacoes: [
            {
               chave: "1s|g",
               p_g: "1s",
               sit: "g",
               qtd: 1,
               subtotal: 250,
               total: 250,
               dias: 2,
               diarias: 0,
               dia_ini: null,
               dia_fim: null,
               parcelas: [],
            },
         ],
      },
   ],
};

// Dados alterados: a cidade calculada não é mais a de nenhum pernoite.
const CIDADE_NULA: MissaoCustosComValores = {
   ...MISSAO_759,
   situacao: "dados_alterados",
   pernoites: [{ ...RECIFE, cidade: null }, PORTO_ALEGRE, FLORIANOPOLIS],
};

// ============ Testes ============

describe("estado derivado", () => {
   it("missão normal tem valores", () => {
      expect(estadoCusto(MISSAO_759)).toBe("comValores");
      expect(temValores(MISSAO_759)).toBe(true);
   });

   it("cache inválido não tem valores", () => {
      expect(estadoCusto(INVALIDO)).toBe("invalido");
      expect(temValores(INVALIDO)).toBe(false);
   });

   it("missão sem pernoites", () => {
      expect(estadoCusto(SEM_PERNOITES)).toBe("semPernoites");
   });

   it("legado e dados alterados têm valores", () => {
      expect(estadoCusto(LEGADO)).toBe("comValores");
      expect(estadoCusto(CIDADE_NULA)).toBe("comValores");
   });

   it("estadoCusto e resumoCusto seguem a mesma regra", () => {
      for (const c of [MISSAO_759, INVALIDO, SEM_PERNOITES, LEGADO]) {
         expect(resumoCusto(c).estado).toBe(estadoCusto(c));
      }
   });
});

describe("resumoCusto", () => {
   it("missão 759: total e grupos por situação", () => {
      const r = resumoCusto(MISSAO_759);
      if (r.estado === "invalido") throw new Error("esperava valores");

      expect(r.estado).toBe("comValores");
      expect(r.situacao).toBe("ok");
      expect(r.totalTexto).toBe(rs("R$ 13.354,40"));
      // O horário depende do fuso de quem roda; a data e o formato não.
      expect(r.apuradoEm).toMatch(
         /^Valores apurados em 30\/11\/2026 \d{2}:\d{2}$/
      );

      expect(r.grupos.map((g) => g.cabecalho)).toEqual([
         rs("Comissionado · 3 · R$ 11.115,00"),
         rs("Grat Rep · 2 · R$ 2.239,40"),
      ]);
      const [c, g] = r.grupos;
      expect(c.ressalva).toBe(TEXTOS_CUSTO.ressalvaComissionado);
      expect(g.ressalva).toBeNull();
      expect(c.cores.badgeColor).toBe("bg-blue-500");
      expect(g.cores.badgeColor).toBe("bg-orange-500");
   });

   it("militares de cada grupo na ordem recebida, com o valor da API", () => {
      const [c, g] = gruposPorSituacao(MISSAO_759);
      expect(c.militares.map((m) => m.identificacao)).toEqual([
         "2S BRITO",
         "2S CUNHA",
         "2S DUARTE",
      ]);
      expect(g.militares.map((m) => [m.identificacao, m.totalTexto])).toEqual([
         ["1S ALVES", rs("R$ 1.197,60")],
         ["2S ELIAS", rs("R$ 1.041,80")],
      ]);
      expect(c.militares[0]).toMatchObject({
         userId: BRITO,
         posto: "2s",
         nomeGuerra: "brito",
         totalTexto: rs("R$ 3.705,00"),
      });
   });

   it("cache inválido: sem valor nenhum", () => {
      expect(resumoCusto(INVALIDO)).toEqual({
         estado: "invalido",
         situacao: "estrutura_invalida",
      });
   });

   it("sem pernoites: total zero, militares zerados", () => {
      const r = resumoCusto(SEM_PERNOITES);
      if (r.estado === "invalido") throw new Error("esperava valores");
      expect(r.estado).toBe("semPernoites");
      expect(r.totalTexto).toBe(rs("R$ 0,00"));
      expect(r.grupos).toHaveLength(1);
      expect(r.grupos[0].cabecalho).toBe(rs("Diária · 1 · R$ 0,00"));
      expect(r.grupos[0].militares[0].totalTexto).toBe(rs("R$ 0,00"));
   });

   it("legado: sem data de apuração", () => {
      const r = resumoCusto(LEGADO);
      if (r.estado === "invalido") throw new Error("esperava valores");
      expect(r.apuradoEm).toBeNull();
      expect(r.situacao).toBe("formula_anterior");
   });
});

describe("textoGatilho", () => {
   it("valor cheio e compacto", () => {
      expect(textoGatilho(MISSAO_759)).toEqual({
         cheio: rs("R$ 13.354,40"),
         compacto: compacto("R$ 13,4 mil"),
      });
   });

   it("inválido não mostra valor", () => {
      expect(textoGatilho(INVALIDO)).toEqual({
         cheio: TEXTOS_CUSTO.indisponivel,
         compacto: TEXTOS_CUSTO.indisponivel,
      });
   });
});

describe("valorCompacto", () => {
   it.each([
      [0, "R$ 0,00"],
      [334.16, "R$ 334,16"],
      [999.99, "R$ 999,99"],
      [1000, "R$ 1 mil"],
      [13354.4, "R$ 13,4 mil"],
      [999_960, "R$ 1 mi"],
      [1_234_567, "R$ 1,2 mi"],
   ])("%s → %s", (valor, esperado) => {
      expect(valorCompacto(valor)).toBe(compacto(esperado));
   });
});

describe("datas", () => {
   it("faixa de dias em DD/MM", () => {
      expect(faixaDias("2026-11-13", "2026-11-19")).toBe("13/11 a 19/11");
      expect(faixaDias("2026-11-22", "2026-11-22")).toBe("22/11");
      expect(faixaDias(null, "2026-11-22")).toBeNull();
   });

   it("dias contados com o vocabulário da tela", () => {
      expect(textoDiasContados("2026-11-13", "2026-11-19")).toBe(
         "dias 13/11 a 19/11"
      );
      expect(textoDiasContados("2026-11-22", "2026-11-22")).toBe("dia 22/11");
      expect(textoDiasContados(null, null)).toBeNull();
   });

   it("sem data de apuração, sem texto", () => {
      expect(textoApuradoEm(null)).toBeNull();
   });
});

describe("parcelaCusto", () => {
   it("textos de cada tipo de parcela", () => {
      const contas = [
         parcela("diaria", 7, 380, 2660, "2026-11-13", "2026-11-19"),
         parcela("diaria", 1, 380, 380, "2026-11-20", "2026-11-20"),
         parcela("meia_diaria", 1, 190, 190, "2026-11-22", "2026-11-22"),
         parcela("meia_diaria", 2, 190, 380, "2026-11-21", "2026-11-22"),
         parcela("gratificacao", 8, 119.76, 958.08, "2026-11-13", "2026-11-20"),
         parcela("gratificacao", 1, 104.18, 104.18, "2026-11-22", "2026-11-22"),
      ].map((p) => parcelaCusto(p).conta);
      expect(contas).toEqual(
         [
            "7 diárias × R$ 380,00",
            "1 diária × R$ 380,00",
            "1 meia diária × R$ 190,00",
            "2 meias diárias × R$ 190,00",
            "8 dias de gratificação × R$ 119,76",
            "1 dia de gratificação × R$ 104,18",
         ].map(rs)
      );
   });

   it("acréscimo do pernoite: só o rótulo, sem datas", () => {
      expect(
         parcelaCusto(parcela("acrescimo_pernoite", 1, 95, 95, null, null))
      ).toEqual({
         tipo: "acrescimo_pernoite",
         conta: "Acréscimo de deslocamento",
         periodo: null,
         totalTexto: rs("R$ 95,00"),
      });
   });
});

describe("detalheMilitar", () => {
   it("comissionado: pernoites, dias contados, parcelas e acréscimo", () => {
      const d = detalheMilitar(MISSAO_759, BRITO);
      if (!d) throw new Error("militar não encontrado");

      expect(d.militar.identificacao).toBe("2S BRITO");
      expect(d.militar.totalTexto).toBe(rs("R$ 3.705,00"));
      expect(d.rotuloSituacao).toBe("Comissionado");
      expect(d.ressalva).toBe(TEXTOS_CUSTO.ressalvaComissionado);
      expect(d.semDetalhe).toBe(false);

      expect(
         d.pernoites.map((p) => [
            p.cidade,
            p.periodo,
            p.diasContados,
            p.subtotalTexto,
            p.parcelas.map((x) => x.conta),
         ])
      ).toEqual([
         [
            "Recife, PE",
            "13/11 a 20/11",
            "dias 13/11 a 19/11",
            rs("R$ 2.660,00"),
            [rs("7 diárias × R$ 380,00")],
         ],
         [
            "Porto Alegre, RS",
            "20/11 a 21/11",
            "dia 20/11",
            rs("R$ 380,00"),
            [rs("1 diária × R$ 380,00")],
         ],
         [
            "Florianópolis, SC",
            "21/11 a 22/11",
            "dias 21/11 a 22/11",
            rs("R$ 570,00"),
            [rs("1 diária × R$ 380,00"), rs("1 meia diária × R$ 190,00")],
         ],
      ]);
      expect(d.acrescimoMissao).toEqual({
         rotulo: "Acréscimo de deslocamento",
         totalTexto: rs("R$ 95,00"),
      });
   });

   it("parcela só leva a faixa quando difere dos dias contados", () => {
      const d = detalheMilitar(MISSAO_759, BRITO);
      if (!d) throw new Error("militar não encontrado");
      // Recife: 7 diárias 13/11 a 19/11 = dias contados → sem repetir.
      expect(d.pernoites[0].parcelas.map((p) => p.periodo)).toEqual([null]);
      // Florianópolis: dias 21/11 a 22/11, parcelas em 21/11 e 22/11.
      expect(d.pernoites[2].parcelas.map((p) => p.periodo)).toEqual([
         "21/11",
         "22/11",
      ]);
      // Na lista "Todos", a mesma regra.
      const c = pernoitesCusto(MISSAO_759)[2].combinacoes.find(
         (x) => x.chave === "2s|c"
      );
      expect(c?.parcelas.map((p) => p.periodo)).toEqual(["21/11", "22/11"]);
   });

   it("grat rep: gratificação por dia e sem acréscimo", () => {
      const d = detalheMilitar(MISSAO_759, ALVES);
      if (!d) throw new Error("militar não encontrado");
      expect(d.ressalva).toBeNull();
      expect(d.acrescimoMissao).toBeNull();
      expect(d.pernoites[0].parcelas[0].conta).toBe(
         rs("8 dias de gratificação × R$ 119,76")
      );
      expect(d.pernoites[0].diasContados).toBe("dias 13/11 a 20/11");
      expect(d.pernoites[1].diasContados).toBe("dia 21/11");
   });

   it("militar ausente devolve null", () => {
      expect(detalheMilitar(MISSAO_759, 999)).toBeNull();
   });

   it("legado: sem parcelas nem faixa; acréscimo do grat rep só como número", () => {
      const d = detalheMilitar(LEGADO, ALVES);
      if (!d) throw new Error("militar não encontrado");
      expect(d.semDetalhe).toBe(true);
      expect(d.pernoites).toHaveLength(1);
      expect(d.pernoites[0].parcelas).toEqual([]);
      expect(d.pernoites[0].diasContados).toBeNull();
      expect(d.pernoites[0].subtotalTexto).toBe(rs("R$ 250,00"));
      expect(d.acrescimoMissao?.totalTexto).toBe(rs("R$ 95,00"));
   });

   it("cidade nula vira o aviso de cidade alterada", () => {
      const d = detalheMilitar(CIDADE_NULA, BRITO);
      if (!d) throw new Error("militar não encontrado");
      expect(d.pernoites[0].cidade).toBe(TEXTOS_CUSTO.cidadeAlterada);
      expect(d.pernoites[0].cidadeConhecida).toBe(false);
      expect(d.pernoites[1].cidadeConhecida).toBe(true);
   });
});

describe("pernoitesCusto e acrescimosMissao", () => {
   it("pernoites com o total da API e as combinações", () => {
      const ps = pernoitesCusto(MISSAO_759);
      expect(ps.map((p) => [p.cidade, p.periodo, p.totalTexto])).toEqual([
         ["Recife, PE", "13/11 a 20/11", rs("R$ 9.771,52")],
         ["Porto Alegre, RS", "20/11 a 21/11", rs("R$ 1.363,94")],
         ["Florianópolis, SC", "21/11 a 22/11", rs("R$ 1.933,94")],
      ]);
      const c = ps[0].combinacoes.find((x) => x.chave === "2s|c");
      expect(c).toMatchObject({
         rotulo: "3 × 2S · Comissionado",
         diasContados: "dias 13/11 a 19/11",
         subtotalTexto: rs("R$ 2.660,00"),
         totalTexto: rs("R$ 7.980,00"),
      });
   });

   it("acréscimo da missão por grupo, sem somar grupos", () => {
      expect(acrescimosMissao(MISSAO_759)).toEqual([
         {
            sit: "c",
            rotuloSituacao: "Comissionado",
            totalTexto: rs("R$ 285,00"),
         },
      ]);
   });
});

describe("coresPernoitesCusto", () => {
   it("casa pelo id com os pernoites atuais; o que sumiu fica sem cor", () => {
      const atuais = [
         {
            id: 101,
            data_ini: "2026-11-13",
            data_fim: "2026-11-20",
            cidade_id: 1,
         },
         {
            id: 102,
            data_ini: "2026-11-20",
            data_fim: "2026-11-21",
            cidade_id: 2,
         },
         // 103 foi trocado depois do cálculo
         {
            id: 104,
            data_ini: "2026-11-21",
            data_fim: "2026-11-22",
            cidade_id: 1,
         },
      ];
      const cores = coresPernoitesCusto(MISSAO_759, atuais);
      expect(cores.get(101)?.fundo).toBe("bg-sky-700");
      expect(cores.get(102)?.fundo).toBe("bg-stone-700");
      expect(cores.has(103)).toBe(false);
   });

   it("pernoite com cidade calculada nula fica sem cor (marcador neutro)", () => {
      const atuais = [
         {
            id: 101,
            data_ini: "2026-11-13",
            data_fim: "2026-11-20",
            cidade_id: 1,
         },
         {
            id: 102,
            data_ini: "2026-11-20",
            data_fim: "2026-11-21",
            cidade_id: 2,
         },
         {
            id: 103,
            data_ini: "2026-11-21",
            data_fim: "2026-11-22",
            cidade_id: 3,
         },
      ];
      const cores = coresPernoitesCusto(CIDADE_NULA, atuais);
      expect(cores.has(101)).toBe(false);
      expect(cores.has(102)).toBe(true);
   });
});
