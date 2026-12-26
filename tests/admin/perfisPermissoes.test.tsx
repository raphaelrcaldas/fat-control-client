// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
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

const { api, push, acesso } = vi.hoisted(() => ({
   api: {
      getRoles: vi.fn(),
      createRole: vi.fn(),
      updateRole: vi.fn(),
      deleteRole: vi.fn(),
      getResources: vi.fn(),
      createResource: vi.fn(),
      updateResource: vi.fn(),
      deleteResource: vi.fn(),
      getPermissions: vi.fn(),
      createPermission: vi.fn(),
      updatePermission: vi.fn(),
      deletePermission: vi.fn(),
   },
   push: vi.fn(),
   acesso: { sistema: true },
}));
vi.mock("services/routes/security/roles", () => api);
vi.mock("services/routes/security/resources", () => api);
vi.mock(
   "@/hooks/queries",
   async () => await import("@/hooks/queries/useSecurity")
);
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push }) }));
vi.mock("@/app/(home)/hooks/useSystemAdmin", () => ({
   useIsSystemAdmin: () => acesso.sistema,
}));
vi.mock("@/app/components/permDenied", () => ({
   default: () => <p>sem permissão</p>,
}));

import RolePage from "@/app/(home)/admin/roles/page";

const perm = (id: number, resource: string, action: string, desc: string) => ({
   id,
   resource,
   action,
   description: desc,
});
const PERMS = [
   perm(1, "users", "view", "Ver militares"),
   perm(2, "users", "delete", "Excluir militares"),
   perm(3, "ops.quads", "view", "Ver quadrinhos"),
];
const PERFIS = [
   { id: 1, name: "admin", description: "tudo", permissions: [] },
   {
      id: 2,
      name: "ops_avancado",
      description: "operações",
      permissions: [PERMS[0], PERMS[2]],
   },
];
const RECURSOS = [
   { id: 10, name: "ops.quads", description: "Quadrinhos" },
   { id: 11, name: "users", description: "Militares" },
   { id: 12, name: "vazio", description: "Sem permissão" },
];
const OK = { ok: true, status: 200, message: null, errors: null, data: null };
const erro = (status: number, message: string) => ({
   ...OK,
   ok: false,
   status,
   message,
});

beforeEach(() => {
   acesso.sistema = true;
   push.mockClear();
   Object.values(api).forEach((f) => f.mockReset().mockResolvedValue(OK));
   api.getRoles.mockResolvedValue(PERFIS);
   api.getResources.mockResolvedValue(RECURSOS);
   api.getPermissions.mockResolvedValue(PERMS);
});
afterEach(cleanup);

async function abrir(aba?: string) {
   render(
      <QueryClientProvider
         client={
            new QueryClient({
               defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
            })
         }
      >
         <RolePage />
      </QueryClientProvider>
   );
   await waitFor(() => expect(screen.queryByText(/^Carregando/)).toBeNull());
   if (aba) fireEvent.click(screen.getByRole("tab", { name: aba }));
}
const clicar = (name: string | RegExp) =>
   act(async () => {
      fireEvent.click(screen.getByRole("button", { name }), { detail: 0 });
   });
const confirmar = (titulo: string) =>
   within(
      screen.getByText(titulo).closest('[role="dialog"]') as HTMLElement
   ).getByRole<HTMLButtonElement>("button", { name: "Excluir" });
const excluir = () =>
   screen.getByRole<HTMLButtonElement>("button", { name: "Excluir" });
const digitar = (rotulo: string | RegExp, value: string) =>
   fireEvent.change(screen.getByLabelText(rotulo), { target: { value } });
const caixa = (name: string) => screen.getByRole("checkbox", { name });
const marcada = (name: string) => caixa(name).getAttribute("aria-checked");
const salvar = () =>
   screen.getByRole<HTMLButtonElement>("button", { name: "Salvar" });

describe("Perfis", () => {
   it("sem ser do Sistema, nem consulta", () => {
      acesso.sistema = false;
      render(
         <QueryClientProvider client={new QueryClient()}>
            <RolePage />
         </QueryClientProvider>
      );
      expect(screen.getByText("sem permissão")).toBeTruthy();
      expect(api.getRoles).not.toHaveBeenCalled();
   });

   it("o administrador não abre; os demais mostram quantas têm", async () => {
      await abrir();
      const tabela = within(screen.getByRole("table"));
      expect(tabela.getByText("Acesso total")).toBeTruthy();
      expect(
         tabela.queryByRole("button", { name: /Administrador/ })
      ).toBeNull();
      expect(tabela.getByText("2").parentElement!.textContent).toBe("2/3");
   });

   it("cria com nome sem pontas e relê os perfis", async () => {
      await abrir();
      await clicar("Novo perfil");
      expect(salvar().disabled).toBe(true);
      digitar(/^Nome/, "  Chefe da Escala ");
      fireEvent.click(caixa("Marcar todas de users"));
      expect(screen.getByText("2 de 3 marcadas")).toBeTruthy();
      api.getRoles.mockClear();
      await clicar("Salvar");
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(api.createRole).toHaveBeenCalledWith({
         name: "Chefe da Escala",
         description: "",
         permission_ids: [1, 2],
      });
      expect(api.getRoles).toHaveBeenCalled();
   });

   it("copia as permissões de outro perfil, sem oferecer o admin", async () => {
      await abrir();
      await clicar("Novo perfil");
      const copiar = screen.getByLabelText<HTMLSelectElement>(
         "Copiar permissões de"
      );
      expect([...copiar.options].map((o) => o.textContent)).toEqual([
         "Selecione um perfil",
         "Operações Avançado",
      ]);
      fireEvent.click(caixa("users.delete"));
      digitar("Copiar permissões de", "2");
      expect(marcada("users.view")).toBe("true");
      expect(marcada("ops.quads.view")).toBe("true");
      expect(marcada("users.delete")).toBe("false");
      fireEvent.click(caixa("users.view"));
      digitar(/^Nome/, "Copiado");
      await clicar("Salvar");
      expect(api.createRole).toHaveBeenCalledWith({
         name: "Copiado",
         description: "",
         permission_ids: [3],
      });
   });

   it("perfil em uso: a recusa aparece e a janela continua aberta", async () => {
      api.deleteRole.mockResolvedValue(erro(409, "Perfil em uso"));
      await abrir();
      await clicar(/^Detalhes de Operações Avançado/);
      expect(screen.queryByLabelText("Copiar permissões de")).toBeNull();
      await clicar("Excluir");
      await act(async () => {
         fireEvent.click(confirmar("Excluir o perfil Operações Avançado?"), {
            detail: 0,
         });
      });
      expect(push).toHaveBeenCalledWith({
         message: "Perfil em uso",
         type: "error",
      });
      expect(
         screen.getByText("Editar perfil: Operações Avançado")
      ).toBeTruthy();
   });

   it("o que a busca e o filtro escondem continua marcado", async () => {
      await abrir();
      await clicar(/^Detalhes de Operações Avançado/);
      digitar("Buscar recurso ou ação", "quads");
      expect(screen.queryByRole("group", { name: "users" })).toBeNull();
      fireEvent.click(caixa("Marcar todas de ops.quads"));
      digitar("Buscar recurso ou ação", "");
      expect(marcada("users.view")).toBe("true");
      expect(marcada("ops.quads.view")).toBe("false");
      expect(marcada("Marcar todas de users")).toBe("mixed");

      fireEvent.click(caixa("Só as marcadas"));
      expect(screen.queryByRole("group", { name: "ops.quads" })).toBeNull();
      // Desmarcar não tira a linha da vista.
      fireEvent.click(caixa("users.view"));
      expect(marcada("users.view")).toBe("false");
   });

   it.each([
      ["a,b", "O nome não pode ter vírgula"],
      ["   ", "Informe o nome do perfil"],
      ["x".repeat(51), "Use no máximo 50 caracteres"],
   ])("recusa o nome %j", async (nome, mensagem) => {
      await abrir();
      await clicar("Novo perfil");
      digitar(/^Nome/, nome);
      fireEvent.click(caixa("users.view"));
      await clicar("Salvar");
      expect(screen.getByText(mensagem)).toBeTruthy();
      expect(api.createRole).not.toHaveBeenCalled();
   });

   it("edita: só salva com mudança e envia a base que a tela mostrava", async () => {
      api.updateRole.mockResolvedValueOnce(erro(409, "As permissões mudaram"));
      await abrir();
      await clicar(/^Detalhes de Operações Avançado/);
      fireEvent.click(caixa("users.view"));
      expect(salvar().disabled).toBe(false);
      fireEvent.click(caixa("users.view"));
      expect(salvar().disabled).toBe(true);
      fireEvent.click(caixa("users.delete"));
      await clicar("Salvar");
      expect(push).toHaveBeenCalledWith({
         message: "As permissões mudaram",
         type: "error",
      });
      expect(marcada("users.delete")).toBe("true");
      await clicar("Salvar");
      expect(api.updateRole).toHaveBeenLastCalledWith(2, {
         name: "ops_avancado",
         description: "operações",
         permission_ids: [1, 2, 3],
         permission_ids_atuais: [1, 3],
      });
   });

   it("exclui depois de confirmar", async () => {
      await abrir();
      await clicar(/^Detalhes de Operações Avançado/);
      await clicar("Excluir");
      expect(api.deleteRole).not.toHaveBeenCalled();
      await act(async () => {
         fireEvent.click(confirmar("Excluir o perfil Operações Avançado?"), {
            detail: 0,
         });
      });
      expect(api.deleteRole).toHaveBeenCalledWith(2);
   });
});

describe("Recursos", () => {
   it("a troca de aba mantém o foco nela e o cabeçalho acompanha", async () => {
      await abrir();
      const aba = screen.getByRole("tab", { name: "Recursos 3" });
      aba.focus();
      fireEvent.click(aba);
      expect(document.activeElement).toBe(aba);
      expect(screen.getByRole("button", { name: "Novo recurso" })).toBeTruthy();
   });

   it("busca por nome, descrição ou id, e limpa", async () => {
      await abrir("Recursos 3");
      digitar("Buscar recurso", "militares");
      expect(screen.getAllByRole("row")).toHaveLength(2);
      digitar("Buscar recurso", "nada disso");
      await clicar("Limpar filtro");
      expect(screen.getAllByRole("row")).toHaveLength(4);
   });

   it("não aceita nome repetido nem fora do padrão", async () => {
      await abrir("Recursos 3");
      await clicar("Novo recurso");
      digitar(/^Descrição/, "x");
      digitar(/^Nome/, "users");
      await clicar("Salvar");
      expect(
         screen.getByText("Já existe um recurso com este nome")
      ).toBeTruthy();
      digitar(/^Nome/, "Users");
      await waitFor(() =>
         expect(screen.getByText(/^Use minúsculas/)).toBeTruthy()
      );
      expect(api.createResource).not.toHaveBeenCalled();
   });

   it("a edição envia só o que mudou e relê os três catálogos", async () => {
      await abrir("Recursos 3");
      await clicar("Detalhes de users");
      digitar(/^Descrição/, "Efetivo");
      [api.getRoles, api.getResources, api.getPermissions].forEach((f) =>
         f.mockClear()
      );
      await clicar("Salvar");
      expect(api.updateResource).toHaveBeenCalledWith(11, {
         description: "Efetivo",
      });
      expect(api.getRoles).toHaveBeenCalled();
      expect(api.getResources).toHaveBeenCalled();
      expect(api.getPermissions).toHaveBeenCalled();
   });

   it("só exclui o que não tem permissão", async () => {
      await abrir("Recursos 3");
      await clicar("Detalhes de users");
      expect(screen.getByText(/^Tem 2 permissões/)).toBeTruthy();
      expect(excluir().disabled).toBe(true);
      cleanup();

      await abrir("Recursos 3");
      await clicar("Detalhes de vazio");
      await clicar("Excluir");
      await act(async () => {
         fireEvent.click(confirmar("Excluir o recurso vazio?"), { detail: 0 });
      });
      expect(api.deleteResource).toHaveBeenCalledWith(12);
   });
});

describe("Permissões", () => {
   it("separa por recurso, na ordem ver, criar, editar, excluir", async () => {
      api.getPermissions.mockResolvedValue([...PERMS].reverse());
      await abrir("Permissões 3");
      expect(
         screen.getAllByRole("rowheader").map((g) => g.textContent)
      ).toEqual(["ops.quads", "users"]);
      expect(
         within(screen.getByRole("table"))
            .getAllByText(/^(view|delete)$/)
            .map((e) => e.textContent)
      ).toEqual(["view", "view", "delete"]);
      digitar("Recurso", "11");
      expect(screen.getAllByRole("rowheader")).toHaveLength(1);
   });

   it("não oferece ação que o recurso já tem", async () => {
      await abrir("Permissões 3");
      await clicar("Nova permissão");
      const acao = (name: string) =>
         screen.getByRole<HTMLInputElement>("radio", { name });
      fireEvent.click(acao("view"));
      digitar(/^Descrição/, "Excluir quadrinhos");
      digitar(/^Recurso \*/, "10");
      expect(acao("view").disabled).toBe(true);
      await clicar("Salvar");
      expect(screen.getByText("O recurso já tem esta ação")).toBeTruthy();
      expect(api.createPermission).not.toHaveBeenCalled();
      digitar(/^Recurso \*/, "12");
      expect(screen.queryByText("O recurso já tem esta ação")).toBeNull();
      digitar(/^Recurso \*/, "10");
      fireEvent.click(acao("delete"));
      await clicar("Salvar");
      expect(api.createPermission).toHaveBeenCalledWith({
         resource_id: 10,
         name: "delete",
         description: "Excluir quadrinhos",
      });
   });

   it("mostra quem usa e não exclui a que está em uso", async () => {
      await abrir("Permissões 3");
      await clicar("Detalhes de users.view");
      const caixaDeUso = screen.getByText(
         /^Usada por estes perfis/
      ).parentElement!;
      expect(within(caixaDeUso).getByText("Operações Avançado")).toBeTruthy();
      expect(excluir().disabled).toBe(true);
      cleanup();

      await abrir("Permissões 3");
      await clicar("Detalhes de users.delete");
      expect(screen.queryByText(/^Usada por estes perfis/)).toBeNull();
      expect(excluir().disabled).toBe(false);
      digitar(/^Descrição/, "Apagar");
      await clicar("Salvar");
      expect(api.updatePermission).toHaveBeenCalledWith(2, {
         description: "Apagar",
      });
   });
});

it.each(["Novo perfil", "Novo recurso", "Nova permissão"])(
   "%s não abre sem os dados",
   async (nome) => {
      api.getPermissions.mockReturnValue(new Promise(() => {}));
      render(
         <QueryClientProvider client={new QueryClient()}>
            <RolePage />
         </QueryClientProvider>
      );
      const aba = { "Novo recurso": /^Recursos/, "Nova permissão": /^Permiss/ }[
         nome
      ];
      if (aba) fireEvent.click(screen.getByRole("tab", { name: aba }));
      await clicar(nome);
      expect(
         screen.getByRole("button", { name: nome }).hasAttribute("disabled")
      ).toBe(true);
      expect(screen.queryByRole("dialog")).toBeNull();
   }
);

it("falha de uma das listas é dita e só ela é refeita", async () => {
   api.getPermissions.mockRejectedValueOnce(new Error("caiu"));
   render(
      <QueryClientProvider
         client={
            new QueryClient({
               defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
            })
         }
      >
         <RolePage />
      </QueryClientProvider>
   );
   expect(
      await screen.findByText("Não foi possível carregar os perfis")
   ).toBeTruthy();
   await clicar("Tentar novamente");
   await waitFor(() => expect(screen.queryByText(/^Carregando/)).toBeNull());
   expect(api.getPermissions).toHaveBeenCalledTimes(2);
   expect(api.getRoles).toHaveBeenCalledTimes(1);
});
