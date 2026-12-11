// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Pernoite, UserMission } from "services/routes/cegep/missoes";
import {
   ajustesCobertura,
   ajustesEncadeamento,
   ajustesJanela,
   ajustesPernoites,
} from "@/app/(home)/cegep/missoes/encadeamentoPernoites";

// Os hooks reais rodam; só as fronteiras de rede/contexto são trocadas.
const mutate = vi.fn();
vi.mock("@/hooks/queries/useMissoes", () => ({
   useCreateUpdateMissao: () => ({ mutate, isPending: false }),
   useDeleteMissao: () => ({ mutate: vi.fn(), isPending: false }),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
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

const textos = (a: { texto: string }[]) => a.map((x) => x.texto);

describe("encadeamento (missão nacional)", () => {
   it("aceita encadeamento contínuo e cidade que volta depois de outra", () => {
      const pnts = [
         pernoite(SP, "2026-03-10", "2026-03-12"),
         pernoite(RJ, "2026-03-12", "2026-03-13"),
         pernoite(SP, "2026-03-13", "2026-03-13", { meia_diaria: true }),
      ];
      expect(ajustesEncadeamento(pnts, AFAST, REGRES)).toEqual([]);
   });

   it("ordena por data antes de avaliar", () => {
      const pnts = [
         pernoite(RJ, "2026-03-12", "2026-03-13"),
         pernoite(SP, "2026-03-10", "2026-03-12"),
      ];
      expect(ajustesEncadeamento(pnts, AFAST, REGRES)).toEqual([]);
   });

   it("início fora do afastamento: diz qual e oferece começar nele", () => {
      const sp = pernoite(SP, "2026-03-11", "2026-03-13");
      const [ajuste] = ajustesEncadeamento([sp], AFAST, REGRES);
      expect(ajuste.texto).toBe(
         "São Paulo, SP (11 mar → 13 mar) deve começar no afastamento, 10 mar"
      );
      expect(ajuste.pernoites).toEqual([sp]);
      expect(ajuste.acao?.rotulo).toBe("Começar em 10 mar");
      expect(ajuste.acao?.aplicar([sp])[0]).toMatchObject({
         data_ini: "2026-03-10",
         data_fim: "2026-03-13",
      });
   });

   it("lacuna entre pernoites: o seguinte começa quando o anterior termina", () => {
      const sp = pernoite(SP, "2026-03-10", "2026-03-11");
      const rj = pernoite(RJ, "2026-03-12", "2026-03-13");
      const [ajuste] = ajustesEncadeamento([sp, rj], AFAST, REGRES);
      expect(ajuste.texto).toBe(
         "Rio de Janeiro, RJ (12 mar → 13 mar) deve começar em 11 mar, quando termina o anterior"
      );
      const corrigidos = ajuste.acao!.aplicar([sp, rj]);
      expect(ajustesEncadeamento(corrigidos, AFAST, REGRES)).toEqual([]);
   });

   it("cidade repetida em seguida: une os dois num só", () => {
      const a = pernoite(SP, "2026-03-10", "2026-03-11", { obs: "ida" });
      const b = pernoite(SP, "2026-03-12", "2026-03-13", {
         acrec_desloc: true,
         obs: "volta",
      });
      const ajustes = ajustesEncadeamento([a, b], AFAST, REGRES);
      expect(textos(ajustes)).toEqual([
         "São Paulo, SP (12 mar → 13 mar) deve começar em 11 mar, quando termina o anterior",
         "São Paulo, SP (12 mar → 13 mar) repete a cidade do pernoite anterior: junte os dois num só",
      ]);
      const unidos = ajustes[1].acao!.aplicar([a, b]);
      expect(unidos).toEqual([
         {
            ...a,
            data_fim: "2026-03-13",
            acrec_desloc: true,
            obs: "ida · volta",
         },
      ]);
      expect(ajustesEncadeamento(unidos, AFAST, REGRES)).toEqual([]);
   });

   it("fim antes do regresso: oferece terminar nele", () => {
      const sp = pernoite(SP, "2026-03-10", "2026-03-12");
      const [ajuste] = ajustesEncadeamento([sp], AFAST, REGRES);
      expect(ajuste.texto).toBe(
         "São Paulo, SP (10 mar → 12 mar) deve terminar no regresso, 13 mar"
      );
      expect(ajuste.acao?.rotulo).toBe("Terminar em 13 mar");
   });

   it("pernoite sem noite no meio é recusado, sem ação automática", () => {
      const ajustes = ajustesEncadeamento(
         [
            pernoite(SP, "2026-03-10", "2026-03-12"),
            pernoite(RJ, "2026-03-12", "2026-03-12"),
            pernoite(SP, "2026-03-12", "2026-03-13"),
         ],
         AFAST,
         REGRES
      );
      expect(ajustes).toHaveLength(1);
      expect(ajustes[0].texto).toBe(
         "Rio de Janeiro, RJ (12 mar) não tem noite: só o último, com meia diária, pode começar e terminar no mesmo dia"
      );
      expect(ajustes[0].acao).toBeUndefined();
   });

   it("último sem noite só vale com meia diária", () => {
      const pnts = (meia_diaria: boolean) => [
         pernoite(SP, "2026-03-10", "2026-03-13"),
         pernoite(RJ, "2026-03-13", "2026-03-13", { meia_diaria }),
      ];
      expect(ajustesEncadeamento(pnts(false), AFAST, REGRES)).toHaveLength(1);
      expect(ajustesEncadeamento(pnts(true), AFAST, REGRES)).toEqual([]);
   });

   it("missão de uma data aceita pernoite sem noite", () => {
      expect(
         ajustesEncadeamento(
            [pernoite(SP, "2026-03-10", "2026-03-10")],
            "2026-03-10T08:00",
            "2026-03-10T18:00"
         )
      ).toEqual([]);
   });

   it("com pernoite dentro de outro, o fim é o do que termina por último", () => {
      const ajustes = ajustesEncadeamento(
         [
            pernoite(SP, "2026-03-10", "2026-03-13"),
            pernoite(RJ, "2026-03-11", "2026-03-12"),
         ],
         AFAST,
         REGRES
      );
      expect(textos(ajustes).some((t) => t.includes("deve terminar"))).toBe(
         false
      );
   });

   it("não avalia sem período, sem pernoite ou fora do período", () => {
      const ok = [pernoite(SP, "2026-03-10", "2026-03-13")];
      expect(ajustesEncadeamento(ok, "", REGRES)).toEqual([]);
      expect(ajustesEncadeamento([], AFAST, REGRES)).toEqual([]);
      expect(
         ajustesEncadeamento(
            [pernoite(SP, "2026-03-09", "2026-03-13")],
            AFAST,
            REGRES
         )
      ).toEqual([]);
   });
});

describe("janela do período", () => {
   it("pernoite fora do período: ajusta às datas da missão", () => {
      const sp = pernoite(SP, "2026-03-09", "2026-03-14");
      const [ajuste] = ajustesJanela([sp], AFAST, REGRES);
      expect(ajuste.texto).toBe(
         "São Paulo, SP (09 mar → 14 mar) está fora do período da missão (10 mar → 13 mar)"
      );
      expect(ajuste.acao?.aplicar([sp])[0]).toMatchObject({
         data_ini: "2026-03-10",
         data_fim: "2026-03-13",
      });
   });

   it("sem ação quando o pernoite fica todo fora", () => {
      const [ajuste] = ajustesJanela(
         [pernoite(SP, "2026-03-20", "2026-03-21")],
         AFAST,
         REGRES
      );
      expect(ajuste.acao).toBeUndefined();
   });
});

describe("cobertura (espelho da API)", () => {
   it("sobreposição cita os dois pernoites", () => {
      const sp = pernoite(SP, "2026-03-10", "2026-03-13");
      const rj = pernoite(RJ, "2026-03-11", "2026-03-13");
      const [ajuste] = ajustesCobertura([sp, rj], true);
      expect(ajuste.texto).toBe(
         "São Paulo, SP (10 mar → 13 mar) e Rio de Janeiro, RJ (11 mar → 13 mar) se sobrepõem"
      );
      expect(ajuste.pernoites).toEqual([sp, rj]);
   });

   it("meia diária num trecho que não é o último, só com c/d", () => {
      const pnts = [
         pernoite(SP, "2026-03-10", "2026-03-12", { meia_diaria: true }),
         pernoite(RJ, "2026-03-12", "2026-03-13"),
      ];
      const [ajuste] = ajustesCobertura(pnts, true);
      expect(ajuste.acao?.rotulo).toBe("Tirar meia diária");
      expect(ajustesCobertura(ajuste.acao!.aplicar(pnts), true)).toEqual([]);
      expect(ajustesCobertura(pnts, false)).toEqual([]);
   });

   it("internacional dispensa só o encadeamento", () => {
      const base = { afast: AFAST, regres: REGRES, temDiarias: true };
      const pnts = [
         pernoite(SP, "2026-03-10", "2026-03-11", { meia_diaria: true }),
         pernoite(RJ, "2026-03-11", "2026-03-12"),
      ];
      expect(
         textos(ajustesPernoites({ ...base, pnts, internacional: true }))
      ).toEqual([
         "Meia diária em São Paulo, SP (10 mar → 11 mar) conflita com o pernoite seguinte: o dia da troca já é pago por ele",
      ]);
      expect(
         textos(ajustesPernoites({ ...base, pnts, internacional: false }))
      ).toContain(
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
      expect(result.current.validationErrors).toContain(`- ${LACUNA}`);
   });

   it("missão internacional é enviada mesmo fora do encadeamento", () => {
      const result = montarComLacuna();
      act(() => result.current.setInternacional(true));
      act(() => result.current.handleSave());
      expect(mutate).toHaveBeenCalledTimes(1);
      expect(mutate.mock.calls[0][0]).toMatchObject({ internacional: true });
   });

   it("expõe os mesmos ajustes que bloqueiam o envio; a ação corrige", () => {
      const result = montarComLacuna();
      expect(textos(result.current.ajustesPnts)).toEqual([LACUNA]);
      const [ajuste] = result.current.ajustesPnts;
      act(() =>
         result.current.setPnts(ajuste.acao!.aplicar(result.current.pnts))
      );
      expect(result.current.ajustesPnts).toEqual([]);
      act(() => result.current.handleSave());
      expect(mutate).toHaveBeenCalledTimes(1);
   });

   it("pernoite fora do período entra nos ajustes, não só no envio", () => {
      const result = montarComLacuna();
      act(() => result.current.setRegres("2026-03-12T10:00"));
      expect(
         textos(result.current.ajustesPnts).some((t) =>
            t.includes("está fora do período")
         )
      ).toBe(true);
   });
});
