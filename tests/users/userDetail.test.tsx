// @vitest-environment jsdom

/** Página do usuário: o que cada permissão mostra, edição e confirmações. */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
   within,
} from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { comitar, reiniciar } from "../helpers/navegacaoPendente";
import { queryClientDoApp } from "../helpers/queryClientDoApp";

const { api, auth, push, ir } = vi.hoisted(() => ({
   api: {
      getUserById: vi.fn(),
      getUserPromos: vi.fn(),
      updateUser: vi.fn(),
      resetPassword: vi.fn(),
      deleteUser: vi.fn(),
      addUserPromo: vi.fn(),
      deleteUserPromo: vi.fn(),
   },
   auth: vi.fn(),
   push: vi.fn(),
   ir: vi.fn(),
}));

vi.mock("next/navigation", async () => {
   const nav = (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/users/7"
   );
   const router = { ...nav.useRouter(), push: ir };
   return {
      ...nav,
      useRouter: () => router,
      useParams: () => ({ id: "7" }),
   };
});
vi.mock("services/routes/users", async (original) => ({
   ...(await original<object>()),
   ...api,
}));
vi.mock("@/app/context/auth", () => ({ useAuth: () => auth() }));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push }) }));
vi.mock("@/app/(home)/users/[id]/components/UserAudit", () => ({
   UserAudit: () => null,
}));

const { default: Pagina } = await import("@/app/(home)/users/[id]/page");

const USUARIO = {
   p_g: "2s",
   posto: { short: "2s", mid: "2S" },
   nome_guerra: "fulano",
   nome_completo: "fulano de tal",
   saram: "1111111", // dígito inválido: cadastro antigo fora da regra
   quadro: "qss",
   esp: "bco",
   id_fab: "123456",
   cpf: "00000000000",
   telefone: "21987654321",
   nasc: "1990-01-01",
   data_praca: null,
   ult_promo: "2020-12-01",
   email_pess: "f@exemplo.com",
   email_fab: "f@fab.mil.br",
   ant_rel: 100,
   unidade: "11gt",
   active: true,
   campos_pendentes: ["cpf", "data_praca"],
};

function abrir(
   { userId = 1, admin = false }: { userId?: number; admin?: boolean },
   ...perms: string[]
) {
   auth.mockReturnValue({
      userId,
      activeOrg: "11gt",
      roles: [admin ? "admin" : "perfil"],
      perms: perms.map((name) => ({ resource: "users", name })),
   });
   render(
      <QueryClientProvider client={queryClientDoApp()}>
         <Pagina />
      </QueryClientProvider>
   );
   return screen.findByText("123456");
}
const botao = (name: string | RegExp) => screen.queryByRole("button", { name });
const editar = () => fireEvent.click(botao("Editar")!);
const janela = () => screen.queryByRole("dialog");
const campo = (rotulo: RegExp) =>
   within(janela()!).getByLabelText<HTMLInputElement>(rotulo);
const digitar = (rotulo: RegExp, value: string) =>
   fireEvent.change(campo(rotulo), { target: { value } });
const salvar = () => fireEvent.click(botao("Salvar")!);
async function menu(item?: string) {
   fireEvent.click(botao("Mais ações")!);
   await screen.findByRole("menu");
   if (item) fireEvent.click(screen.getByRole("menuitem", { name: item }));
   return screen.queryAllByRole("menuitem").map((i) => i.textContent);
}

beforeEach(() => {
   reiniciar();
   Object.values(api).forEach((f) =>
      f.mockReset().mockResolvedValue({ ok: true, message: "" })
   );
   api.getUserById.mockResolvedValue(USUARIO);
   api.getUserPromos.mockResolvedValue([]);
   push.mockReset();
   ir.mockReset();
});
afterEach(cleanup);

describe("permissões", () => {
   it("só com users.view: lê, sem Editar, Preencher nem menu", async () => {
      await abrir({}, "view");
      expect(screen.getByText(/CPF, Data de Praça/)).toBeTruthy();
      expect(botao("Editar")).toBeNull();
      expect(botao("Preencher")).toBeNull();
      expect(botao("Mais ações")).toBeNull();
      expect(screen.getByRole("tab", { name: "Histórico" })).toBeTruthy();
   });

   it("o próprio cadastro se edita sem permissão, mas sem desativar nem Histórico", async () => {
      await abrir({ userId: 7 });
      expect(botao("Editar")).not.toBeNull();
      expect(botao("Mais ações")).toBeNull();
      expect(screen.queryByRole("tab", { name: "Histórico" })).toBeNull();
   });

   it("administrador redefine senha; excluir pede users.delete", async () => {
      await abrir({ admin: true }, "update", "delete");
      expect(await menu()).toEqual([
         "Desativar usuário",
         "Redefinir senha",
         "Excluir usuário",
      ]);
   });
});

describe("edição", () => {
   it("envia só o que mudou, mesmo com dado antigo fora da regra", async () => {
      await abrir({}, "update");
      editar();
      expect(campo(/^CPF/).disabled).toBe(true);
      expect(campo(/^Telefone/).value).toBe("(21) 98765-4321");
      digitar(/^Telefone/, "21911112222");
      digitar(/^ID FAB/, "");
      salvar();
      await waitFor(() => expect(janela()).toBeNull());
      expect(api.updateUser.mock.calls).toEqual([
         [7, { telefone: "21911112222", id_fab: null }],
      ]);
   });

   it("valida o campo mexido e não grava", async () => {
      await abrir({}, "update");
      editar();
      digitar(/^Email Zimbra/, "f@gmail.com");
      salvar();
      expect(
         await screen.findByText("Deve terminar em @fab.mil.br")
      ).toBeTruthy();
      expect(api.updateUser).not.toHaveBeenCalled();
   });

   it("erro de validação da API volta para o campo, com a janela aberta", async () => {
      api.updateUser.mockResolvedValue({
         ok: false,
         message: "Erro de validação",
         errors: { "body.telefone": "valor recusado" },
      });
      await abrir({}, "update");
      editar();
      digitar(/^Telefone/, "21911112222");
      salvar();
      await waitFor(() =>
         expect(campo(/^Telefone/).getAttribute("aria-invalid")).toBe("true")
      );
      expect(campo(/^Telefone/).value).toBe("(21) 91111-2222");
   });

   it("sem mudança, ou desfeita, fecha sem gravar", async () => {
      await abrir({}, "update");
      editar();
      digitar(/^Antiguidade/, "101");
      digitar(/^Antiguidade/, "100");
      salvar();
      await waitFor(() => expect(janela()).toBeNull());
      expect(api.updateUser).not.toHaveBeenCalled();
   });

   it("Preencher abre no primeiro campo que dá para editar", async () => {
      await abrir({}, "update");
      fireEvent.click(botao("Preencher")!);
      await waitFor(() =>
         expect(document.activeElement).toBe(campo(/^Data de Praça/))
      );
   });
});

describe("confirmações", () => {
   it("redefinir senha só grava depois de confirmar", async () => {
      await abrir({ admin: true });
      await menu("Redefinir senha");
      await screen.findByText("Redefinir senha?");
      expect(api.resetPassword).not.toHaveBeenCalled();
      fireEvent.click(botao("Redefinir")!);
      await waitFor(() => expect(api.resetPassword).toHaveBeenCalledWith(7));
      await waitFor(() => expect(janela()).toBeNull());
   });

   it("excluir volta à lista sem buscar de novo nem dizer que não achou", async () => {
      await abrir({}, "delete");
      await menu("Excluir usuário");
      fireEvent.click(await screen.findByRole("button", { name: "Excluir" }));
      await waitFor(() => expect(ir).toHaveBeenCalledWith("/users"));
      expect(screen.queryByText("Usuário não encontrado")).toBeNull();
      expect(api.getUserById).toHaveBeenCalledTimes(1);
   });

   it("desativar só grava depois de confirmar", async () => {
      await abrir({}, "update");
      await menu("Desativar usuário");
      expect(await screen.findByText("Desativar usuário?")).toBeTruthy();
      // A API desativa junto os vínculos, sem volta automática.
      expect(janela()!.textContent).toContain("não reativa esses vínculos");
      expect(api.updateUser).not.toHaveBeenCalled();
      fireEvent.click(botao("Desativar")!);
      await waitFor(() =>
         expect(api.updateUser).toHaveBeenCalledWith(7, { active: false })
      );
   });

   it("exclusão recusada mostra o motivo e fica na página", async () => {
      api.deleteUser.mockResolvedValue({ ok: false, message: "Tem vínculo" });
      await abrir({}, "delete");
      await menu("Excluir usuário");
      fireEvent.click(await screen.findByRole("button", { name: "Excluir" }));
      await waitFor(() =>
         expect(push).toHaveBeenCalledWith({
            message: "Tem vínculo",
            type: "error",
         })
      );
      expect(ir).not.toHaveBeenCalled();
   });
});

describe("promoções", () => {
   it("mostra o tempo em cada posto e registra uma nova", async () => {
      api.getUserPromos.mockResolvedValue([
         { id: 2, p_g: "2s", data_promo: "2020-12-01" },
         { id: 1, p_g: "3s", data_promo: "2016-10-15" },
      ]);
      await abrir({}, "update");
      fireEvent.click(screen.getByRole("tab", { name: "Promoções" }));
      await comitar();
      expect(await screen.findByText("4 anos e 1 mês")).toBeTruthy();

      fireEvent.click(botao("Promoção")!);
      fireEvent.click(botao("Registrar")!);
      expect(await screen.findAllByText("Obrigatório")).toHaveLength(2);
      digitar(/^Posto/, "1s");
      digitar(/^Data/, "2999-01-01");
      expect(await screen.findByText("Não pode ser futura")).toBeTruthy();
      digitar(/^Data/, "2025-12-01");
      fireEvent.click(botao("Registrar")!);
      await waitFor(() => expect(janela()).toBeNull());
      expect(api.addUserPromo).toHaveBeenCalledWith(7, {
         p_g: "1s",
         data_promo: "2025-12-01",
      });
   });

   it("posto atual diferente da última promoção mostra o aviso", async () => {
      api.getUserPromos.mockResolvedValue([
         { id: 3, p_g: "1s", data_promo: "2025-12-01" },
         { id: 2, p_g: "2s", data_promo: "2020-12-01" },
      ]);
      await abrir({}, "view");
      const titulo = await screen.findByText(
         "Posto atual diverge da última promoção"
      );
      expect(titulo.parentElement!.textContent).toContain(
         "Cadastro: 2º SGT. Última promoção registrada: 1º SGT, em 01/12/2025."
      );
   });

   it("posto igual ao da última promoção não mostra o aviso", async () => {
      api.getUserPromos.mockResolvedValue([
         { id: 2, p_g: "2s", data_promo: "2021-01-01" },
      ]);
      await abrir({}, "view");
      await comitar();
      expect(screen.queryByText(/diverge/)).toBeNull();
      expect(screen.queryByText(/Nenhuma promoção/)).toBeNull();
   });

   it("registrar uma promoção busca o cadastro de novo", async () => {
      api.getUserPromos.mockResolvedValue([]);
      await abrir({}, "update");
      const antes = api.getUserById.mock.calls.length;
      fireEvent.click(screen.getByRole("tab", { name: "Promoções" }));
      await comitar();
      fireEvent.click(botao("Promoção")!);
      digitar(/^Posto/, "2s");
      digitar(/^Data/, "2020-12-01");
      fireEvent.click(botao("Registrar")!);
      await waitFor(() =>
         expect(api.getUserById.mock.calls.length).toBeGreaterThan(antes)
      );
   });

   it("o aviso de divergência aparece também nas outras abas", async () => {
      api.getUserPromos.mockResolvedValue([
         { id: 3, p_g: "1s", data_promo: "2025-12-01" },
      ]);
      await abrir({}, "view");
      fireEvent.click(screen.getByRole("tab", { name: "Promoções" }));
      await comitar();
      expect(screen.queryByText("Dados pessoais")).toBeNull();
      expect(screen.getByText(/Posto atual diverge/)).toBeTruthy();
   });

   it("remover uma promoção busca o cadastro de novo", async () => {
      api.getUserPromos.mockResolvedValue([
         { id: 2, p_g: "2s", data_promo: "2020-12-01" },
      ]);
      await abrir({}, "update");
      const antes = api.getUserById.mock.calls.length;
      fireEvent.click(screen.getByRole("tab", { name: "Promoções" }));
      await comitar();
      fireEvent.click(await screen.findByRole("button", { name: /^Remover/ }));
      const dialogo = await screen.findByRole("dialog");
      fireEvent.click(
         within(dialogo).getByRole("button", { name: /^Remover/ })
      );
      await waitFor(() => expect(api.deleteUserPromo).toHaveBeenCalled());
      await waitFor(() =>
         expect(api.getUserById.mock.calls.length).toBeGreaterThan(antes)
      );
   });

   it("só a última promoção pendente: Preencher leva à aba Promoções", async () => {
      api.getUserById.mockResolvedValue({
         ...USUARIO,
         ult_promo: null,
         campos_pendentes: ["ult_promo"],
      });
      await abrir({}, "update");
      fireEvent.click(botao("Preencher")!);
      await comitar();
      expect(janela()).toBeNull();
      const aba = screen.getByRole("tab", { name: "Promoções" });
      expect(aba.getAttribute("aria-selected")).toBe("true");
      await waitFor(() => expect(document.activeElement).toBe(aba));
   });

   it("quem não registra promoção não vê Preencher só por ela", async () => {
      api.getUserById.mockResolvedValue({
         ...USUARIO,
         ult_promo: null,
         campos_pendentes: ["ult_promo"],
      });
      await abrir({ userId: 7 });
      expect(screen.getByText(/Falta preencher/)).toBeTruthy();
      expect(botao("Preencher")).toBeNull();
   });
});
