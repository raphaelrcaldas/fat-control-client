// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";

const { clearSessionCookies } = vi.hoisted(() => ({
   clearSessionCookies: vi.fn(),
}));
vi.mock("@/lib/sessionCookies", () => ({ clearSessionCookies }));

import PermDenied from "@/app/components/permDenied";

const location = { reload: vi.fn(), href: "" };

beforeEach(() => {
   clearSessionCookies.mockReset();
   location.reload.mockReset();
   location.href = "";
   vi.stubGlobal("location", location);
});

afterEach(() => {
   cleanup();
   vi.unstubAllGlobals();
});

describe("PermDenied", () => {
   it("sem comAcoes mostra só a mensagem (negação de página)", () => {
      render(<PermDenied />);
      expect(screen.getByText("Acesso Negado")).toBeTruthy();
      expect(screen.queryByText("Tentar novamente")).toBeNull();
      expect(screen.queryByText("Sair")).toBeNull();
   });

   it("comAcoes renderiza as duas ações", () => {
      render(<PermDenied comAcoes />);
      expect(screen.getByText("Tentar novamente")).toBeTruthy();
      expect(screen.getByText("Sair")).toBeTruthy();
   });

   it("Tentar novamente recarrega a página", () => {
      render(<PermDenied comAcoes />);
      fireEvent.click(screen.getByText("Tentar novamente"));
      expect(location.reload).toHaveBeenCalledTimes(1);
      expect(clearSessionCookies).not.toHaveBeenCalled();
   });

   it("Sair limpa a sessão e vai para /", () => {
      render(<PermDenied comAcoes />);
      fireEvent.click(screen.getByText("Sair"));
      expect(clearSessionCookies).toHaveBeenCalledTimes(1);
      expect(location.href).toBe("/");
      expect(location.reload).not.toHaveBeenCalled();
   });
});
