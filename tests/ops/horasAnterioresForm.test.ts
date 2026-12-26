import { describe, expect, it } from "vitest";
import {
   comLinha,
   alterarCadastro,
   conflitoComData,
   errosDaApi,
   mensagemDeFalha,
   payloadDe,
   rascunhoDe,
   removerLinha,
   salvarLinha,
   SEM_CONEXAO,
   validarDataCadastro,
   validarLinha,
   type LinhaRascunho,
   type Preparo,
} from "@/app/(home)/ops/trip/[id]/components/horasAnterioresForm";
import type {
   HorasAnteriores,
   HorasAntLinha,
} from "services/routes/ops/horasAnteriores";
import { ApiError } from "services/Api";
import { minutesToTime, parseHorasAcumuladas } from "utils/dateHandler";

const HOJE = "2026-12-21";

const cadastroDe = (c: HorasAnteriores) => ({
   ...c,
   data_cadastro: c.data_cadastro ?? "",
});

const linha = (parte: Partial<LinhaRascunho> = {}): LinhaRascunho => ({
   projeto: "C8",
   total: "1234:05",
   ano: "10:00",
   ultimoVoo: "2026-03-01",
   ...parte,
});

const gravada = (parte: Partial<HorasAntLinha> = {}): HorasAntLinha => ({
   projeto: "C8",
   modelo: "kc-390",
   is_sim: false,
   min_total: 74045,
   min_ano: 600,
   ultimo_voo: "2026-05-20",
   ...parte,
});

const validar = (
   parte: Partial<LinhaRascunho> = {},
   usados: string[] = [],
   vooIncompleto = false
) =>
   validarLinha(linha(parte), {
      dataCadastro: "2026-06-01",
      usados: new Set(usados),
      vooIncompleto,
   });

describe("parseHorasAcumuladas", () => {
   it.each([
      ["0:00", 0],
      ["00:05", 5],
      ["1234:05", 74045],
      [" 50000:00 ", 3_000_000],
   ])("%s", (texto, minutos) => {
      expect(parseHorasAcumuladas(texto)).toBe(minutos);
   });

   it.each(["", "1234", "12:5", "12:60", "-1:00", "1h30", "123456:00"])(
      "recusa %j",
      (texto) => expect(parseHorasAcumuladas(texto)).toBeNull()
   );

   it("é o inverso de minutesToTime acima de 100 horas", () => {
      expect(parseHorasAcumuladas(minutesToTime(74045))).toBe(74045);
   });
});

describe("validarDataCadastro", () => {
   it.each([
      ["", "Informe a data de cadastro"],
      ["2026-02-30", "Data incompleta ou inválida"],
      ["2019-12-31", "A data não pode ser anterior a 2020"],
      ["2026-12-22", "A data não pode ser futura"],
      ["2020-01-01", undefined],
      [HOJE, undefined],
   ])("%j", (data, erro) => {
      expect(validarDataCadastro(data, HOJE)).toBe(erro);
   });
});

describe("validarLinha", () => {
   it("monta a linha em minutos, com voo ausente nulo", () => {
      expect(validar().linha).toEqual({
         projeto: "C8",
         min_total: 74045,
         min_ano: 600,
         ultimo_voo: "2026-03-01",
      });
      expect(validar({ ano: "0:00", ultimoVoo: "" }).linha).toMatchObject({
         min_ano: 0,
         ultimo_voo: null,
      });
   });

   it("exige projeto e recusa repetido", () => {
      expect(validar({ projeto: "" }).erros.projeto).toBe("Escolha o projeto");
      expect(validar({}, ["C8"]).erros.projeto).toBe("Projeto repetido");
   });

   it("valida formato, minutos, teto e ano maior que o total", () => {
      expect(validar({ total: "" }).erros.total).toBe(
         "Informe as horas totais"
      );
      expect(validar({ total: "12:5" }).erros.total).toBe(
         "Use o formato HHHH:MM"
      );
      expect(validar({ total: "1234:60" }).erros.total).toBe(
         "Minutos de 00 a 59"
      );
      expect(validar({ ano: "1:99" }).erros.ano).toBe("Minutos de 00 a 59");
      expect(validar({ total: "50000:01" }).erros.total).toBe(
         "Máximo de 50000:00"
      );
      expect(validar({ total: "5:00" }).erros.ano).toBe(
         "Maior que as horas totais"
      );
   });

   it("aceita o teto e horas no ano iguais ao total", () => {
      expect(validar({ total: "50000:00", ano: "50000:00" }).erros).toEqual({});
   });

   it("último voo tem de ser anterior à data de cadastro", () => {
      expect(validar({ ultimoVoo: "2026-06-01" }).erros.ultimoVoo).toBe(
         "Deve ser anterior à data de cadastro"
      );
      expect(validar({ ultimoVoo: "2026-05-31" }).erros).toEqual({});
   });

   it("horas no ano exigem último voo no ano; o inverso não", () => {
      const semVoo = "Há horas no ano: informe um voo de 2026";
      expect(validar({ ultimoVoo: "" }).erros.ultimoVoo).toBe(semVoo);
      expect(validar({ ultimoVoo: "2025-12-31" }).erros.ultimoVoo).toBe(semVoo);
      expect(validar({ ano: "00:00" }).erros).toEqual({});
      expect(validar({ ano: "00:00", ultimoVoo: "2025-12-31" }).erros).toEqual(
         {}
      );
   });

   it("data digitada pela metade não vira 'não informado'", () => {
      const r = validar({ ano: "00:00", ultimoVoo: "" }, [], true);
      expect(r.linha).toBeNull();
      expect(r.erros.ultimoVoo).toBe("Data incompleta ou inválida");
   });

   it("recusa a 51ª linha", () => {
      const outras = (n: number) =>
         Array.from({ length: n }, (_, i) => `P${i}`);
      expect(validar({}, outras(49)).linha).not.toBeNull();
      const r = validar({}, outras(50));
      expect(r.linha).toBeNull();
      expect(r.erros.geral).toBe("No máximo 50 projetos");
   });
});

describe("conflitoComData", () => {
   it("aceita a data que mantém as linhas válidas", () => {
      expect(conflitoComData([gravada()], "2026-05-21")).toBeUndefined();
      expect(conflitoComData([], "2020-01-01")).toBeUndefined();
   });

   const ultimoVoo =
      "KC-390: o último voo (20/05/2026) precisa ser anterior à data de cadastro. Corrija o último voo do projeto.";
   const outroAno =
      "KC-390: tem horas no ano que não são de 2025. Zere as horas no ano do projeto antes de mudar a data.";

   it("diz o que fazer com o voo posterior à data", () => {
      expect(conflitoComData([gravada()], "2026-05-20")).toBe(ultimoVoo);
   });

   const osDois =
      "KC-390: o último voo (20/05/2026) precisa ser anterior à data de cadastro e há horas no ano que não são de 2025. No projeto, zere as horas no ano e corrija o último voo.";

   it("junta numa instrução os dois conflitos do mesmo projeto", () => {
      expect(conflitoComData([gravada()], "2025-12-01")).toBe(osDois);
   });

   it("lista os conflitos de todos os projetos", () => {
      const outra = gravada({
         projeto: "S8",
         modelo: "c-105",
         ultimo_voo: "2024-01-10",
      });
      expect(conflitoComData([gravada(), outra], "2025-12-01")).toBe(
         [osDois, outroAno.replace("KC-390", "C-105")].join("\n")
      );
   });

   it("aceita voo no ano da nova data sem horas no ano", () => {
      const antiga = gravada({ min_ano: 0, ultimo_voo: "2025-12-01" });
      expect(conflitoComData([antiga], "2025-12-15")).toBeUndefined();
   });

   it("zerar as horas no ano libera a mudança para outro ano", () => {
      const antiga = gravada({ ultimo_voo: "2026-01-10" });
      expect(conflitoComData([antiga], "2027-01-05")).toBe(
         outroAno.replace("2025", "2027")
      );
      const { linha: zerada } = validarLinha(
         linha({ ano: "00:00", ultimoVoo: "2026-01-10" }),
         { dataCadastro: "2026-06-01", usados: new Set() }
      );
      expect(zerada).toMatchObject({ min_ano: 0, ultimo_voo: "2026-01-10" });
      expect(
         conflitoComData([gravada({ ...zerada })], "2027-01-05")
      ).toBeUndefined();
   });
});

describe("alteração sobre o cadastro atual", () => {
   const atual: HorasAnteriores = {
      data_cadastro: "2026-06-01",
      obs: "de fora",
      linhas: [gravada(), gravada({ projeto: "S8", modelo: "c-105" })],
      avisos: [],
      catalogo: [],
   };
   const excluido: HorasAnteriores = {
      ...atual,
      data_cadastro: null,
      obs: null,
      linhas: [],
   };
   const projetos = (preparo: Preparo) =>
      "payload" in preparo
         ? preparo.payload.linhas.map((l) => l.projeto)
         : preparo;

   it("preserva o que está gravado e muda só o pedido", () => {
      expect(alterarCadastro(atual, { obs: "nova" }, false)).toEqual({
         payload: { ...payloadDe(cadastroDe(atual)), obs: "nova" },
      });
      expect(projetos(removerLinha(atual, "C8"))).toEqual(["S8"]);
      expect(
         projetos(salvarLinha(atual, linha({ projeto: "E1" }), {}))
      ).toEqual(["C8", "S8", "E1"]);
      expect(
         salvarLinha(atual, linha({ projeto: "S8" }), { original: "S8" })
      ).toMatchObject({ indice: 1 });
      expect(
         alterarCadastro(atual, { data: "2026-07-01" }, false)
      ).toMatchObject({
         payload: { data_cadastro: "2026-07-01", obs: "de fora" },
      });
   });

   it("cadastro excluído por fora descarta linha, observação e remoção", () => {
      const conflito = { conflito: "excluido" };
      expect(alterarCadastro(excluido, { obs: "x" }, false)).toEqual(conflito);
      expect(removerLinha(excluido, "C8")).toEqual(conflito);
      expect(salvarLinha(excluido, linha(), { original: "C8" })).toEqual(
         conflito
      );
   });

   it("linha removida por fora não é recriada", () => {
      const conflito = { conflito: "linha-removida" };
      expect(
         salvarLinha(atual, linha({ projeto: "E1" }), { original: "E1" })
      ).toEqual(conflito);
      expect(removerLinha(atual, "E1")).toEqual(conflito);
   });

   it("projeto incluído por fora é recusado no campo, sem duplicar", () => {
      const texto = "KC-390 já consta no cadastro.";
      const recusa = { recusa: texto, erros: { projeto: texto } };
      expect(salvarLinha(atual, linha(), {})).toEqual(recusa);
      expect(salvarLinha(atual, linha(), { original: "S8" })).toEqual(recusa);
   });

   it("a data não recria o excluído nem sobrescreve o criado por fora", () => {
      expect(alterarCadastro(excluido, { data: "2026-07-01" }, false)).toEqual({
         conflito: "excluido",
      });
      expect(alterarCadastro(atual, { data: "2026-07-01" }, true)).toEqual({
         conflito: "ja-criado",
      });
      expect(alterarCadastro(excluido, { data: "2026-07-01" }, true)).toEqual({
         payload: {
            data_cadastro: "2026-07-01",
            obs: null,
            linhas: [],
         },
      });
   });

   it("revalida contra o estado atual", () => {
      // Outra sessão antecipou a data: o voo digitado deixou de caber.
      const antecipado = { ...atual, data_cadastro: "2026-02-01", linhas: [] };
      expect(salvarLinha(antecipado, linha(), {})).toMatchObject({
         erros: { ultimoVoo: "Deve ser anterior à data de cadastro" },
      });
      expect(
         alterarCadastro(atual, { data: "2026-05-01" }, false)
      ).toHaveProperty("recusa");
   });
});

describe("montagem do PUT", () => {
   const cadastro = {
      data_cadastro: "2026-06-01",
      obs: "extrato",
      linhas: [gravada(), gravada({ projeto: "S8", modelo: "c-105" })],
      avisos: [],
      catalogo: [],
   };
   const nova = {
      projeto: "E1",
      min_total: 1,
      min_ano: 0,
      ultimo_voo: null,
   };

   it("leva o cadastro inteiro, sem os campos só de leitura", () => {
      const payload = payloadDe(cadastro);
      expect(payload).toMatchObject({
         data_cadastro: "2026-06-01",
         obs: "extrato",
      });
      expect(payload.linhas[0]).toEqual({
         projeto: "C8",
         min_total: 74045,
         min_ano: 600,
         ultimo_voo: "2026-05-20",
      });
   });

   it("acrescenta no fim ou troca no lugar e informa o índice", () => {
      const { linhas } = payloadDe(cadastro);
      expect(comLinha(linhas, nova)).toMatchObject({ indice: 2 });
      const troca = comLinha(linhas, nova, "C8");
      expect(troca.indice).toBe(0);
      expect(troca.linhas.map((l) => l.projeto)).toEqual(["E1", "S8"]);
   });

   it("abre a linha gravada em HHHH:MM", () => {
      expect(rascunhoDe(gravada({ ultimo_voo: null, min_ano: 0 }))).toEqual({
         projeto: "C8",
         total: "1234:05",
         ano: "00:00",
         ultimoVoo: "",
      });
   });
});

describe("erros da API", () => {
   it("devolve ao campo só os erros da linha enviada", () => {
      expect(
         errosDaApi(
            {
               "body.linhas.1.min_total":
                  "Input should be less than or equal to 3000000",
               "body.linhas.1": "Value error, C8: horas no ano maiores",
               "body.linhas.0.min_ano": "Value error, outra linha",
               "body.linhas.7.min_ano": "Value error, fora da lista",
               "body.linhas": "Value error, sem índice",
               "body.obs": "Value error, Observação longa",
            },
            1
         )
      ).toEqual({
         total: "deve ser ≤ 3000000",
         geral: "C8: horas no ano maiores",
      });
   });

   it("traduz a falha de rede e preserva a mensagem da API", () => {
      expect(mensagemDeFalha(new TypeError("Failed to fetch"), "x")).toBe(
         SEM_CONEXAO
      );
      expect(mensagemDeFalha(new ApiError("Inativo"), "x")).toBe("Inativo");
   });
});
