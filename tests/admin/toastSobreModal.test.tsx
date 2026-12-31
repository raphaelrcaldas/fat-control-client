// @vitest-environment jsdom

import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   within,
} from "@testing-library/react";
import { ToastProvider, useToast } from "@/app/context/toast";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";

function Janela({
   titulo,
   aberta,
   fechar,
   children,
}: {
   titulo: string;
   aberta: boolean;
   fechar: () => void;
   children: React.ReactNode;
}) {
   return (
      <Dialog open={aberta} onOpenChange={fechar}>
         <DialogContent>
            <DialogHeader>
               <DialogTitle>{titulo}</DialogTitle>
            </DialogHeader>
            <DialogBody>{children}</DialogBody>
         </DialogContent>
      </Dialog>
   );
}

function Tela() {
   const { push } = useToast();
   const [aberta, setAberta] = useState(false);
   return (
      // O `main` irmão é o que a janela marca na raiz do app.
      <>
         <main>página</main>
         <button onClick={() => push({ message: "falhou", duration: 0 })}>
            avisar
         </button>
         <button onClick={() => setAberta(true)}>abrir</button>
         <Janela
            titulo="Janela"
            aberta={aberta}
            fechar={() => setAberta(false)}
         >
            corpo
         </Janela>
      </>
   );
}

afterEach(cleanup);

const clicar = async (el: Element) => {
   await act(async () => {
      fireEvent.pointerDown(el);
      fireEvent.mouseDown(el);
      fireEvent.pointerUp(el);
      fireEvent.mouseUp(el);
      fireEvent.click(el);
   });
};
const janela = () => screen.queryByRole("dialog");
const xDoAviso = () =>
   within(
      screen.getByText("falhou").closest<HTMLElement>("div.relative")!
   ).getByLabelText("Fechar");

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
      await clicar(xDoAviso());
      expect(janela()).not.toBeNull();
      await act(() => new Promise((r) => setTimeout(r, 350)));
      expect(screen.queryByText("falhou")).toBeNull();
   });

   it("tocar no fundo fecha", async () => {
      await montar();
      // Fora do cartão: a área que o centraliza.
      await clicar(screen.getByRole("dialog").parentElement!);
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
         <Janela
            titulo="Edição"
            aberta={deBaixo}
            fechar={() => setDeBaixo(false)}
         >
            <button onClick={() => setDeCima(true)}>confirmar</button>
         </Janela>
         <Janela
            titulo="Confirmação"
            aberta={deCima}
            fechar={() => setDeCima(false)}
         >
            <button onClick={() => push({ message: "falhou", duration: 0 })}>
               avisar
            </button>
         </Janela>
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

      await tocar(onde === "X" ? xDoAviso() : screen.getByText("falhou"));
      expect(document.activeElement).toBe(avisar);
      await act(async () => {
         fireEvent.keyDown(document.activeElement!, { key: "Escape" });
      });
      await esperar();
      expect(screen.queryByText("Confirmação")).toBeNull();
      expect(screen.queryByText("Edição")).not.toBeNull();
   }
);
