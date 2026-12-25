// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   within,
} from "@testing-library/react";

const m = vi.hoisted(() => ({
   pathname: "/ops/trip",
   org: "11gt" as string | null,
}));
vi.mock("next/navigation", () => ({ usePathname: () => m.pathname }));
vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({
      user: "FULANO",
      userPg: "cp",
      roles: ["admin"],
      activeOrg: m.org,
   }),
}));
vi.mock("@/app/(home)/hooks/useRoleBased", () => ({
   useRoleBased: () => ({ hasRole: () => true }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
}));

import Sidebar from "@/app/(home)/components/layout/sidebar";

const fechar = vi.fn();
const menu = (gavetaAberta = false, expandido = true) => (
   <Sidebar
      expandido={expandido}
      gavetaAberta={gavetaAberta}
      onFecharGaveta={fechar}
      onLogout={vi.fn()}
   />
);
const grupo = (name: string) => screen.getByRole("button", { name });
const link = (name: string) => screen.queryByRole("link", { name });

beforeEach(() => {
   m.pathname = "/ops/trip";
   m.org = "11gt";
   fechar.mockReset();
});
afterEach(cleanup);

describe("menu no computador", () => {
   it("só o grupo da tela atual nasce aberto", () => {
      render(menu());
      expect(link("Tripulantes")?.getAttribute("aria-current")).toBe("page");
      expect(grupo("Pessoal").getAttribute("aria-expanded")).toBe("false");
      expect(link("Missões")).toBeNull();
      fireEvent.click(grupo("Pessoal"));
      expect(link("Missões")).not.toBeNull();
   });

   it("ir para a tela de outro grupo abre esse grupo", () => {
      const { rerender } = render(menu());
      m.pathname = "/cegep/missoes/12";
      rerender(menu());
      expect(link("Missões")?.getAttribute("aria-current")).toBe("page");
   });

   it("recolhido, o grupo abre num balão, que fecha ao navegar", () => {
      render(menu(false, false));
      expect(link("Tripulantes")).toBeNull();
      expect(link("Início")).not.toBeNull();
      fireEvent.click(grupo("Pessoal"));
      const balao = screen.getByRole("dialog", { name: "Pessoal" });
      fireEvent.click(within(balao).getByRole("link", { name: "Missões" }));
      expect(grupo("Pessoal").getAttribute("aria-expanded")).toBe("false");
   });

   it("no Sistema, Admin fica com o trabalho e a gestão no pé", () => {
      m.org = null;
      m.pathname = "/";
      render(menu());
      const [principal, pe] = within(screen.getByRole("navigation"))
         .getAllByRole("list")
         .map((ul) => ul.textContent);
      expect(principal).toBe("InícioAdmin");
      expect(pe).toBe("UsuáriosControle de Acesso");
   });
});

describe("gaveta do celular", () => {
   const gaveta = () => within(screen.getByRole("dialog"));

   it("Esc, o X e a escolha de uma tela fecham", () => {
      render(menu(true));
      fireEvent.click(gaveta().getByRole("link", { name: "Escala" }));
      expect(fechar).toHaveBeenCalledTimes(1);
      fireEvent.click(gaveta().getByRole("button", { name: "Fechar" }));
      expect(fechar).toHaveBeenCalledTimes(2);
      fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
      expect(fechar).toHaveBeenCalledTimes(3);
   });

   it("tela que fica larga fecha a gaveta", () => {
      render(menu(true));
      window.innerWidth = 800;
      fireEvent(window, new Event("resize"));
      expect(fechar).not.toHaveBeenCalled();
      window.innerWidth = 1280;
      fireEvent(window, new Event("resize"));
      expect(fechar).toHaveBeenCalledTimes(1);
   });
});
