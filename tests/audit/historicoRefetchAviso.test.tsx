// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { HistoricoRefetchAviso } from "@/components/audit/HistoricoRefetchAviso";

afterEach(cleanup);

describe("HistoricoRefetchAviso", () => {
   it("sem onRetry mostra o aviso e nao oferece o botao", () => {
      render(<HistoricoRefetchAviso />);

      expect(screen.getByRole("status").textContent).toContain(
         "Não foi possível atualizar o histórico"
      );
      expect(screen.queryByRole("button")).toBeNull();
   });

   it("com onRetry o botao chama a nova tentativa", () => {
      const onRetry = vi.fn();
      render(<HistoricoRefetchAviso onRetry={onRetry} />);

      fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

      expect(onRetry).toHaveBeenCalledTimes(1);
   });

   it("isRetrying marca o botao como desabilitado sem tirar o foco", () => {
      render(<HistoricoRefetchAviso onRetry={() => {}} isRetrying />);

      expect(
         screen.getByRole("button", { name: "Tentar novamente" })
      ).toHaveProperty("ariaDisabled", "true");
      expect(
         screen.getByRole("button", { name: "Tentar novamente" })
      ).toHaveProperty("disabled", false);
   });

   it("clique durante a nova tentativa nao chama onRetry", () => {
      const onRetry = vi.fn();
      render(<HistoricoRefetchAviso onRetry={onRetry} isRetrying />);

      fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));

      expect(onRetry).not.toHaveBeenCalled();
   });

   it("className entra no container", () => {
      render(<HistoricoRefetchAviso className="mb-2" />);

      const cls = screen.getByRole("status").className;
      expect(cls).toContain("mb-2");
      // Soma às classes base, não as substitui
      expect(cls).toContain("bg-slate-50");
   });
});
