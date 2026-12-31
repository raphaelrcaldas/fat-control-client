// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ApiError } from "services/Api";
import type { Pernoite, UserMission } from "services/routes/cegep/missoes";
import {
   errosCobertura,
   errosEncadeamento,
   errosJanela,
   errosPernoites,
} from "@/app/(home)/cegep/missoes/encadeamentoPernoites";

// Os hooks reais rodam; só as fronteiras de rede/contexto são trocadas.
const mutate = vi.fn();
const avisar = vi.hoisted(() => vi.fn());
/** Textos do último aviso de erro. */
const errosAvisados = (): string[] =>
   (avisar.mock.lastCall?.[0].itens ?? []).map(
      (i: { texto: string }) => i.texto
   );
vi.mock("@/hooks/queries/useMissoes", () => ({
   useCreateUpdateMissao: () => ({ mutate, isPending: false }),
   useDeleteMissao: () => ({ mutate: vi.fn(), isPending: false }),
   usePostosMissao: () => ({ data: undefined }),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: avisar, remove: vi.fn() }),
}));

const { useMissionForm } =
   await import("@/app/(home)/cegep/missoes/hooks/useMissionForm");

const SP = { codigo: 3550308, nome: "São Paulo", uf: "SP" };
const RJ = { codigo: 3304557, nome: "Rio de Janeiro", uf: "RJ" };

function pernoite(
   cid: typeof SP,
   data_ini: string,
   data_fim: string,
   overrides: Partial<Pernoite> = {}
): Pernoite {
   return {
      data_ini,
      data_fim,
      meia_diaria: false,
      acrec_desloc: false,
      obs: "",
      cidade_id: cid.codigo,
      cidade: cid as Pernoite["cidade"],
      ...overrides,
   };
}

// Horas fora da meia-noite: só a data conta.
const AFAST = "2026-03-10T09:00";
const REGRES = "2026-03-13T01:50";

describe("encadeamento (missão nacional)", () => {
   it("aceita encadeamento contínuo e cidade que volta depois de outra", () => {
      const pnts = [
         pernoite(SP, "2026-03-10", "2026-03-12"),
         pernoite(RJ, "2026-03-12", "2026-03-13"),
         pernoite(SP, "2026-03-13", "2026-03-13", { meia_diaria: true }),
      ];
      expect(errosEncadeamento(pnts, AFAST, REGRES)).toEqual([]);
   });

   it("ordena por data antes de avaliar", () => {
      const pnts = [
         pernoite(RJ, "2026-03-12", "2026-03-13"),
         pernoite(SP, "2026-03-10", "2026-03-12"),
      ];
      expect(errosEncadeamento(pnts, AFAST, REGRES)).toEqual([]);
   });

   it("recusa início fora do afastamento, dizendo qual pernoite", () => {
      expect(
         errosEncadeamento(
            [pernoite(SP, "2026-03-11", "2026-03-13")],
            AFAST,
            REGRES
         )
      ).toEqual([
         "São Paulo, SP (11 mar → 13 mar) deve começar no afastamento, 10 mar",
      ]);
   });

   it("recusa lacuna entre pernoites", () => {
      expect(
         errosEncadeamento(
            [
               pernoite(SP, "2026-03-10", "2026-03-11"),
               pernoite(RJ, "2026-03-12", "2026-03-13"),
            ],
            AFAST,
            REGRES
         )
      ).toEqual([
         "Rio de Janeiro, RJ (12 mar → 13 mar) deve começar em 11 mar, quando termina o anterior",
      ]);
   });

   it("recusa a mesma cidade em pernoites seguidos", () => {
      expect(
         errosEncadeamento(
            [
               pernoite(SP, "2026-03-10", "2026-03-12"),
               pernoite(SP, "2026-03-12", "2026-03-13"),
            ],
            AFAST,
            REGRES
         )
      ).toEqual([
         "São Paulo, SP (12 mar → 13 mar) repete a cidade do pernoite anterior: junte os dois num só",
      ]);
   });

   it("recusa fim antes do regresso", () => {
      expect(
         errosEncadeamento(
            [pernoite(SP, "2026-03-10", "2026-03-12")],
            AFAST,
            REGRES
         )
      ).toEqual([
         "São Paulo, SP (10 mar → 12 mar) deve terminar no regresso, 13 mar",
      ]);
   });

   it("recusa pernoite sem noite no meio", () => {
      expect(
         errosEncadeamento(
            [
               pernoite(SP, "2026-03-10", "2026-03-12"),
               pernoite(RJ, "2026-03-12", "2026-03-12"),
               pernoite(SP, "2026-03-12", "2026-03-13"),
            ],
            AFAST,
            REGRES
         )
      ).toEqual([
         "Rio de Janeiro, RJ (12 mar) não tem noite: só o último, com meia diária, pode começar e terminar no mesmo dia",
      ]);
   });

   it("último sem noite só vale com meia diária", () => {
      const pnts = (meia_diaria: boolean) => [
         pernoite(SP, "2026-03-10", "2026-03-13"),
         pernoite(RJ, "2026-03-13", "2026-03-13", { meia_diaria }),
      ];
      expect(errosEncadeamento(pnts(false), AFAST, REGRES)).toHaveLength(1);
      expect(errosEncadeamento(pnts(true), AFAST, REGRES)).toEqual([]);
   });

   it("missão de uma data aceita pernoite sem noite", () => {
      expect(
         errosEncadeamento(
            [pernoite(SP, "2026-03-10", "2026-03-10")],
            "2026-03-10T08:00",
            "2026-03-10T18:00"
         )
      ).toEqual([]);
   });

   it("com pernoite dentro de outro, o fim é o do que termina por último", () => {
      const erros = errosEncadeamento(
         [
            pernoite(SP, "2026-03-10", "2026-03-13"),
            pernoite(RJ, "2026-03-11", "2026-03-12"),
         ],
         AFAST,
         REGRES
      );
      expect(erros.some((e) => e.includes("deve terminar"))).toBe(false);
   });

   it("não avalia sem período, sem pernoite ou fora do período", () => {
      const ok = [pernoite(SP, "2026-03-10", "2026-03-13")];
      expect(errosEncadeamento(ok, "", REGRES)).toEqual([]);
      expect(errosEncadeamento([], AFAST, REGRES)).toEqual([]);
      expect(
         errosEncadeamento(
            [pernoite(SP, "2026-03-09", "2026-03-13")],
            AFAST,
            REGRES
         )
      ).toEqual([]);
   });
});

describe("janela do período", () => {
   it("recusa pernoite fora do período", () => {
      expect(
         errosJanela([pernoite(SP, "2026-03-09", "2026-03-14")], AFAST, REGRES)
      ).toEqual([
         "São Paulo, SP (09 mar → 14 mar) está fora do período da missão (10 mar → 13 mar)",
      ]);
   });
});

describe("cobertura (espelho da API)", () => {
   it("recusa sobreposição, citando os dois pernoites", () => {
      expect(
         errosCobertura(
            [
               pernoite(SP, "2026-03-10", "2026-03-13"),
               pernoite(RJ, "2026-03-11", "2026-03-13"),
            ],
            true
         )
      ).toEqual([
         "São Paulo, SP (10 mar → 13 mar) e Rio de Janeiro, RJ (11 mar → 13 mar) se sobrepõem",
      ]);
   });

   it("recusa meia diária num trecho que não é o último, só com c/d", () => {
      const pnts = [
         pernoite(SP, "2026-03-10", "2026-03-12", { meia_diaria: true }),
         pernoite(RJ, "2026-03-12", "2026-03-13"),
      ];
      expect(errosCobertura(pnts, true)).toHaveLength(1);
      expect(errosCobertura(pnts, false)).toEqual([]);
   });

   it("internacional dispensa só o encadeamento", () => {
      const base = { afast: AFAST, regres: REGRES, temDiarias: true };
      const pnts = [
         pernoite(SP, "2026-03-10", "2026-03-11", { meia_diaria: true }),
         pernoite(RJ, "2026-03-11", "2026-03-12"),
      ];
      expect(errosPernoites({ ...base, pnts, internacional: true })).toEqual([
         "Meia diária em São Paulo, SP (10 mar → 11 mar) conflita com o pernoite seguinte: o dia da troca já é pago por ele",
      ]);
      expect(errosPernoites({ ...base, pnts, internacional: false })).toContain(
         "Rio de Janeiro, RJ (11 mar → 12 mar) deve terminar no regresso, 13 mar"
      );
   });
});

function militar(sit: string, user_id = 1): UserMission {
   return {
      sit,
      p_g: "cp",
      user_id,
      user: { id: user_id, nome_guerra: "Teste" } as UserMission["user"],
   };
}

let client: QueryClient;
function wrapper({ children }: { children: React.ReactNode }) {
   return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
   client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
   mutate.mockReset();
   avisar.mockReset();
});

afterEach(() => {
   cleanup();
   client.clear();
});

describe("cadastro da missão", () => {
   function montarComLacuna() {
      const { result } = renderHook(
         () =>
            useMissionForm({
               missao: null,
               initialEdit: true,
               onClose: vi.fn(),
            }),
         { wrapper }
      );
      act(() => {
         const form = result.current;
         form.setTipoDoc("om");
         form.setNDoc("12");
         form.setDesc("Missão");
         form.setTipo("adm");
         form.setInd("ind");
         form.setAfast(AFAST);
         form.setRegres(REGRES);
         form.setPnts([
            pernoite(SP, "2026-03-10", "2026-03-11"),
            pernoite(RJ, "2026-03-12", "2026-03-13"),
         ]);
         form.setMils([militar("d")]);
      });
      return result;
   }

   const LACUNA =
      "Rio de Janeiro, RJ (12 mar → 13 mar) deve começar em 11 mar, quando termina o anterior";

   it("missão nacional fora do encadeamento não é enviada", () => {
      const result = montarComLacuna();
      act(() => result.current.handleSave());
      expect(mutate).not.toHaveBeenCalled();
      expect(errosAvisados()).toContain(LACUNA);
   });

   it("missão internacional é enviada mesmo fora do encadeamento", () => {
      const result = montarComLacuna();
      act(() => result.current.setInternacional(true));
      act(() => result.current.handleSave());
      expect(mutate).toHaveBeenCalledTimes(1);
      expect(mutate.mock.calls[0][0]).toMatchObject({ internacional: true });
   });

   it("sem conexão, oferece repetir com o que está na tela", () => {
      const result = montarComLacuna();
      act(() => result.current.setInternacional(true));
      act(() => result.current.handleSave());
      act(() => mutate.mock.calls[0][1].onError(new TypeError("sem conexão")));
      const { acao } = avisar.mock.lastCall![0];

      act(() => result.current.setDesc("Outra"));
      act(() => acao.onClick());
      expect(mutate).toHaveBeenCalledTimes(2);
      expect(mutate.mock.lastCall![0]).toMatchObject({ desc: "Outra" });
   });

   it("recusa do servidor não oferece repetir; campo recusado leva a ele", () => {
      const result = montarComLacuna();
      act(() => result.current.setInternacional(true));
      act(() => result.current.handleSave());
      const { onError } = mutate.mock.calls[0][1];

      act(() => onError(new ApiError("Verifique o conflito")));
      expect(avisar.mock.lastCall![0]).toMatchObject({
         message: "Verifique o conflito",
         duration: 0,
      });
      expect(avisar.mock.lastCall![0].acao).toBeUndefined();

      act(() =>
         onError(
            new ApiError("Dados inválidos", {
               "body.pernoites.0.cidade_id": "Field required",
            })
         )
      );
      expect(avisar.mock.lastCall![0].itens).toEqual([
         {
            texto: "Pernoite 1 · Cidade: obrigatório",
            campo: "missao-pernoites",
         },
      ]);
   });

   it("pernoite fora do período bloqueia o envio", () => {
      const result = montarComLacuna();
      act(() => result.current.setRegres("2026-03-12T10:00"));
      act(() => result.current.handleSave());
      expect(mutate).not.toHaveBeenCalled();
      expect(
         errosAvisados().some((e) => e.includes("está fora do período"))
      ).toBe(true);
   });
});
