// @vitest-environment jsdom

import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
   within,
} from "@testing-library/react";

const mocks = vi.hoisted(() => ({ push: vi.fn() }));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: mocks.push }),
}));

import OrfaosCleanupModal from "@/components/orfaos/OrfaosCleanupModal";

type Item = { id: number; nome: string };
const A: Item = { id: 1, nome: "ana" };
const B: Item = { id: 2, nome: "bia" };
const C: Item = { id: 3, nome: "caio" };

type Props = Parameters<typeof OrfaosCleanupModal<Item, { n: number }>>[0];

const modal = (over: Partial<Props> = {}): Props => ({
   show: true,
   onClose: vi.fn(),
   itens: [A, B, C],
   getId: (i) => i.id,
   getMilitar: (i) => ({ pg: "cb", nome: i.nome }),
   title: "Limpar",
   description: "Descrição.",
   onDelete: vi.fn().mockResolvedValue({ n: 1 }),
   isDeleting: false,
   resultMessage: (r) => ({ count: r.n, message: `${r.n} removido(s)` }),
   errorFallback: "Erro ao limpar",
   ...over,
});

const abrir = (over: Partial<Props> = {}) => {
   const props = modal(over);
   const { rerender } = render(<OrfaosCleanupModal {...props} />);
   return {
      props,
      mudar: (novo: Partial<Props>) =>
         rerender(<OrfaosCleanupModal {...props} {...novo} />),
   };
};
const caixa = (nome: string) =>
   screen.getByRole("checkbox", { name: `Selecionar ${nome}` });
const estado = (nome: string) => caixa(nome).getAttribute("aria-checked");
const excluir = () => screen.getByRole("button", { name: /^Excluir/ });
const clicarExcluir = () => act(async () => void fireEvent.click(excluir()));

beforeEach(() => vi.clearAllMocks());
afterEach(cleanup);

it("a linha inteira marca e desmarca; Excluir acompanha a contagem", () => {
   abrir();
   expect(excluir().hasAttribute("disabled")).toBe(true);
   screen.getByText("0 de 3 selecionados");

   fireEvent.click(screen.getByText("bia"));
   expect(estado("CB BIA")).toBe("true");
   screen.getByText("1 de 3 selecionado");
   screen.getByRole("button", { name: "Excluir (1)" });

   fireEvent.click(caixa("CB BIA"));
   expect(estado("CB BIA")).toBe("false");
});

it("'Selecionar todos' fica parcial, marca tudo e desmarca tudo", () => {
   abrir();
   fireEvent.click(caixa("CB ANA"));
   expect(estado("todos")).toBe("mixed");
   fireEvent.click(caixa("todos"));
   expect(estado("todos")).toBe("true");
   expect(estado("CB CAIO")).toBe("true");
   fireEvent.click(caixa("todos"));
   screen.getByText("0 de 3 selecionados");
});

it("marcado que sai da lista não conta nem é enviado", async () => {
   const { props, mudar } = abrir();
   fireEvent.click(caixa("CB ANA"));
   fireEvent.click(caixa("CB BIA"));
   mudar({ itens: [C, A] });
   screen.getByText("1 de 2 selecionado");
   fireEvent.click(caixa("CB CAIO"));
   expect(estado("todos")).toBe("true");
   await clicarExcluir();
   expect(props.onDelete).toHaveBeenCalledWith([3, 1]);
});

it("mostra os itens na ordem recebida, com trigrama e colunas", () => {
   abrir({
      itens: [C, A],
      getMilitar: (i) => ({ pg: "cb", nome: i.nome, trig: "xyz" }),
      columns: [{ header: "Qtd", numeric: true, cell: (i) => `q${i.id}` }],
   });
   expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "cb caio (xyz)Qtd: q3",
      "cb ana (xyz)Qtd: q1",
   ]);
   expect(caixa("CB ANA (XYZ)")).toBeTruthy();
   expect(screen.getByTitle("CB ANA (XYZ)")).toBeTruthy();
});

it("o resumo toma o lugar da contagem e só soma quem está na lista", () => {
   const summary = (sel: Item[]) => `${sel.length} no resumo`;
   const { mudar } = abrir({ summary });
   screen.getByText("0 de 3 selecionados");
   fireEvent.click(caixa("CB ANA"));
   fireEvent.click(caixa("CB BIA"));
   expect(screen.getByText("2 no resumo").getAttribute("aria-live")).toBe(
      "polite"
   );
   mudar({ itens: [A, C] });
   screen.getByText("1 no resumo");
});

it("abre com o foco no Cancelar", async () => {
   abrir();
   await waitFor(() =>
      expect(document.activeElement?.textContent).toBe("Cancelar")
   );
});

it("a janela é descrita pelo texto e pelo aviso de que não há volta", () => {
   abrir();
   const id = screen.getByRole("dialog").getAttribute("aria-describedby")!;
   expect(document.getElementById(id)?.textContent).toBe(
      "Descrição. Esta ação não pode ser desfeita."
   );
});

it("a seleção zera ao fechar", () => {
   const { props, mudar } = abrir();
   fireEvent.click(caixa("CB ANA"));
   fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
   expect(props.onClose).toHaveBeenCalledTimes(1);
   mudar({ show: false });
   mudar({ show: true });
   screen.getByText("0 de 3 selecionados");
});

it("esvaziar com a janela aberta deixa só o Fechar, já em foco", async () => {
   const { props, mudar } = abrir();
   act(() => caixa("CB ANA").focus());
   mudar({ itens: [] });
   const janela = screen.getByRole("dialog");
   const id = janela.getAttribute("aria-describedby")!;
   expect(document.getElementById(id)?.textContent).toBe(
      "Nenhum registro pendente."
   );
   expect(screen.queryByRole("checkbox")).toBeNull();
   expect(screen.queryByRole("button", { name: /^Excluir/ })).toBeNull();
   expect(screen.queryByText(/de 0/)).toBeNull();

   const fechar = within(janela).getByText("Fechar");
   await act(() => new Promise((r) => setTimeout(r, 100)));
   expect(document.activeElement).toBe(fechar);
   fireEvent.click(fechar);
   expect(props.onClose).toHaveBeenCalledTimes(1);
});

it("durante a exclusão nada fecha nem muda a seleção", () => {
   const { props } = abrir({ isDeleting: true });
   const enviando = screen.getByRole("button", { name: /Excluindo…/ });
   expect(enviando.getAttribute("aria-busy")).toBe("true");
   fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
   fireEvent.keyDown(document.body, { key: "Escape" });
   expect(props.onClose).not.toHaveBeenCalled();
   fireEvent.click(screen.getByText("ana"));
   expect(estado("CB ANA")).toBe("false");
});

it("clique duplo em Excluir envia uma vez; depois da falha, envia de novo", async () => {
   let falhar!: (e: Error) => void;
   const onDelete = vi.fn(() => new Promise<never>((_, r) => (falhar = r)));
   const { props } = abrir({ onDelete });
   fireEvent.click(caixa("CB ANA"));
   await clicarExcluir();
   await clicarExcluir();
   expect(onDelete).toHaveBeenCalledTimes(1);

   await act(async () => falhar(new Error("Falhou no servidor")));
   expect(mocks.push).toHaveBeenCalledWith({
      message: "Falhou no servidor",
      type: "error",
   });
   // A janela segue aberta, com a seleção, para tentar outra vez.
   expect(props.onClose).not.toHaveBeenCalled();
   screen.getByText("1 de 3 selecionado");
   await clicarExcluir();
   expect(onDelete).toHaveBeenCalledTimes(2);
});

it("sucesso avisa, zera a seleção e fecha", async () => {
   const { props } = abrir({ onDelete: vi.fn().mockResolvedValue({ n: 2 }) });
   fireEvent.click(caixa("CB ANA"));
   await clicarExcluir();
   expect(props.onDelete).toHaveBeenCalledWith([1]);
   expect(mocks.push).toHaveBeenCalledWith({
      message: "2 removido(s)",
      type: "success",
   });
   expect(props.onClose).toHaveBeenCalledTimes(1);
   await waitFor(() => screen.getByText("0 de 3 selecionados"));
});

it("nada removido: informa e mantém a janela aberta", async () => {
   const { props } = abrir({ onDelete: vi.fn().mockResolvedValue({ n: 0 }) });
   fireEvent.click(caixa("CB ANA"));
   await clicarExcluir();
   expect(mocks.push).toHaveBeenCalledWith(
      expect.objectContaining({
         type: "info",
         message: expect.stringMatching(/^Nada foi removido/),
      })
   );
   expect(props.onClose).not.toHaveBeenCalled();
});

it("erro sem mensagem usa o texto da tela", async () => {
   abrir({ onDelete: vi.fn().mockRejectedValue("boom") });
   fireEvent.click(caixa("CB ANA"));
   await clicarExcluir();
   expect(mocks.push).toHaveBeenCalledWith({
      message: "Erro ao limpar",
      type: "error",
   });
});
