// @vitest-environment jsdom

import { useRef, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import {
   Dialog,
   DialogBody,
   DialogContent,
   DialogHeader,
   DialogTitle,
} from "@/components/ui/dialog";

afterEach(cleanup);

function Janela({
   dismissible,
   aoFechar = () => {},
   children,
}: {
   dismissible?: boolean;
   aoFechar?: () => void;
   children?: React.ReactNode;
}) {
   const [open, setOpen] = useState(false);
   const campo = useRef<HTMLInputElement>(null);
   return (
      <>
         <button onClick={() => setOpen(true)}>Abrir</button>
         <div>aviso</div>
         <Dialog
            open={open}
            onOpenChange={(v) => {
               setOpen(v);
               aoFechar();
            }}
            dismissible={dismissible}
         >
            <DialogContent initialFocus={campo}>
               <DialogHeader>
                  <DialogTitle>Título</DialogTitle>
               </DialogHeader>
               <DialogBody>
                  <input aria-label="outro" />
                  <input aria-label="campo" ref={campo} />
                  {children}
               </DialogBody>
            </DialogContent>
         </Dialog>
      </>
   );
}

async function abrir() {
   const gatilho = screen.getByText("Abrir");
   gatilho.focus();
   fireEvent.click(gatilho);
   await screen.findByRole("dialog", { name: "Título" });
   return gatilho;
}

const esc = () =>
   fireEvent.keyDown(document.activeElement ?? document.body, {
      key: "Escape",
   });

function clicarEm(el: Element) {
   fireEvent.pointerDown(el, { pointerType: "mouse", button: 0 });
   fireEvent.mouseDown(el, { button: 0 });
   fireEvent.pointerUp(el, { pointerType: "mouse", button: 0 });
   fireEvent.mouseUp(el, { button: 0 });
   fireEvent.click(el);
}

const fora = () =>
   document.querySelector("[data-slot=dialog-content]")!.parentElement!;

describe("Dialog", () => {
   it("foco inicial vai ao ref e volta ao gatilho depois do Esc", async () => {
      render(<Janela />);
      const gatilho = await abrir();
      await waitFor(() =>
         expect(document.activeElement).toBe(screen.getByLabelText("campo"))
      );
      esc();
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await waitFor(() => expect(document.activeElement).toBe(gatilho));
   });

   it("clique fora e X fecham", async () => {
      render(<Janela />);
      await abrir();
      clicarEm(fora());
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await abrir();
      fireEvent.click(screen.getByRole("button", { name: "Fechar" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
   });

   it("dismissible={false}: Esc e clique fora não fecham, e não há X", async () => {
      const aoFechar = vi.fn();
      render(<Janela dismissible={false} aoFechar={aoFechar} />);
      await abrir();
      esc();
      clicarEm(fora());
      expect(aoFechar).not.toHaveBeenCalled();
      expect(screen.getByRole("dialog")).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Fechar" })).toBeNull();
   });

   it("clicar em algo por cima, como o aviso flutuante, não fecha", async () => {
      const aoFechar = vi.fn();
      render(<Janela aoFechar={aoFechar} />);
      await abrir();
      clicarEm(screen.getByText("aviso"));
      expect(aoFechar).not.toHaveBeenCalled();
   });
});
