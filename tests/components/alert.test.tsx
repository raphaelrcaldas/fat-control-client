// @vitest-environment jsdom

import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Alert } from "@/components/ui/alert";

afterEach(cleanup);

it("é anunciado e só tem o X quando pode ser fechado", () => {
   const fechar = vi.fn();
   const { rerender } = render(<Alert tone="danger">Falhou</Alert>);
   expect(screen.getByRole("alert").textContent).toBe("Falhou");
   expect(screen.queryByRole("button")).toBeNull();

   rerender(
      <Alert tone="warning" onDismiss={fechar}>
         Atenção
      </Alert>
   );
   fireEvent.click(screen.getByRole("button", { name: "Fechar aviso" }));
   expect(fechar).toHaveBeenCalledTimes(1);
});
