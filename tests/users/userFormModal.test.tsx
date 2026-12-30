// @vitest-environment jsdom

import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import { QueryClientProvider } from "@tanstack/react-query";
import { queryClientDoApp } from "../helpers/queryClientDoApp";
import { generateValidSaram } from "../factories/user.factory";

const api = vi.hoisted(() => ({ addUser: vi.fn() }));
vi.mock("services/routes/users", async (original) => ({
   ...(await original<object>()),
   addUser: api.addUser,
}));
vi.mock("@/app/context/auth", () => ({ useAuth: () => ({ activeOrg: "x" }) }));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: vi.fn() }) }));

import { UserFormModal } from "@/app/(home)/users/components/UserFormModal";

const SARAM = generateValidSaram(123456);

function Tela() {
   const [show, setShow] = useState(true);
   return (
      <>
         <button onClick={() => setShow(true)}>Novo</button>
         <UserFormModal show={show} onClose={() => setShow(false)} />
      </>
   );
}

const abrir = () =>
   render(
      <QueryClientProvider client={queryClientDoApp()}>
         <Tela />
      </QueryClientProvider>
   );
const campo = (rotulo: RegExp) =>
   screen.getByLabelText<HTMLInputElement>(rotulo);
const digitar = (rotulo: RegExp, value: string) =>
   fireEvent.change(campo(rotulo), { target: { value } });
const janela = () => screen.queryByRole("dialog");
const esc = () => fireEvent.keyDown(janela()!, { key: "Escape" });
const cadastrar = () =>
   fireEvent.click(screen.getByRole("button", { name: "Cadastrar" }));
function preencher() {
   digitar(/^Posto/, "cp");
   digitar(/^Nome de Guerra/, "fulano");
   digitar(/^SARAM/, SARAM);
}

beforeEach(() => {
   api.addUser.mockReset();
});
afterEach(cleanup);

describe("Cadastrar novo usuário", () => {
   it("vazio não envia e aponta os três obrigatórios", async () => {
      abrir();
      cadastrar();
      expect(await screen.findAllByText("Obrigatório")).toHaveLength(3);
      const saram = campo(/^SARAM/);
      expect(saram.getAttribute("aria-invalid")).toBe("true");
      expect(
         document.getElementById(saram.getAttribute("aria-describedby")!)
            ?.textContent
      ).toBe("Obrigatório");
      expect(api.addUser).not.toHaveBeenCalled();
   });

   it("envia só dígitos nos mascarados e null no que ficou em branco", async () => {
      api.addUser.mockResolvedValue({ ok: true, message: "ok" });
      abrir();
      preencher();
      expect(campo(/^SARAM/).value).toContain("-");
      digitar(/^Telefone/, "21987654321");
      cadastrar();
      await waitFor(() => expect(janela()).toBeNull());
      expect(api.addUser.mock.calls[0][0]).toMatchObject({
         p_g: "cp",
         saram: SARAM,
         telefone: "21987654321",
         cpf: null,
         quadro: null,
         nasc: null,
         ant_rel: null,
      });
   });

   it("não pede a última promoção, que vem do histórico", async () => {
      api.addUser.mockResolvedValue({ ok: true, message: "ok" });
      abrir();
      expect(screen.queryByLabelText(/^Última Promoção/)).toBeNull();
      preencher();
      cadastrar();
      await waitFor(() => expect(janela()).toBeNull());
      expect(api.addUser.mock.calls[0][0]).not.toHaveProperty("ult_promo");
   });

   it("erro de validação da API volta para o campo, com o texto mantido", async () => {
      api.addUser.mockResolvedValue({
         ok: false,
         message: "Erro de validação",
         errors: { "body.id_fab": "valor recusado" },
      });
      abrir();
      preencher();
      cadastrar();
      await waitFor(() =>
         expect(campo(/^ID FAB/).getAttribute("aria-invalid")).toBe("true")
      );
      expect(campo(/^Nome de Guerra/).value).toBe("fulano");
   });

   it("trava no envio, destrava na falha e reabre em branco", async () => {
      let responder!: (valor: unknown) => void;
      api.addUser.mockImplementation(() => new Promise((r) => (responder = r)));
      abrir();
      preencher();
      cadastrar();
      await screen.findByText("Salvando…");
      esc();
      expect(janela()).not.toBeNull();
      expect(screen.queryByLabelText("Fechar")).toBeNull();

      await act(async () => responder({ ok: false, message: "falhou" }));
      await screen.findByLabelText("Fechar");
      esc();
      await waitFor(() => expect(janela()).toBeNull());

      fireEvent.click(screen.getByRole("button", { name: "Novo" }));
      expect(campo(/^Nome de Guerra/).value).toBe("");
   });

   it("nos nomes, barra número e deixa passar seta, Enter e colar", () => {
      abrir();
      const tecla = (key: string, extra = {}) =>
         fireEvent.keyDown(campo(/^Nome Completo/), { key, ...extra });
      expect(tecla("7")).toBe(false);
      expect(tecla("ã")).toBe(true);
      expect(tecla("ArrowLeft")).toBe(true);
      expect(tecla("Enter")).toBe(true);
      expect(tecla("v", { ctrlKey: true })).toBe(true);
   });
});
