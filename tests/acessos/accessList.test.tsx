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
import { UsersTab } from "@/app/(home)/acessos/components/UsersTab";
import type { AccessRow } from "@/app/(home)/acessos/helpers/types";

const { setUserRoles } = vi.hoisted(() => ({ setUserRoles: vi.fn() }));

vi.mock("services/routes/security/roles", () => ({
   setUserRoles,
   getUserAccess: vi.fn(),
   getRoles: vi.fn(),
   getUsersRoles: vi.fn(),
}));
vi.mock("services/routes/auth", () => ({ devLogin: vi.fn() }));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));
vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({ userId: 9, activeOrg: "11gt" }),
}));

const roles = ["ops_avancado", "inteligencia", "aeromed"].map((name, i) => ({
   id: i + 1,
   name,
   description: "",
}));
const rows = [5, 9].map(
   (id) =>
      ({
         key: `${id}-11gt`,
         user: { id, p_g: "cp", nome_guerra: `militar${id}`, active: true },
         organizacaoId: "11gt",
         roles,
      }) as AccessRow
);
const onEdit = vi.fn();

beforeEach(() => {
   vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
   }));
   setUserRoles.mockReset().mockResolvedValue({ ok: true, status: 200 });
   onEdit.mockReset();
   render(
      <QueryClientProvider client={new QueryClient()}>
         <UsersTab
            tenants={[]}
            isFetching={false}
            filterName=""
            setFilterName={() => {}}
            roleFilter={null}
            setRoleFilter={() => {}}
            roleOptions={[]}
            onClearFilters={() => {}}
            rows={rows}
            onRefresh={() => {}}
            onEdit={onEdit}
         />
      </QueryClientProvider>
   );
});

afterEach(() => {
   cleanup();
   vi.unstubAllGlobals();
});

describe("lista de acessos", () => {
   it("recolhe o excedente em +N, que mostra a lista completa", () => {
      expect(screen.queryByText("Aeromédica")).toBeNull();
      const mais = screen.getByRole("button", {
         name: "Ver todos os perfis de cp militar5",
      });
      expect(mais.textContent).toBe("+1");
      fireEvent.click(mais);
      expect(screen.getByText("Aeromédica")).toBeTruthy();
      expect(onEdit).not.toHaveBeenCalled();
   });

   it("a linha abre o modal, menos a do próprio usuário", () => {
      fireEvent.click(screen.getByText("cp militar5"));
      expect(onEdit).toHaveBeenCalledWith(rows[0]);
      fireEvent.click(screen.getByText("cp militar9"));
      expect(onEdit).toHaveBeenCalledTimes(1);
   });

   it("remover confirma listando os perfis e envia o conjunto vazio", async () => {
      fireEvent.click(
         screen.getByRole("button", { name: "Remover acesso de cp militar5" })
      );
      expect(
         screen.getByText(/Operações Avançado, Inteligência, Aeromédica/)
      ).toBeTruthy();
      fireEvent.click(screen.getByRole("button", { name: "Sim, remover" }));
      await waitFor(() =>
         expect(setUserRoles).toHaveBeenCalledWith(5, {
            organizacao_id: "11gt",
            role_ids: [],
            role_ids_atuais: [1, 2, 3],
         })
      );
   });
});
