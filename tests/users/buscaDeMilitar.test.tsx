// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";

const { useAuthMock, useUserSearch } = vi.hoisted(() => ({
   useAuthMock: vi.fn(),
   useUserSearch: vi.fn(),
}));

vi.mock("@/app/context/auth", () => ({ useAuth: () => useAuthMock() }));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));
vi.mock("@/hooks/queries", () => ({
   useUserSearch,
}));

const { SearchUser } = await import("@/app/(home)/users/components/searchUser");

function sessao(userId: number, ...perms: string[]) {
   useAuthMock.mockReturnValue({
      userId,
      roles: ["perfil_teste"],
      perms: perms.map((name) => ({ resource: "users", name })),
   });
}

beforeEach(() => {
   useAuthMock.mockReset();
   useUserSearch
      .mockReset()
      .mockReturnValue({ data: undefined, isFetching: false, isError: false });
});
afterEach(cleanup);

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
