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

const mocks = vi.hoisted(() => ({
   sistema: true,
   pendente: false,
   push: vi.fn(),
   gravar: vi.fn(),
   consultou: vi.fn(),
   consultas: {} as Record<string, unknown>,
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: mocks.push }),
}));
vi.mock("@/app/(home)/hooks/useSystemAdmin", () => ({
   useIsSystemAdmin: () => mocks.sistema,
}));
vi.mock("@/app/components/permDenied", () => ({
   default: () => <p>sem permissão</p>,
}));
const hooks = vi.hoisted(() => {
   const mutacao = (nome: string) => () => ({
      mutateAsync: (dados: unknown) => mocks.gravar(nome, dados),
      get isPending() {
         return mocks.pendente;
      },
   });
   const consulta = (nome: string) => () => (
      mocks.consultou(nome),
      {
         isLoading: false,
         isError: false,
         isFetching: false,
         error: null,
         refetch: vi.fn(),
         ...(mocks.consultas[nome] as object),
      }
   );
   const nomes = {
      TipoMissao: "tipos",
      Organizacao: "orgs",
      Funcao: "funcoes",
      Projeto: "projetos",
      Tenant: "tenants",
   };
   return {
      ...Object.fromEntries(
         Object.keys(nomes).flatMap((n) =>
            ["Create", "Update", "Delete"].map((acao) => [
               `use${acao}${n}`,
               mutacao(`${acao}${n}`),
            ])
         )
      ),
      useSetFuncaoPosicoes: mutacao("Posicoes"),
      useAssociarProjeto: mutacao("Associar"),
      useDesassociarProjeto: mutacao("Desassociar"),
      useTiposMissao: consulta("tipos"),
      useOrganizacoes: consulta("orgs"),
      useFuncoesCatalogo: consulta("funcoes"),
      useProjetos: consulta("projetos"),
      useTenants: consulta("tenants"),
   };
});
vi.mock("@/hooks/queries", () => hooks);
vi.mock("@/hooks/queries/useTiposMissao", () => hooks);

import { ApiError } from "services/Api";
import FuncoesPage from "@/app/(home)/admin/funcoes/page";
import OrganizacoesPage from "@/app/(home)/admin/organizacoes/page";
import ProjetosPage from "@/app/(home)/admin/projetos/page";
import TenantsPage from "@/app/(home)/admin/tenants/page";
import TiposPage from "@/app/(home)/admin/tipos-missao/page";

const ORG = {
   sigla: "11gt",
   sigla_2: null,
   sigla_3: "1º/1º GT",
   nome: "Grupo",
   alias: null,
};
const TENANT = {
   organizacao_id: "11gt",
   active: true,
   tema: "red",
   saudacao: "Lema",
   created_at: "2026-06-02T10:00:00",
   organizacao: ORG,
};
const FUNCAO = {
   cod: "mc",
   nome: "Mecânico",
   nome_curto: "Mec",
   cor: "amber",
   ordem: 3,
   esporadica: false,
   active: true,
   posicoes: [
      {
         id: 1,
         func_cod: "mc",
         cod: "MC",
         nome: "Mecânico",
         descricao: null,
         tipo: "titular",
         ordem: 1,
      },
   ],
};
const PROJETO = {
   id_projeto: "C8",
   modelo: "KC-390",
   is_sim: false,
   tenants: ["11gt"],
};

beforeEach(() => {
   mocks.sistema = true;
   mocks.pendente = false;
   mocks.push.mockClear();
   mocks.consultou.mockClear();
   mocks.gravar.mockReset().mockResolvedValue({ ok: true });
   mocks.consultas = {
      tipos: { data: [{ id: 1, cod: "01TT", desc: "Adapt" }] },
      orgs: { data: [ORG, { ...ORG, sigla: "12gt", sigla_3: null }] },
      funcoes: { data: [FUNCAO] },
      projetos: { data: [PROJETO] },
      tenants: { data: [TENANT] },
   };
});
afterEach(cleanup);

const abrir = (nome: string) =>
   fireEvent.click(screen.getByRole("button", { name: `Detalhes de ${nome}` }));
const digitar = (rotulo: RegExp | string, value: string) =>
   fireEvent.change(screen.getByLabelText(rotulo), { target: { value } });
const clicar = (name: string | RegExp) =>
   act(async () => {
      fireEvent.click(screen.getByRole("button", { name }), { detail: 0 });
   });

describe("cadastros do Sistema", () => {
   it("fora do contexto Sistema, nenhuma das telas abre", () => {
      mocks.sistema = false;
      for (const Pagina of [
         FuncoesPage,
         OrganizacoesPage,
         ProjetosPage,
         TenantsPage,
         TiposPage,
      ]) {
         render(<Pagina />);
         expect(screen.getByText("sem permissão")).toBeTruthy();
         cleanup();
      }
      // A API recusaria a leitura, e a recusa leva a página embora.
      expect(mocks.consultou).not.toHaveBeenCalledWith("projetos");
   });

   it("separa carregando, erro, vazio e dado antigo", () => {
      const { rerender } = render(<TiposPage />);
      const mostra = (consulta: object) => {
         mocks.consultas.tipos = consulta;
         rerender(<TiposPage />);
      };
      mostra({ data: undefined, isLoading: true });
      expect(screen.getByText("Carregando os tipos de missão…")).toBeTruthy();
      expect(screen.queryByText(/^0 tipos/)).toBeNull();
      mostra({ data: undefined, isError: true, error: new Error("caiu") });
      expect(
         screen.getByText("Não foi possível carregar os tipos de missão")
      ).toBeTruthy();
      mostra({ data: [] });
      expect(screen.getByText("Nenhum tipo de missão cadastrado")).toBeTruthy();
      mostra({ data: [{ id: 1, cod: "01TT", desc: "Adapt" }], isError: true });
      expect(screen.getAllByText("01TT").length).toBeGreaterThan(0);
      expect(
         screen.getByText(/Não foi possível atualizar a lista/)
      ).toBeTruthy();
   });

   it("clicar na linha abre a edição, e salvar só libera com mudança", async () => {
      render(<TiposPage />);
      fireEvent.click(screen.getAllByText("Adapt").at(-1)!);
      expect(screen.getByText("Editar tipo 01TT")).toBeTruthy();
      const salvar = screen.getByRole("button", { name: "Salvar" });
      expect(salvar.hasAttribute("disabled")).toBe(true);
      digitar(/^Código/, "02tt");
      expect(
         screen.getByText(/As etapas já lançadas como/).textContent
      ).toContain("02TT");
      await clicar("Salvar");
      expect(mocks.gravar).toHaveBeenCalledWith("UpdateTipoMissao", {
         id: 1,
         data: { cod: "02TT" },
      });
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(mocks.push).toHaveBeenCalledWith({
         message: "Tipo de missão atualizado",
         type: "success",
      });
   });

   it("erro de validação do servidor volta ao campo e mantém a janela", async () => {
      mocks.gravar.mockRejectedValue(
         new ApiError("Erro de validação", { "body.cod": "Value error, Ruim" })
      );
      render(<TiposPage />);
      abrir("01TT");
      digitar(/^Descrição/, "Outra");
      await clicar("Salvar");
      const cod = screen.getByLabelText(/^Código/);
      expect(cod.getAttribute("aria-invalid")).toBe("true");
      expect(screen.getByText("Ruim")).toBeTruthy();
      expect(mocks.push.mock.calls[0][0]).toMatchObject({
         message: "Erro de validação\n• Código: Ruim",
         type: "error",
      });
   });

   it("a edição envia só o que mudou", async () => {
      const { unmount } = render(<TiposPage />);
      abrir("01TT");
      digitar(/^Descrição/, "Outra");
      await clicar("Salvar");
      expect(mocks.gravar).toHaveBeenLastCalledWith("UpdateTipoMissao", {
         id: 1,
         data: { desc: "Outra" },
      });
      unmount();
      render(<TenantsPage />);
      abrir("11GT");
      digitar("Tema de cor", "blue");
      await clicar("Salvar");
      expect(mocks.gravar).toHaveBeenLastCalledWith("UpdateTenant", {
         organizacaoId: "11gt",
         data: { tema: "blue" },
      });
   });

   it("não reenvia o campo intocado que está gravado com espaço sobrando", async () => {
      mocks.consultas.tipos = {
         data: [{ id: 1, cod: "01TT", desc: "Adapt " }],
      };
      render(<TiposPage />);
      abrir("01TT");
      digitar(/^Código/, "02TT");
      await clicar("Salvar");
      expect(mocks.gravar).toHaveBeenCalledWith("UpdateTipoMissao", {
         id: 1,
         data: { cod: "02TT" },
      });
   });

   it("trava os campos na gravação e devolve o foco se ela falhar", async () => {
      let falhar = () => {};
      mocks.gravar.mockReturnValue(
         new Promise<void>((_, nao) => (falhar = () => nao(new Error("caiu"))))
      );
      render(<TiposPage />);
      abrir("01TT");
      digitar(/^Descrição/, "Outra");
      const desc = screen.getByLabelText(/^Descrição/);
      desc.focus();
      await act(async () => {
         fireEvent.submit(desc.closest("form")!);
      });
      await waitFor(() => expect(desc.matches(":disabled")).toBe(true));
      desc.blur();
      await act(async () => falhar());
      expect(desc.matches(":disabled")).toBe(false);
      expect(document.activeElement).toBe(desc);
      expect((desc as HTMLInputElement).value).toBe("Outra");
   });

   it("a linha do celular também abre o cadastro", () => {
      render(<TiposPage />);
      fireEvent.click(
         within(screen.getByRole("list")).getByRole("button", { name: /01TT/ })
      );
      expect(screen.getByText("Editar tipo 01TT")).toBeTruthy();
   });

   it("dois envios seguidos gravam uma vez só", async () => {
      let soltar = () => {};
      mocks.gravar.mockReturnValue(
         new Promise<void>((ok) => (soltar = () => ok()))
      );
      render(<TiposPage />);
      abrir("01TT");
      digitar(/^Descrição/, "Outra");
      const form = screen.getByLabelText(/^Código/).closest("form")!;
      await act(async () => {
         fireEvent.submit(form);
         fireEvent.submit(form);
      });
      await waitFor(() => expect(mocks.gravar).toHaveBeenCalledTimes(1));
      expect(screen.queryByRole("button", { name: "Fechar" })).toBeNull();
      fireEvent.keyDown(document.body, { key: "Escape" });
      expect(screen.getByText("Editar tipo 01TT")).toBeTruthy();
      expect(screen.queryByText("Descartar alterações?")).toBeNull();
      await act(async () => soltar());
      expect(mocks.gravar).toHaveBeenCalledTimes(1);
   });

   it("pergunta antes de descartar", async () => {
      render(<TiposPage />);
      abrir("01TT");
      digitar(/^Descrição/, "Outra");
      await clicar("Cancelar");
      expect(screen.getByText("Descartar alterações?")).toBeTruthy();
      await clicar("Descartar");
      expect(screen.queryByText("Editar tipo 01TT")).toBeNull();
      expect(mocks.gravar).not.toHaveBeenCalled();
   });

   it("exclui depois de confirmar; a recusa fecha só a pergunta", async () => {
      mocks.gravar.mockRejectedValueOnce(new ApiError("Em uso", null, 409));
      render(<TiposPage />);
      abrir("01TT");
      const excluir = async () => {
         await clicar("Excluir");
         const pergunta = screen
            .getByText("Excluir o tipo 01TT?")
            .closest('[role="dialog"]') as HTMLElement;
         await act(async () => {
            fireEvent.click(
               within(pergunta).getByRole("button", { name: "Excluir" }),
               { detail: 0 }
            );
         });
      };
      await excluir();
      expect(mocks.push).toHaveBeenCalledWith({
         message: "Em uso",
         type: "error",
      });
      expect(screen.getByText("Editar tipo 01TT")).toBeTruthy();
      await excluir();
      expect(mocks.gravar).toHaveBeenLastCalledWith("DeleteTipoMissao", 1);
      expect(screen.queryByRole("dialog")).toBeNull();
   });

   it("organização: a sigla fica fora da edição e o vazio viaja como nulo", async () => {
      render(<OrganizacoesPage />);
      abrir("11GT");
      expect(screen.getByLabelText(/^Sigla \*/).hasAttribute("readonly")).toBe(
         true
      );
      digitar(/^Nome/, "Grupo novo");
      digitar(/^Sigla 3/, " ");
      await clicar("Salvar");
      expect(mocks.gravar).toHaveBeenCalledWith("UpdateOrganizacao", {
         sigla: "11gt",
         data: { nome: "Grupo novo", sigla_3: null },
      });
   });

   it("organização nova: a sigla vai em minúsculas", async () => {
      render(<OrganizacoesPage />);
      await clicar("Nova organização");
      digitar(/^Sigla \*/, "ETA9");
      digitar(/^Nome/, "Nono");
      await clicar("Salvar");
      expect(mocks.gravar.mock.calls[0]).toMatchObject([
         "CreateOrganizacao",
         { sigla: "eta9", nome: "Nono" },
      ]);
   });

   it("tenant: tema e saudação são gravados juntos", async () => {
      render(<TenantsPage />);
      abrir("11GT");
      digitar("Tema de cor", "blue");
      digitar("Saudação", " ");
      await clicar("Salvar");
      expect(mocks.gravar.mock.calls).toEqual([
         [
            "UpdateTenant",
            { organizacaoId: "11gt", data: { tema: "blue", saudacao: "" } },
         ],
      ]);
   });

   it("tenant: ligar e desligar não abre a janela", async () => {
      render(<TenantsPage />);
      const botoes = screen.getAllByRole("switch", {
         name: "Tenant 11GT ativo",
      });
      await act(async () => {
         fireEvent.click(botoes.at(-1)!);
      });
      expect(mocks.gravar).toHaveBeenCalledWith("UpdateTenant", {
         organizacaoId: "11gt",
         data: { active: false },
      });
      expect(screen.queryByRole("dialog")).toBeNull();
   });

   it("tenant: um segundo clique durante a gravação não envia, e a falha avisa", async () => {
      let falhar = () => {};
      mocks.gravar.mockReturnValue(
         new Promise<void>((_, nao) => (falhar = () => nao(new Error("caiu"))))
      );
      mocks.pendente = false;
      render(<TenantsPage />);
      const botao = screen.getAllByRole("switch").at(-1)!;
      fireEvent.click(botao);
      mocks.pendente = true;
      fireEvent.click(botao);
      expect(mocks.gravar).toHaveBeenCalledTimes(1);
      await act(async () => falhar());
      expect(mocks.push).toHaveBeenCalledWith({
         type: "error",
         message: "caiu",
      });
   });

   it("registrar tenant oferece só quem ainda não é", async () => {
      render(<TenantsPage />);
      await clicar("Registrar tenant");
      const opcoes = within(
         screen.getByLabelText(/^Organização do diretório/)
      ).getAllByRole("option");
      expect(opcoes.map((o) => o.textContent)).toEqual([
         "Selecione a organização",
         "12GT",
      ]);
      digitar(/^Organização do diretório/, "12gt");
      await clicar("Salvar");
      expect(mocks.gravar).toHaveBeenCalledWith("CreateTenant", {
         organizacao_id: "12gt",
      });
   });

   it("função: ordem fora de 0 a 99 não é enviada", async () => {
      render(<FuncoesPage />);
      abrir("Mecânico");
      digitar(/^Ordem/, "100");
      await clicar("Salvar");
      expect(screen.getByText("Use de 0 a 99")).toBeTruthy();
      expect(mocks.gravar).not.toHaveBeenCalled();
      digitar(/^Ordem/, "4");
      fireEvent.click(screen.getByLabelText(/^Ativa/));
      await clicar("Salvar");
      expect(mocks.gravar.mock.calls[0]).toMatchObject([
         "UpdateFuncao",
         { cod: "mc", data: { ordem: 4, active: false, cor: "amber" } },
      ]);
   });

   it("função nova: o código vai em minúsculas", async () => {
      render(<FuncoesPage />);
      await clicar("Nova função");
      digitar(/^Código/, "XY");
      digitar(/^Nome \*/, "Nova");
      digitar(/^Nome curto/, "Nv");
      digitar("Cor", "blue");
      await clicar("Salvar");
      expect(mocks.gravar).toHaveBeenCalledWith("CreateFuncao", {
         cod: "xy",
         nome: "Nova",
         nome_curto: "Nv",
         cor: "blue",
         ordem: 1,
         esporadica: false,
         active: true,
      });
   });

   it("posições: corrigir a primeira linha apaga o aviso da repetida, e remover leva o foco à vizinha", async () => {
      render(<FuncoesPage />);
      fireEvent.click(
         screen
            .getAllByRole("button", { name: "Posições a bordo de Mecânico" })
            .at(-1)!
      );
      await clicar("Adicionar posição");
      digitar("Código da posição 2", "mc");
      digitar("Nome da posição 2", "Instrutor");
      await clicar("Salvar");
      expect(screen.getByRole("alert")).toBeTruthy();
      await act(async () => digitar("Código da posição 1", "m1"));
      await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
      await clicar("Remover a posição 2");
      expect(document.activeElement).toBe(
         screen.getByRole("button", { name: "Remover a posição 1" })
      );
      await clicar("Remover a posição 1");
      expect(document.activeElement).toBe(
         screen.getByRole("button", { name: "Adicionar posição" })
      );
   });

   it("posições: erro do servidor volta à linha dele", async () => {
      mocks.gravar.mockRejectedValue(
         new ApiError("Erro de validação", {
            "body.posicoes.0.cod": "Value error, Ruim",
         })
      );
      render(<FuncoesPage />);
      fireEvent.click(
         screen
            .getAllByRole("button", { name: "Posições a bordo de Mecânico" })
            .at(-1)!
      );
      digitar("Nome da posição 1", "Outro");
      await clicar("Salvar");
      const cod = screen.getByLabelText("Código da posição 1");
      expect(cod.getAttribute("aria-invalid")).toBe("true");
      expect(screen.getByRole("alert").textContent).toBe("Ruim");
   });

   it("projeto novo: envia a marca de simulador", async () => {
      render(<ProjetosPage />);
      await clicar("Novo projeto");
      digitar(/^Identificador/, "s9");
      digitar(/^Modelo/, "sim c-105");
      fireEvent.click(screen.getByLabelText("Simulador"));
      await clicar("Salvar");
      expect(mocks.gravar).toHaveBeenCalledWith("CreateProjeto", {
         id_projeto: "S9",
         modelo: "SIM C-105",
         is_sim: true,
      });
   });

   it("posições: acusa código repetido e grava na ordem das linhas", async () => {
      render(<FuncoesPage />);
      fireEvent.click(
         screen
            .getAllByRole("button", { name: "Posições a bordo de Mecânico" })
            .at(-1)!
      );
      await clicar("Adicionar posição");
      digitar("Código da posição 2", "mc");
      digitar("Nome da posição 2", "Instrutor");
      await clicar("Salvar");
      expect(screen.getByRole("alert").textContent).toBe(
         "O código MC está repetido"
      );
      digitar("Código da posição 2", "ic");
      await clicar("Salvar");
      expect(mocks.gravar).toHaveBeenCalledWith("Posicoes", {
         cod: "mc",
         posicoes: [
            {
               cod: "MC",
               nome: "Mecânico",
               tipo: "titular",
               descricao: null,
               ordem: 1,
            },
            {
               cod: "IC",
               nome: "Instrutor",
               tipo: "titular",
               descricao: null,
               ordem: 2,
            },
         ],
      });
   });

   it("projeto: a edição envia só o modelo, e associado não se exclui", async () => {
      render(<ProjetosPage />);
      abrir("KC-390");
      await clicar("Excluir");
      const pergunta = screen
         .getByText("Excluir o projeto KC-390?")
         .closest('[role="dialog"]') as HTMLElement;
      expect(
         within(pergunta)
            .getByRole("button", { name: "Excluir" })
            .hasAttribute("disabled")
      ).toBe(true);
      await act(async () => {
         fireEvent.click(
            within(pergunta).getByRole("button", { name: "Cancelar" })
         );
      });
      digitar(/^Modelo/, "kc-391");
      await clicar("Salvar");
      expect(mocks.gravar).toHaveBeenCalledWith("UpdateProjeto", {
         idProjeto: "C8",
         data: { modelo: "KC-391" },
      });
   });

   it("projeto: durante o envio, a escolha não muda", () => {
      mocks.pendente = true;
      mocks.consultas.tenants = {
         data: [TENANT, { ...TENANT, organizacao_id: "12gt" }],
      };
      render(<ProjetosPage />);
      fireEvent.click(
         screen
            .getAllByRole("button", {
               name: "Organizações que operam o KC-390",
            })
            .at(-1)!
      );
      const seletor = screen.getByLabelText<HTMLSelectElement>(
         "Associar organização"
      );
      digitar("Associar organização", "12gt");
      expect(seletor.value).toBe("");
      expect(seletor.getAttribute("aria-disabled")).toBe("true");
   });

   it("projeto: associa e, depois de confirmar, desassocia", async () => {
      mocks.consultas.tenants = {
         data: [
            TENANT,
            {
               ...TENANT,
               organizacao_id: "12gt",
               organizacao: { ...ORG, sigla: "12gt" },
            },
         ],
      };
      render(<ProjetosPage />);
      fireEvent.click(
         screen
            .getAllByRole("button", {
               name: "Organizações que operam o KC-390",
            })
            .at(-1)!
      );
      digitar("Associar organização", "12gt");
      await clicar("Associar");
      expect(mocks.gravar).toHaveBeenLastCalledWith("Associar", {
         organizacaoId: "12gt",
         idProjeto: "C8",
      });
      await clicar("Desassociar 11GT do KC-390");
      expect(mocks.gravar).toHaveBeenCalledTimes(1);
      await clicar("Desassociar");
      expect(mocks.gravar).toHaveBeenLastCalledWith("Desassociar", {
         organizacaoId: "11gt",
         idProjeto: "C8",
      });
   });
});
