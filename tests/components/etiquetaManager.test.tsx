// @vitest-environment jsdom

/** Janela de etiquetas: catálogo que muda com ela aberta, e os estados dele. */

import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import type { ComponentProps } from "react";

const push = vi.hoisted(() => vi.fn());
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push }) }));

import { EtiquetaManager } from "@/components/etiqueta/EtiquetaManager";
import { PALETA, corSugerida } from "@/components/etiqueta/paletaEtiquetas";

const ALFA = { id: 1, nome: "ALFA", cor: "#aa0000", descricao: "Primeira" };
const BRAVO = { id: 2, nome: "BRAVO", cor: "#00aa00" };

const janela = (props: Partial<ComponentProps<typeof EtiquetaManager>>) => (
   <EtiquetaManager
      onClose={() => {}}
      labels={[ALFA, BRAVO]}
      onRetry={() => {}}
      podeCriar
      podeEditar
      podeExcluir
      criar={async () => {}}
      atualizar={async () => {}}
      excluir={async () => {}}
      salvando={false}
      excluindo={false}
      avisoExclusao=""
      {...props}
   />
);
const botao = (name: string) => screen.queryByRole("button", { name });
const nome = () => screen.getByLabelText<HTMLInputElement>("Nome");

beforeEach(() => {
   // O jsdom não implementa.
   Element.prototype.scrollIntoView = () => {};
});
afterEach(cleanup);

it("etiqueta excluída por outra pessoa durante a edição mantém o digitado", () => {
   const onClose = vi.fn();
   const { rerender } = render(janela({ onClose }));
   fireEvent.click(botao("Editar etiqueta ALFA")!);
   fireEvent.change(nome(), { target: { value: "alfa 2" } });
   rerender(janela({ onClose, labels: [BRAVO] }));

   expect(nome().value).toBe("ALFA 2");
   fireEvent.click(screen.getByText("Fechar"));
   screen.getByText("Descartar alterações?");
   expect(onClose).not.toHaveBeenCalled();
});

it("com o envio pendente, o foco só volta depois que ele termina", async () => {
   let terminar = () => {};
   const criar = () => new Promise<void>((ok) => (terminar = ok));
   const { rerender } = render(janela({ criar }));
   await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("dialog"))
   );
   fireEvent.click(botao("Nova etiqueta")!);
   fireEvent.change(nome(), { target: { value: "eco" } });
   fireEvent.submit(nome().closest("form")!);
   rerender(janela({ criar, salvando: true }));
   terminar();
   await waitFor(() => expect(screen.queryByLabelText("Nome")).toBeNull());
   rerender(janela({ criar }));
   await waitFor(() =>
      expect(document.activeElement).toBe(botao("Nova etiqueta"))
   );
});

it("descartar a edição abre a nova, vazia", async () => {
   render(janela({}));
   fireEvent.click(botao("Editar etiqueta ALFA")!);
   fireEvent.change(nome(), { target: { value: "alfa 2" } });
   fireEvent.click(botao("Nova etiqueta")!);
   fireEvent.click(await screen.findByText("Descartar"));
   expect(nome().value).toBe("");
});

it("carga, erro e vazio, também com a criação aberta", () => {
   const onRetry = vi.fn();
   const { rerender } = render(janela({ labels: [], labelsLoading: true }));
   screen.getByText("Carregando etiquetas…");
   expect(screen.queryByText("0 etiquetas")).toBeNull();

   rerender(janela({ labels: [], labelsError: true, onRetry }));
   fireEvent.click(botao("Tentar novamente")!);
   expect(onRetry).toHaveBeenCalled();
   expect(screen.queryByText("Nenhuma etiqueta cadastrada.")).toBeNull();

   rerender(janela({ labels: [] }));
   screen.getByText("Nenhuma etiqueta cadastrada.");
   fireEvent.click(botao("Criar a primeira")!);
   nome();
   expect(screen.queryByText("Nenhuma etiqueta cadastrada.")).toBeNull();
});

it.each([{ labelsLoading: true }, { labelsError: true }])(
   "sem a lista não dá para criar: %j",
   (estado) => {
      render(janela({ labels: [], ...estado }));
      expect(botao("Nova etiqueta")!.getAttribute("aria-disabled")).toBe(
         "true"
      );
      fireEvent.click(botao("Nova etiqueta")!);
      expect(screen.queryByLabelText("Nome")).toBeNull();
   }
);

it("recarga que falhou avisa, com a lista antiga em tela", () => {
   const onRetry = vi.fn();
   render(janela({ labelsError: true, onRetry }));
   screen.getByText("Não foi possível atualizar a lista");
   expect(botao("Editar etiqueta ALFA")).not.toBeNull();
   fireEvent.click(botao("Tentar novamente")!);
   expect(onRetry).toHaveBeenCalled();
});

it("o primeiro Esc limpa a busca e o segundo fecha a janela", () => {
   const onClose = vi.fn();
   render(janela({ onClose }));
   const busca = screen.getByLabelText<HTMLInputElement>("Buscar etiqueta");
   busca.focus();
   fireEvent.change(busca, { target: { value: "alfa" } });
   fireEvent.keyDown(busca, { key: "Escape" });
   expect(busca.value).toBe("");
   expect(onClose).not.toHaveBeenCalled();
   fireEvent.keyDown(busca, { key: "Escape" });
   expect(onClose).toHaveBeenCalled();
});

it("acento não torna o nome diferente", () => {
   render(janela({ labels: [{ ...ALFA, nome: "LOGÍSTICA" }] }));
   fireEvent.click(botao("Nova etiqueta")!);
   fireEvent.change(nome(), { target: { value: "logistica" } });
   screen.getByText("Já existe uma etiqueta com esse nome.");
   expect(botao("Criar etiqueta")).toHaveProperty("disabled", true);
});

it("recusa da API mantém o digitado e o foco no Salvar", async () => {
   vi.spyOn(console, "error").mockImplementation(() => {});
   let recusar = () => {};
   const atualizar = () =>
      new Promise<void>((_, nao) => {
         recusar = () => nao(new Error("Recusado"));
      });
   const { rerender } = render(janela({ atualizar }));
   await waitFor(() =>
      expect(document.activeElement).toBe(screen.getByRole("dialog"))
   );
   fireEvent.click(botao("Editar etiqueta ALFA")!);
   fireEvent.change(nome(), { target: { value: "alfa 2" } });
   botao("Salvar")!.focus();
   fireEvent.submit(nome().closest("form")!);
   rerender(janela({ atualizar, salvando: true }));
   // Com `disabled` nativo, o navegador tiraria o foco dele
   expect(botao("Salvando…")).toHaveProperty("disabled", false);
   expect(botao("Salvando…")!.getAttribute("aria-disabled")).toBe("true");
   recusar();
   await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
         expect.objectContaining({ message: "Recusado" })
      )
   );
   rerender(janela({ atualizar }));
   expect(nome().value).toBe("ALFA 2");
   expect(document.activeElement).toBe(botao("Salvar"));
});

it("a cor sugerida pula as usadas e recomeça quando acabam", () => {
   expect(corSugerida([{ cor: PALETA[0].cor.toUpperCase() }])).toBe(
      PALETA[1].cor
   );
   expect(corSugerida(PALETA)).toBe(PALETA[0].cor);
});
