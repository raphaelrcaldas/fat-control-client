// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   renderHook,
   screen,
   waitFor,
   within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const m = vi.hoisted(() => ({
   listar: vi.fn(),
   criar: vi.fn(),
   atualizar: vi.fn(),
   cidades: vi.fn(),
   toast: vi.fn(),
   podeCriar: true,
   recusa: async () => ({ ok: false, message: "recusado" }),
}));

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/ops/operacoes"
   )
);
vi.mock("@/hooks/useAbaixoDe", () => ({ useAbaixoDe: () => false }));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: m.toast }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: ({ children }: { children: React.ReactNode }) => children,
   usePermBased: () => ({ hasPerm: () => m.podeCriar }),
}));
vi.mock("services/routes/ops/operacoes", async (original) => ({
   ...(await original<object>()),
   getOperacoes: m.listar,
   createOperacao: m.criar,
   updateOperacao: m.atualizar,
   deleteOperacao: m.recusa,
   associarEtapas: m.recusa,
   desassociarEtapa: m.recusa,
   addPessoalLote: m.recusa,
   updatePessoal: m.recusa,
   removePessoal: m.recusa,
}));
vi.mock("services/routes/cities", () => ({ getCities: m.cidades }));

import {
   operacaoKeys,
   useAddPessoalLote,
   useAssociarEtapas,
   useDeleteOperacao,
   useDesassociarEtapa,
   useRemovePessoal,
   useUpdateOperacao,
   useUpdatePessoal,
} from "@/hooks/queries/useOperacoes";
import OperacoesPage from "@/app/(home)/ops/operacoes/page";
import { OperacaoFormModal } from "@/app/(home)/ops/operacoes/components/OperacaoFormModal";
import type { OperacaoDetail } from "services/routes/ops/operacoes";

import {
   comitarEAguardar,
   escritas,
   reiniciar,
} from "../helpers/navegacaoPendente";

const ANO = new Date().getFullYear();
const operacao = (id: number, nome: string, etapas = 3) => ({
   id,
   numero: id,
   nome,
   tipo: "operacao",
   status: "andamento",
   documento_referencia: null,
   cidade: { codigo: 1, nome: "Canoas", uf: "RS" },
   data_inicio: `${ANO}-03-18`,
   data_fim: `${ANO}-03-20`,
   dias: 3,
   horas: etapas * 60,
   etapas,
   anv: etapas ? 1 : 0,
});
const resposta = (items = [operacao(1, "REVO-CA")], counts = {}) => ({
   items,
   counts: {
      todas: 8,
      andamento: 2,
      encerrada: 6,
      planejada: 0,
      cancelada: 0,
      ...counts,
   },
});

beforeEach(() => {
   m.listar.mockReset().mockResolvedValue(resposta());
   m.criar.mockReset().mockResolvedValue({ ok: true });
   m.atualizar.mockReset().mockResolvedValue({ ok: true });
   m.cidades
      .mockReset()
      .mockResolvedValue([{ codigo: 9, nome: "Anápolis", uf: "GO" }]);
   m.toast.mockReset();
   m.podeCriar = true;
});
afterEach(cleanup);

const montar = (tela: React.ReactNode, query = "") => {
   reiniciar(query);
   const client = new QueryClient({
      defaultOptions: { queries: { staleTime: 60_000, retry: false } },
   });
   render(<QueryClientProvider client={client}>{tela}</QueryClientProvider>);
   return client;
};
const abrir = async (query = "") => {
   const client = montar(<OperacoesPage />, query);
   await waitFor(() => expect(screen.queryByText(/^Carregando/)).toBeNull());
   return client;
};
const botao = (name: string | RegExp) =>
   screen.getByRole<HTMLButtonElement>("button", { name });
const clicar = (name: string | RegExp) =>
   act(async () => {
      fireEvent.click(botao(name), { detail: 0 });
   });
const digitar = (rotulo: string, value: string) =>
   fireEvent.change(screen.getByLabelText(rotulo), { target: { value } });
const abas = () => screen.getAllByRole("tab").map((t) => t.textContent);
const pedido = () => m.listar.mock.lastCall![0];

describe("lista de operações", () => {
   it("sem filtro na URL, pede o ano corrente", async () => {
      await abrir();
      expect(pedido()).toEqual({
         date_start: `${ANO}-01-01`,
         date_end: `${ANO}-12-31`,
      });
      expect(escritas).toEqual([]);
   });

   it("lê os filtros da URL e ignora valor inválido", async () => {
      await abrir(
         "status=xyz&tipo=abc&date_start=2026-02-31&date_end=oi&q=fiex"
      );
      expect(pedido()).toEqual({
         q: "fiex",
         date_start: `${ANO}-01-01`,
         date_end: `${ANO}-12-31`,
      });
      expect(
         screen.queryByRole("button", { name: /Remover filtro/ })
      ).toBeNull();
   });

   it("aba e tipo vão para a URL; o padrão não", async () => {
      await abrir();
      await act(async () => {
         fireEvent.click(screen.getByRole("tab", { name: /Encerradas/ }));
      });
      await comitarEAguardar();
      expect(escritas.at(-1)).toBe("/ops/operacoes?status=encerrada");

      await act(async () => digitar("Tipo", "manobra"));
      await comitarEAguardar();
      expect(escritas.at(-1)).toBe(
         "/ops/operacoes?status=encerrada&tipo=manobra"
      );

      await act(async () => digitar("Tipo", ""));
      await comitarEAguardar();
      expect(escritas.at(-1)).toBe("/ops/operacoes?status=encerrada");
   });

   it("a busca vai à URL sem perder o que se digita depois", async () => {
      await abrir();
      const campo = screen.getByLabelText<HTMLInputElement>("Buscar operação");
      campo.focus();
      digitar("Buscar operação", "fiex ");
      await waitFor(() => expect(escritas.at(-1)).toContain("q=fiex"));
      digitar("Buscar operação", "fiex 1");
      await comitarEAguardar();
      expect(campo.value).toBe("fiex 1");
      expect(document.activeElement).toBe(campo);
   });

   it("limpar descarta a busca que ainda não foi à URL", async () => {
      await abrir("tipo=manobra");
      digitar("Buscar operação", "fiex");
      await clicar("Limpar filtros");
      await comitarEAguardar();
      await act(() => new Promise((ok) => setTimeout(ok, 500)));
      expect(escritas.at(-1)).toBe("/ops/operacoes");
      expect(
         screen.getByLabelText<HTMLInputElement>("Buscar operação").value
      ).toBe("");
   });

   it("tirar a data que inverteria o período volta as duas", async () => {
      await abrir("date_start=2020-01-01&date_end=2020-12-31&tipo=manobra");
      await clicar(/^Remover filtro De/);
      await comitarEAguardar();
      expect(escritas.at(-1)).toBe("/ops/operacoes?tipo=manobra");
   });

   it("mostra as contagens e só mostra Canceladas quando há", async () => {
      await abrir();
      expect(abas()).toEqual([
         "Todas 8",
         "Em andamento 2",
         "Encerradas 6",
         "Planejadas 0",
      ]);
      cleanup();
      m.listar.mockResolvedValue(resposta(undefined, { cancelada: 1 }));
      await abrir();
      expect(abas().at(-1)).toBe("Canceladas 1");
   });

   it("sem resposta não há contagem", () => {
      m.listar.mockReturnValue(new Promise(() => {}));
      montar(<OperacoesPage />);
      expect(abas()).toEqual([
         "Todas",
         "Em andamento",
         "Encerradas",
         "Planejadas",
      ]);
   });

   it("sem etapa, travessão e 'sem voo lançado'", async () => {
      m.listar.mockResolvedValue(resposta([operacao(1, "REVO-CA", 0)]));
      await abrir();
      const linha = within(screen.getByRole("table")).getAllByRole("row")[1];
      expect(within(linha).getAllByText("—")).toHaveLength(3);
      expect(screen.getByText("sem voo lançado")).toBeTruthy();
   });

   it("sem permissão, o vazio não convida a criar", async () => {
      m.podeCriar = false;
      m.listar.mockResolvedValue(resposta([]));
      await abrir();
      expect(screen.queryByText(/crie a primeira/)).toBeNull();
      expect(
         screen.queryByRole("button", { name: "Nova operação" })
      ).toBeNull();
   });

   it("vazio sem filtro não oferece limpar", async () => {
      m.listar.mockResolvedValue(resposta([]));
      await abrir();
      expect(screen.getByText("Nenhuma operação no período")).toBeTruthy();
      expect(
         screen.queryByRole("button", { name: "Limpar filtros" })
      ).toBeNull();
   });

   it("vazio com filtro: limpar volta ao padrão e leva o foco à aba", async () => {
      m.listar.mockResolvedValue(resposta([]));
      await abrir("status=planejada&q=nada");
      expect(screen.getByText("Nenhuma operação encontrada")).toBeTruthy();
      // O da própria lista vazia; o outro é o das etiquetas.
      const limpar = screen.getAllByRole("button", { name: "Limpar filtros" });
      await act(async () => {
         fireEvent.click(limpar.at(-1)!);
      });
      await comitarEAguardar();
      expect(escritas.at(-1)).toBe("/ops/operacoes");
      expect(document.activeElement).toBe(
         screen.getByRole("tab", { name: /Todas/ })
      );
   });

   it("falha sem dado não vira lista vazia", async () => {
      m.listar.mockRejectedValue(new Error("rede"));
      await abrir();
      await screen.findByText("Não foi possível carregar as operações");
      expect(screen.queryByText(/Nenhuma operação/)).toBeNull();
   });

   it("falha com dado mantém a lista e avisa", async () => {
      const client = await abrir();
      m.listar.mockRejectedValue(new Error("rede"));
      await act(async () => {
         await client.refetchQueries();
      });
      await screen.findByText("Não foi possível atualizar a lista");
      expect(screen.getByRole("table").textContent).toContain("REVO-CA");
   });
});

const preencher = async () => {
   await clicar("Nova operação");
   digitar("Nome", "  TESTE  ");
   const cidade = screen.getByLabelText<HTMLInputElement>("Cidade-sede");
   fireEvent.focus(cidade);
   fireEvent.mouseDown(cidade);
   fireEvent.click(cidade);
   fireEvent.input(cidade, {
      target: { value: "ana" },
      inputType: "insertText",
   });
   await waitFor(
      () =>
         expect(
            screen
               .getByRole("option", { name: /Anápolis/ })
               .getAttribute("aria-disabled")
         ).toBeNull(),
      { timeout: 2000 }
   );
   await act(async () => {
      fireEvent.click(screen.getByRole("option", { name: /Anápolis/ }));
   });
   digitar("Início", "2026-03-10");
   digitar("Término", "2026-03-12");
};

describe("cadastro de operação", () => {
   it("cria com o corpo completo e não envia duas vezes", async () => {
      await abrir();
      await preencher();
      digitar("Valor para diárias", "1500050");
      await act(async () => {
         fireEvent.click(botao("Criar"));
         fireEvent.click(botao(/Criar|Salvando/));
      });
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(m.criar).toHaveBeenCalledTimes(1);
      expect(m.criar).toHaveBeenCalledWith({
         nome: "TESTE",
         tipo: "operacao",
         status: "planejada",
         cidade_id: 9,
         data_inicio: "2026-03-10",
         data_fim: "2026-03-12",
         documento_referencia: null,
         obs: null,
         valor_diarias: 15000.5,
      });
      expect(m.toast).toHaveBeenCalledWith({
         message: "Operação criada",
         type: "success",
      });
   });

   it("erro da API mantém a janela aberta, com o que foi digitado", async () => {
      m.criar.mockResolvedValue({
         ok: false,
         message: "Já existe operação com este nome",
      });
      await abrir();
      await preencher();
      await clicar("Criar");
      await waitFor(() =>
         expect(m.toast).toHaveBeenCalledWith(
            expect.objectContaining({
               message: "Já existe operação com este nome",
               type: "error",
            })
         )
      );
      expect(screen.getByRole("dialog")).toBeTruthy();
      expect(screen.getByLabelText<HTMLInputElement>("Nome").value).toContain(
         "TESTE"
      );
   });

   it("edita mandando só o que mudou", async () => {
      const editing = {
         ...operacao(3, "REVO-CA"),
         obs: "antiga",
         valor_diarias: 1234.56,
      } as unknown as OperacaoDetail;
      montar(<OperacaoFormModal editing={editing} onClose={() => {}} />);
      expect(screen.getByText("Editar operação Nº 003")).toBeTruthy();
      expect(botao("Salvar").disabled).toBe(true);
      const valor =
         screen.getByLabelText<HTMLInputElement>("Valor para diárias");
      expect(valor.value).toBe("1.234,56");
      digitar("Observações", "");
      digitar("Término", `${ANO}-03-25`);
      await clicar("Salvar");
      await waitFor(() => expect(m.atualizar).toHaveBeenCalled());
      expect(m.atualizar).toHaveBeenCalledWith(3, {
         obs: null,
         data_fim: `${ANO}-03-25`,
      });
   });

   it("término antes do início não vai à API", async () => {
      montar(
         <OperacaoFormModal
            editing={operacao(3, "REVO-CA") as unknown as OperacaoDetail}
            onClose={() => {}}
         />
      );
      digitar("Término", `${ANO}-03-01`);
      await clicar("Salvar");
      await waitFor(() =>
         expect(
            screen.getByLabelText("Término").getAttribute("aria-invalid")
         ).toBe("true")
      );
      expect(m.atualizar).not.toHaveBeenCalled();
   });
});

type Acao = { mutateAsync: (dados: unknown) => Promise<unknown> };

describe("recusa da API nas ações da operação", () => {
   beforeEach(() => m.atualizar.mockImplementation(m.recusa));

   it.each([
      ["editar", () => useUpdateOperacao(3), {}, true],
      ["excluir", () => useDeleteOperacao(), 3, true],
      ["associar etapas", () => useAssociarEtapas(3), [1], true],
      ["desassociar etapa", () => useDesassociarEtapa(3), 1, true],
      ["incluir militar", () => useAddPessoalLote(3), {}, false],
      ["alterar militar", () => useUpdatePessoal(3), {}, false],
      ["remover militar", () => useRemovePessoal(3), 1, false],
   ] as const)("%s: relê os dados", async (_nome, usar, dados, detalhe) => {
      const client = new QueryClient();
      const chave = detalhe ? operacaoKeys.detail(3) : operacaoKeys.pessoal(3);
      client.setQueryData(chave, {});
      const { result } = renderHook(usar as () => Acao, {
         wrapper: ({ children }) => (
            <QueryClientProvider client={client}>
               {children}
            </QueryClientProvider>
         ),
      });
      await act(async () => {
         await expect(result.current.mutateAsync(dados)).rejects.toThrow(
            "recusado"
         );
      });
      expect(client.getQueryState(chave)?.isInvalidated).toBe(true);
   });
});
