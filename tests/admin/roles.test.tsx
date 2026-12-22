// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import RolesTab from "@/app/(home)/admin/roles/components/roles/RolesTab";
import { roleKeys } from "@/hooks/queries/useRoles";

const { api, push } = vi.hoisted(() => ({
   api: {
      getRoles: vi.fn(),
      getPermissions: vi.fn(),
      createRole: vi.fn(),
      updateRole: vi.fn(),
      deleteRole: vi.fn(),
   },
   push: vi.fn(),
}));

vi.mock("services/routes/security/roles", () => ({
   getRoles: api.getRoles,
   createRole: api.createRole,
   updateRole: api.updateRole,
   deleteRole: api.deleteRole,
   getUsersRoles: vi.fn(),
   getUserAccess: vi.fn(),
   setUserRoles: vi.fn(),
}));
vi.mock("services/routes/security/resources", () => ({
   getPermissions: api.getPermissions,
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push }) }));

const perm = (
   id: number,
   resource: string,
   action: string,
   description: string
) => ({ id, resource, action, description });
const PERMS = [
   perm(1, "users", "read", "Ver militares"),
   perm(2, "users", "delete", "Excluir militares"),
   perm(3, "ops.quads", "read", "Ver quadrinhos"),
];
const ROLES = [
   { id: 1, name: "admin", description: "tudo", permissions: [] },
   {
      id: 2,
      name: "ops_avancado",
      description: "operações",
      permissions: [PERMS[0], PERMS[2]],
   },
];
const OK = { ok: true, status: 200, message: null, errors: null, data: null };
const erro = (status: number, message: string) => ({
   ...OK,
   ok: false,
   status,
   message,
});

let client: QueryClient;

async function renderTab() {
   client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   });
   render(
      <QueryClientProvider client={client}>
         <RolesTab />
      </QueryClientProvider>
   );
   await screen.findByText("Acesso total");
}

const button = (name: string | RegExp) =>
   screen.getByRole("button", { name }) as HTMLButtonElement;
const box = (name: string) =>
   screen.getByRole("checkbox", { name }) as HTMLInputElement;
const salvar = () => button("Salvar");
const type = (label: string, value: string) =>
   fireEvent.change(screen.getByLabelText(label), { target: { value } });
const novo = () => fireEvent.click(button("Novo perfil"));
const abrirCartao = () => fireEvent.click(button(/Operações Avançado/));

beforeEach(() => {
   api.getRoles.mockReset().mockResolvedValue(ROLES);
   api.getPermissions.mockReset().mockResolvedValue(PERMS);
   api.createRole.mockReset().mockResolvedValue(OK);
   api.updateRole.mockReset().mockResolvedValue(OK);
   api.deleteRole.mockReset().mockResolvedValue(OK);
   push.mockReset();
});

afterEach(cleanup);

describe("criar", () => {
   it("envia nome sem pontas e permissões, e invalida os perfis", async () => {
      await renderTab();
      const invalidate = vi.spyOn(client, "invalidateQueries");
      novo();
      expect(salvar().disabled).toBe(true);

      type("Nome", "  Chefe da Escala ");
      fireEvent.click(box("Marcar todos de users"));
      expect(screen.getByText("2 permissões marcadas")).toBeTruthy();
      fireEvent.click(salvar());

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(api.createRole).toHaveBeenCalledWith({
         name: "Chefe da Escala",
         description: "",
         permission_ids: [1, 2],
      });
      expect(invalidate).toHaveBeenCalledWith({ queryKey: roleKeys.all });
      expect(push).toHaveBeenCalledWith({
         type: "success",
         message: "Perfil criado",
      });
   });

   it("copia as permissões de outro perfil, sem oferecer o admin", async () => {
      await renderTab();
      novo();
      const copiar = screen.getByLabelText(
         "Copiar permissões de"
      ) as HTMLSelectElement;
      expect([...copiar.options].map((o) => o.textContent)).toEqual([
         "Selecione um perfil",
         "Operações Avançado",
      ]);

      fireEvent.click(box("users.delete"));
      type("Copiar permissões de", "2");
      expect(box("users.read").checked).toBe(true);
      expect(box("ops.quads.read").checked).toBe(true);
      expect(box("users.delete").checked).toBe(false);

      fireEvent.click(box("ops.quads.read"));
      type("Nome", "Novo");
      fireEvent.click(salvar());
      await waitFor(() => expect(api.createRole).toHaveBeenCalled());
      expect(api.createRole.mock.calls[0][0].permission_ids).toEqual([1]);
   });

   it("a busca não perde a marcação escondida", async () => {
      await renderTab();
      novo();
      fireEvent.click(box("users.delete"));
      type("Buscar permissão", "quadrinhos");
      expect(screen.queryByRole("checkbox", { name: "users.read" })).toBeNull();

      fireEvent.click(box("Marcar todos de ops.quads"));
      expect(screen.getByText("2 permissões marcadas")).toBeTruthy();
      type("Buscar permissão", "");
      expect(box("users.delete").checked).toBe(true);
      expect(box("users.read").checked).toBe(false);
   });

   it.each([
      ["a,b", "O nome não pode ter vírgula"],
      ["   ", "Informe o nome do perfil"],
      ["x".repeat(51), "Use no máximo 50 caracteres"],
   ])("recusa o nome %j", async (name, message) => {
      await renderTab();
      novo();
      type("Nome", name);
      fireEvent.click(box("users.read"));
      fireEvent.click(salvar());

      expect(await screen.findByText(message)).toBeTruthy();
      expect(api.createRole).not.toHaveBeenCalled();
   });

   it("409 mostra a mensagem da API e mantém o modal", async () => {
      api.createRole.mockResolvedValue(erro(409, "Já existe um perfil assim"));
      await renderTab();
      novo();
      type("Nome", "ops_avancado");
      fireEvent.click(salvar());

      expect(await screen.findByText("Já existe um perfil assim")).toBeTruthy();
      expect(screen.getByRole("dialog")).toBeTruthy();
   });
});

describe("editar", () => {
   it("mostra o nome gravado, só salva com mudança e envia tudo", async () => {
      await renderTab();
      abrirCartao();
      fireEvent.click(button("Editar"));

      const nome = screen.getByLabelText("Nome") as HTMLInputElement;
      expect(nome.value).toBe("ops_avancado");
      expect(screen.getByText(/vale para todos/)).toBeTruthy();
      expect(screen.queryByLabelText("Copiar permissões de")).toBeNull();
      expect(salvar().disabled).toBe(true);

      fireEvent.click(box("users.read"));
      expect(salvar().disabled).toBe(false);
      fireEvent.click(box("users.read"));
      expect(salvar().disabled).toBe(true);

      fireEvent.click(box("users.delete"));
      fireEvent.click(salvar());
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(api.updateRole).toHaveBeenCalledWith(2, {
         name: "ops_avancado",
         description: "operações",
         permission_ids: [1, 2, 3],
         permission_ids_atuais: [1, 3],
      });
   });

   it("Esc fecha e devolve o foco a Editar", async () => {
      await renderTab();
      abrirCartao();
      const editar = button("Editar");
      editar.focus();
      fireEvent.click(editar);
      const dialog = await screen.findByRole("dialog");
      await waitFor(() =>
         expect(dialog.contains(document.activeElement)).toBe(true)
      );

      fireEvent.keyDown(document.activeElement!, { key: "Escape" });

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await waitFor(() => expect(document.activeElement).toBe(editar));
   });
});

describe("excluir", () => {
   const pedir = () => {
      abrirCartao();
      fireEvent.click(button("Excluir"));
      return screen.getByRole("dialog");
   };
   const confirmar = () =>
      screen
         .getAllByRole("button", { name: "Excluir" })
         .find((b) => b.closest('[role="dialog"]')) as HTMLButtonElement;

   it("pede confirmação antes de excluir", async () => {
      await renderTab();
      pedir();
      expect(api.deleteRole).not.toHaveBeenCalled();
      fireEvent.click(confirmar());

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      expect(api.deleteRole).toHaveBeenCalledWith(2);
   });

   it("em uso mostra a mensagem da API e não deixa repetir", async () => {
      api.deleteRole.mockResolvedValue(erro(409, "2 militares usam o perfil"));
      await renderTab();
      pedir();
      fireEvent.click(confirmar());

      expect(await screen.findByText("2 militares usam o perfil")).toBeTruthy();
      expect(confirmar().disabled).toBe(true);
   });
});

it("admin não tem ações", async () => {
   api.getRoles.mockResolvedValue([ROLES[0]]);
   await renderTab();
   expect(screen.queryByRole("button", { name: /Administrador/ })).toBeNull();
   expect(screen.queryByRole("button", { name: "Editar" })).toBeNull();
   expect(screen.queryByRole("button", { name: "Excluir" })).toBeNull();
});
