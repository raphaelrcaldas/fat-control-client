// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import { HiHashtag } from "react-icons/hi";

const { useAuthMock, useUserSearch } = vi.hoisted(() => ({
   useAuthMock: vi.fn(),
   useUserSearch: vi.fn(),
}));

vi.mock("@/app/context/auth", () => ({ useAuth: () => useAuthMock() }));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));
vi.mock("@/hooks/queries", () => ({
   useUpdateUser: () => ({ mutateAsync: vi.fn(), isPending: false }),
   useUserSearch,
}));

const { EditableField } =
   await import("@/app/(home)/users/[id]/components/EditableField");
const { FieldFocusContext } =
   await import("@/app/(home)/users/[id]/components/FieldFocusContext");
const { SearchUser } = await import("@/app/(home)/users/components/searchUser");

function sessao(userId: number, ...perms: string[]) {
   useAuthMock.mockReturnValue({
      userId,
      roles: ["perfil_teste"],
      perms: perms.map((name) => ({ resource: "users", name })),
   });
}

const campo = (n = 0) => (
   <FieldFocusContext.Provider
      value={{
         focusReq: n ? { field: "saram", n } : null,
         requestFocus: vi.fn(),
      }}
   >
      <EditableField
         icon={HiHashtag}
         label="Saram"
         fieldName="saram"
         value="123"
         rawValue="123"
         userId={7}
      />
   </FieldFocusContext.Provider>
);
const lapis = () => screen.queryByRole("button", { name: "Editar Saram" });

beforeEach(() => {
   useAuthMock.mockReset();
   useUserSearch
      .mockReset()
      .mockReturnValue({ data: undefined, isFetching: false, isError: false });
});
afterEach(cleanup);

describe("edição do cadastro", () => {
   it("some para quem só tem users.view", () => {
      sessao(1, "view");
      render(campo());
      expect(screen.getByText("123")).toBeTruthy();
      expect(lapis()).toBeNull();
   });

   it("aparece com users.update e no próprio cadastro", () => {
      sessao(1, "view", "update");
      render(campo());
      expect(lapis()).not.toBeNull();
      cleanup();

      sessao(7);
      render(campo());
      expect(lapis()).not.toBeNull();
   });

   it("o aviso de cadastro incompleto não abre o editor sem permissão", () => {
      sessao(1, "view");
      const { rerender } = render(campo());
      rerender(campo(1));
      expect(screen.queryByRole("textbox")).toBeNull();
      cleanup();

      sessao(1, "update");
      const comPermissao = render(campo());
      comPermissao.rerender(campo(1));
      expect(screen.getByRole("textbox")).toBeTruthy();
   });
});

describe("busca de militar", () => {
   const buscar = () => {
      render(<SearchUser show setShow={vi.fn()} setUser={vi.fn()} />);
      fireEvent.change(
         screen.getByPlaceholderText("Digite o nome do militar"),
         {
            target: { value: "silva" },
         }
      );
   };

   it("sem users.view diz o motivo e não consulta", () => {
      sessao(1);
      buscar();
      expect(
         screen.getByText("Seu perfil não permite buscar militares")
      ).toBeTruthy();
      expect(useUserSearch.mock.calls.every(([termo]) => termo === "")).toBe(
         true
      );
   });

   it("com users.view busca normalmente", async () => {
      sessao(1, "view");
      buscar();
      expect(
         screen.queryByText("Seu perfil não permite buscar militares")
      ).toBeNull();
      await waitFor(() =>
         expect(useUserSearch).toHaveBeenLastCalledWith("silva")
      );
   });
});
