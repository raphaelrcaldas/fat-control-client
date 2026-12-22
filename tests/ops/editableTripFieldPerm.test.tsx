// @vitest-environment jsdom

/** O lápis só aparece para quem o PATCH aceita (`ops.tripulantes.update`). */

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { HiHashtag } from "react-icons/hi";

const useAuthMock = vi.fn();
vi.mock("@/app/context/auth", () => ({ useAuth: () => useAuthMock() }));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: vi.fn() }) }));
vi.mock("@/hooks/queries/useTrips", () => ({
   usePatchTrip: () => ({ isPending: false, mutateAsync: vi.fn() }),
}));

const { EditableTripField } =
   await import("@/app/(home)/ops/trip/[id]/components/EditableTripField");

function renderCampo(acoes: string[]) {
   useAuthMock.mockReturnValue({
      roles: ["perfil_qualquer"],
      perms: acoes.map((name) => ({ resource: "ops.tripulantes", name })),
   });
   render(
      <EditableTripField
         icon={HiHashtag}
         label="Trigrama"
         value="ABC"
         rawValue="abc"
         fieldName="trig"
         tripId={1}
      />
   );
}

afterEach(cleanup);

describe("EditableTripField — permissão", () => {
   it("só com `view`, mostra o valor sem o lápis", () => {
      renderCampo(["view"]);

      expect(screen.getByText("ABC")).toBeTruthy();
      expect(screen.queryByRole("button")).toBeNull();
   });

   it("com `update`, mostra o lápis", () => {
      renderCampo(["view", "update"]);

      expect(screen.getByRole("button")).toBeTruthy();
   });
});
