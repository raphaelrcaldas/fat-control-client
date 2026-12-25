// @vitest-environment jsdom

import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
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

const api = vi.hoisted(() => ({ addUser: vi.fn() }));
vi.mock("services/routes/users", async (original) => ({
   ...(await original<object>()),
   addUser: api.addUser,
}));
vi.mock("@/app/context/auth", () => ({ useAuth: () => ({ activeOrg: "x" }) }));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: vi.fn() }) }));
// Só a validação e os campos são trocados: form, mutation e janela são os reais.
vi.mock("@/app/(home)/users/schemas/userFormSchema", async (original) => {
   const { z } = await import("zod");
   return {
      ...(await original<object>()),
      createUserFormSchema: z.looseObject({}),
   };
});
vi.mock("@/app/(home)/users/components/UserForm/FormSections", () => ({
   PersonalDataSection: ({ register }) => (
      <input aria-label="Nome de guerra" {...register("nome_guerra")} />
   ),
   MilitaryDataSection: () => null,
}));

import { UserCreateModal } from "@/app/(home)/users/components/UserCreateModal";

afterEach(cleanup);

function Tela() {
   const [show, setShow] = useState(true);
   return (
      <>
         <button onClick={() => setShow(true)}>Novo</button>
         <UserCreateModal show={show} setShow={setShow} />
      </>
   );
}

const nome = () => screen.queryByLabelText("Nome de guerra");
const esc = () => fireEvent.keyDown(document.body, { key: "Escape" });
const enviar = () => {
   fireEvent.change(nome()!, { target: { value: "fulano" } });
   fireEvent.click(screen.getByRole("button", { name: "Cadastrar" }));
};

describe("novo usuário", () => {
   it("trava no envio, destrava na falha, fecha no sucesso e reabre destravada", async () => {
      let responder!: (valor: unknown) => void;
      api.addUser.mockImplementation(() => new Promise((r) => (responder = r)));
      render(
         <QueryClientProvider client={queryClientDoApp()}>
            <Tela />
         </QueryClientProvider>
      );

      enviar();
      await screen.findByText("Salvando…");
      esc();
      expect(nome()).not.toBeNull();
      expect(screen.queryByLabelText("Close")).toBeNull();

      await act(async () => responder({ ok: false, message: "falhou" }));
      await screen.findByLabelText("Close");
      esc();
      await waitFor(() => expect(nome()).toBeNull());

      fireEvent.click(screen.getByRole("button", { name: "Novo" }));
      enviar();
      await screen.findByText("Salvando…");
      await act(async () => responder({ ok: true, message: "ok" }));
      await waitFor(() => expect(nome()).toBeNull());

      fireEvent.click(screen.getByRole("button", { name: "Novo" }));
      screen.getByLabelText("Close");
      esc();
      await waitFor(() => expect(nome()).toBeNull());
   });
});
