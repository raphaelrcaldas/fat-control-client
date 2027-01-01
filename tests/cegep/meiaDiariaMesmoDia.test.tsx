// @vitest-environment jsdom
import React from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   render,
   renderHook,
   screen,
   waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Pernoite, UserMission } from "services/routes/cegep/missoes";
import {
   MSG_ADICIONAR_LOCALIDADE,
   MSG_MEIA_GRATIFICACAO,
   MSG_MEIA_OBRIGATORIA,
   avaliarMeiaDiariaMesmoDia,
   dataUnicaMissao,
   dataUnicaPernoites,
} from "@/app/(home)/cegep/missoes/meiaDiariaMesmoDia";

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
const simularMissao = vi.fn();
vi.mock("services/routes/cegep/missoes", async (importOriginal) => ({
   ...(await importOriginal<object>()),
   simularMissao: (...args: unknown[]) => simularMissao(...args),
}));

const { useMissionForm } =
   await import("@/app/(home)/cegep/missoes/hooks/useMissionForm");
const { useSimulacao } =
   await import("@/app/(home)/cegep/missoes/calculadora/hooks/useSimulacao");
const { PernoitesSection } =
   await import("@/app/(home)/cegep/missoes/components/sections/PernoitesSection");
const { PernoitesCard } =
   await import("@/app/(home)/cegep/missoes/calculadora/components/PernoitesCard");

const DIA = "2026-03-10";
const cidade = { codigo: 3550308, nome: "São Paulo", uf: "SP" };

function pernoite(overrides: Partial<Pernoite> = {}): Pernoite {
   return {
      data_ini: DIA,
      data_fim: DIA,
      meia_diaria: false,
      acrec_desloc: false,
      obs: "",
      cidade_id: cidade.codigo,
      cidade: cidade as Pernoite["cidade"],
      ...overrides,
   };
}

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
   simularMissao.mockReset();
   simularMissao.mockResolvedValue({
      ok: true,
      data: { total_geral: 123, combinacoes: [], pernoites: [] },
   });
});

afterEach(() => {
   cleanup();
   client.clear();
});

describe("regra pura", () => {
   it("compara datas, não duração", () => {
      expect(dataUnicaMissao(`${DIA}T08:00`, `${DIA}T16:00`)).toBe(DIA);
      expect(dataUnicaMissao(`${DIA}T20:00`, "2026-03-11T06:00")).toBeNull();
      expect(dataUnicaMissao("", `${DIA}T16:00`)).toBeNull();
   });

   it("cobre a tabela de decisão", () => {
      const sem = [pernoite()];
      const com = [pernoite({ meia_diaria: true })];
      expect(avaliarMeiaDiariaMesmoDia(DIA, ["c"], sem)).toBe("sem_meia");
      expect(avaliarMeiaDiariaMesmoDia(DIA, ["d"], sem)).toBe("sem_meia");
      expect(avaliarMeiaDiariaMesmoDia(DIA, ["d", "g"], sem)).toBe("sem_meia");
      expect(avaliarMeiaDiariaMesmoDia(DIA, ["c"], com)).toBe("atendida");
      expect(avaliarMeiaDiariaMesmoDia(DIA, ["g"], sem)).toBe("somente_g");
      expect(avaliarMeiaDiariaMesmoDia(DIA, ["g"], com)).toBe("somente_g");
      expect(avaliarMeiaDiariaMesmoDia(DIA, ["c"], [])).toBe("sem_localidade");
      expect(avaliarMeiaDiariaMesmoDia(null, ["c"], sem)).toBe("nao_aplica");
      // Sem participantes ainda: não adivinha a situação.
      expect(avaliarMeiaDiariaMesmoDia(DIA, [], sem)).toBe("nao_aplica");
   });

   it("simulação: envelope de uma data, sem ampliar a trecho isolado", () => {
      expect(dataUnicaPernoites([pernoite()])).toBe(DIA);
      expect(
         dataUnicaPernoites([
            pernoite({ data_fim: "2026-03-12" }),
            pernoite({ data_ini: "2026-03-12", data_fim: "2026-03-12" }),
         ])
      ).toBeNull();
      expect(dataUnicaPernoites([pernoite({ data_fim: "" })])).toBeNull();
      expect(
         dataUnicaPernoites([pernoite({ data_fim: "2026-03-09" })])
      ).toBeNull();
      expect(dataUnicaPernoites([])).toBeNull();
   });
});

describe("cadastro da missão", () => {
   function preencher(
      form: ReturnType<typeof useMissionForm>,
      pnts: Pernoite[],
      sits: string[]
   ) {
      form.setTipoDoc("om");
      form.setNDoc("12");
      form.setDesc("Missão");
      form.setTipo("adm");
      form.setInd("ind");
      form.setAfast(`${DIA}T08:00`);
      form.setRegres(`${DIA}T18:00`);
      form.setPnts(pnts);
      form.setMils(sits.map((sit, i) => militar(sit, i + 1)));
   }

   function montar(
      missao = null as Parameters<typeof useMissionForm>[0]["missao"]
   ) {
      return renderHook(
         () =>
            useMissionForm({
               missao,
               initialEdit: true,
               onClose: vi.fn(),
            }),
         { wrapper }
      );
   }

   it("bloqueia o envio sem meia diária e libera ao marcar", () => {
      const { result } = montar();
      act(() => preencher(result.current, [pernoite()], ["c"]));

      expect(result.current.regraMeiaDiaria).toBe("sem_meia");
      act(() => result.current.handleSave());
      expect(mutate).not.toHaveBeenCalled();
      expect(errosAvisados()).toContain(MSG_MEIA_OBRIGATORIA);

      act(() => result.current.setPnts([pernoite({ meia_diaria: true })]));
      expect(result.current.regraMeiaDiaria).toBe("atendida");
      act(() => result.current.handleSave());
      expect(mutate).toHaveBeenCalledTimes(1);
   });

   it("orienta a incluir localidade quando falta o pernoite", () => {
      const { result } = montar();
      act(() => preencher(result.current, [], ["d"]));
      act(() => result.current.handleSave());
      expect(mutate).not.toHaveBeenCalled();
      expect(errosAvisados()).toContain(MSG_ADICIONAR_LOCALIDADE);
   });

   it("somente g não recebe erro de obrigatoriedade", () => {
      const { result } = montar();
      act(() => preencher(result.current, [pernoite()], ["g"]));
      expect(result.current.regraMeiaDiaria).toBe("somente_g");
      act(() => result.current.handleSave());
      expect(mutate).toHaveBeenCalledTimes(1);
   });

   it("exibe o erro junto aos pernoites só em edição", () => {
      const props = {
         sortedPnts: [pernoite()],
         pnts: [pernoite()],
         setPnts: vi.fn(),
         afast: `${DIA}T08:00`,
         regres: `${DIA}T18:00`,
         regraMeiaDiaria: "sem_meia" as const,
         internacional: false,
         comDiaria: true,
      };
      const { rerender } = render(<PernoitesSection {...props} editMode />, {
         wrapper,
      });
      expect(screen.getByRole("alert").textContent).toContain(
         MSG_MEIA_OBRIGATORIA
      );

      rerender(<PernoitesSection {...props} editMode={false} />);
      expect(screen.queryByRole("alert")).toBeNull();

      rerender(
         <PernoitesSection {...props} editMode regraMeiaDiaria="somente_g" />
      );
      expect(screen.queryByRole("alert")).toBeNull();
   });

   it("avisa, sem erro, que o regresso ficou sem meia diária", () => {
      const pnts = [pernoite({ data_fim: "2026-03-12" })];
      const props = {
         sortedPnts: pnts,
         pnts,
         setPnts: vi.fn(),
         afast: `${DIA}T08:00`,
         regres: "2026-03-12T18:00",
         regraMeiaDiaria: "nao_aplica" as const,
         internacional: false,
         comDiaria: true,
         editMode: true,
      };
      const aviso = () => screen.queryByText(/regresso, sem meia diária/);
      const { rerender } = render(<PernoitesSection {...props} />, {
         wrapper,
      });
      expect(aviso()).not.toBeNull();
      expect(screen.queryByRole("alert")).toBeNull();

      const comMeia = [{ ...pnts[0], meia_diaria: true }];
      for (const mudanca of [
         { editMode: false },
         { internacional: true },
         { comDiaria: false },
         { regres: "2026-03-13T18:00" },
         { pnts: comMeia, sortedPnts: comMeia },
      ]) {
         rerender(<PernoitesSection {...props} {...mudanca} />);
         expect(aviso(), JSON.stringify(mudanca)).toBeNull();
      }
   });

   it("edição válida que passa a inválida ao trocar g por c/d", () => {
      const { result } = montar({
         id: 7,
         tipo_doc: "om",
         n_doc: "12",
         desc: "Histórico",
         afast: `${DIA}T08:00`,
         regres: `${DIA}T18:00`,
         indenizavel: true,
         acrec_desloc: false,
         internacional: false,
         status: "regular",
         obs: "",
         tipo: "adm",
         pernoites: [pernoite()],
         users: [militar("g")],
         etiquetas: [],
      });
      expect(result.current.regraMeiaDiaria).toBe("somente_g");

      act(() => result.current.setMils([militar("g"), militar("d", 2)]));
      expect(result.current.regraMeiaDiaria).toBe("sem_meia");
      act(() => result.current.handleSave());
      expect(mutate).not.toHaveBeenCalled();

      // Período estendido para duas datas: a regra deixa de se aplicar.
      act(() => result.current.setRegres("2026-03-11T06:00"));
      expect(result.current.regraMeiaDiaria).toBe("nao_aplica");
   });
});

describe("calculadora", () => {
   function linha(overrides: Partial<Pernoite> = {}) {
      return { ...pernoite(overrides), _key: crypto.randomUUID() };
   }

   it("não simula nem mostra resultado antigo sem meia diária", async () => {
      const { result } = renderHook(() => useSimulacao(), { wrapper });
      act(() => {
         result.current.setPnts([linha({ meia_diaria: true })]);
         result.current.setCombinacoes([
            { _key: "c1", p_g: "cp", sit: "d", qtd: 1 },
         ]);
      });
      await waitFor(() => expect(result.current.resultado).not.toBeNull());
      const chamadas = simularMissao.mock.calls.length;

      act(() => result.current.setPnts([linha({ meia_diaria: false })]));
      expect(result.current.regraMeiaDiaria).toBe("sem_meia");
      expect(result.current.resultado).toBeNull();
      expect(result.current.motivoBloqueio).toBe(MSG_MEIA_OBRIGATORIA);
      await new Promise((r) => setTimeout(r, 600));
      expect(simularMissao.mock.calls.length).toBe(chamadas);

      // Remarcar libera; nenhum pedido sai com o payload ainda inválido
      // durante o debounce.
      act(() => result.current.setPnts([linha({ meia_diaria: true })]));
      expect(result.current.motivoBloqueio).toBeNull();
      await new Promise((r) => setTimeout(r, 600));
      const comPernoite = simularMissao.mock.calls
         .map(([payload]) => payload)
         .filter((payload) => payload.pernoites.length > 0);
      expect(comPernoite.length).toBeGreaterThan(0);
      expect(comPernoite.every((p) => p.pernoites[0].meia_diaria)).toBe(true);
   });

   it("somente g calcula com ou sem meia diária", async () => {
      const { result } = renderHook(() => useSimulacao(), { wrapper });
      act(() => {
         result.current.setPnts([linha()]);
         result.current.setCombinacoes([
            { _key: "g1", p_g: "cp", sit: "g", qtd: 1 },
         ]);
      });
      expect(result.current.regraMeiaDiaria).toBe("somente_g");
      expect(result.current.motivoBloqueio).toBeNull();
      await waitFor(() => expect(simularMissao).toHaveBeenCalled());
   });

   it("associa a orientação ao campo de meia diária", () => {
      const props = {
         pnts: [linha()],
         setPnts: vi.fn(),
         invalidIdx: new Set<number>(),
      };
      const { rerender } = render(
         <PernoitesCard {...props} regraMeiaDiaria="sem_meia" />,
         { wrapper }
      );
      const ajuda = screen.getByText(MSG_MEIA_OBRIGATORIA);
      const campos = screen.getAllByRole("checkbox", {
         name: "Meia diária do pernoite 1",
      });
      expect(campos[0].getAttribute("aria-describedby")).toBe(ajuda.id);
      expect(campos[0].getAttribute("aria-invalid")).toBe("true");

      rerender(<PernoitesCard {...props} regraMeiaDiaria="somente_g" />);
      expect(screen.getByText(MSG_MEIA_GRATIFICACAO)).toBeTruthy();
      expect(screen.queryByText(MSG_MEIA_OBRIGATORIA)).toBeNull();
   });
});
