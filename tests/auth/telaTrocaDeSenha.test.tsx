// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
   within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { getQueryClient } from "@/lib/queryClient";

const {
   changePassword,
   refreshToken,
   getCookie,
   setCookie,
   getMe,
   push,
   refresh,
} = vi.hoisted(() => ({
   changePassword: vi.fn(),
   refreshToken: vi.fn(),
   getCookie: vi.fn(),
   setCookie: vi.fn(),
   getMe: vi.fn(),
   push: vi.fn(),
   refresh: vi.fn(),
}));
vi.mock("cookies-next", () => ({
   getCookie,
   setCookie,
   deleteCookie: vi.fn(),
}));
vi.mock("services/routes/auth", () => ({ refreshToken }));
vi.mock("services/routes/users", () => ({ changePassword, getMe }));
vi.mock("next/navigation", () => ({
   useRouter: () => ({ push: () => {}, refresh }),
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push }) }));

import { ChangePassword } from "@/app/change-password/changePassword";
import ChangePasswordPage from "@/app/change-password/page";

beforeEach(() => {
   vi.resetAllMocks();
   getCookie.mockReturnValue("velho");
});
afterEach(() => {
   cleanup();
   document.documentElement.removeAttribute("data-org-theme");
});

const campos = () => ({
   nova: screen.getByLabelText<HTMLInputElement>("Nova senha"),
   confirma: screen.getByLabelText<HTMLInputElement>("Confirmar nova senha"),
});
const digitar = (campo: HTMLElement, value: string) =>
   fireEvent.input(campo, { target: { value } });
const preencher = (senha: string, repetida = senha) => {
   const { nova, confirma } = campos();
   digitar(nova, senha);
   digitar(confirma, repetida);
};
const botao = () =>
   screen.getByRole<HTMLButtonElement>("button", {
      name: /Salvar e entrar|Salvando/,
   });
const enviar = () => fireEvent.click(botao());
const cumpridas = () =>
   within(screen.getByRole("list"))
      .getAllByRole("listitem")
      .map((li) => li.textContent!.endsWith(": cumprido"));
const pausa = () => new Promise((r) => setTimeout(r, 20));
const DIFERENTES = "As senhas não conferem";

describe("tela de troca de senha", () => {
   it("a lista marca e desmarca enquanto digita", () => {
      render(<ChangePassword />);
      const { nova } = campos();
      expect(cumpridas()).toEqual([false, false, false, false, false]);
      digitar(nova, "Senha@123x");
      expect(cumpridas()).toEqual([true, true, true, true, true]);
      digitar(nova, "senha");
      expect(cumpridas()).toEqual([false, false, true, false, false]);
   });

   it("os dois campos são de senha nova, e um olho mostra ambos", () => {
      render(<ChangePassword />);
      const { nova, confirma } = campos();
      for (const campo of [nova, confirma])
         expect(campo.getAttribute("autocomplete")).toBe("new-password");
      const olho = screen.getByRole("button", { name: "Mostrar senhas" });
      fireEvent.click(olho);
      expect([nova.type, confirma.type]).toEqual(["text", "text"]);
      expect(olho.getAttribute("aria-pressed")).toBe("true");
      fireEvent.click(olho);
      expect([nova.type, confirma.type]).toEqual(["password", "password"]);
   });

   it("o Caps Lock avisa abaixo do campo em uso e some ao sair ou desligar", () => {
      render(<ChangePassword />);
      const teclar = (campo: HTMLElement, key: string, ligado: boolean) =>
         fireEvent.keyUp(campo, { key, modifierCapsLock: ligado });
      const avisos = () =>
         screen.getAllByRole("status").map((aviso) => aviso.textContent);
      const { nova, confirma } = campos();
      teclar(nova, "A", true);
      expect(avisos()).toEqual(["Caps Lock ativado", ""]);
      teclar(nova, "CapsLock", false);
      expect(avisos()).toEqual(["", ""]);
      teclar(confirma, "A", true);
      expect(avisos()).toEqual(["", "Caps Lock ativado"]);
      fireEvent.blur(confirma);
      expect(avisos()).toEqual(["", ""]);
   });

   it("a descrição do campo diz as exigências, sem mudar ao digitar", () => {
      render(<ChangePassword />);
      const { nova } = campos();
      const descricao = () =>
         document.getElementById(nova.getAttribute("aria-describedby")!)!
            .textContent;
      const fixa =
         "Exigências: 8 caracteres, letra maiúscula, letra minúscula, número, caractere especial.";
      expect(descricao()).toBe(fixa);
      digitar(nova, "Senha@123x");
      expect(descricao()).toBe(fixa);
   });

   it("a diferença só aparece ao sair do campo, e some ao digitar", async () => {
      render(<ChangePassword />);
      const { nova, confirma } = campos();
      digitar(nova, "Senha@123x");
      digitar(confirma, "Sen");
      await pausa();
      expect(screen.queryByText(DIFERENTES)).toBeNull();
      fireEvent.blur(confirma);
      await screen.findByText(DIFERENTES);
      digitar(confirma, "Senh");
      await pausa();
      expect(screen.queryByText(DIFERENTES)).toBeNull();
      digitar(confirma, "Senha@123x");
      screen.getByText("As senhas conferem");
   });

   it.each(["Aa1!abc", "Aa1!😀😀", "😀😀😀😀"])(
      "%s tem menos de 8 caracteres e não envia",
      async (senha) => {
         render(<ChangePassword />);
         preencher(senha);
         expect(cumpridas()[0]).toBe(false);
         enviar();
         await screen.findByText("A senha deve ter no mínimo 8 caracteres");
         expect(changePassword).not.toHaveBeenCalled();
      }
   );

   it.each([
      ["maiúscula", "senha@123x"],
      ["minúscula", "SENHA@123X"],
      ["número", "Senha@abcx"],
      ["caractere especial (`;` não conta na API)", "Senha123;"],
   ])("sem %s não envia", async (_, senha) => {
      render(<ChangePassword />);
      preencher(senha);
      enviar();
      await screen.findByText(/A senha deve conter maiúsculas/);
      expect(changePassword).not.toHaveBeenCalled();
   });

   it("acima de 128 caracteres não envia", async () => {
      render(<ChangePassword />);
      preencher("Aa1!".repeat(33));
      enviar();
      await screen.findByText("A senha deve ter no máximo 128 caracteres");
      expect(changePassword).not.toHaveBeenCalled();
   });

   it("envio repetido gera um só pedido e trava o voltar", async () => {
      changePassword.mockReturnValue(new Promise(() => {}));
      const onCancel = vi.fn();
      render(<ChangePassword onCancel={onCancel} cancelLabel="Voltar" />);
      preencher("Senha@123x");
      enviar();
      await waitFor(() => expect(changePassword).toHaveBeenCalled());
      expect(botao().textContent).toContain("Salvando");
      expect(botao().getAttribute("aria-disabled")).toBe("true");
      expect(botao().disabled).toBe(false);
      fireEvent.submit(botao().closest("form")!);
      fireEvent.click(screen.getByRole("button", { name: "Voltar" }));
      await pausa();
      expect(changePassword).toHaveBeenCalledTimes(1);
      expect(changePassword).toHaveBeenCalledWith({ new_pwd: "Senha@123x" });
      expect(onCancel).not.toHaveBeenCalled();
   });

   it.each([
      ["recusa", { ok: false, message: "Recusada", errors: null }],
      [
         "422",
         {
            ok: false,
            message: "Erro de validação",
            errors: { "body.new_pwd": "Value error, Senha fraca" },
         },
      ],
   ])("%s da API avisa e libera o botão", async (caso, resposta) => {
      changePassword.mockResolvedValue(resposta);
      render(<ChangePassword />);
      preencher("Senha@123x");
      enviar();
      await waitFor(() => expect(push).toHaveBeenCalled());
      expect(push.mock.calls[0][0].message).toBe(
         caso === "422"
            ? "Erro de validação\n• Nova senha: Senha fraca"
            : "Recusada"
      );
      await screen.findByRole("button", { name: "Salvar e entrar" });
      enviar();
      await waitFor(() => expect(changePassword).toHaveBeenCalledTimes(2));
   });

   it("token trocado em outra aba: o botão não fica preso", async () => {
      changePassword.mockResolvedValue({ ok: true });
      refreshToken.mockImplementation(async () => {
         getCookie.mockReturnValue("de outra aba");
         return Response.json({ data: { access_token: "novo" } });
      });
      render(<ChangePassword />);
      preencher("Senha@123x");
      enviar();
      await waitFor(() => expect(refreshToken).toHaveBeenCalled());
      await screen.findByRole("button", { name: "Salvar e entrar" });
      expect(setCookie).not.toHaveBeenCalled();
   });

   it.each(["Voltar", "Salvar e entrar"])(
      "apertar %s não tira o foco do campo",
      (nome) => {
         render(<ChangePassword onCancel={() => {}} cancelLabel="Voltar" />);
         const alvo = screen.getByRole("button", { name: nome });
         // `false`: o padrão do `mousedown`, que moveria o foco, foi cancelado.
         expect(fireEvent.mouseDown(alvo)).toBe(false);
      }
   );

   it("a página veste a cor e o brasão da organização ativa", async () => {
      getMe.mockResolvedValue({
         active_org: "11gt",
         orgs: [{ organizacao_id: "11gt", tema: "blue" }],
      });
      render(
         <QueryClientProvider client={new QueryClient()}>
            <ChangePasswordPage />
         </QueryClientProvider>
      );
      await screen.findByRole("img", { name: "Brasão 11GT" });
      await waitFor(() =>
         expect(document.documentElement.dataset.orgTheme).toBe("blue")
      );
      screen.getByRole("button", { name: "Voltar ao login" });
   });

   it("voltar ao login não refaz o /users/me sem sessão", async () => {
      getMe.mockResolvedValue({ active_org: "11gt", orgs: [] });
      // O cliente do app, o mesmo que a página alcançaria para limpar.
      const arvore = () => (
         <QueryClientProvider client={getQueryClient()}>
            <ChangePasswordPage />
         </QueryClientProvider>
      );
      const tela = render(arvore());
      await screen.findByRole("img", { name: "Brasão 11GT" });
      fireEvent.click(screen.getByRole("button", { name: "Voltar ao login" }));
      tela.rerender(arvore());
      await pausa();
      expect(refresh).toHaveBeenCalled();
      expect(getMe).toHaveBeenCalledTimes(1);
   });
});
