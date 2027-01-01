// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";

import { useOrdemForm } from "@/app/(home)/ops/om/components/OrdemDetail/hooks/useOrdemForm";
import type {
   EtapaOut,
   Etiqueta,
   OrdemMissaoOut,
} from "services/routes/om/ordens";

const mocks = vi.hoisted(() => ({
   createOrdem: vi.fn(),
   updateOrdem: vi.fn(),
   principais: [] as { cod: string }[],
   perms: ["update"] as string[],
}));

vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({
      roles: ["perfil_teste"],
      perms: mocks.perms.map((name) => ({
         resource: "ops.ordem_missao",
         name,
      })),
   }),
}));

vi.mock("@/hooks/queries", () => ({
   useCreateOrdem: () => ({ mutateAsync: mocks.createOrdem }),
   useUpdateOrdem: () => ({ mutateAsync: mocks.updateOrdem }),
   useFuncoes: () => ({ principais: mocks.principais }),
}));

afterEach(() => {
   cleanup();
   vi.clearAllMocks();
   mocks.principais = [];
   mocks.perms = ["update"];
});

describe("useOrdemForm — catálogo de funções vazio ou parcial", () => {
   // Regressão: até o commit que corrigiu getValidationErrors, o catálogo
   // vazio (useFuncoes().principais === [] no primeiro render, antes da
   // query assíncrona resolver) fazia buildInitialState gerar
   // `tripulacao = {}`, e o acesso a `tripulacao.pil.length` explodia com
   // TypeError logo no primeiro render — a página caía no error.tsx.
   it("não lança com o catálogo de funções vazio (F5 em /ops/om/nova antes da query resolver)", () => {
      mocks.principais = [];

      expect(() =>
         renderHook(() => useOrdemForm({ ordem: null, isNew: true }))
      ).not.toThrow();
   });

   // Regressão: unidade que não opera loadmaster não deve ter a OM bloqueada
   // por "Pelo menos 1 Loadmaster é obrigatório" — a chave "lm" nem existe em
   // `tripulacao` (ver OrdemTripulacao.tsx: a regra é a chave ausente já
   // remover a exigência da função).
   it("não exige loadmaster quando o catálogo da unidade não opera a função", () => {
      mocks.principais = [{ cod: "pil" }, { cod: "mc" }];

      const { result } = renderHook(() =>
         useOrdemForm({ ordem: null, isNew: true })
      );

      expect(result.current.validationErrors.loadmaster).toBe(false);
      // As funções operadas continuam exigidas (sem tripulante selecionado)
      expect(result.current.validationErrors.piloto).toBe(true);
      expect(result.current.validationErrors.mecanico).toBe(true);
   });
});

const etiquetaA: Etiqueta = {
   id: 1,
   nome: "A",
   cor: "#111111",
   descricao: null,
};
const etiquetaB: Etiqueta = {
   id: 2,
   nome: "B",
   cor: "#222222",
   descricao: null,
};

const makeEtapa = (
   id: number,
   origem: string,
   dest: string,
   dtDep: string,
   dtArr: string
): EtapaOut => ({
   id,
   ordem_id: 10,
   dt_dep: dtDep,
   origem,
   dest,
   dt_arr: dtArr,
   alternativa: "SBSP",
   tvoo_alt: 30,
   qtd_comb: 10,
   esf_aer: "",
   tvoo_etp: 60,
});

// OM mínima válida em rascunho: o form nasce editável para quem tem `update`.
const makeOrdem = (
   overrides: Partial<OrdemMissaoOut> = {}
): OrdemMissaoOut => ({
   id: 10,
   numero: "001/2026",
   matricula_anv: "2850",
   tipo: "Transporte",
   projeto: "",
   status: "rascunho",
   campos_especiais: [],
   doc_ref: null,
   data_saida: null,
   esf_aer: 120,
   created_by: 1,
   created_at: "2026-09-01T00:00:00",
   updated_at: null,
   deleted_at: null,
   etapas: [
      makeEtapa(
         1,
         "SBGL",
         "SBBR",
         "2026-09-10T10:00:00",
         "2026-09-10T11:00:00"
      ),
      makeEtapa(
         2,
         "SBBR",
         "SBSP",
         "2026-09-10T14:00:00",
         "2026-09-10T15:00:00"
      ),
   ],
   tripulacao: [],
   etiquetas: [],
   ...overrides,
});

describe("useOrdemForm — detecção de alteração e edição de etapas", () => {
   // Regressão: o LabelPicker devolve as etiquetas na ordem do catálogo, mas
   // a relação no backend não tem order_by — a mesma seleção em outra ordem
   // acusava alteração (e travava a sincronização via serverChanged).
   it("mesmas etiquetas em outra ordem não contam como alteração", () => {
      mocks.principais = [{ cod: "pil" }, { cod: "mc" }, { cod: "lm" }];
      const ordem = makeOrdem({ etiquetas: [etiquetaB, etiquetaA] });

      const { result } = renderHook(() =>
         useOrdemForm({ ordem, isNew: false })
      );
      expect(result.current.hasChanges).toBe(false);

      act(() => {
         result.current.updateEtiquetas([etiquetaA, etiquetaB]);
      });

      expect(result.current.formData.etiquetas.map((e) => e.id)).toEqual([
         1, 2,
      ]);
      expect(result.current.hasChanges).toBe(false);
   });

   // Regressão: mudar o dt_dep de B para antes de A reordena as etapas; a
   // propagação usava o novo índice e reescrevia a origem de A (que ninguém
   // tocou) com o destino de B.
   it("updateEtapa que muda a posição da etapa não altera a origem da outra", () => {
      mocks.principais = [{ cod: "pil" }, { cod: "mc" }, { cod: "lm" }];
      const ordem = makeOrdem();

      const { result } = renderHook(() =>
         useOrdemForm({ ordem, isNew: false })
      );

      const etapaB = {
         ...result.current.formData.etapas[1],
         dt_dep: "2026-09-10T08:00:00",
         dt_arr: "2026-09-10T09:00:00",
      };
      act(() => {
         result.current.updateEtapa(1, etapaB);
      });

      const etapas = result.current.formData.etapas;
      // B passou a ser a primeira; A continua SBGL→SBBR
      expect(etapas.map((e) => e.id)).toEqual([2, 1]);
      expect(etapas[1].origem).toBe("SBGL");
      expect(etapas[1].dest).toBe("SBBR");
   });

   it("updateEtapa sem mudança de posição propaga o destino para a origem da próxima", () => {
      mocks.principais = [{ cod: "pil" }, { cod: "mc" }, { cod: "lm" }];
      const ordem = makeOrdem();

      const { result } = renderHook(() =>
         useOrdemForm({ ordem, isNew: false })
      );

      const etapaA = { ...result.current.formData.etapas[0], dest: "SBCF" };
      act(() => {
         result.current.updateEtapa(0, etapaA);
      });

      const etapas = result.current.formData.etapas;
      expect(etapas.map((e) => e.id)).toEqual([1, 2]);
      expect(etapas[1].origem).toBe("SBCF");
   });

   describe("atraso encadeia as etapas seguintes", () => {
      const tres = () =>
         makeOrdem({
            etapas: [
               ["SBGL", "SBBR", "2026-12-31T10:00:00Z", "2026-12-31T11:00:00Z"],
               ["SBBR", "SBSP", "2026-12-31T14:00:00Z", "2026-12-31T15:00:00Z"],
               ["SBSP", "SBGL", "2026-12-31T23:00:00Z", "2027-01-01T00:30:00Z"],
            ].map(([o, d, dep, arr], i) => makeEtapa(i + 1, o, d, dep, arr)),
         });
      const editar = (index: number, dep: string, arr: string) => {
         mocks.principais = [{ cod: "pil" }];
         const ordem = tres();
         const { result } = renderHook(() =>
            useOrdemForm({ ordem, isNew: false })
         );
         act(() =>
            result.current.updateEtapa(index, {
               ...result.current.formData.etapas[index],
               dt_dep: dep,
               dt_arr: arr,
            })
         );
         return result.current.formData.etapas.map((e) => [
            e.id,
            e.dt_dep,
            e.dt_arr,
         ]);
      };

      it("um dia na primeira leva as outras um dia, na mesma ordem", () => {
         expect(
            editar(0, "2027-01-01T10:00:00Z", "2027-01-01T11:00:00Z")
         ).toEqual([
            [1, "2027-01-01T10:00:00Z", "2027-01-01T11:00:00Z"],
            [2, "2027-01-01T14:00:00Z", "2027-01-01T15:00:00Z"],
            [3, "2027-01-01T23:00:00Z", "2027-01-02T00:30:00Z"],
         ]);
      });

      it("atraso na do meio não mexe na anterior; só o pouso conta", () => {
         expect(
            editar(1, "2026-12-31T14:00:00Z", "2026-12-31T15:40:00Z")
         ).toEqual([
            [1, "2026-12-31T10:00:00Z", "2026-12-31T11:00:00Z"],
            [2, "2026-12-31T14:00:00Z", "2026-12-31T15:40:00Z"],
            [3, "2026-12-31T23:40:00Z", "2027-01-01T01:10:00Z"],
         ]);
      });

      it("adiantar não puxa as outras", () => {
         expect(
            editar(0, "2026-12-30T10:00:00Z", "2026-12-30T11:00:00Z").slice(1)
         ).toEqual([
            [2, "2026-12-31T14:00:00Z", "2026-12-31T15:00:00Z"],
            [3, "2026-12-31T23:00:00Z", "2027-01-01T00:30:00Z"],
         ]);
      });
   });
});

describe("useOrdemForm — permissão de edição", () => {
   const abrir = (
      perms: string[],
      props: { isNew?: boolean; isCloning?: boolean } = {}
   ) => {
      mocks.perms = perms;
      mocks.principais = [{ cod: "pil" }];
      return renderHook(
         (p: { ordem: OrdemMissaoOut | null }) =>
            useOrdemForm({
               ordem: p.ordem,
               isNew: props.isNew ?? false,
               isCloning: props.isCloning,
            }),
         { initialProps: { ordem: props.isNew ? null : makeOrdem() } }
      ).result;
   };

   it.each([[["view"]], [["view", "create"]]])(
      "rascunho abre só para leitura com %j",
      (perms) => {
         expect(abrir(perms).current.isReadOnlyMode).toBe(true);
      }
   );

   it("rascunho abre em edição com update", () => {
      expect(abrir(["view", "update"]).current.isReadOnlyMode).toBe(false);
   });

   it("OM nova e clone não dependem de update", () => {
      expect(abrir(["create"], { isNew: true }).current.isReadOnlyMode).toBe(
         false
      );
      expect(
         abrir(["create"], { isCloning: true }).current.isReadOnlyMode
      ).toBe(false);
   });
});

describe("useOrdemForm — trava de salvamento", () => {
   const enviar = async (
      ordem: OrdemMissaoOut | null,
      props: { isNew?: boolean } = {}
   ) => {
      mocks.principais = [{ cod: "pil" }, { cod: "mc" }];
      const { result } = renderHook(() =>
         useOrdemForm({
            ordem,
            isNew: props.isNew ?? false,
         })
      );
      await act(async () => {
         await result.current.handleSubmit({
            preventDefault: () => {},
         } as React.FormEvent);
      });
      return result.current;
   };

   it("OM aprovada é salva só com a validação completa", async () => {
      const form = await enviar(makeOrdem({ status: "aprovada", tipo: "" }));
      expect(mocks.updateOrdem).not.toHaveBeenCalled();
      expect(form.formValidationErrors).toContain(
         "Descrição da missão é obrigatória"
      );
      expect(form.errosVisiveis?.tipo).toBe(true);
      expect(form.errosVisiveis?.piloto).toBe(true);
   });

   it.each([true, false])(
      "rascunho (novo: %s) exige a aeronave e só ela fica marcada",
      async (isNew) => {
         const form = await enviar(
            isNew
               ? null
               : makeOrdem({ matricula_anv: "", tipo: "", etapas: [] }),
            { isNew }
         );
         expect(mocks.createOrdem).not.toHaveBeenCalled();
         expect(mocks.updateOrdem).not.toHaveBeenCalled();
         expect(form.formValidationErrors).toEqual(["Aeronave é obrigatória"]);
         expect(form.errosVisiveis).toEqual({
            numero: false,
            tipo: false,
            matriculaAeronave: true,
            etapas: false,
            piloto: false,
            mecanico: false,
            loadmaster: false,
         });
      }
   );
});
