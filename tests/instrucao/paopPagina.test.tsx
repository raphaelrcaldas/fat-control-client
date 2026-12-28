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
import {
   comitarEAguardar,
   escritas,
   reiniciar,
} from "../helpers/navegacaoPendente";

const m = vi.hoisted(() => ({
   perms: null as string[] | null,
   getPaops: vi.fn(),
   getPaop: vi.fn(),
   createPaop: vi.fn(),
   deletePaop: vi.fn(),
   setPaopSubprogramas: vi.fn(),
   getSubprogramas: vi.fn(),
}));
vi.mock("services/routes/instrucao/paops", async (original) => ({
   ...(await original<object>()),
   getPaops: m.getPaops,
   getPaop: m.getPaop,
   createPaop: m.createPaop,
   deletePaop: m.deletePaop,
   setPaopSubprogramas: m.setPaopSubprogramas,
}));
vi.mock("services/routes/instrucao/subprogramas", async (original) => ({
   ...(await original<object>()),
   getSubprogramas: m.getSubprogramas,
}));
vi.mock("next/navigation", async () => ({
   ...(await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/instrucao/paop"
   ),
   useParams: () => ({ paopId: "1", itemId: "10" }),
}));
// Largura de computador: os filtros ficam à vista.
vi.mock("@/hooks/useAbaixoDe", () => ({ useAbaixoDe: () => false }));
vi.mock("@/app/context/auth", () => ({ useAuth: () => ({ activeOrg: "x" }) }));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: vi.fn() }) }));
vi.mock("@/app/(home)/hooks/useSystemAdmin", () => ({
   useIsSystemAdmin: () => false,
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({
      hasPerm: (_: string, p: string) =>
         m.perms === null || m.perms.includes(p),
   }),
}));
vi.mock("@/hooks/queries/useFuncoes", () => ({
   useFuncoes: () => ({
      label: (f: string) => f,
      labelShort: (f: string) => f,
      ordem: () => 0,
      colors: () => ({ badge: "" }),
   }),
}));

import PaopPage from "@/app/(home)/instrucao/paop/page";
import PaopItemPage from "@/app/(home)/instrucao/paop/[paopId]/[itemId]/page";
import { ListaCadastro } from "@/components/lista/ListaCadastro";

const atual = new Date().getFullYear();
const sub = (id: number, tipo = "Formação") => ({
   id,
   codigo: `SP-${id}`,
   descricao: `Curso ${id}`,
   tipo,
   func: "pil",
   observacoes: null,
});
const resumo = (id: number, ano: number, total_matriculas = 0) => ({
   id,
   ano,
   data_ini: `${ano}-01-01`,
   data_fim: `${ano}-12-31`,
   status: "vigente",
   total_subprogramas: 1,
   total_matriculas,
});
const matriculado = {
   id: 1,
   trip_id: 7,
   trig: "abc",
   p_g: "cp",
   nome_guerra: "fulano",
   nome_completo: null,
   data_inclusao: "2026-02-01",
};
/** O plano `id` tem o subprograma `id`; o 1 ganha um matriculado. */
const plano = (id: number) => ({
   ...resumo(id, id === 1 ? atual : atual + 1),
   subprogramas: [
      {
         id: id * 10,
         subprograma: sub(id),
         tripulantes: id === 1 ? [matriculado] : [],
      },
   ],
});

beforeEach(() => {
   reiniciar();
   m.perms = null;
   m.getPaops
      .mockReset()
      .mockResolvedValue([resumo(2, atual + 1), resumo(1, atual, 1)]);
   m.getPaop.mockReset().mockImplementation(async (id: number) => plano(id));
   m.createPaop.mockReset().mockResolvedValue({ ok: true });
   m.deletePaop.mockReset().mockResolvedValue({ ok: true });
   m.setPaopSubprogramas.mockReset().mockResolvedValue({ ok: true });
   m.getSubprogramas
      .mockReset()
      .mockResolvedValue([sub(1), sub(2), sub(3), sub(4, "Manutenção")]);
});
afterEach(cleanup);

const montar = (tela: React.ReactNode) =>
   render(
      <QueryClientProvider client={queryClientDoApp()}>
         {tela}
      </QueryClientProvider>
   );
const abrir = async (query = "") => {
   reiniciar(query);
   montar(<PaopPage />);
   await screen.findAllByText(/^SP-/);
};
const seletor = () =>
   screen.getByRole("combobox", { name: "Ano" }) as HTMLSelectElement;
const botao = (name: string | RegExp) => screen.queryByRole("button", { name });
const clicar = (name: string | RegExp) =>
   fireEvent.click(screen.getByRole("button", { name }));

describe("PAOP: ano na URL", () => {
   it("sem parâmetro ou com ano inexistente abre o corrente", async () => {
      await abrir();
      expect(seletor().value).toBe(String(atual));
      cleanup();
      await abrir("ano=1999");
      expect(seletor().value).toBe(String(atual));
   });

   it("sem o corrente, abre o mais recente", async () => {
      m.getPaops.mockResolvedValue([resumo(2, atual + 1)]);
      await abrir();
      expect(seletor().value).toBe(String(atual + 1));
   });

   it("plano do ano corrente criado por outra pessoa não troca o que se monta", async () => {
      const novo = resumo(1, atual, 1);
      const outro = resumo(2, atual + 1);
      m.getPaops.mockResolvedValue([outro]);
      const client = queryClientDoApp();
      render(
         <QueryClientProvider client={client}>
            <PaopPage />
         </QueryClientProvider>
      );
      await waitFor(() =>
         expect(botao("Montar plano")).toHaveProperty("disabled", false)
      );
      clicar("Montar plano");
      fireEvent.click(await screen.findByRole("checkbox", { name: /SP-3/ }));

      m.getPaops.mockResolvedValue([outro, novo]);
      await act(() => client.refetchQueries());
      await waitFor(() =>
         expect(
            document.querySelector(`option[value="${atual}"]`)
         ).not.toBeNull()
      );
      screen.getByText(`Montar o PAOP ${atual + 1}`);
      expect(
         screen
            .getByRole("checkbox", { name: /SP-3/ })
            .getAttribute("aria-checked")
      ).toBe("true");
   });

   it("trocar de ano fecha a janela, e voltar não a reabre", async () => {
      await abrir(`ano=${atual}`);
      await waitFor(() =>
         expect(botao("Montar plano")).toHaveProperty("disabled", false)
      );
      const select = seletor();
      clicar("Montar plano");
      await screen.findByText(`Montar o PAOP ${atual}`);
      for (const ano of [atual + 1, atual]) {
         await act(async () => {
            fireEvent.change(select, { target: { value: String(ano) } });
         });
         await comitarEAguardar();
         await waitFor(() => expect(select.value).toBe(String(ano)));
      }
      expect(screen.queryByText(`Montar o PAOP ${atual}`)).toBeNull();
   });

   it("abre o da URL e a troca grava o ano nela", async () => {
      await abrir(`ano=${atual + 1}`);
      expect(seletor().value).toBe(String(atual + 1));
      expect(m.getPaop).toHaveBeenLastCalledWith(2, expect.anything());

      await act(async () => {
         fireEvent.change(seletor(), { target: { value: String(atual) } });
      });
      expect(seletor().value).toBe(String(atual));
      expect(escritas).toEqual([`/instrucao/paop?ano=${atual}`]);
      await comitarEAguardar();
      await screen.findAllByText("SP-1");
      expect(m.getPaop).toHaveBeenLastCalledWith(1, expect.anything());
   });

   it("do subprograma volta ao mesmo ano", async () => {
      montar(<PaopItemPage />);
      fireEvent.click(
         await screen.findByRole("button", {
            name: `Voltar para PAOP ${atual}`,
         })
      );
      expect(escritas).toEqual([`/instrucao/paop?ano=${atual}`]);
   });
});

describe("PAOP: a linha navega", () => {
   it("leva à página do subprograma, sem abrir janela", async () => {
      await abrir();
      const links = screen
         .getAllByRole("link")
         .map((a) => a.getAttribute("href"));
      // Uma na lista do celular e outra na tabela.
      expect(links).toEqual(["/instrucao/paop/1/10", "/instrucao/paop/1/10"]);
      expect(botao(/Detalhes de/)).toBeNull();
   });

   it("ListaCadastro: com `href` é link; sem ele, abre a janela", () => {
      const lista = (href?: (n: number) => string) => (
         <ListaCadastro<number>
            tone="brand"
            icon={() => null}
            title="Números"
            nome="os números"
            termo={["número", "números"]}
            consulta={{
               data: [1],
               isError: false,
               isFetching: false,
               isPlaceholderData: false,
               error: null,
               refetch: () => {},
            }}
            chave={(n) => n}
            rotulo={(n) => `número ${n}`}
            href={href}
            colunas={[{ label: "N", esqueleto: "w-4", celula: (n) => n }]}
            linha={(n) => `linha ${n}`}
            vazio={{ title: "Nada", description: "Nada" }}
            janela={() => <p>janela aberta</p>}
         />
      );
      const { rerender } = render(lista((n) => `/numeros/${n}`));
      expect(
         screen.getByRole("link", { name: "linha 1" }).getAttribute("href")
      ).toBe("/numeros/1");
      expect(botao("linha 1")).toBeNull();

      rerender(lista());
      expect(screen.queryByRole("link")).toBeNull();
      clicar("linha 1");
      screen.getByText("janela aberta");
   });
});

describe("PAOP: montar o plano", () => {
   it("a caixa do grupo marca os visíveis e não mexe nos travados", async () => {
      await abrir();
      await waitFor(() =>
         expect(botao("Montar plano")).toHaveProperty("disabled", false)
      );
      clicar("Montar plano");
      await screen.findByText("SP-3");
      const grupo = () =>
         screen.getByRole("checkbox", { name: "Marcar todos de Formação" });
      const estado = (nome: RegExp) =>
         screen
            .getByRole("checkbox", { name: nome })
            .getAttribute("aria-checked");
      const formacao = () =>
         within(screen.getByRole("region", { name: "Formação" }));

      expect(grupo().getAttribute("aria-checked")).toBe("mixed");
      formacao().getByText("1 de 3");
      formacao().getByText("1 matriculado");
      await waitFor(() =>
         expect(document.activeElement).toBe(
            screen.getByRole("searchbox", { name: /Código ou/ })
         )
      );

      // Só o que a busca mostra.
      fireEvent.change(screen.getByRole("searchbox", { name: /Código ou/ }), {
         target: { value: "SP-2" },
      });
      fireEvent.click(grupo());
      formacao().getByText("2 de 3");
      fireEvent.change(screen.getByRole("searchbox", { name: /Código ou/ }), {
         target: { value: "" },
      });
      expect(estado(/SP-3/)).toBe("false");

      fireEvent.click(grupo());
      formacao().getByText("3 de 3");
      fireEvent.click(grupo());
      formacao().getByText("1 de 3");
      expect(estado(/SP-1/)).toBe("true");
      expect(estado(/SP-4/)).toBe("false");

      fireEvent.click(grupo());
      clicar("Salvar");
      clicar(/Salv/);
      await waitFor(() => expect(botao("Salvar")).toBeNull());
      expect(m.setPaopSubprogramas).toHaveBeenCalledTimes(1);
      expect(m.setPaopSubprogramas).toHaveBeenCalledWith(1, [1, 2, 3], [1]);
   });
});

describe("PAOP: plano novo e edição", () => {
   it("o plano em tela falhar não impede criar outro", async () => {
      m.getPaop.mockRejectedValue(new Error("fora"));
      montar(<PaopPage />);
      await screen.findByText("Não foi possível carregar o plano");
      expect(botao("Novo PAOP")).toHaveProperty("disabled", false);
   });

   it("o novo vem preenchido e salva sem mexer", async () => {
      m.getPaops.mockResolvedValue([]);
      montar(<PaopPage />);
      await screen.findByText("Nenhum PAOP aberto");
      clicar("Novo PAOP");
      await waitFor(() =>
         expect(botao("Salvar")).toHaveProperty("disabled", false)
      );
      clicar("Salvar");
      await waitFor(() =>
         expect(m.createPaop).toHaveBeenCalledWith({
            ano: atual,
            status: "rascunho",
            data_ini: `${atual}-01-01`,
            data_fim: `${atual}-12-31`,
         })
      );
      await waitFor(() =>
         expect(escritas).toEqual([`/instrucao/paop?ano=${atual}`])
      );
   });

   it("o novo sem mexer fecha sem perguntar; mexido, pergunta", async () => {
      montar(<PaopPage />);
      await waitFor(() =>
         expect(botao("Novo PAOP")).toHaveProperty("disabled", false)
      );
      clicar("Novo PAOP");
      await screen.findByRole("dialog");
      clicar("Cancelar");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      clicar("Novo PAOP");
      fireEvent.change(await screen.findByLabelText(/^Situação/), {
         target: { value: "vigente" },
      });
      clicar("Cancelar");
      await screen.findByText("Descartar alterações?");
   });

   it("propõe o ano livre, refaz as datas e recusa o repetido", async () => {
      await abrir();
      clicar("Novo PAOP");
      const ano = (await screen.findByLabelText(/^Ano \*/)) as HTMLInputElement;
      await waitFor(() => expect(ano.value).toBe(String(atual + 2)));

      fireEvent.input(ano, { target: { value: String(atual + 1) } });
      expect((screen.getByLabelText(/^Fim/) as HTMLInputElement).value).toBe(
         `${atual + 1}-12-31`
      );
      clicar("Salvar");
      await screen.findByText(`Já existe PAOP para ${atual + 1}`);

      fireEvent.input(ano, { target: { value: "1999" } });
      clicar("Salvar");
      await screen.findByText("Informe um ano de 2000 a 2100");

      fireEvent.input(ano, { target: { value: "2090" } });
      fireEvent.input(screen.getByLabelText(/^Fim/), {
         target: { value: "2089-01-01" },
      });
      clicar("Salvar");
      await screen.findByText("O fim não pode ser antes do início");
      expect(m.createPaop).not.toHaveBeenCalled();
   });

   it("com matriculado, o Remover fica travado", async () => {
      await abrir();
      clicar("Editar plano");
      expect(
         await screen.findByRole("button", { name: "Remover" })
      ).toHaveProperty("disabled", true);
   });

   it("remover pede confirmação", async () => {
      await abrir(`ano=${atual + 1}`);
      clicar("Editar plano");
      fireEvent.click(await screen.findByRole("button", { name: "Remover" }));
      await screen.findByText(`Remover o PAOP ${atual + 1}?`);
      const confirmar = screen.getAllByRole("button", { name: "Remover" });
      fireEvent.click(confirmar[confirmar.length - 1]);
      await waitFor(() => expect(m.deletePaop).toHaveBeenCalledWith(2));
   });
});

describe("PAOP: permissões", () => {
   const botoes = () => ({
      novo: !!botao("Novo PAOP"),
      editar: !!botao("Editar plano"),
      montar: !!botao("Montar plano"),
   });

   it.each([
      [[], { novo: false, editar: false, montar: false }],
      [["update"], { novo: false, editar: true, montar: true }],
      [["delete"], { novo: false, editar: true, montar: false }],
      [["create"], { novo: true, editar: false, montar: false }],
   ])("com %j", async (perms, esperado) => {
      m.perms = perms;
      await abrir();
      expect(botoes()).toEqual(esperado);
   });

   it("só com delete abre em consulta, com o Remover", async () => {
      m.perms = ["delete"];
      await abrir(`ano=${atual + 1}`);
      clicar("Editar plano");
      await screen.findByRole("button", { name: "Remover" });
      expect(botao("Salvar")).toBeNull();
      expect(
         screen.getByLabelText(/^Início/).closest("fieldset")
      ).toHaveProperty("disabled", true);
   });

   it("só com update edita, sem o Remover", async () => {
      m.perms = ["update"];
      await abrir();
      clicar("Editar plano");
      await screen.findByRole("button", { name: "Salvar" });
      expect(botao("Remover")).toBeNull();
   });

   it("só ver não desmatricula nem matricula", async () => {
      m.perms = [];
      await act(async () => {
         montar(<PaopItemPage />);
      });
      await screen.findByText("abc");
      expect(botao("Matricular")).toBeNull();
      expect(botao(/Desmatricular/)).toBeNull();
   });
});
