// @vitest-environment jsdom

import { useState } from "react";
import { afterEach, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import { TripFilters } from "@/app/(home)/ops/trip/components/TripFilters";

vi.mock("@/hooks/useAbaixoDe", () => ({ useAbaixoDe: () => true }));
vi.mock("@/hooks/queries", () => ({
   useFuncoes: () => ({ funcoes: [], labelShort: (v: string) => v }),
}));

afterEach(cleanup);

function Tela() {
   const [ativo, setAtivo] = useState(false);
   return (
      <TripFilters
         filters={{ name: "", p_g: [], func: [], oper: [], active: ativo }}
         updateFilter={() => {}}
         onClear={() => setAtivo(true)}
         hasActiveFilters={!ativo}
         resultado="Ver 3 tripulantes"
      />
   );
}

it("no painel do celular, Limpar leva o foco ao Ver, que fecha", async () => {
   render(<Tela />);
   fireEvent.click(screen.getByRole("button", { name: /Filtros/ }));
   const limpar = await screen.findByRole<HTMLButtonElement>("button", {
      name: "Limpar",
   });
   limpar.focus();
   fireEvent.click(limpar);
   const ver = screen.getByRole("button", { name: "Ver 3 tripulantes" });
   expect(limpar.disabled).toBe(true);
   expect(document.activeElement).toBe(ver);

   fireEvent.click(ver);
   await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});
