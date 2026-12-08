// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   within,
} from "@testing-library/react";

const mocks = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: mocks.push }),
}));

import OrfaosCleanupModal from "@/components/orfaos/OrfaosCleanupModal";

interface Item {
   id: number;
   nome: string;
}

const A: Item = { id: 1, nome: "ana" };
const B: Item = { id: 2, nome: "bia" };
const C: Item = { id: 3, nome: "caio" };

type Props = Parameters<typeof OrfaosCleanupModal<Item, { n: number }>>[0];

function modal(over: Partial<Props> = {}) {
   const props: Props = {
      show: true,
      onClose: vi.fn(),
      itens: [A, B, C],
      getId: (i) => i.id,
      getLabel: (i) => `cb ${i.nome}`,
      title: "Limpar",
      description: "Descrição",
      onDelete: vi.fn().mockResolvedValue({ n: 1 }),
      isDeleting: false,
      resultMessage: (r) => ({ count: r.n, message: `${r.n} removido(s)` }),
      errorFallback: "Erro ao limpar",
      ...over,
   };
   return props;
}

// jsdom não aplica media query: as duas apresentações (tabela `hidden
// sm:block` e cartões `sm:hidden`) existem no DOM; os helpers miram a tabela.
const tabela = () => within(screen.getByRole("table"));
const cartoes = () => within(screen.getByRole("list"));
const box = (nome: string) =>
   tabela().getByRole("checkbox", { name: `Selecionar ${nome}` });
const todos = () =>
   tabela().getByRole("checkbox", { name: "Selecionar todos" });
const excluir = () => screen.getByRole("button", { name: /^Excluir/ });

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

describe("OrfaosCleanupModal: seleção", () => {
   it("selecionar um habilita Excluir e conta 1 de 3", () => {
      render(<OrfaosCleanupModal {...modal()} />);
      expect(excluir().hasAttribute("disabled")).toBe(true);
      fireEvent.click(box("cb ana"));
      expect(screen.getByText("1 de 3 selecionado")).toBeTruthy();
      expect(excluir().hasAttribute("disabled")).toBe(false);
   });

   it("selecionar todos e desmarcar todos", () => {
      render(<OrfaosCleanupModal {...modal()} />);
      fireEvent.click(todos());
      expect(screen.getByText("3 de 3 selecionados")).toBeTruthy();
      expect((todos() as HTMLInputElement).checked).toBe(true);
      fireEvent.click(todos());
      expect(screen.getByText("0 de 3 selecionados")).toBeTruthy();
      expect((todos() as HTMLInputElement).checked).toBe(false);
   });

   it("clicar na linha alterna a seleção", () => {
      render(<OrfaosCleanupModal {...modal()} />);
      fireEvent.click(tabela().getByText("cb bia"));
      expect((box("cb bia") as HTMLInputElement).checked).toBe(true);
      fireEvent.click(tabela().getByText("cb bia"));
      expect((box("cb bia") as HTMLInputElement).checked).toBe(false);
   });

   it("id selecionado que sai de itens não é enviado e 'todos' reflete a pertença", async () => {
      const props = modal();
      const { rerender } = render(<OrfaosCleanupModal {...props} />);
      fireEvent.click(box("cb ana"));
      fireEvent.click(box("cb bia"));
      // refetch: bia saiu da lista
      rerender(<OrfaosCleanupModal {...props} itens={[A, C]} />);
      expect(screen.getByText("1 de 2 selecionado")).toBeTruthy();
      expect((todos() as HTMLInputElement).checked).toBe(false);
      fireEvent.click(box("cb caio"));
      expect((todos() as HTMLInputElement).checked).toBe(true);
      await act(async () => {
         fireEvent.click(excluir());
      });
      expect(props.onDelete).toHaveBeenCalledWith([1, 3]);
   });

   it("selecionar todos fica indeterminado com seleção parcial", () => {
      render(<OrfaosCleanupModal {...modal()} />);
      expect((todos() as HTMLInputElement).indeterminate).toBe(false);
      fireEvent.click(box("cb ana"));
      expect((todos() as HTMLInputElement).indeterminate).toBe(true);
      fireEvent.click(box("cb bia"));
      fireEvent.click(box("cb caio"));
      expect((todos() as HTMLInputElement).indeterminate).toBe(false);
      expect((todos() as HTMLInputElement).checked).toBe(true);
   });

   it("o rótulo do botão traz N por pertença a itens", () => {
      const props = modal();
      const { rerender } = render(<OrfaosCleanupModal {...props} />);
      expect(screen.getByRole("button", { name: "Excluir" })).toBeTruthy();
      fireEvent.click(box("cb ana"));
      fireEvent.click(box("cb bia"));
      expect(screen.getByRole("button", { name: "Excluir (2)" })).toBeTruthy();
      rerender(<OrfaosCleanupModal {...props} itens={[A, C]} />);
      expect(screen.getByRole("button", { name: "Excluir (1)" })).toBeTruthy();
   });

   it("a seleção é por id, não por posição, em qualquer ordem da lista", async () => {
      const props = modal({ itens: [C, A, B] });
      render(<OrfaosCleanupModal {...props} />);
      fireEvent.click(box("cb caio"));
      fireEvent.click(box("cb ana"));
      expect(screen.getByText("2 de 3 selecionados")).toBeTruthy();
      await act(async () => {
         fireEvent.click(excluir());
      });
      expect(props.onDelete).toHaveBeenCalledWith([3, 1]);
   });

   it("a seleção zera ao fechar e reabrir", () => {
      const props = modal();
      const { rerender } = render(<OrfaosCleanupModal {...props} />);
      fireEvent.click(box("cb ana"));
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(props.onClose).toHaveBeenCalledTimes(1);
      rerender(<OrfaosCleanupModal {...props} show={false} />);
      rerender(<OrfaosCleanupModal {...props} show />);
      expect(screen.getByText("0 de 3 selecionados")).toBeTruthy();
      expect((box("cb ana") as HTMLInputElement).checked).toBe(false);
   });

   it("a seleção zera também depois de excluir com sucesso", async () => {
      const props = modal({ onDelete: vi.fn().mockResolvedValue({ n: 1 }) });
      const { rerender } = render(<OrfaosCleanupModal {...props} />);
      fireEvent.click(box("cb ana"));
      await act(async () => {
         fireEvent.click(excluir());
      });
      expect(props.onClose).toHaveBeenCalledTimes(1);
      rerender(<OrfaosCleanupModal {...props} show={false} />);
      rerender(<OrfaosCleanupModal {...props} show />);
      expect(screen.getByText("0 de 3 selecionados")).toBeTruthy();
   });

   it("a seleção sobrevive a uma exclusão que falha (modal segue aberto)", async () => {
      const props = modal({
         onDelete: vi.fn().mockRejectedValue(new Error("x")),
      });
      render(<OrfaosCleanupModal {...props} />);
      fireEvent.click(box("cb ana"));
      await act(async () => {
         fireEvent.click(excluir());
      });
      expect(screen.getByText("1 de 3 selecionado")).toBeTruthy();
   });
});

describe("OrfaosCleanupModal: ordem e rótulo", () => {
   // Ordem de antiguidade da API (não alfabética): o modal não reordena.
   const ordem = [C, A, { id: 4, nome: "érico" }, B];
   const esperado = ["cb caio", "cb ana", "cb érico", "cb bia"];
   const nomes = (r: HTMLElement[]) =>
      r
         .map((el) => el.getAttribute("aria-label") as string)
         .filter((n) => n !== "Selecionar todos")
         .map((n) => n.replace("Selecionar ", ""));

   it("exibe os itens na ordem recebida, na tabela e nos cartões", () => {
      render(<OrfaosCleanupModal {...modal({ itens: ordem })} />);
      expect(nomes(tabela().getAllByRole("checkbox"))).toEqual(esperado);
      expect(nomes(cartoes().getAllByRole("checkbox"))).toEqual(esperado);
   });

   it("uma nova ordem da API reflete na hora", () => {
      const props = modal({ itens: [A, B, C] });
      const { rerender } = render(<OrfaosCleanupModal {...props} />);
      rerender(<OrfaosCleanupModal {...props} itens={[C, B, A]} />);
      expect(nomes(tabela().getAllByRole("checkbox"))).toEqual([
         "cb caio",
         "cb bia",
         "cb ana",
      ]);
   });

   it("renderLabel aparece na célula e no cartão; title e aria-label vêm de getLabel", () => {
      render(
         <OrfaosCleanupModal
            {...modal({
               getLabel: (i) => `cb ${i.nome} (trg)`,
               renderLabel: (i) => (
                  <span data-testid={`rl-${i.id}`}>nome {i.nome}</span>
               ),
            })}
         />
      );
      const naTabela = tabela().getByTestId("rl-1");
      expect(naTabela.textContent).toBe("nome ana");
      expect(naTabela.closest("[title]")?.getAttribute("title")).toBe(
         "cb ana (trg)"
      );
      expect(cartoes().getByTestId("rl-1").textContent).toBe("nome ana");
      expect(box("cb ana (trg)")).toBeTruthy();
      expect(
         cartoes().getByRole("checkbox", { name: "Selecionar cb ana (trg)" })
      ).toBeTruthy();
   });

   it("sem renderLabel, a célula mostra getLabel e leva o mesmo title", () => {
      render(<OrfaosCleanupModal {...modal()} />);
      const celula = tabela().getByText("cb ana");
      expect(celula.getAttribute("title")).toBe("cb ana");
   });
});

describe("OrfaosCleanupModal: lista vazia", () => {
   it("sem itens, mostra o estado vazio e some tabela, cartões e contador", () => {
      render(<OrfaosCleanupModal {...modal({ itens: [] })} />);
      expect(screen.getByText("Nenhum registro pendente.")).toBeTruthy();
      expect(screen.queryByRole("table")).toBeNull();
      expect(screen.queryByRole("list")).toBeNull();
      expect(screen.queryByText(/de 0/)).toBeNull();
   });

   it("no estado vazio, a descrição e o aviso somem e o rodapé só tem Fechar, que fecha", () => {
      const props = modal({ itens: [] });
      render(<OrfaosCleanupModal {...props} />);
      expect(screen.queryByText("Descrição")).toBeNull();
      expect(screen.queryByText("Esta ação não pode ser desfeita.")).toBeNull();
      expect(screen.queryByRole("button", { name: "Cancelar" })).toBeNull();
      expect(screen.queryByRole("button", { name: /^Excluir/ })).toBeNull();
      const dialogo = screen.getByRole("dialog");
      const id = dialogo.getAttribute("aria-describedby");
      expect(document.getElementById(id as string)?.textContent).toBe(
         "Nenhum registro pendente."
      );
      const fechar = screen
         .getAllByRole("button")
         .filter((b) => b.textContent === "Fechar");
      expect(fechar).toHaveLength(1);
      fireEvent.click(fechar[0]);
      expect(props.onClose).toHaveBeenCalledTimes(1);
   });

   it("com itens, descrição, aviso, Cancelar e Excluir continuam e não há Fechar", () => {
      render(<OrfaosCleanupModal {...modal()} />);
      expect(screen.getByText("Descrição")).toBeTruthy();
      expect(screen.getByText("Esta ação não pode ser desfeita.")).toBeTruthy();
      expect(screen.getByRole("button", { name: "Cancelar" })).toBeTruthy();
      expect(excluir().hasAttribute("disabled")).toBe(true);
      expect(screen.queryByRole("button", { name: "Fechar" })).toBeNull();
   });

   it("enquanto há itens, o estado vazio não aparece", () => {
      render(<OrfaosCleanupModal {...modal()} />);
      expect(screen.queryByText("Nenhum registro pendente.")).toBeNull();
   });

   it("esvaziar com o modal aberto troca a lista pelo estado vazio e tira Excluir", () => {
      const props = modal();
      const { rerender } = render(<OrfaosCleanupModal {...props} />);
      fireEvent.click(box("cb ana"));
      expect(excluir().hasAttribute("disabled")).toBe(false);
      rerender(<OrfaosCleanupModal {...props} itens={[]} />);
      expect(screen.getByText("Nenhum registro pendente.")).toBeTruthy();
      expect(screen.queryByRole("button", { name: /^Excluir/ })).toBeNull();
      expect(props.onDelete).not.toHaveBeenCalled();
   });
});

describe("OrfaosCleanupModal: foco ao esvaziar", () => {
   it("esvaziar a lista com o foco num checkbox leva o foco ao Fechar e o mantém", async () => {
      const props = modal();
      const { rerender } = render(<OrfaosCleanupModal {...props} />);
      act(() => box("cb ana").focus());
      expect(document.activeElement).toBe(box("cb ana"));
      rerender(<OrfaosCleanupModal {...props} itens={[]} />);
      const fechar = screen.getByRole("button", { name: "Fechar" });
      expect(document.activeElement).toBe(fechar);
      // O gerenciador de foco do modal reenfileira o foco inicial num frame.
      await act(async () => {
         await new Promise((r) => setTimeout(r, 100));
      });
      expect(document.activeElement).toBe(fechar);
   });
});

describe("OrfaosCleanupModal: celular (cartões)", () => {
   it("a seleção é compartilhada entre cartões e tabela", () => {
      render(<OrfaosCleanupModal {...modal()} />);
      fireEvent.click(
         cartoes().getByRole("checkbox", { name: "Selecionar cb bia" })
      );
      expect((box("cb bia") as HTMLInputElement).checked).toBe(true);
      fireEvent.click(box("cb bia"));
      expect(
         (
            cartoes().getByRole("checkbox", {
               name: "Selecionar cb bia",
            }) as HTMLInputElement
         ).checked
      ).toBe(false);
   });

   it("há 'Selecionar todos' acima da lista e colunas extras como 'Header: valor'", () => {
      render(
         <OrfaosCleanupModal
            {...modal({
               columns: [
                  { header: "Qtd", cell: (i) => `q${i.id}` },
                  { header: "Obs", cell: (i) => `o${i.id}` },
               ],
            })}
         />
      );
      const todosCel = screen
         .getAllByRole("checkbox", { name: "Selecionar todos" })
         .find((el) => !el.closest("table")) as HTMLInputElement;
      fireEvent.click(todosCel);
      expect((box("cb caio") as HTMLInputElement).checked).toBe(true);
      const item = cartoes().getAllByRole("listitem")[0];
      expect(item.textContent).toContain("Qtd: q1");
      expect(item.textContent).toContain("Obs: o1");
      expect(item.textContent).not.toContain("·");
   });
});

describe("OrfaosCleanupModal: rodapé e descrição", () => {
   it("a descrição avisa que a ação é irreversível e rotula o diálogo", () => {
      render(<OrfaosCleanupModal {...modal()} />);
      expect(screen.getByText("Esta ação não pode ser desfeita.")).toBeTruthy();
      const dialogo = screen.getByRole("dialog");
      const id = dialogo.getAttribute("aria-describedby");
      expect(id).toBeTruthy();
      expect(document.getElementById(id as string)?.textContent).toContain(
         "Descrição"
      );
   });

   it("o contador é região live e concorda no singular e no plural", () => {
      render(<OrfaosCleanupModal {...modal({ itens: [A] })} />);
      const contador = screen.getByText("0 de 1 selecionados");
      expect(contador.getAttribute("aria-live")).toBe("polite");
      fireEvent.click(box("cb ana"));
      expect(screen.getByText("1 de 1 selecionado")).toBeTruthy();
   });

   it("summary substitui o contador visível e mantém o X de Y para leitor de tela", () => {
      const summary = vi.fn((sel: Item[]) => `${sel.length} pessoas somadas`);
      render(<OrfaosCleanupModal {...modal({ summary })} />);
      expect(screen.getByText("0 de 3 selecionados")).toBeTruthy();
      fireEvent.click(box("cb ana"));
      fireEvent.click(box("cb bia"));
      expect(screen.getByText(/2 pessoas somadas/)).toBeTruthy();
      expect(summary).toHaveBeenLastCalledWith([A, B]);
      // O "X de Y" segue no DOM para o leitor de tela, mas já não é o contador.
      expect(screen.getByText(/2 de 3 selecionados/)).toBeTruthy();
      expect(screen.queryByText("2 de 3 selecionados")).toBeNull();
   });

   it("o resumo só conta quem ainda está na lista", () => {
      const summary = (sel: Item[]) => `${sel.length} no resumo`;
      const props = modal({ summary });
      const { rerender } = render(<OrfaosCleanupModal {...props} />);
      fireEvent.click(box("cb ana"));
      fireEvent.click(box("cb bia"));
      rerender(<OrfaosCleanupModal {...props} itens={[A, C]} />);
      expect(screen.getByText(/1 no resumo/)).toBeTruthy();
   });
});

describe("OrfaosCleanupModal: exclusão em voo", () => {
   it("Cancelar fica desabilitado e não chama onClose; Excluir mostra Excluindo…", () => {
      const props = modal({ isDeleting: true });
      render(<OrfaosCleanupModal {...props} />);
      const cancelar = screen.getByRole("button", { name: "Cancelar" });
      expect(cancelar.hasAttribute("disabled")).toBe(true);
      fireEvent.click(cancelar);
      expect(props.onClose).not.toHaveBeenCalled();
      const btn = screen.getByRole("button", { name: /Excluindo…/ });
      expect(btn.getAttribute("aria-busy")).toBe("true");
      expect(btn.hasAttribute("disabled")).toBe(true);
   });

   it("fora de voo, Cancelar chama onClose", () => {
      const props = modal();
      render(<OrfaosCleanupModal {...props} />);
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
      expect(props.onClose).toHaveBeenCalledTimes(1);
   });

   it("checkboxes ficam desabilitados e a linha não alterna", () => {
      render(<OrfaosCleanupModal {...modal({ isDeleting: true })} />);
      expect(box("cb ana").hasAttribute("disabled")).toBe(true);
      fireEvent.click(tabela().getByText("cb ana"));
      expect((box("cb ana") as HTMLInputElement).checked).toBe(false);
   });
});

describe("OrfaosCleanupModal: resultado", () => {
   it("count 0 dá toast info e mantém o modal aberto", async () => {
      const props = modal({
         onDelete: vi.fn().mockResolvedValue({ n: 0 }),
      });
      render(<OrfaosCleanupModal {...props} />);
      fireEvent.click(box("cb ana"));
      await act(async () => {
         fireEvent.click(excluir());
      });
      expect(mocks.push).toHaveBeenCalledWith(
         expect.objectContaining({
            message:
               "Nada foi removido: os itens selecionados já não estavam pendentes. A lista foi atualizada.",
            type: "info",
         })
      );
      expect(props.onClose).not.toHaveBeenCalled();
   });

   it("count > 0 dá toast success com a mensagem e fecha", async () => {
      const props = modal({
         onDelete: vi.fn().mockResolvedValue({ n: 2 }),
      });
      render(<OrfaosCleanupModal {...props} />);
      fireEvent.click(box("cb ana"));
      await act(async () => {
         fireEvent.click(excluir());
      });
      expect(props.onDelete).toHaveBeenCalledWith([1]);
      expect(mocks.push).toHaveBeenCalledWith({
         message: "2 removido(s)",
         type: "success",
      });
      expect(props.onClose).toHaveBeenCalledTimes(1);
   });

   it("erro dá toast error com a mensagem e não fecha", async () => {
      const props = modal({
         onDelete: vi.fn().mockRejectedValue(new Error("Falhou no servidor")),
      });
      render(<OrfaosCleanupModal {...props} />);
      fireEvent.click(box("cb ana"));
      await act(async () => {
         fireEvent.click(excluir());
      });
      expect(mocks.push).toHaveBeenCalledWith({
         title: "Erro",
         message: "Falhou no servidor",
         type: "error",
      });
      expect(props.onClose).not.toHaveBeenCalled();
   });

   it("erro que não é Error usa errorFallback", async () => {
      const props = modal({ onDelete: vi.fn().mockRejectedValue("boom") });
      render(<OrfaosCleanupModal {...props} />);
      fireEvent.click(box("cb ana"));
      await act(async () => {
         fireEvent.click(excluir());
      });
      expect(mocks.push).toHaveBeenCalledWith(
         expect.objectContaining({ message: "Erro ao limpar", type: "error" })
      );
   });
});

describe("OrfaosCleanupModal: colunas", () => {
   it("mostra o cabeçalho e a célula de cada coluna extra, e o cabeçalho do rótulo", () => {
      render(
         <OrfaosCleanupModal
            {...modal({
               labelHeader: "Tripulante",
               columns: [
                  { header: "Qtd", numeric: true, cell: (i) => `q${i.id}` },
                  { header: "Obs", cell: (i) => `o${i.id}` },
               ],
            })}
         />
      );
      const t = tabela();
      expect(t.getByText("Tripulante")).toBeTruthy();
      expect(t.getByText("Qtd")).toBeTruthy();
      expect(t.getByText("Obs")).toBeTruthy();
      expect(t.getByText("q2")).toBeTruthy();
      expect(t.getByText("o3")).toBeTruthy();
   });

   it("no cartão, a coluna com conteúdo composto vira uma linha 'Header: valor'", () => {
      render(
         <OrfaosCleanupModal
            {...modal({
               columns: [
                  {
                     header: "Banco",
                     cell: (i) => (
                        <>
                           banco {i.id} <span>(748)</span>
                        </>
                     ),
                  },
               ],
            })}
         />
      );
      expect(cartoes().getAllByRole("listitem")[0].textContent).toContain(
         "Banco: banco 1 (748)"
      );
   });
});
