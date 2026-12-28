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
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const m = vi.hoisted(() => ({
   perms: null as string[] | null,
   ler: vi.fn(),
   criar: vi.fn(),
   editar: vi.fn(),
   excluir: vi.fn(),
   toast: vi.fn(),
   catalogo: { isLoading: false, isError: false },
   funcoes: [
      { cod: "pil", nome: "Piloto", ordem: 1 },
      { cod: "lm", nome: "Loadmaster", ordem: 2 },
   ],
}));
// Largura de computador: os filtros ficam à vista.
vi.mock("@/hooks/useAbaixoDe", () => ({ useAbaixoDe: () => false }));
vi.mock("@/app/context/auth", () => ({ useAuth: () => ({ activeOrg: "x" }) }));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: m.toast }) }));
vi.mock("@/app/(home)/hooks/useSystemAdmin", () => ({
   useIsSystemAdmin: () => false,
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({
      hasPerm: (r: string, p: string) =>
         m.perms === null || m.perms.includes(`${r}:${p}`),
   }),
}));
vi.mock("@/hooks/queries/useFuncoes", () => ({
   useFuncoes: () => ({
      principais: m.catalogo.isLoading || m.catalogo.isError ? [] : m.funcoes,
      label: (f: string) => m.funcoes.find((x) => x.cod === f)?.nome ?? f,
      labelShort: (f: string) => f.toUpperCase(),
      ordem: (f: string) => m.funcoes.find((x) => x.cod === f)?.ordem ?? 99,
      colors: () => ({ badge: "" }),
      ...m.catalogo,
   }),
}));
vi.mock("services/routes/instrucao/subprogramas", async (original) => ({
   ...(await original<object>()),
   getSubprogramas: m.ler,
   createSubprograma: m.criar,
   updateSubprograma: m.editar,
   deleteSubprograma: m.excluir,
}));

import SubprogramasPage from "@/app/(home)/instrucao/subprogramas/page";
import { paopKeys } from "@/hooks/queries/usePaops";

const sub = (id: number, codigo: string, extra: object = {}) => ({
   id,
   codigo,
   descricao: `Curso ${codigo}`,
   tipo: "Formação",
   func: "pil",
   observacoes: null,
   ...extra,
});
const CADASTRO = [
   sub(1, "SPFO-01", { descricao: "Formação Básica" }),
   sub(2, "SPFO-07", { func: "lm", observacoes: "Só diurno" }),
   sub(3, "SPMO-01", { tipo: "Manutenção", func: "lm" }),
   sub(4, "SPQE-01", { tipo: "Especialização" }),
];

beforeEach(() => {
   m.perms = null;
   m.catalogo = { isLoading: false, isError: false };
   m.ler.mockReset().mockResolvedValue(CADASTRO);
   m.criar.mockReset().mockResolvedValue({ ok: true });
   m.editar.mockReset().mockResolvedValue({ ok: true });
   m.excluir.mockReset().mockResolvedValue({ ok: true });
   m.toast.mockReset();
});
afterEach(cleanup);

async function abrir() {
   const client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
   });
   client.setQueryData(paopKeys.list("x"), []);
   render(
      <QueryClientProvider client={client}>
         <SubprogramasPage />
      </QueryClientProvider>
   );
   await waitFor(() => expect(screen.queryByText(/^Carregando/)).toBeNull());
   return client;
}
const clicar = (alvo: HTMLElement) =>
   act(async () => {
      fireEvent.click(alvo, { detail: 0 });
   });
const digitar = (alvo: HTMLElement, value: string) =>
   act(async () => {
      fireEvent.input(alvo, { target: { value } });
   });
const escolher = (alvo: HTMLElement, value: string) =>
   act(async () => {
      fireEvent.change(alvo, { target: { value } });
   });
const tabela = () => within(screen.getByRole("table"));
/** Títulos de grupo e códigos, na ordem da tabela. */
const linhas = () =>
   tabela()
      .getAllByRole("row")
      .slice(1)
      .map((tr) => tr.textContent.match(/^(SP\w\w-\d\d|\D+ \d+)/)?.[0]);
const janela = () => within(screen.getByRole("dialog"));
const campo = <T extends HTMLElement = HTMLInputElement>(rotulo: RegExp) =>
   janela().getByLabelText<T>(rotulo);
const editar = (codigo: string) =>
   clicar(
      tabela().getByRole("button", {
         name: new RegExp(`subprograma ${codigo}`),
      })
   );
const salvar = () => clicar(janela().getByRole("button", { name: "Salvar" }));
const novo = () =>
   clicar(screen.getByRole("button", { name: "Novo subprograma" }));
const busca = () =>
   screen.getByRole("searchbox", { name: "Buscar por código ou descrição" });
const paopVelho = (client: QueryClient) =>
   client.getQueryState(paopKeys.list("x")).isInvalidated;

async function preencherNovo() {
   await novo();
   await digitar(campo(/^Código/), "spfo-09");
   await digitar(campo(/^Descrição/), "  Formação Nova  ");
   await escolher(campo(/^Função/), "lm");
}

describe("lista", () => {
   it("agrupa por tipo, na ordem da doutrina, com a contagem", async () => {
      await abrir();
      expect(linhas()).toEqual([
         "Formação 2",
         "SPFO-01",
         "SPFO-07",
         "Manutenção 1",
         "SPMO-01",
         "Especialização 1",
         "SPQE-01",
      ]);
      screen.getByText("4 subprogramas");
   });

   it("busca sem diferenciar maiúscula nem acento", async () => {
      await abrir();
      await digitar(busca(), "formacao bas");
      expect(linhas()).toEqual(["Formação 1", "SPFO-01"]);
      screen.getByText("1 de 4 subprogramas");
   });

   it("filtra por função e limpa, com o foco na busca", async () => {
      await abrir();
      const funcao = screen.getByRole("combobox", { name: "Função" });
      expect([...funcao.querySelectorAll("option")].map((o) => o.text)).toEqual(
         ["Todas as funções", "Piloto", "Loadmaster"]
      );
      await escolher(funcao, "lm");
      expect(linhas()).toEqual([
         "Formação 1",
         "SPFO-07",
         "Manutenção 1",
         "SPMO-01",
      ]);
      screen.getByRole("button", { name: "Remover filtro Função: Loadmaster" });
      await escolher(
         screen.getByRole("combobox", { name: "Tipo" }),
         "Especialização"
      );
      screen.getByText("Nenhum subprograma para esse filtro");
      // O da lista vazia vem depois do das etiquetas.
      await clicar(
         screen.getAllByRole("button", { name: "Limpar filtros" }).at(-1)
      );
      expect(linhas()).toHaveLength(7);
      expect(document.activeElement).toBe(busca());
   });

   it("sem cadastro ou com falha, não mostra os filtros", async () => {
      m.ler.mockResolvedValue([]);
      await abrir();
      screen.getByText("Nenhum subprograma cadastrado");
      expect(screen.queryByRole("searchbox")).toBeNull();
      cleanup();
      m.ler.mockRejectedValue(new Error("fora"));
      await abrir();
      await screen.findByText("Não foi possível carregar os subprogramas");
      expect(screen.queryByRole("searchbox")).toBeNull();
   });

   it("quem só vê não abre a janela", async () => {
      m.perms = [];
      await abrir();
      expect(screen.queryByRole("button")).toBeNull();
   });

   it("quem só exclui abre em consulta", async () => {
      m.perms = ["instrucao.subprogramas:delete"];
      m.ler.mockResolvedValue([sub(9, "SPFO-09", { func: "tf" })]);
      await abrir();
      await editar("SPFO-09");
      janela().getByRole("heading", { name: "Subprograma" });
      // Fora do catálogo, a função gravada continua à vista.
      expect(campo<HTMLSelectElement>(/^Função/).selectedOptions[0].text).toBe(
         "tf"
      );
      janela().getByRole("button", { name: "Remover" });
      // O "X" e o do rodapé.
      expect(janela().getAllByRole("button", { name: "Fechar" })).toHaveLength(
         2
      );
      expect(janela().queryByRole("button", { name: "Salvar" })).toBeNull();
   });
});

describe("permissões de quem grava", () => {
   it("quem só edita salva, mas não cadastra nem remove", async () => {
      m.perms = ["instrucao.subprogramas:update"];
      await abrir();
      expect(
         screen.queryByRole("button", { name: "Novo subprograma" })
      ).toBeNull();
      await editar("SPFO-01");
      janela().getByRole("button", { name: "Salvar" });
      expect(janela().queryByRole("button", { name: "Remover" })).toBeNull();
   });

   it("quem só cria não abre os existentes", async () => {
      m.perms = ["instrucao.subprogramas:create"];
      await abrir();
      expect(tabela().queryByRole("button")).toBeNull();
      await novo();
      janela().getByRole("button", { name: "Salvar" });
   });
});

describe("janela", () => {
   it.each([
      ["carregando", { isLoading: true, isError: false }],
      ["com erro", { isLoading: false, isError: true }],
   ])("catálogo %s: a edição mantém a função", async (_, estado) => {
      m.catalogo = estado;
      await abrir();
      await editar("SPFO-07");
      const funcao = campo<HTMLSelectElement>(/^Função/);
      expect(funcao.disabled).toBe(true);
      expect(funcao.selectedOptions[0].text).toBe("Loadmaster");
      await digitar(campo(/^Descrição/), "Outro nome");
      await salvar();
      expect(m.editar).toHaveBeenCalledWith(
         2,
         expect.objectContaining({ descricao: "Outro nome", func: "lm" })
      );
   });

   it("cadastra com o código em maiúsculas e os textos aparados", async () => {
      const client = await abrir();
      await preencherNovo();
      expect(campo(/^Código/).value).toBe("SPFO-09");
      await salvar();
      expect(m.criar).toHaveBeenCalledWith({
         codigo: "SPFO-09",
         descricao: "Formação Nova",
         tipo: "Formação",
         func: "lm",
         observacoes: null,
      });
      expect(m.toast).toHaveBeenCalledWith(
         expect.objectContaining({ message: "Subprograma cadastrado" })
      );
      expect(paopVelho(client)).toBe(true);
   });

   it("recusa o que a API recusaria", async () => {
      await abrir();
      await novo();
      await digitar(campo(/^Código/), "SP-1");
      await digitar(campo(/^Descrição/), " ab ");
      await salvar();
      await screen.findByText("Use 4 letras, hífen e 2 dígitos");
      screen.getByText("Informe ao menos 3 caracteres");
      screen.getByText("Selecione a função");
      expect(m.criar).not.toHaveBeenCalled();
   });

   it("edição envia o corpo completo e só fecha com a lista nova", async () => {
      const client = await abrir();
      await editar("SPFO-07");
      let responder: (dados: object[]) => void;
      m.ler.mockReturnValue(new Promise((ok) => (responder = ok)));
      await digitar(campo(/^Descrição/), "Outro nome");
      await salvar();
      expect(m.editar).toHaveBeenCalledWith(2, {
         codigo: "SPFO-07",
         descricao: "Outro nome",
         tipo: "Formação",
         func: "lm",
         observacoes: "Só diurno",
      });
      expect(paopVelho(client)).toBe(true);
      screen.getByRole("dialog");
      await act(async () => responder(CADASTRO));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
   });

   it("código repetido mantém a janela com os dados", async () => {
      m.criar.mockResolvedValue({
         ok: false,
         message: "Código já cadastrado nesta organização",
      });
      const client = await abrir();
      await preencherNovo();
      await salvar();
      expect(campo(/^Código/).value).toBe("SPFO-09");
      expect(campo(/^Função/).value).toBe("lm");
      expect(m.toast).toHaveBeenCalledWith(
         expect.objectContaining({
            message: "Código já cadastrado nesta organização",
            type: "error",
         })
      );
      expect(paopVelho(client)).toBe(false);
   });

   it("erro de campo da API volta ao campo", async () => {
      m.criar.mockResolvedValue({
         ok: false,
         message: "Dados inválidos",
         errors: { "body.descricao": "Descrição recusada" },
      });
      await abrir();
      await preencherNovo();
      await salvar();
      await screen.findByText("Descrição recusada");
      expect(campo(/^Descrição/).getAttribute("aria-invalid")).toBe("true");
   });

   it("função fora do catálogo pede nova escolha", async () => {
      m.ler.mockResolvedValue([sub(9, "SPFO-09", { func: "tf" })]);
      await abrir();
      await editar("SPFO-09");
      expect(campo(/^Função/).value).toBe("");
      await digitar(campo(/^Descrição/), "Outro nome");
      await salvar();
      await screen.findByText("Selecione a função");
      expect(m.editar).not.toHaveBeenCalled();
   });

   it("remove só depois de confirmar", async () => {
      const client = await abrir();
      await editar("SPFO-07");
      await clicar(janela().getByRole("button", { name: "Remover" }));
      screen.getByText("Remover o subprograma SPFO-07?");
      screen.getByText(
         "Curso SPFO-07. Subprograma já incluído em algum PAOP não é removido."
      );
      expect(m.excluir).not.toHaveBeenCalled();
      await clicar(screen.getAllByRole("button", { name: "Remover" }).at(-1));
      expect(m.excluir).toHaveBeenCalledWith(2);
      expect(m.toast).toHaveBeenCalledWith(
         expect.objectContaining({ message: "Subprograma removido" })
      );
      expect(paopVelho(client)).toBe(true);
   });
});
