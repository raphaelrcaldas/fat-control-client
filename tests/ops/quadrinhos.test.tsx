// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
   within,
} from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClientDoApp } from "../helpers/queryClientDoApp";

const m = vi.hoisted(() => ({
   push: vi.fn(),
   refetchFuncoes: vi.fn(),
   funcoesFalharam: false,
   getQuads: vi.fn(),
   getQuadsOrfaos: vi.fn(),
   addQuad: vi.fn(),
   getEqualizacao: vi.fn(),
   equalizarQuads: vi.fn(),
   getQuadsType: vi.fn(),
   createQuadsType: vi.fn(),
   updateQuadsType: vi.fn(),
   updateQuadsGroup: vi.fn(),
}));
vi.mock("services/routes/quads", async (original) => ({
   ...(await original<object>()),
   ...m,
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: m.push }) }));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: (p: { children: React.ReactNode }) => p.children,
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/hooks/queries/useFuncoes", async (original) => ({
   ...(await original<object>()),
   useFuncoes: () => ({
      principais: m.funcoesFalharam ? [] : [{ cod: "lm", nome_curto: "Load" }],
      refetch: m.refetchFuncoes,
      funcoes: [
         { cod: "pil", nome: "Piloto" },
         { cod: "mc", nome: "Mecânico" },
      ],
      label: (c: string) => c,
      ordem: () => 0,
      colors: () => ({ badge: "" }),
      isLoading: false,
      isError: m.funcoesFalharam,
   }),
}));
vi.mock("next/navigation", () => ({
   useRouter: () => ({ push: vi.fn(), back: vi.fn(), replace: vi.fn() }),
   usePathname: () => "/ops/quads/gerenciar",
   useSearchParams: () => new URLSearchParams(),
}));

import QuadPage from "@/app/(home)/ops/quads/page";
import { QuadsProvider } from "@/app/(home)/context/quads";
import { QuadForm } from "@/app/(home)/ops/quads/components/QuadForm";
import { QuadsEqualizarAlert } from "@/app/(home)/ops/quads/components/QuadsEqualizarAlert";
import GerenciarQuadsPage from "@/app/(home)/ops/quads/gerenciar/page";
import { datasDoPeriodo } from "@/app/(home)/ops/quads/schemas/quadSchema";

beforeEach(() => {
   vi.resetAllMocks();
   for (const f of [
      m.addQuad,
      m.equalizarQuads,
      m.createQuadsType,
      m.updateQuadsType,
      m.updateQuadsGroup,
   ])
      f.mockResolvedValue({ ok: true, data: null });
});
afterEach(cleanup);

const montar = (tela: React.ReactNode) =>
   render(
      <QueryClientProvider client={queryClientDoApp()}>
         {tela}
      </QueryClientProvider>
   );
const campo = (nome: RegExp) => screen.getByLabelText<HTMLInputElement>(nome);
const digitar = (nome: RegExp, value: string) =>
   fireEvent.change(campo(nome), { target: { value } });
const clicar = (name: string | RegExp) =>
   act(async () => {
      fireEvent.click(await screen.findByRole("button", { name }));
   });

describe("datasDoPeriodo", () => {
   it("conta o início e o fim, inclusive na virada do ano", () => {
      expect(datasDoPeriodo("2026-12-31", "2027-01-01")).toEqual([
         "2026-12-31",
         "2027-01-01",
      ]);
      expect(datasDoPeriodo("2026-01-02", "2026-01-02")).toHaveLength(1);
   });

   it("período inválido ou longo demais não gera nada", () => {
      expect(datasDoPeriodo("2026-01-02", "2026-01-01")).toEqual([]);
      expect(datasDoPeriodo("", "")).toEqual([]);
      expect(datasDoPeriodo("0202-01-01", "2026-01-01")).toEqual([]);
   });
});

describe("adicionar quadrinho", () => {
   const abrir = () => {
      const onClose = vi.fn();
      montar(
         <QuadForm tripId={7} tipoId={3} descricao="1S" onClose={onClose} />
      );
      return onClose;
   };
   const valores = () =>
      m.addQuad.mock.lastCall?.[0].map((q: { value: string }) => q.value);

   it("o fim acompanha o início até ser mexido", async () => {
      const onClose = abrir();
      digitar(/^Início/, "2026-01-02");
      expect(campo(/^Fim/).value).toBe("2026-01-02");
      digitar(/^Fim/, "2026-01-04");
      digitar(/^Início/, "2026-01-03");
      expect(campo(/^Fim/).value).toBe("2026-01-04");

      await clicar("Adicionar (2)");
      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(m.addQuad.mock.lastCall?.[0]).toEqual([
         { trip_id: 7, type_id: 3, description: null, value: "2026-01-03" },
         { trip_id: 7, type_id: 3, description: null, value: "2026-01-04" },
      ]);
   });

   it("sem data fim não envia", async () => {
      abrir();
      digitar(/^Início/, "2026-01-02");
      digitar(/^Fim/, "");
      await clicar("Adicionar");
      await screen.findByText("Informe a data final");
      expect(m.addQuad).not.toHaveBeenCalled();
   });

   it("ano com dois dígitos é recusado", async () => {
      abrir();
      digitar(/^Início/, "0026-01-02");
      await clicar("Adicionar");
      expect(await screen.findAllByText("Confira o ano")).toHaveLength(2);
      expect(m.addQuad).not.toHaveBeenCalled();
   });

   it("lastros vão sem data, na quantidade pedida", async () => {
      const onClose = abrir();
      fireEvent.click(screen.getByLabelText("Lastro"));
      digitar(/^Quantidade/, "3");
      await clicar("Adicionar (3)");
      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(valores()).toEqual([null, null, null]);
   });
});

describe("equalização", () => {
   const trip = (id: number, nome: string, data_op: string) => ({
      id,
      trig: nome,
      data_op,
      user: { posto: { short: "1s" }, nome_guerra: nome },
   });
   const SUGESTAO = {
      por_tripulante: 7,
      ids: [1, 2, 3],
      itens: [
         {
            trip: trip(1, "ivo", "2020-01-01"),
            total: 12,
            lastros: 3,
            datas: 4,
            ate: "2025-03-02",
         },
         {
            trip: trip(2, "lia", "2021-01-01"),
            total: 20,
            lastros: 7,
            datas: 0,
            ate: null,
         },
      ],
   };
   const NADA = { por_tripulante: 0, ids: [], itens: [] };
   const params = { funcao: "lm", tipo_quad: 1 };
   const abrir = () =>
      montar(
         <QuadsEqualizarAlert params={params} ordem="opr" contexto="Load" />
      );

   it("sem sobra em comum, não há aviso", async () => {
      m.getEqualizacao.mockResolvedValue(NADA);
      abrir();
      await waitFor(() => expect(m.getEqualizacao).toHaveBeenCalled());
      expect(screen.queryByRole("button")).toBeNull();
   });

   it("mostra o que sai de cada um e apaga exatamente o conferido", async () => {
      m.getEqualizacao.mockResolvedValueOnce(SUGESTAO).mockResolvedValue(NADA);
      abrir();
      await clicar("Revisar e equalizar");
      const linhas = within(screen.getByRole("dialog"))
         .getAllByRole("row")
         .slice(1)
         .map((l) => [...l.children].slice(1).map((c) => c.textContent));
      expect(linhas).toEqual([
         ["12", "3", "4 (até 02/03/25)", "5"],
         ["20", "7", "—", "13"],
      ]);

      await clicar("Excluir 3");
      expect(m.equalizarQuads).toHaveBeenCalledExactlyOnceWith(
         params,
         [1, 2, 3]
      );
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
   });

   it("recusada, continua aberta com os números novos", async () => {
      m.getEqualizacao
         .mockResolvedValueOnce(SUGESTAO)
         .mockResolvedValue({ ...SUGESTAO, ids: [1, 2, 3, 4] });
      m.equalizarQuads.mockResolvedValue({ ok: false, message: "mudaram" });
      abrir();
      await clicar("Revisar e equalizar");
      await clicar("Excluir 3");
      await screen.findByRole("button", { name: "Excluir 4" });
      expect(m.push).toHaveBeenCalledWith({
         message: "mudaram",
         type: "error",
      });
   });
});

describe("equalização, quando a sobra acaba", () => {
   it("fecha e não reabre sozinha se a sugestão voltar", async () => {
      const item = {
         trip: {
            id: 1,
            trig: "ivo",
            data_op: "2020-01-01",
            user: { posto: { short: "1s" }, nome_guerra: "ivo" },
         },
         total: 10,
         lastros: 5,
         datas: 0,
         ate: null,
      };
      const sugestao = { por_tripulante: 5, ids: [1, 2], itens: [item] };
      m.getEqualizacao
         .mockResolvedValueOnce(sugestao)
         .mockResolvedValueOnce({ por_tripulante: 0, ids: [], itens: [] })
         .mockResolvedValue(sugestao);
      m.equalizarQuads.mockResolvedValue({ ok: false, message: "mudaram" });
      const cliente = queryClientDoApp();
      render(
         <QueryClientProvider client={cliente}>
            <div id="quad_table" tabIndex={0} />
            <QuadsEqualizarAlert
               params={{ funcao: "lm", tipo_quad: 1 }}
               ordem="opr"
               contexto="Load"
            />
         </QueryClientProvider>
      );
      await clicar("Revisar e equalizar");
      const excluir = await screen.findByRole("button", { name: "Excluir 2" });
      await act(async () => {
         fireEvent.click(excluir);
         fireEvent.click(excluir);
      });
      expect(m.equalizarQuads).toHaveBeenCalledOnce();
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await waitFor(() =>
         expect(document.activeElement?.id).toBe("quad_table")
      );

      await act(() => cliente.invalidateQueries());
      await screen.findByRole("button", { name: "Revisar e equalizar" });
      expect(screen.queryByRole("dialog")).toBeNull();
   });
});

describe("troca de quadrinho na tela", () => {
   afterEach(() => vi.unstubAllGlobals());

   it("os avisos são só do quadrinho aberto", async () => {
      vi.stubGlobal("matchMedia", () => ({
         matches: false,
         addEventListener: vi.fn(),
         removeEventListener: vi.fn(),
      }));
      const inativos = [3, 1, 0];
      const saem = [7, 6, 0];
      const trip = {
         id: 1,
         trig: "ivo",
         data_op: "2020-01-01",
         user: { posto: { short: "1s" }, nome_guerra: "ivo" },
      };
      m.getQuads.mockResolvedValue([]);
      m.getQuadsType.mockResolvedValue([
         {
            id: 1,
            short: "sobr",
            long: "sobreaviso",
            types: [1, 2, 3].map((id) => ({
               id,
               short: `t${id}`,
               long: `tipo ${id}`,
               funcs_list: ["mc", "lm"],
            })),
         },
      ]);
      m.getQuadsOrfaos.mockImplementation(async ({ tipo_quad }) =>
         Array.from({ length: inativos[tipo_quad - 1] }, (_, id) => ({
            trip: { ...trip, id },
            quads_count: 1,
         }))
      );
      m.getEqualizacao.mockImplementation(async ({ tipo_quad }) => {
         const n = saem[tipo_quad - 1];
         return {
            por_tripulante: n,
            ids: n ? [1] : [],
            itens: n
               ? [{ trip, total: n + 5, lastros: n, datas: 0, ate: null }]
               : [],
         };
      });
      montar(
         <QuadsProvider>
            <QuadPage />
         </QuadsProvider>
      );
      const botoes = () =>
         screen.queryAllByRole("button", { name: /^Revisar/ });
      await waitFor(() => expect(botoes()).toHaveLength(2));
      screen.getByText(/pelo menos 12 quadrinhos/);

      fireEvent.change(campo(/^Quadrinho/), { target: { value: "2" } });
      await screen.findByText(/pelo menos 11 quadrinhos/);
      expect(screen.queryByText(/pelo menos 12 quadrinhos/)).toBeNull();
      await waitFor(() => expect(botoes()).toHaveLength(2));

      fireEvent.change(campo(/^Quadrinho/), { target: { value: "3" } });
      await waitFor(() => expect(botoes()).toHaveLength(0));
   });
});

describe("tela com o catálogo de funções fora do ar", () => {
   afterEach(() => {
      m.funcoesFalharam = false;
      vi.unstubAllGlobals();
   });

   it("avisa, deixa tentar de novo e mantém a função em uso no campo", async () => {
      m.funcoesFalharam = true;
      vi.stubGlobal("matchMedia", () => ({
         matches: false,
         addEventListener: vi.fn(),
         removeEventListener: vi.fn(),
      }));
      m.getQuads.mockResolvedValue([]);
      m.getQuadsOrfaos.mockResolvedValue([]);
      m.getQuadsType.mockResolvedValue([]);
      m.getEqualizacao.mockResolvedValue({
         por_tripulante: 0,
         ids: [],
         itens: [],
      });
      montar(
         <QuadsProvider>
            <QuadPage />
         </QuadsProvider>
      );
      expect(campo(/^Função/).value).toBe("mc");
      screen.getByText("Não foi possível carregar as funções da unidade");
      await clicar("Tentar novamente");
      expect(m.refetchFuncoes).toHaveBeenCalledOnce();
   });
});

describe("gerenciar", () => {
   beforeEach(() =>
      m.getQuadsType.mockResolvedValue([
         {
            id: 1,
            short: "sobr",
            long: "sobreaviso",
            types: [
               { id: 5, short: "pto", long: "preto", funcs_list: ["pil"] },
            ],
         },
      ])
   );
   const janela = () => within(screen.getByRole("dialog"));

   it("novo quadrinho: diz o grupo, explica os campos e já leva as funções", async () => {
      montar(<GerenciarQuadsPage />);
      await clicar("Novo quadrinho em sobreaviso");
      janela().getByText("sobreaviso");
      janela().getByText("Curta, só para identificar.");
      janela().getByText("É o que aparece no seletor de quadrinhos.");
      digitar(/^Sigla/, "vmo");
      digitar(/^Nome/, "vermelho");
      fireEvent.click(janela().getByLabelText("Mecânico"));
      await clicar("Salvar");
      expect(m.createQuadsType).toHaveBeenCalledWith(1, {
         short: "vmo",
         long: "vermelho",
         funcs: ["mc"],
      });
   });

   it("edição manda só o que mudou", async () => {
      montar(<GerenciarQuadsPage />);
      await clicar("Editar quadrinho preto");
      // Marcar e desmarcar não é mudança.
      fireEvent.click(janela().getByLabelText("Mecânico"));
      fireEvent.click(janela().getByLabelText("Mecânico"));
      digitar(/^Nome/, "preto novo");
      await clicar("Salvar");
      expect(m.updateQuadsType).toHaveBeenCalledWith(5, {
         long: "preto novo",
      });
   });

   it("edição do grupo manda só o que mudou", async () => {
      montar(<GerenciarQuadsPage />);
      await clicar("Editar grupo sobreaviso");
      digitar(/^Sigla/, "nasc");
      await clicar("Salvar");
      expect(m.updateQuadsGroup).toHaveBeenCalledWith(1, { short: "nasc" });
   });

   it("grupo com quadrinhos não chega à pergunta de exclusão", async () => {
      montar(<GerenciarQuadsPage />);
      await clicar("Excluir grupo sobreaviso");
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(m.push).toHaveBeenCalledWith(
         expect.objectContaining({ type: "error" })
      );
   });
});
