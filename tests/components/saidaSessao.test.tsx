// @vitest-environment jsdom

// Troca de organização, aviso do Sistema pelo sino e Sair mexem na sessão fora
// do React: a pergunta pela edição aberta vem antes de tudo.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   createEvent,
   fireEvent,
   render,
   renderHook,
   screen,
} from "@testing-library/react";
import { useUnsavedChangesGuard } from "@/hooks/useUnsavedChangesGuard";

const m = vi.hoisted(() => ({
   switchOrg: vi.fn(),
   setCookie: vi.fn(),
   limpar: vi.fn(),
   refresh: vi.fn(),
   logout: vi.fn(),
}));
vi.mock("services/routes/auth", () => ({ switchOrg: m.switchOrg }));
vi.mock("cookies-next", () => ({
   setCookie: m.setCookie,
   getCookie: () => "token",
}));
vi.mock("@/lib/sessionCookies", () => ({ clearSessionCookies: m.limpar }));
vi.mock("next/navigation", () => ({
   useRouter: () => ({ refresh: m.refresh }),
   usePathname: () => "/",
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));
vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({
      activeOrg: "11gt",
      orgs: [
         { organizacao_id: "11gt", sigla: "11gt", role: "user" },
         { organizacao_id: null, sigla: null, role: "admin" },
      ],
      roles: [],
   }),
   AuthProvider: (p: { children: React.ReactNode }) => p.children,
}));
vi.mock("@/app/(home)/hooks/useRoleBased", () => ({
   useRoleBased: () => ({ hasRole: () => false }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => false }),
}));
vi.mock("@tanstack/react-query", () => ({
   useQueryClient: () => ({
      invalidateQueries: vi.fn(),
      refetchQueries: vi.fn(),
   }),
}));
vi.mock("@/lib/queryClient", () => ({
   getQueryClient: () => ({ clear: vi.fn() }),
}));
vi.mock("@/hooks/queries", () => ({
   notificacaoKeys: { contador: () => [] },
   useContadorNotificacoes: () => ({ data: { nao_lidas: 1 } }),
   useNotificacoes: () => ({
      data: {
         data: [
            {
               id: 1,
               escopo: "direta",
               titulo: "Aviso do Sistema",
               uae: "11gt",
               read_at: null,
               created_at: "2026-01-01T00:00:00",
            },
         ],
      },
   }),
   useMarcarNotificacaoLida: () => ({ mutate: vi.fn() }),
   useMarcarTodasNotificacoesLidas: () => ({ mutate: vi.fn() }),
   useApagarNotificacao: () => ({ mutate: vi.fn() }),
}));
vi.mock("@/app/(home)/components/layout/notificacaoHref", () => ({
   notificacaoHref: () => "/admin/feedback",
   exigeContextoSistema: () => true,
}));

import { OrgSwitcher } from "@/app/(home)/components/layout/OrgSwitcher";
import { NotificacoesBell } from "@/app/(home)/components/layout/NotificacoesBell";
import Sidebar from "@/app/(home)/components/layout/sidebar";

const confirmar = vi.fn();
const assign = vi.fn();
/** `true` = o navegador perguntaria antes de recarregar. */
let perguntouDeNovo: boolean | null;

function fecharAbaBloqueado() {
   const evento = createEvent("beforeunload", window, { cancelable: true });
   fireEvent(window, evento);
   return evento.defaultPrevented;
}
const editar = () =>
   renderHook(() => useUnsavedChangesGuard({ enabled: true }));
const clicar = async (name: string | RegExp) =>
   act(async () =>
      fireEvent.click(screen.getByRole("button", { name, hidden: true }))
   );

beforeEach(() => {
   // o overlay de carregamento é um `<dialog>` modal, que o jsdom não abre
   HTMLDialogElement.prototype.showModal = vi.fn();
   HTMLDialogElement.prototype.close = vi.fn();
   vi.clearAllMocks();
   perguntouDeNovo = null;
   confirmar.mockReset().mockReturnValue(true);
   vi.stubGlobal("confirm", confirmar);
   assign.mockImplementation(() => {
      perguntouDeNovo = fecharAbaBloqueado();
   });
   vi.stubGlobal("location", { assign });
   m.switchOrg.mockResolvedValue({ ok: true, data: { access_token: "novo" } });
});
afterEach(() => {
   cleanup();
   vi.unstubAllGlobals();
});

const CAMINHOS = {
   "troca de organização": async () => {
      render(<OrgSwitcher />);
      await clicar(/11GT/);
      await act(async () => fireEvent.click(screen.getByText("Sistema")));
   },
   "aviso do sino": async () => {
      render(<NotificacoesBell />);
      await clicar(/Notificações/);
      await act(async () =>
         fireEvent.click(screen.getByText("Aviso do Sistema"))
      );
   },
};

describe.each(Object.entries(CAMINHOS))("%s", (_, sair) => {
   it("recusar não envia, não grava cookie nem deixa carregando", async () => {
      editar();
      confirmar.mockReturnValue(false);
      await sair();
      expect(confirmar).toHaveBeenCalledTimes(1);
      expect(m.switchOrg).not.toHaveBeenCalled();
      expect(m.setCookie).not.toHaveBeenCalled();
      expect(assign).not.toHaveBeenCalled();
      expect(screen.queryByText(/Trocando para|Abrindo no/)).toBeNull();
      expect(fecharAbaBloqueado()).toBe(true);
   });

   it("aceitar sai com uma pergunta só", async () => {
      editar();
      await sair();
      expect(confirmar).toHaveBeenCalledTimes(1);
      expect(assign).toHaveBeenCalledTimes(1);
      expect(perguntouDeNovo).toBe(false);
   });

   it("troca que falha depois do aceite segue protegida", async () => {
      editar();
      m.switchOrg.mockResolvedValue({ ok: false, message: "Falhou" });
      await sair();
      expect(assign).not.toHaveBeenCalled();
      expect(fecharAbaBloqueado()).toBe(true);
      expect(document.activeElement?.getAttribute("aria-haspopup")).toBe(
         "dialog"
      );
   });

   it("sem edição aberta não pergunta", async () => {
      await sair();
      expect(confirmar).not.toHaveBeenCalled();
      expect(assign).toHaveBeenCalledTimes(1);
   });
});

describe("Sair", () => {
   const menu = () =>
      render(
         <Sidebar
            expandido
            gavetaAberta={false}
            onFecharGaveta={vi.fn()}
            onLogout={m.logout}
         />
      );

   it("recusar não sai nem mostra o carregando", async () => {
      editar();
      confirmar.mockReturnValue(false);
      menu();
      await clicar("Sair");
      expect(confirmar).toHaveBeenCalledTimes(1);
      expect(m.logout).not.toHaveBeenCalled();
      expect(screen.queryByText("Saindo...")).toBeNull();
   });

   it("aceitar sai; sem edição não pergunta", async () => {
      const edicao = editar();
      menu();
      await clicar("Sair");
      expect(confirmar).toHaveBeenCalledTimes(1);
      expect(m.logout).toHaveBeenCalledTimes(1);
      edicao.unmount();
      cleanup();
      confirmar.mockClear();
      menu();
      await clicar("Sair");
      expect(confirmar).not.toHaveBeenCalled();
   });
});
