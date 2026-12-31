// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { MissionActionBar } from "@/app/(home)/cegep/missoes/components/MissionActionBar";

vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: () => null,
}));
afterEach(cleanup);

describe("MissionActionBar", () => {
   it.each([false, true])("Cancelar durante o envio (%s)", (enviando) => {
      render(
         <MissionActionBar
            editMode
            isNew={false}
            podeSalvar
            isLoading={enviando}
            onEdit={vi.fn()}
            onCancelEdit={vi.fn()}
            onSave={vi.fn()}
         />
      );
      const cancelar = screen.getByRole<HTMLButtonElement>("button", {
         name: "Cancelar",
      });
      expect(cancelar.disabled).toBe(enviando);
   });
});
