// @vitest-environment jsdom

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
   within,
} from "@testing-library/react";

const { api, push, auth } = vi.hoisted(() => ({
   api: {
      getUsersRoles: vi.fn(),
      getRoles: vi.fn(),
      getUserAccess: vi.fn(),
      setUserRoles: vi.fn(),
   },
   push: vi.fn(),
   auth: { userId: 99, activeOrg: "11gt" as string | null },
}));
vi.mock("services/routes/security/roles", () => api);
vi.mock("services/routes/auth", () => ({ devLogin: vi.fn() }));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push }) }));
vi.mock("@/app/context/auth", () => ({ useAuth: () => auth }));
vi.mock("@/app/(home)/hooks/useSystemAdmin", () => ({
   useIsSystemAdmin: () => auth.activeOrg === null,
}));
vi.mock("@/hooks/queries/useTenants", () => ({
   useTenants: () => ({
      data: [
         {
            organizacao_id: "11gt",
            active: true,
            tema: "blue",
            organizacao: { sigla: "11gt" },
         },
      ],
      isError: false,
      isFetching: false,
   }),
}));
vi.mock("@/app/(home)/users/components/searchUser", () => ({
   UserSearch: ({ onSelect }: { onSelect: (user: unknown) => void }) => (
      <button
         type="button"
         onClick={() =>
            onSelect({ id: 7, nome_guerra: "souza", posto: { short: "1t" } })
         }
      >
         escolher souza
      </button>
   ),
}));

import AcessosPage from "@/app/(home)/acessos/page";

const perfil = (id: number, name: string) => ({
   id,
   name,
   description: `descrição ${id}`,
   permissions: [],
});
const ADMIN = perfil(1, "admin");
const OPS = perfil(2, "ops_avancado");
const AERO = perfil(3, "aeromed");
const vinculo = (
   id: number,
   nome: string,
   role: object,
   organizacao_id: string | null = "11gt"
) => ({
   role,
   user: {
      id,
      p_g: "cp",
      nome_guerra: nome,
      active: true,
      posto: { ant: 8 },
   },
   organizacao_id,
});
const OK = { ok: true, status: 200, message: "ok", errors: null, data: null };

beforeEach(() => {
   auth.userId = 99;
   auth.activeOrg = "11gt";
   push.mockClear();
   api.getUserAccess.mockReset().mockResolvedValue([]);
   api.setUserRoles.mockReset().mockResolvedValue(OK);
   api.getRoles.mockReset().mockResolvedValue([ADMIN, OPS, AERO]);
   api.getUsersRoles
      .mockReset()
      .mockResolvedValue([
         vinculo(5, "klein", OPS),
         vinculo(5, "klein", AERO),
         vinculo(6, "alves", OPS),
      ]);
});
afterEach(cleanup);

async function abrir() {
   render(
      <QueryClientProvider
         client={
            new QueryClient({
               defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
            })
         }
      >
         <AcessosPage />
      </QueryClientProvider>
   );
   await waitFor(() => expect(screen.queryByText(/^Carregando/)).toBeNull());
}
const clicar = (name: string | RegExp) =>
   act(async () => {
      fireEvent.click(screen.getByRole("button", { name }), { detail: 0 });
   });
const caixa = (name: string) => screen.getByRole("checkbox", { name });
const marcada = (name: string) => caixa(name).getAttribute("aria-checked");
const salvar = () =>
   screen.getByRole<HTMLButtonElement>("button", { name: "Salvar" });

describe("lista", () => {
   it("uma linha por militar, com todos os perfis, e o filtro", async () => {
      await abrir();
      const linhas = () =>
         within(screen.getByRole("table")).getAllByRole("row").slice(1);
      expect(linhas()).toHaveLength(2);
      const klein = linhas().find((l) => /klein/.test(l.textContent!))!;
      expect(within(klein).getByText("Operações Avançado")).toBeTruthy();
      expect(within(klein).getByText("Aeromédica")).toBeTruthy();
      fireEvent.change(screen.getByLabelText("Perfil"), {
         target: { value: "3" },
      });
      expect(linhas()).toHaveLength(1);
   });
});

it("Adicionar não abre sem o catálogo de perfis", async () => {
   api.getRoles.mockRejectedValue(new Error("caiu"));
   await abrir();
   await screen.findByText("Não foi possível carregar os acessos");
   await clicar("Adicionar");
   expect(screen.queryByRole("dialog")).toBeNull();
});

describe("editar", () => {
   it.each(["Salvar", "Remover acesso"])(
      "%s: nada muda na janela até a releitura terminar",
      async (acao) => {
         await abrir();
         await clicar("Detalhes de cp alves");
         let soltar = (_: unknown) => {};
         api.getUsersRoles.mockReturnValue(new Promise((ok) => (soltar = ok)));
         if (acao === "Salvar") {
            fireEvent.click(caixa("Aeromédica"));
            await clicar("Salvar");
         } else {
            await clicar("Remover acesso");
            await act(async () => {
               fireEvent.click(
                  screen
                     .getAllByRole("button", { name: "Remover acesso" })
                     .at(-1)!,
                  { detail: 0 }
               );
            });
         }
         await act(() => new Promise((ok) => setTimeout(ok, 50)));
         expect(api.setUserRoles).toHaveBeenCalledTimes(1);
         expect(api.getUserAccess).not.toHaveBeenCalled();
         expect(screen.getByText(/^(Salvando|Processando)…$/)).toBeTruthy();
         expect(!!screen.queryByText("Remover todo o acesso?")).toBe(
            acao !== "Salvar"
         );
         await act(async () => soltar([]));
         await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      }
   );

   it("na recusa, segue travada enquanto relê o acesso", async () => {
      api.setUserRoles.mockResolvedValue({
         ...OK,
         ok: false,
         status: 409,
         message: "mudou",
      });
      await abrir();
      await clicar("Detalhes de cp alves");
      fireEvent.click(caixa("Aeromédica"));
      let soltar = (_: unknown) => {};
      api.getUserAccess.mockReturnValue(new Promise((ok) => (soltar = ok)));
      await clicar("Salvar");
      expect(screen.getByText("Salvando…")).toBeTruthy();
      expect(push).not.toHaveBeenCalled();
      await act(async () => soltar([AERO]));
      await waitFor(() => expect(marcada("Aeromédica")).toBe("true"));
      expect(marcada("Operações Avançado")).toBe("false");
      expect(push).toHaveBeenCalledTimes(1);
   });

   it("só salva com mudança e envia o conjunto final e o atual", async () => {
      await abrir();
      await clicar("Detalhes de cp klein");
      expect(salvar().disabled).toBe(true);
      fireEvent.click(caixa("Aeromédica"));
      await clicar("Salvar");
      expect(api.setUserRoles).toHaveBeenCalledWith(5, {
         organizacao_id: "11gt",
         role_ids: [2],
         role_ids_atuais: [2, 3],
      });
      expect(screen.queryByRole("dialog")).toBeNull();
   });

   it("mantém à vista perfil que o catálogo não traz", async () => {
      api.getUsersRoles.mockResolvedValue([
         vinculo(5, "klein", perfil(8, "perfil_novo")),
      ]);
      await abrir();
      await clicar("Detalhes de cp klein");
      expect(marcada("perfil_novo")).toBe("true");
   });

   it("no conflito relê, mostra o que está gravado e deixa refazer", async () => {
      api.setUserRoles.mockResolvedValueOnce({
         ...OK,
         ok: false,
         status: 409,
         message: "Os perfis mudaram",
      });
      api.getUserAccess.mockResolvedValue([AERO]);
      await abrir();
      await clicar("Detalhes de cp alves");
      fireEvent.click(caixa("Administrador"));
      await clicar("Salvar");
      expect(push).toHaveBeenCalledWith({
         message: "Os perfis mudaram",
         type: "error",
      });
      await waitFor(() => expect(marcada("Aeromédica")).toBe("true"));
      expect(marcada("Administrador")).toBe("false");
      expect(marcada("Operações Avançado")).toBe("false");
      fireEvent.click(caixa("Operações Avançado"));
      await clicar("Salvar");
      expect(api.setUserRoles).toHaveBeenLastCalledWith(6, {
         organizacao_id: "11gt",
         role_ids: [2, 3],
         role_ids_atuais: [3],
      });
   });

   it.each([
      ["Salvar", [AERO]],
      ["Remover acesso", []],
   ])("%s recusado: o foco continua na janela", async (acao, gravado) => {
      api.setUserRoles.mockResolvedValue({
         ...OK,
         ok: false,
         status: 409,
         message: "mudou",
      });
      api.getUserAccess.mockResolvedValue(gravado);
      await abrir();
      await clicar("Detalhes de cp alves");
      if (acao === "Salvar") fireEvent.click(caixa("Aeromédica"));
      screen.getByRole("button", { name: acao }).focus();
      await clicar(acao);
      if (acao !== "Salvar") {
         const confirmar = screen
            .getAllByRole("button", { name: acao })
            .at(-1)!;
         confirmar.focus();
         await act(async () => {
            fireEvent.click(confirmar, { detail: 0 });
         });
      }
      await act(() => new Promise((ok) => setTimeout(ok, 200)));
      const foco = document.activeElement!;
      expect(screen.getByRole("dialog").contains(foco)).toBe(true);
      expect(foco.matches(":disabled")).toBe(false);
   });

   it("falha comum não perde o que foi marcado", async () => {
      api.setUserRoles.mockResolvedValue({
         ...OK,
         ok: false,
         status: 500,
         message: "caiu",
      });
      api.getUserAccess.mockResolvedValue([OPS]);
      await abrir();
      await clicar("Detalhes de cp alves");
      fireEvent.click(caixa("Aeromédica"));
      await clicar("Salvar");
      expect(marcada("Aeromédica")).toBe("true");
   });

   it("desmarcar todos não grava; quem tira tudo é Remover acesso", async () => {
      await abrir();
      await clicar("Detalhes de cp klein");
      fireEvent.click(caixa("Operações Avançado"));
      fireEvent.click(caixa("Aeromédica"));
      await clicar("Salvar");
      expect(screen.getByText(/^Marque ao menos um perfil/)).toBeTruthy();
      expect(api.setUserRoles).not.toHaveBeenCalled();

      await clicar("Remover acesso");
      const pergunta = screen
         .getByText("Remover todo o acesso?")
         .closest('[role="dialog"]') as HTMLElement;
      expect(pergunta.textContent).toMatch(/Aeromédica, Operações Avançado/);
      await act(async () => {
         fireEvent.click(
            within(pergunta).getByRole("button", { name: "Remover acesso" }),
            { detail: 0 }
         );
      });
      expect(api.setUserRoles).toHaveBeenCalledWith(5, {
         organizacao_id: "11gt",
         role_ids: [],
         role_ids_atuais: [2, 3],
      });
   });

   it("não altera o próprio acesso", async () => {
      auth.userId = 5;
      await abrir();
      await clicar("Detalhes de cp klein");
      expect(screen.getByText(/próprio perfil/)).toBeTruthy();
      expect(caixa("Administrador").hasAttribute("disabled")).toBe(true);
      expect(
         screen.queryByRole("button", { name: "Remover acesso" })
      ).toBeNull();
   });

   it("no contexto Sistema só deixa marcar admin", async () => {
      auth.activeOrg = null;
      api.getUsersRoles.mockResolvedValue([vinculo(5, "klein", ADMIN, null)]);
      await abrir();
      await clicar("Detalhes de cp klein");
      expect(caixa("Administrador").hasAttribute("disabled")).toBe(false);
      expect(caixa("Aeromédica").hasAttribute("disabled")).toBe(true);
   });
});

describe("adicionar", () => {
   it("na organização, o administrador de unidade não escolhe outra", async () => {
      await abrir();
      await clicar("Adicionar");
      await clicar("escolher souza");
      const org = screen.getByLabelText<HTMLSelectElement>("Organização");
      expect(org.disabled).toBe(true);
      expect(org.options).toHaveLength(1);
   });

   it("parte dos perfis que o militar já tem na organização escolhida", async () => {
      auth.activeOrg = null;
      api.getUserAccess.mockImplementation(async (_id, org) =>
         org === "11gt" ? [OPS] : []
      );
      await abrir();
      await clicar("Adicionar");
      await clicar("escolher souza");
      fireEvent.change(await screen.findByLabelText("Organização"), {
         target: { value: "11gt" },
      });
      await waitFor(() => expect(marcada("Operações Avançado")).toBe("true"));
      fireEvent.click(caixa("Aeromédica"));
      await clicar("Salvar");
      expect(api.setUserRoles).toHaveBeenCalledWith(7, {
         organizacao_id: "11gt",
         role_ids: [2, 3],
         role_ids_atuais: [2],
      });
      expect(push.mock.calls[0][0].message).toContain("Acesso gravado em 11GT");
   });

   it("trocar de militar ou de organização não leva junto o que foi marcado", async () => {
      auth.activeOrg = null;
      await abrir();
      await clicar("Adicionar");
      await clicar("escolher souza");
      await waitFor(() => expect(marcada("Administrador")).toBe("false"));
      fireEvent.click(caixa("Administrador"));
      await clicar("Trocar militar");
      await clicar("escolher souza");
      await waitFor(() => expect(marcada("Administrador")).toBe("false"));

      fireEvent.click(caixa("Administrador"));
      fireEvent.change(screen.getByLabelText("Organização"), {
         target: { value: "11gt" },
      });
      await waitFor(() => expect(marcada("Administrador")).toBe("false"));
      expect(salvar().disabled).toBe(true);
   });

   it("não marca nada enquanto a leitura falha e permite tentar de novo", async () => {
      api.getUserAccess.mockRejectedValueOnce(new Error("x"));
      await abrir();
      await clicar("Adicionar");
      await clicar("escolher souza");
      await screen.findByText("Não foi possível carregar os perfis atuais");
      expect(screen.queryByRole("checkbox")).toBeNull();
      expect(salvar().disabled).toBe(true);
      await clicar("Tentar novamente");
      expect(
         await screen.findByRole("checkbox", { name: "Aeromédica" })
      ).toBeTruthy();
   });
});
