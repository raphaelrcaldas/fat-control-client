// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import {
   OrgBrandProvider,
   useOrgBrand,
   useSetOrgBrand,
} from "@/app/context/orgBrand";
import { AuthProvider } from "@/app/context/auth";
import { DEFAULT_ORG_BRAND, type OrgBrand } from "@/lib/orgBrand";

const { getMe, setCookie } = vi.hoisted(() => ({
   getMe: vi.fn(),
   setCookie: vi.fn(),
}));
vi.mock("services/routes/users", () => ({ getMe }));
vi.mock("cookies-next", () => ({ setCookie, deleteCookie: vi.fn() }));

const REAL: OrgBrand = { nome: "11GT", saudacao: "Lema" };

let leitorRenders = 0;
let escritorRenders = 0;
let setBrand: (brand: OrgBrand) => void = () => {};

function Leitor() {
   const brand = useOrgBrand();
   leitorRenders += 1;
   return (
      <p>
         {brand.nome}|{brand.saudacao}
      </p>
   );
}

function Escritor() {
   setBrand = useSetOrgBrand();
   escritorRenders += 1;
   return null;
}

function montar() {
   return render(
      <OrgBrandProvider brand={DEFAULT_ORG_BRAND}>
         <Escritor />
         <Leitor />
      </OrgBrandProvider>
   );
}

afterEach(() => {
   cleanup();
   leitorRenders = 0;
   escritorRenders = 0;
});

describe("OrgBrandProvider", () => {
   it("começa com a marca da prop", () => {
      montar();
      expect(screen.getByText("FATCONTROL|Carregando")).toBeTruthy();
   });

   it("o setter troca a marca e o leitor passa a mostrá-la", () => {
      montar();
      act(() => setBrand(REAL));
      expect(screen.getByText("11GT|Lema")).toBeTruthy();
   });

   it("marca igual (mesmo com outra referência) não re-renderiza o leitor", () => {
      montar();
      act(() => setBrand(REAL));
      const antes = leitorRenders;
      act(() => setBrand({ ...REAL }));
      expect(leitorRenders).toBe(antes);
   });

   it("quem só escreve a marca não re-renderiza quando ela muda", () => {
      montar();
      expect(escritorRenders).toBe(1);
      act(() => setBrand(REAL));
      expect(screen.getByText("11GT|Lema")).toBeTruthy();
      expect(leitorRenders).toBe(2);
      expect(escritorRenders).toBe(1);
   });

   it("o setter é estável entre renders do provider", () => {
      const { rerender } = montar();
      const primeiro = setBrand;
      act(() => setBrand(REAL));
      rerender(
         <OrgBrandProvider brand={DEFAULT_ORG_BRAND}>
            <Escritor />
            <Leitor />
         </OrgBrandProvider>
      );
      expect(setBrand).toBe(primeiro);
   });
});

describe("AuthProvider corrige a marca do contexto", () => {
   const ME = {
      id: 1,
      posto: "Cap",
      nome_guerra: "Fulano",
      roles: ["admin"],
      permissions: [],
      active_org: "org-1",
      orgs: [
         {
            organizacao_id: "org-1",
            sigla: "11GT",
            nome: "11GT",
            role: "admin",
            tema: "slate",
            saudacao: "Lema",
         },
      ],
   };

   function montarComAuth(inicial: OrgBrand) {
      return render(
         <OrgBrandProvider brand={inicial}>
            <Leitor />
            <AuthProvider>
               <p>conteudo</p>
            </AuthProvider>
         </OrgBrandProvider>
      );
   }

   beforeEach(() => {
      getMe.mockReset();
      setCookie.mockReset();
   });

   afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
   });

   it("quando /users/me responde, o leitor passa a mostrar a organização", async () => {
      getMe.mockResolvedValue(ME);
      montarComAuth(DEFAULT_ORG_BRAND);
      expect(screen.getByText("FATCONTROL|Carregando")).toBeTruthy();
      expect(await screen.findByText("conteudo")).toBeTruthy();
      // O setOrgBrand roda num efeito, depois do commit que mostra o conteúdo.
      expect(await screen.findByText("11GT|Lema")).toBeTruthy();
      const tema = document.documentElement.getAttribute("data-org-theme");
      expect(tema).toBeTruthy();
      expect(setCookie).toHaveBeenCalledWith(
         "org_theme",
         tema,
         expect.anything()
      );
      expect(setCookie).toHaveBeenCalledWith(
         "org_brand",
         expect.stringContaining("11GT"),
         expect.anything()
      );
   });

   it("quando /users/me falha, a marca da prop (cookie) é mantida", async () => {
      vi.useFakeTimers();
      getMe.mockRejectedValue(new Error("falha"));
      vi.spyOn(console, "error").mockImplementation(() => {});
      montarComAuth(REAL);
      // 4 tentativas com espera de 1s + 2s + 4s entre elas.
      await act(async () => {
         await vi.advanceTimersByTimeAsync(10_000);
      });
      expect(getMe).toHaveBeenCalledTimes(4);
      expect(screen.getByRole("alert")).toBeTruthy();
      expect(screen.getByText("11GT|Lema")).toBeTruthy();
      expect(setCookie).not.toHaveBeenCalled();
   });

   it("falha seguida de 'Tentar novamente' com sucesso grava cookies e marca", async () => {
      vi.useFakeTimers();
      getMe.mockRejectedValue(new Error("falha"));
      vi.spyOn(console, "error").mockImplementation(() => {});
      montarComAuth(DEFAULT_ORG_BRAND);
      await act(async () => {
         await vi.advanceTimersByTimeAsync(10_000);
      });
      expect(screen.getByText("FATCONTROL|Carregando")).toBeTruthy();
      expect(setCookie).not.toHaveBeenCalled();

      getMe.mockResolvedValue(ME);
      await act(async () => {
         screen.getByRole("button", { name: "Tentar novamente" }).click();
         await vi.advanceTimersByTimeAsync(0);
      });
      expect(screen.getByText("conteudo")).toBeTruthy();
      expect(screen.getByText("11GT|Lema")).toBeTruthy();
      expect(setCookie).toHaveBeenCalledWith(
         "org_brand",
         expect.stringContaining("11GT"),
         expect.anything()
      );
   });
});
