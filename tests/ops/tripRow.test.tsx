// @vitest-environment jsdom

import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { TripRow } from "@/app/(home)/ops/trip/components/TripRow";
import type { Trip } from "@/app/(home)/ops/trip/types/trip.types";

const navegar = vi.hoisted(() => vi.fn());
vi.mock("next/link", () => ({
   default: (props: React.ComponentProps<"a">) => (
      <a
         {...props}
         onClick={(e) => {
            e.preventDefault();
            navegar(props.href, e.ctrlKey);
         }}
      />
   ),
}));
vi.mock("@/app/(home)/ops/trip/components/TripFuncBadge", () => ({
   TripFuncBadge: () => null,
}));

afterEach(() => {
   cleanup();
   vi.clearAllMocks();
});

const trip = {
   id: 5,
   trig: "abc",
   active: true,
   user: {
      posto: { short: "cp" },
      nome_guerra: "silva",
      nome_completo: "fulano da silva",
   },
} as Trip;

it("clicar na linha abre o militar; na caixa de seleção, só marca", () => {
   const onToggle = vi.fn();
   render(
      <table>
         <tbody>
            <TripRow trip={trip} checked={false} onToggle={onToggle} />
         </tbody>
      </table>
   );
   fireEvent.click(screen.getByText("fulano da silva"), { ctrlKey: true });
   expect(navegar.mock.calls).toEqual([["/ops/trip/5", true]]);
   expect(onToggle).not.toHaveBeenCalled();

   fireEvent.click(screen.getByRole("checkbox"));
   expect(onToggle).toHaveBeenCalledOnce();
   expect(navegar).toHaveBeenCalledOnce();

   fireEvent.click(screen.getByRole("link"));
   expect(navegar).toHaveBeenCalledTimes(2);
});
