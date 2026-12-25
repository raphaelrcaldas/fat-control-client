// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import { OrgBrandProvider } from "@/app/context/orgBrand";
import { AuthProvider } from "@/app/context/auth";
import { DEFAULT_ORG_BRAND } from "@/lib/orgBrand";

const { getMe, reemitirTokenDaOrg, clearSessionCookies } = vi.hoisted(() => ({
   clearSessionCookies: vi.fn(),
   getMe: vi.fn(),
   reemitirTokenDaOrg: vi.fn(),
}));
vi.mock("services/routes/users", () => ({ getMe }));
vi.mock("services/Api", async (orig) => ({
   ...(await orig<typeof import("services/Api")>()),
   reemitirTokenDaOrg,
}));
vi.mock("@/lib/sessionCookies", () => ({ clearSessionCookies }));
vi.mock("cookies-next", () => ({
   setCookie: vi.fn(),
   deleteCookie: vi.fn(),
}));

function org(id: string | null) {
   return {
      organizacao_id: id,
      sigla: id ?? "SISTEMA",
      nome: id ?? "Sistema",
      role: "admin",
      tema: "slate",
      saudacao: "Lema",
   };
}

function me(overrides: Record<string, unknown> = {}) {
   return {
      id: 1,
      posto: "Cap",
      nome_guerra: "Fulano",
      roles: ["admin"],
      permissions: [],
      active_org: "org-1",
      orgs: [org("org-1")],
      ...overrides,
   };
}

// Perfil com a org ativa que sumiu da lista de escopos (sem perfis na API).
const REVOGADA = me({ active_org: "org-x", roles: [] });

function montar() {
   return render(
      <OrgBrandProvider brand={DEFAULT_ORG_BRAND}>
         <AuthProvider>
            <p>conteudo</p>
         </AuthProvider>
      </OrgBrandProvider>
   );
}

beforeEach(() => {
   getMe.mockReset();
   reemitirTokenDaOrg.mockReset();
   sessionStorage.clear();
});

afterEach(() => {
   cleanup();
});

describe("AuthProvider reemite o token quando a org ativa some", () => {
   it("org ativa fora de orgs reemite uma vez e renderiza com o perfil novo", async () => {
      getMe.mockResolvedValueOnce(REVOGADA).mockResolvedValueOnce(me());
      reemitirTokenDaOrg.mockResolvedValue(true);
      montar();
      expect(await screen.findByText("conteudo")).toBeTruthy();
      expect(reemitirTokenDaOrg).toHaveBeenCalledTimes(1);
      expect(getMe).toHaveBeenCalledTimes(2);
   });

   it("reemissão que devolve org ainda inválida não entra em laço", async () => {
      getMe.mockResolvedValue(REVOGADA);
      reemitirTokenDaOrg.mockResolvedValue(true);
      montar();
      expect(await screen.findByText("Acesso negado")).toBeTruthy();
      expect(reemitirTokenDaOrg).toHaveBeenCalledTimes(1);
      expect(getMe).toHaveBeenCalledTimes(2);
   });

   it("refresh que falha cai no fluxo normal", async () => {
      getMe.mockResolvedValue(REVOGADA);
      reemitirTokenDaOrg.mockResolvedValue(false);
      montar();
      expect(await screen.findByText("Acesso negado")).toBeTruthy();
      expect(reemitirTokenDaOrg).toHaveBeenCalledTimes(1);
      expect(getMe).toHaveBeenCalledTimes(1);
   });

   it("contexto Sistema com vínculo de sistema é válido e não reemite", async () => {
      getMe.mockResolvedValue(
         me({ active_org: null, orgs: [org(null), org("org-1")] })
      );
      montar();
      expect(await screen.findByText("conteudo")).toBeTruthy();
      expect(reemitirTokenDaOrg).not.toHaveBeenCalled();
      expect(getMe).toHaveBeenCalledTimes(1);
   });

   it("contexto Sistema sem vínculo de sistema reemite", async () => {
      getMe
         .mockResolvedValueOnce(
            me({ active_org: null, orgs: [org("org-1")], roles: [] })
         )
         .mockResolvedValueOnce(me());
      reemitirTokenDaOrg.mockResolvedValue(true);
      montar();
      expect(await screen.findByText("conteudo")).toBeTruthy();
      expect(reemitirTokenDaOrg).toHaveBeenCalledTimes(1);
      expect(getMe).toHaveBeenCalledTimes(2);
   });

   it("active_org ausente é tratado como Sistema", async () => {
      const semCampo = me({ orgs: [org(null)] });
      delete (semCampo as Record<string, unknown>).active_org;
      getMe.mockResolvedValue(semCampo);
      montar();
      expect(await screen.findByText("conteudo")).toBeTruthy();
      expect(reemitirTokenDaOrg).not.toHaveBeenCalled();

      cleanup();
      getMe.mockReset();
      getMe.mockResolvedValueOnce(
         me({ orgs: [org("org-1")], active_org: undefined, roles: [] })
      );
      getMe.mockResolvedValueOnce(me());
      reemitirTokenDaOrg.mockResolvedValue(true);
      montar();
      expect(await screen.findByText("conteudo")).toBeTruthy();
      expect(reemitirTokenDaOrg).toHaveBeenCalledTimes(1);
   });
});

describe("AuthProvider quando o perfil não carrega", () => {
   beforeEach(async () => {
      vi.useFakeTimers();
      vi.spyOn(console, "error").mockImplementation(() => {});
      clearSessionCookies.mockReset();
      getMe.mockRejectedValue(new Error("Falha"));
      montar();
      // Quatro tentativas, com espera entre elas.
      await act(() => vi.advanceTimersByTimeAsync(8000));
   });
   afterEach(() => {
      vi.useRealTimers();
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
   });

   it("Sair limpa a sessão, senão a mesma falha voltaria", () => {
      const location = { href: "" };
      vi.stubGlobal("location", location);
      fireEvent.click(screen.getByRole("button", { name: "Sair" }));
      expect(clearSessionCookies).toHaveBeenCalledTimes(1);
      expect(location.href).toBe("/");
   });

   it("Tentar novamente abre o app quando o perfil volta", async () => {
      getMe.mockResolvedValue(me());
      fireEvent.click(screen.getByRole("button", { name: "Tentar novamente" }));
      await act(() => vi.advanceTimersByTimeAsync(0));
      expect(screen.getByText("conteudo")).toBeTruthy();
   });
});
