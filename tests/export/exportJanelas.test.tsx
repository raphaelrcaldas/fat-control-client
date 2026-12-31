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
   compareByAntiguidade({ antiguidade: a.ant }, { antiguidade: b.ant });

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
   const titulos = () =>
      screen.getAllByRole("columnheader").map((th) => th.textContent);
   const mover = (label: string) =>
      screen.getByRole("button", {
         name: new RegExp(`^Mover ${label} com as setas`),
      });
   const abrir = () => {
      const onClose = vi.fn();
      render(
         <ExportColumnsModal
            show
            onClose={onClose}
            rows={ITENS}
            columns={["A", "B", "C", "D"].map((label, i) => ({
               key: label,
               label,
               required: i < 2,
               group: "Grupo",
               get: (item: Item) => item.nome,
            }))}
            fileBaseName="itens"
            sheetName="Itens"
         />
      );
      return onClose;
   };

   it("a caixa do grupo marca e desmarca todas, com estado parcial", () => {
      abrir();
      const grupo = screen.getByRole("checkbox", { name: /Grupo/ });
      fireEvent.click(screen.getByRole("checkbox", { name: "C" }));
      expect(grupo.getAttribute("aria-checked")).toBe("mixed");
      fireEvent.click(grupo);
      expect(titulos()).toEqual(["A", "B", "C", "D"]);
      fireEvent.click(grupo);
      expect(titulos()).toEqual(["A", "B"]);
   });

   it("as setas mudam a ordem e mantêm o foco no título", () => {
      HTMLElement.prototype.scrollIntoView = vi.fn();
      abrir();
      mover("B").focus();
      fireEvent.keyDown(mover("B"), { key: "ArrowLeft", altKey: true });
      expect(titulos()).toEqual(["A", "B"]);
      fireEvent.keyDown(mover("B"), { key: "ArrowLeft" });
      expect(titulos()).toEqual(["B", "A"]);
      expect(mover("B").getAttribute("aria-label")).toMatch(/1 de 2$/);
      expect(document.activeElement).toBe(mover("B"));
      fireEvent.keyDown(mover("B"), { key: "ArrowLeft" });
      expect(titulos()).toEqual(["B", "A"]);
   });

   it("o × tira só coluna opcional e leva o foco à vizinha", () => {
      abrir();
      fireEvent.click(screen.getByRole("checkbox", { name: /Grupo/ }));
      const tirar = (label: string) =>
         screen.queryByRole("button", { name: `Tirar ${label}` });
      expect(tirar("A")).toBeNull();

      fireEvent.click(tirar("C")!);
      expect(titulos()).toEqual(["A", "B", "D"]);
      expect(document.activeElement).toBe(tirar("D"));
      fireEvent.click(tirar("D")!);
      expect(document.activeElement).toBe(
         screen.getByRole("region", { name: "Como a planilha vai sair" })
      );
   });

   it("Esc durante o arrasto solta a coluna; o seguinte fecha a janela", async () => {
      const onClose = abrir();
      const th = mover("A").closest("th")!;
      const erguida = () => th.className.includes("z-10");
      await act(async () => {
         fireEvent.mouseDown(mover("A"), { button: 0, clientX: 0 });
         fireEvent.mouseMove(document, { clientX: 30 });
      });
      expect(erguida()).toBe(true);

      await act(async () => {
         fireEvent.keyDown(mover("A"), { code: "Escape", key: "Escape" });
      });
      expect(erguida()).toBe(false);
      expect(onClose).not.toHaveBeenCalled();

      fireEvent.keyDown(mover("A"), { code: "Escape", key: "Escape" });
      expect(onClose).toHaveBeenCalledTimes(1);
      // O dnd-kit engole cliques por 50ms depois de um arrasto.
      await new Promise((ok) => setTimeout(ok, 60));
   });

   it("fecha na hora; a falha oferece repetir o mesmo pedido", async () => {
      let falhar = (_: Error) => {};
      const onClose = vi.fn();
      const hydrate = vi.fn(
         () => new Promise<Item[]>((_, rejeitar) => (falhar = rejeitar))
      );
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
            hydrate={hydrate}
         />
      );

      fireEvent.click(
         screen.getByRole("button", { name: "Exportar planilha" })
      );
      expect(onClose).toHaveBeenCalledTimes(1);
      const andamento = push.mock.lastCall![0];
      expect(andamento.type).toBe("loading");

      await act(async () => falhar(new Error("sem rede")));
      const falha = push.mock.lastCall![0];
      expect(falha).toMatchObject({
         key: andamento.key,
         type: "error",
         message: "sem rede",
      });

      act(() => void falha.acao.onClick());
      const segunda = push.mock.lastCall![0];
      expect(segunda.type).toBe("loading");
      expect(hydrate).toHaveBeenCalledTimes(2);
      // Mesmo nome de arquivo, avisos separados.
      expect(segunda.key).not.toBe(andamento.key);
   });
});
