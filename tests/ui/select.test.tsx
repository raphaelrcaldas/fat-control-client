// @vitest-environment jsdom

import { useState } from "react";
import { afterEach, describe, expect, it } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { MultiSelect, Select } from "@/components/ui/select";

afterEach(cleanup);

const opcoes = (n: number) =>
   Array.from({ length: n }, (_, i) => ({
      value: `v${i}`,
      label: `Opção ${i}`,
   }));

function Tela({ n, inicial = [] }: { n: number; inicial?: string[] }) {
   const [sel, setSel] = useState<string[]>(inicial);
   return (
      <MultiSelect
         label="Função"
         options={opcoes(n)}
         selected={sel}
         onChange={setSel}
      />
   );
}

const campo = () => screen.getByRole("combobox", { name: /^Função/ });

/** O item só aceita o clique que começou nele. */
function marcar(nome: string) {
   const item = screen.getByRole("option", { name: nome });
   fireEvent.pointerDown(item, { pointerType: "mouse" });
   fireEvent.mouseDown(item);
   fireEvent.click(item);
}

describe("MultiSelect", () => {
   it("marca várias sem fechar, e o nome acessível diz quais", async () => {
      render(<Tela n={3} />);
      fireEvent.click(campo());
      await screen.findByRole("option", { name: "Opção 0" });
      marcar("Opção 0");
      expect(campo().textContent).toBe("Opção 0");
      marcar("Opção 2");
      expect(campo().textContent).toBe("Função2");
      expect(campo().getAttribute("aria-label")).toBe(
         "Função, Opção 0, Opção 2"
      );
   });

   it("Limpar desmarca tudo", async () => {
      render(<Tela n={3} inicial={["v0", "v1"]} />);
      fireEvent.click(campo());
      fireEvent.click(await screen.findByText("Limpar"));
      expect(campo().textContent).toBe("Função");
      expect(screen.queryByText("Limpar")).toBeNull();
   });

   it("busca só em lista longa", async () => {
      const { unmount } = render(<Tela n={8} />);
      fireEvent.click(campo());
      await screen.findByRole("option", { name: "Opção 0" });
      expect(screen.queryByLabelText("Buscar em Função")).toBeNull();
      unmount();

      render(<Tela n={9} />);
      fireEvent.click(campo());
      fireEvent.change(await screen.findByLabelText("Buscar em Função"), {
         target: { value: "8" },
      });
      expect(screen.getAllByRole("option").map((o) => o.textContent)).toEqual([
         "Opção 8",
      ]);
      fireEvent.keyDown(screen.getByLabelText("Buscar em Função"), {
         key: "Enter",
      });
      expect(campo().textContent).toBe("Opção 8");
   });

   it("valor fora do catálogo aparece como veio", () => {
      render(<Tela n={2} inicial={["xx"]} />);
      expect(campo().textContent).toBe("xx");
   });

   // Sem o fundo próprio, o toque fora fecha a lista e a janela juntas. O jsdom
   // não sabe o que está sob o dedo: aqui só se garante que o fundo existe.
   it("tem fundo próprio só dentro de janela", async () => {
      const fundo = () => document.querySelector("[data-slot=select-backdrop]");
      const { unmount } = render(<Tela n={3} />);
      fireEvent.click(campo());
      await screen.findByRole("option", { name: "Opção 0" });
      expect(fundo()).toBeNull();
      unmount();

      render(
         <Dialog open onOpenChange={() => {}}>
            <DialogContent>
               <DialogTitle>Filtros</DialogTitle>
               <Tela n={3} />
            </DialogContent>
         </Dialog>
      );
      fireEvent.click(campo());
      await screen.findByRole("option", { name: "Opção 0" });
      expect(fundo()).not.toBeNull();
   });
});

describe("Select", () => {
   function Unico({ inicial = "" }: { inicial?: string }) {
      const [valor, setValor] = useState(inicial);
      return (
         <Select
            label="Função"
            options={opcoes(3)}
            value={valor}
            onChange={setValor}
         />
      );
   }

   it("escolher de novo troca a opção; Limpar esvazia", async () => {
      render(<Unico inicial="v0" />);
      expect(campo().textContent).toBe("Opção 0");
      fireEvent.click(campo());
      await screen.findByRole("option", { name: "Opção 2" });
      marcar("Opção 2");
      expect(campo().textContent).toBe("Opção 2");

      fireEvent.click(campo());
      fireEvent.click(await screen.findByText("Limpar"));
      expect(campo().textContent).toBe("Função");
      await waitFor(() => expect(screen.queryByRole("option")).toBeNull());
      expect(document.activeElement).toBe(campo());
   });

   it("valor fora do catálogo aparece como veio", () => {
      render(<Unico inicial="xx" />);
      expect(campo().textContent).toBe("xx");
   });
});
