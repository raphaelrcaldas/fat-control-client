// @vitest-environment jsdom

import { useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import type { Role, RoleDetail } from "services/routes/security/roles";
import type { Tenant } from "services/routes/tenants";
import { UserAccessModal } from "@/app/(home)/acessos/components/UserAccessModal";
import type { AccessRow } from "@/app/(home)/acessos/helpers/types";

const { getUserAccess, setUserRoles, push, auth } = vi.hoisted(() => ({
   getUserAccess: vi.fn(),
   setUserRoles: vi.fn(),
   push: vi.fn(),
   auth: { userId: 99, activeOrg: "11gt" as string | null },
}));

vi.mock("services/routes/security/roles", () => ({
   getUserAccess,
   setUserRoles,
   getRoles: vi.fn(),
   getUsersRoles: vi.fn(),
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push }) }));
vi.mock("@/app/context/auth", () => ({ useAuth: () => auth }));
vi.mock("src/app/(home)/users/components/searchUser", () => ({
   SearchUser: ({
      show,
      setShow,
      setUser,
   }: {
      show: boolean;
      setShow: (show: boolean) => void;
      setUser: (user: unknown) => void;
   }) =>
      show ? (
         <button
            type="button"
            onClick={() => {
               setUser({ id: 7, nome_guerra: "souza", posto: { short: "1T" } });
               setShow(false);
            }}
         >
            escolher souza
         </button>
      ) : null,
}));

const role = (id: number, name: string): RoleDetail => ({
   id,
   name,
   description: `descrição ${id}`,
   permissions: [],
});
const ROLES = [role(1, "admin"), role(2, "ops_avancado"), role(3, "aeromed")];
const TENANTS = [
   {
      organizacao_id: "11gt",
      active: true,
      tema: "azul",
      organizacao: { sigla: "11gt" },
   },
] as unknown as Tenant[];

function row(roles: Role[], userId = 5, organizacaoId: string | null = "11gt") {
   return {
      key: `${userId}-${organizacaoId}`,
      user: { id: userId, p_g: "cp", nome_guerra: "klein" },
      organizacaoId,
      roles,
   } as AccessRow;
}

const onClose = vi.fn();

function renderModal(editing: AccessRow | null) {
   const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
   });
   return render(
      <QueryClientProvider client={client}>
         <UserAccessModal
            row={editing}
            roles={ROLES}
            tenants={TENANTS}
            onClose={onClose}
         />
      </QueryClientProvider>
   );
}

const box = (name: string) =>
   screen.getByRole("checkbox", { name }) as HTMLInputElement;
const salvar = () =>
   screen.getByRole("button", { name: /Salvar/ }) as HTMLButtonElement;
const OK = { ok: true, status: 200, message: "Acesso atualizado" };

beforeEach(() => {
   auth.userId = 99;
   auth.activeOrg = "11gt";
   getUserAccess.mockReset();
   setUserRoles.mockReset().mockResolvedValue(OK);
   push.mockReset();
   onClose.mockReset();
});

afterEach(cleanup);

describe("editar", () => {
   it("só salva com mudança e envia o conjunto final e o atual", async () => {
      renderModal(row([ROLES[1]]));
      expect(box("Operações Avançado").checked).toBe(true);
      expect(salvar().disabled).toBe(true);

      fireEvent.click(box("Aeromédica"));
      fireEvent.click(salvar());

      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(setUserRoles).toHaveBeenCalledWith(5, {
         organizacao_id: "11gt",
         role_ids: [2, 3],
         role_ids_atuais: [2],
      });
      expect(getUserAccess).not.toHaveBeenCalled();
   });

   it("mantém perfil que o catálogo não traz", () => {
      renderModal(row([role(8, "perfil_novo")]));
      expect(box("perfil_novo").checked).toBe(true);
   });

   it("409 mantém aberto e recarregar atualiza a base", async () => {
      setUserRoles.mockResolvedValueOnce({ ok: false, status: 409 });
      getUserAccess.mockResolvedValue([ROLES[2]]);
      renderModal(row([ROLES[1]]));

      fireEvent.click(box("Administrador"));
      fireEvent.click(salvar());
      await screen.findByText(/mudaram/);
      expect(onClose).not.toHaveBeenCalled();
      expect(salvar().disabled).toBe(true);

      fireEvent.click(screen.getByRole("button", { name: "Recarregar" }));
      await waitFor(() => expect(box("Aeromédica").checked).toBe(true));
      expect(box("Administrador").checked).toBe(false);
      expect(getUserAccess).toHaveBeenCalledWith(5, "11gt", expect.anything());

      fireEvent.click(box("Operações Avançado"));
      fireEvent.click(salvar());
      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(setUserRoles).toHaveBeenLastCalledWith(5, {
         organizacao_id: "11gt",
         role_ids: [3, 2],
         role_ids_atuais: [3],
      });
   });

   it("desmarcar todos pede confirmação antes de gravar", async () => {
      renderModal(row([ROLES[1]]));
      fireEvent.click(box("Operações Avançado"));
      fireEvent.click(salvar());

      expect(screen.getByText("Remover todo o acesso?")).toBeTruthy();
      expect(setUserRoles).not.toHaveBeenCalled();

      fireEvent.click(screen.getByRole("button", { name: "Sim, remover" }));
      await waitFor(() => expect(setUserRoles).toHaveBeenCalled());
      expect(setUserRoles.mock.calls[0][1].role_ids).toEqual([]);
   });

   it("bloqueia o próprio usuário", () => {
      auth.userId = 5;
      renderModal(row([ROLES[1]]));
      expect(screen.getByText(/próprio perfil/)).toBeTruthy();
      expect(box("Aeromédica").disabled).toBe(true);
      expect(salvar().disabled).toBe(true);
   });

   it("no contexto Sistema só deixa marcar admin", () => {
      auth.activeOrg = null;
      renderModal(row([ROLES[0]], 5, null));
      expect(box("Administrador").disabled).toBe(false);
      expect(box("Aeromédica").disabled).toBe(true);
      expect(box("Operações Avançado").disabled).toBe(true);
   });
});

describe("adicionar", () => {
   const escolher = () => {
      fireEvent.click(screen.getByRole("button", { name: /Buscar militar/ }));
      fireEvent.click(screen.getByRole("button", { name: "escolher souza" }));
   };

   it("parte dos perfis que o militar já tem em outra organização", async () => {
      auth.activeOrg = null;
      getUserAccess.mockImplementation(async (_id, org) =>
         org === "11gt" ? [ROLES[1]] : []
      );
      renderModal(null);
      escolher();
      await screen.findByRole("checkbox", { name: "Administrador" });

      fireEvent.change(screen.getByLabelText("Organização"), {
         target: { value: "11gt" },
      });
      await waitFor(() => expect(box("Operações Avançado").checked).toBe(true));
      fireEvent.click(box("Aeromédica"));
      fireEvent.click(salvar());

      await waitFor(() => expect(onClose).toHaveBeenCalled());
      expect(setUserRoles).toHaveBeenCalledWith(7, {
         organizacao_id: "11gt",
         role_ids: [2, 3],
         role_ids_atuais: [2],
      });
      expect(push.mock.calls[0][0].message).toContain("Acesso gravado em 11GT");
   });

   it("não salva enquanto a leitura falha e permite tentar de novo", async () => {
      getUserAccess.mockRejectedValueOnce(new Error("x"));
      getUserAccess.mockResolvedValue([]);
      renderModal(null);
      escolher();

      await screen.findByText(/Não foi possível carregar/);
      expect(salvar().disabled).toBe(true);

      fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
      await screen.findByRole("checkbox", { name: "Aeromédica" });
   });
});

describe("fechar", () => {
   it("Esc fecha e devolve o foco a quem abriu", async () => {
      function Host() {
         const [open, setOpen] = useState(false);
         return (
            <QueryClientProvider client={new QueryClient()}>
               <button type="button" onClick={() => setOpen(true)}>
                  abrir
               </button>
               {open && (
                  <UserAccessModal
                     row={row([ROLES[1]])}
                     roles={ROLES}
                     tenants={TENANTS}
                     onClose={() => setOpen(false)}
                  />
               )}
            </QueryClientProvider>
         );
      }
      render(<Host />);
      const abrir = screen.getByRole("button", { name: "abrir" });
      abrir.focus();
      fireEvent.click(abrir);
      const dialog = await screen.findByRole("dialog");
      await waitFor(() =>
         expect(dialog.contains(document.activeElement)).toBe(true)
      );

      fireEvent.keyDown(document.activeElement!, { key: "Escape" });

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await waitFor(() => expect(document.activeElement).toBe(abrir));
   });
});
