// @vitest-environment jsdom

import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import { Modal, ModalBody, ModalHeader } from "flowbite-react";
import { ToastProvider, useToast } from "@/app/context/toast";

function Tela() {
   const { push } = useToast();
   const [aberta, setAberta] = useState(false);
   return (
      // O `main` irmão é o que o floating-ui marca na raiz do app.
      <>
         <main>página</main>
         <button onClick={() => push({ message: "falhou", duration: 0 })}>
            avisar
         </button>
         <button onClick={() => setAberta(true)}>abrir</button>
         <Modal show={aberta} dismissible onClose={() => setAberta(false)}>
            <ModalHeader>Janela</ModalHeader>
            <ModalBody>corpo</ModalBody>
         </Modal>
      </>
   );
}

afterEach(cleanup);

const clicar = async (el: Element) => {
   await act(async () => {
      fireEvent.mouseDown(el);
      fireEvent.mouseUp(el);
      fireEvent.click(el);
   });
};
const janela = () => screen.queryByRole("dialog");

describe.each(["antes", "depois"])("aviso surgido %s da janela", (quando) => {
   async function montar() {
      render(
         <ToastProvider>
            <Tela />
         </ToastProvider>
      );
      const botoes = [screen.getByText("avisar"), screen.getByText("abrir")];
      if (quando === "depois") botoes.reverse();
      for (const botao of botoes) await act(async () => botao.click());
   }

   it("tocar no texto e no X não fecha a janela", async () => {
      await montar();
      const aviso = screen.getByText("falhou");
      expect(aviso.closest("[aria-hidden=true]")).toBeNull();
      await clicar(aviso);
      expect(janela()).not.toBeNull();
      await clicar(screen.getByLabelText("Fechar"));
      expect(janela()).not.toBeNull();
      await act(() => new Promise((r) => setTimeout(r, 350)));
      expect(screen.queryByText("falhou")).toBeNull();
   });

   it("tocar no fundo fecha", async () => {
      await montar();
      await clicar(screen.getByTestId("modal-overlay"));
      expect(janela()).toBeNull();
   });

   it("Esc fecha", async () => {
      await montar();
      await act(async () => {
         fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
      });
      expect(janela()).toBeNull();
   });
});

function DuasJanelas() {
   const { push } = useToast();
   const [deBaixo, setDeBaixo] = useState(true);
   const [deCima, setDeCima] = useState(false);
   return (
      <>
         <Modal show={deBaixo} dismissible onClose={() => setDeBaixo(false)}>
            <ModalHeader>Edição</ModalHeader>
            <ModalBody>
               <button onClick={() => setDeCima(true)}>confirmar</button>
            </ModalBody>
         </Modal>
         <Modal show={deCima} dismissible onClose={() => setDeCima(false)}>
            <ModalHeader>Confirmação</ModalHeader>
            <ModalBody>
               <button onClick={() => push({ message: "falhou", duration: 0 })}>
                  avisar
               </button>
            </ModalBody>
         </Modal>
      </>
   );
}

/**
 * O jsdom não move o foco no `mousedown`: repete o padrão do navegador (vai ao
 * focável mais próximo, senão ao `body`), salvo se foi cancelado.
 */
const tocar = async (el: HTMLElement) => {
   await act(async () => {
      if (fireEvent.mouseDown(el)) {
         const alvo = el.closest<HTMLElement>("button, [tabindex]");
         if (alvo) alvo.focus();
         else (document.activeElement as HTMLElement | null)?.blur();
      }
      fireEvent.mouseUp(el);
      fireEvent.click(el);
   });
};
const esperar = () => act(() => new Promise((r) => setTimeout(r, 50)));

it.each(["texto", "X"])(
   "com duas janelas, tocar no %s do aviso e dar Esc fecha só a de cima",
   async (onde) => {
      render(
         <ToastProvider>
            <DuasJanelas />
         </ToastProvider>
      );
      await esperar();
      await act(async () => screen.getByText("confirmar").click());
      await esperar();
      const avisar = screen.getByText("avisar");
      avisar.focus();
      await act(async () => avisar.click());

      await tocar(
         onde === "X"
            ? screen.getByLabelText("Fechar")
            : screen.getByText("falhou")
      );
      expect(document.activeElement).toBe(avisar);
      await act(async () => {
         fireEvent.keyDown(document.activeElement!, { key: "Escape" });
      });
      await esperar();
      expect(screen.queryByText("Confirmação")).toBeNull();
      expect(screen.queryByText("Edição")).not.toBeNull();
   }
);
