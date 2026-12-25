// @vitest-environment jsdom

import { afterEach, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import { UserSearch } from "@/app/(home)/users/components/searchUser";

vi.mock("@/hooks/useDebouncedValue", () => ({ default: (v: string) => v }));
vi.mock("@/hooks/queries", () => ({
   useUserSearch: () => ({
      data: {
         items: [
            { id: 1, posto: { short: "cp" }, nome_guerra: "alves" },
            { id: 2, posto: { short: "cp" }, nome_guerra: "silva" },
         ],
      },
      isFetching: false,
      isError: false,
      refetch: vi.fn(),
   }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
}));

afterEach(cleanup);

it("já cadastrado vai ao fim sem poder escolher, e gravando não aceita outra", async () => {
   const onSelect = vi.fn();
   const tela = (salvando: boolean) => (
      <UserSearch onSelect={onSelect} userIdsIgnr={[1]} salvando={salvando} />
   );
   const { rerender } = render(tela(true));
   fireEvent.change(screen.getByRole("textbox"), { target: { value: "cp" } });
   await waitFor(() => expect(screen.getAllByRole("button")).toHaveLength(2));
   const [livre, cadastrado] = screen.getAllByRole<HTMLButtonElement>("button");
   expect(livre.textContent).toContain("silva");
   expect(cadastrado.disabled).toBe(true);

   fireEvent.click(livre);
   expect(onSelect).not.toHaveBeenCalled();

   rerender(tela(false));
   fireEvent.click(livre);
   expect(onSelect).toHaveBeenCalledOnce();
});
