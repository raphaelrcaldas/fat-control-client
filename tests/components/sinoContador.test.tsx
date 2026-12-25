// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";

const m = vi.hoisted(() => ({
   contador: undefined as { nao_lidas: number } | undefined,
}));
vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));
vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({ activeOrg: "11gt", orgs: [] }),
}));
vi.mock("@/lib/trocarOrg", () => ({ trocarOrg: vi.fn() }));
vi.mock("@tanstack/react-query", () => ({
   useQueryClient: () => ({
      invalidateQueries: vi.fn(),
      refetchQueries: vi.fn(),
   }),
}));
vi.mock("@/hooks/queries", () => ({
   notificacaoKeys: { contador: () => [] },
   useContadorNotificacoes: () => ({ data: m.contador, isError: true }),
   useNotificacoes: () => ({}),
   useMarcarNotificacaoLida: () => ({ mutate: vi.fn() }),
   useMarcarTodasNotificacoesLidas: () => ({ mutate: vi.fn() }),
   useApagarNotificacao: () => ({ mutate: vi.fn() }),
}));

import { NotificacoesBell } from "@/app/(home)/components/layout/NotificacoesBell";

afterEach(cleanup);

describe("sino com o contador que falhou", () => {
   it("mantém o último número conhecido", () => {
      m.contador = { nao_lidas: 3 };
      render(<NotificacoesBell />);
      const sino = screen.getByRole("button", {
         name: "Notificações, 3 não lidas",
      });
      expect(sino.textContent).toBe("3");
   });

   it("sem número nenhum, diz que a contagem está indisponível", () => {
      m.contador = undefined;
      render(<NotificacoesBell />);
      const sino = screen.getByRole("button", {
         name: "Notificações (contagem indisponível)",
      });
      expect(sino.textContent).toBe("?");
   });
});
