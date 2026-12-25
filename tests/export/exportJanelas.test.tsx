// @vitest-environment jsdom

import { afterEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   renderHook,
   screen,
} from "@testing-library/react";
import { compareByAntiguidade } from "utils/sortByAntiguidade";
import { ExportCartDrawer } from "@/components/export/ExportCartDrawer";
import { ExportColumnsModal } from "@/components/export/ExportColumnsModal";
import { useExportCart } from "@/components/export/useExportCart";

type Militar = { id: number; ant: number };
const getId = (m: Militar) => m.id;
const porAntiguidade = (a: Militar, b: Militar) =>
   compareByAntiguidade({ posto: { ant: a.ant } }, { posto: { ant: b.ant } });

const push = vi.hoisted(() => vi.fn());
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push }) }));

afterEach(() => {
   cleanup();
   push.mockClear();
});

type Item = { id: number; nome: string };
const ITENS: Item[] = [
   { id: 1, nome: "ALFA" },
   { id: 2, nome: "BRAVO" },
   { id: 3, nome: "CHARLIE" },
];

function Gaveta() {
   const cart = useExportCart<Item>((i) => i.id);
   return (
      <>
         <button onClick={() => cart.addMany(ITENS)}>encher</button>
         <ExportCartDrawer
            show
            onClose={vi.fn()}
            cart={cart}
            getId={(i) => i.id}
            getLabel={(i) => ({ primary: i.nome })}
            onExport={vi.fn()}
         />
      </>
   );
}

const remover = (nome: string) =>
   screen.getByRole("button", { name: `Remover ${nome}` });

describe("gaveta dos selecionados", () => {
   it("remover leva o foco à linha vizinha e, na última, à gaveta", () => {
      render(<Gaveta />);
      fireEvent.click(screen.getByText("encher"));

      fireEvent.click(remover("BRAVO"));
      expect(document.activeElement).toBe(remover("CHARLIE"));
      fireEvent.click(remover("CHARLIE"));
      expect(document.activeElement).toBe(remover("ALFA"));
      fireEvent.click(remover("ALFA"));
      expect(document.activeElement).toBe(screen.getByRole("dialog"));
      expect(screen.getByText("Carrinho vazio")).not.toBeNull();
   });
});

describe("ordem da seleção", () => {
   const chamar = () =>
      renderHook(() => useExportCart(getId, porAntiguidade)).result;

   it("sai por antiguidade, com desempate pelo id, e não pela marcação", () => {
      const cart = chamar();
      const mais = (id: number, ant: number) => ({ id, ant });
      act(() => cart.current.toggle(mais(9, 2)));
      act(() => cart.current.addMany([mais(4, 7), mais(5, 1), mais(3, 2)]));
      expect(cart.current.items.map(getId)).toEqual([5, 3, 9, 4]);
   });
});

describe("janela de colunas", () => {
   it("Esc durante o arrasto solta a coluna; o seguinte fecha a janela", async () => {
      const onClose = vi.fn();
      render(
         <ExportColumnsModal
            show
            onClose={onClose}
            rows={ITENS}
            columns={["A", "B"].map((label) => ({
               key: label,
               label,
               required: true,
               get: (i: Item) => i.nome,
            }))}
            fileBaseName="itens"
            sheetName="Itens"
         />
      );
      const chip = document.querySelector<HTMLElement>("ul li")!;
      chip.focus();
      const erguido = () => chip.className.includes("border-dashed");
      // O dnd-kit so passa a escutar o teclado no ciclo seguinte.
      await act(async () => {
         fireEvent.keyDown(chip, { code: "Space", key: " " });
         await new Promise((ok) => setTimeout(ok, 0));
      });
      expect(erguido()).toBe(true);

      await act(async () => {
         fireEvent.keyDown(chip, { code: "Escape", key: "Escape" });
      });
      expect(erguido()).toBe(false);
      expect(onClose).not.toHaveBeenCalled();

      fireEvent.keyDown(chip, { code: "Escape", key: "Escape" });
      expect(onClose).toHaveBeenCalledTimes(1);
   });

   it("gerando não fecha; na falha avisa e continua aberta", async () => {
      let falhar = (_: Error) => {};
      const onClose = vi.fn();
      render(
         <ExportColumnsModal
            show
            onClose={onClose}
            rows={ITENS}
            columns={[
               {
                  key: "nome",
                  label: "Nome",
                  required: true,
                  hydrated: true,
                  get: (i: Item) => i.nome,
               },
            ]}
            fileBaseName="itens"
            sheetName="Itens"
            hydrate={() =>
               new Promise<Item[]>((_, rejeitar) => (falhar = rejeitar))
            }
         />
      );

      fireEvent.click(
         screen.getByRole("button", { name: "Exportar planilha" })
      );
      expect(screen.getByRole("button", { name: "Gerando…" })).not.toBeNull();
      expect(screen.queryByRole("button", { name: "Fechar" })).toBeNull();
      fireEvent.keyDown(document.activeElement!, { key: "Escape" });
      expect(onClose).not.toHaveBeenCalled();

      await act(async () => falhar(new Error("sem rede")));
      expect(push).toHaveBeenCalledWith(
         expect.objectContaining({ type: "error", message: "sem rede" })
      );
      expect(onClose).not.toHaveBeenCalled();
      fireEvent.keyDown(document.activeElement!, { key: "Escape" });
      expect(onClose).toHaveBeenCalledTimes(1);
   });
});
