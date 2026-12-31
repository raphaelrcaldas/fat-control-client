// @vitest-environment jsdom

// O `router.refresh` do Sair vira recarga de documento: o `beforeunload` não
// pode perguntar de novo depois do que o menu já perguntou.

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   createEvent,
   fireEvent,
   render,
   renderHook,
   screen,
} from "@testing-library/react";
import { useUnsavedChangesGuard } from "@/hooks/useUnsavedChangesGuard";

const m = vi.hoisted(() => ({
   perguntou: null as boolean | null,
   refresh: vi.fn(),
}));
vi.mock("next/navigation", () => ({
   useRouter: () => ({ refresh: m.refresh }),
   usePathname: () => "/",
}));
vi.mock("@/lib/sessionCookies", () => ({ clearSessionCookies: vi.fn() }));
vi.mock("@/lib/queryClient", () => ({
   getQueryClient: () => ({ clear: vi.fn() }),
}));
vi.mock("@/app/context/auth", () => ({
   AuthProvider: (p: { children: React.ReactNode }) => p.children,
}));
vi.mock("@/app/(home)/ano-novo/saudacaoAnoNovo", () => ({
   SaudacaoAnoNovo: () => null,
}));
vi.mock("@/app/(home)/context/quads", () => ({
   QuadsProvider: (p: { children: React.ReactNode }) => p.children,
}));
vi.mock("@/app/(home)/components/layout/navbar", () => ({
   default: () => null,
}));
vi.mock("@/app/(home)/components/layout/page-transition", () => ({
   default: () => null,
}));
vi.mock("@/app/(home)/components/layout/sidebar", () => ({
   default: (p: { onLogout: () => void }) => (
      <button onClick={p.onLogout}>Sair</button>
   ),
}));

import Layout from "@/app/(home)/layout";

afterEach(cleanup);

function fecharAbaBloqueado() {
   const evento = createEvent("beforeunload", window, { cancelable: true });
   fireEvent(window, evento);
   return evento.defaultPrevented;
}

describe("layout: Sair", () => {
   it("a recarga não pergunta de novo", () => {
      m.refresh.mockImplementation(() => {
         m.perguntou = fecharAbaBloqueado();
      });
      renderHook(() => useUnsavedChangesGuard({ enabled: true }));
      render(<Layout>x</Layout>);
      fireEvent.click(screen.getByRole("button", { name: "Sair" }));
      expect(m.perguntou).toBe(false);
   });
});
