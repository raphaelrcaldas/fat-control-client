// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { HiPlus } from "react-icons/hi";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

import { DetailHeader } from "@/components/header/DetailHeader";
import { DetailUnavailable } from "@/components/header/DetailUnavailable";
import { HeaderAction } from "@/components/header/HeaderAction";
import { PageHeader } from "@/components/header/PageHeader";

const go = vi.fn();

/** Histórico da aba, do mais antigo para a tela atual. */
function comHistorico(...caminhos: string[]) {
   const entradas = caminhos.map((c, index) => ({
      index,
      url: `http://localhost${c}`,
   }));
   window.history.replaceState(null, "", caminhos.at(-1));
   vi.stubGlobal("navigation", {
      currentEntry: entradas.at(-1),
      entries: () => entradas,
   });
}

function abrir(props: Partial<Parameters<typeof DetailHeader>[0]> = {}) {
   render(
      <DetailHeader
         backHref="/ops/om"
         backLabel="Ordens de Missão"
         eyebrow="OM"
         title="198"
         {...props}
      />
   );
}

beforeEach(() => {
   push.mockReset();
   go.mockReset();
   vi.spyOn(window.history, "go").mockImplementation(go);
});

afterEach(() => {
   cleanup();
   vi.unstubAllGlobals();
   vi.restoreAllMocks();
});

describe("voltar", () => {
   it("com nome próprio, o botão não depende do histórico", () => {
      const onBack = vi.fn();
      comHistorico("/ops/om", "/ops/om/7");
      abrir({ onBack, backTitle: "Cancelar edição" });
      fireEvent.click(screen.getByLabelText("Cancelar edição"));
      expect(onBack).toHaveBeenCalledOnce();
      expect(go).not.toHaveBeenCalled();
   });

   it("volta para a lista de origem, com os filtros, e a nomeia", () => {
      comHistorico("/ops/om?tab=rascunho", "/ops/om/7");
      abrir();
      fireEvent.click(screen.getByLabelText("Voltar para Ordens de Missão"));
      expect(go).toHaveBeenCalledWith(-1);
      expect(push).not.toHaveBeenCalled();
   });

   it("pula as trocas de aba interna da própria tela", () => {
      comHistorico(
         "/ops/om",
         "/ops/om/7",
         "/ops/om/7?tab=a",
         "/ops/om/7?tab=b"
      );
      abrir();
      fireEvent.click(screen.getByRole("button"));
      expect(go).toHaveBeenCalledWith(-3);
   });

   it("não nomeia a lista quando a origem é outra tela", () => {
      comHistorico("/ops/quadro", "/ops/om/7");
      abrir();
      fireEvent.click(screen.getByLabelText("Voltar"));
      expect(go).toHaveBeenCalledWith(-1);
   });

   it("em link direto vai para a lista", () => {
      comHistorico("/ops/om/7");
      abrir({ backHref: "/ops/om?tab=aprovadas" });
      fireEvent.click(screen.getByLabelText("Voltar para Ordens de Missão"));
      expect(push).toHaveBeenCalledWith("/ops/om?tab=aprovadas");
      expect(go).not.toHaveBeenCalled();
   });

   it("sem a Navigation API vai para a lista em vez de arriscar sair do sistema", () => {
      vi.stubGlobal("navigation", undefined);
      abrir();
      fireEvent.click(screen.getByRole("button"));
      expect(push).toHaveBeenCalledWith("/ops/om");
      expect(go).not.toHaveBeenCalled();
   });

   it("onBack substitui a navegação", () => {
      comHistorico("/ops/om", "/ops/om/7");
      const onBack = vi.fn();
      abrir({ onBack });
      fireEvent.click(screen.getByRole("button"));
      expect(onBack).toHaveBeenCalledOnce();
      expect(go).not.toHaveBeenCalled();
   });
});

describe("DetailHeader", () => {
   it("sem título ainda não anuncia h1, mas já deixa voltar", () => {
      comHistorico("/ops/om/7");
      abrir({ title: undefined });
      expect(screen.queryByRole("heading")).toBeNull();
      expect(screen.getByRole("button")).toBeTruthy();
   });
});

describe("DetailUnavailable", () => {
   const props = {
      backHref: "/users",
      backLabel: "Usuários",
      eyebrow: "Usuários",
      title: "Usuário",
      notFoundTitle: "Usuário não encontrado",
      errorTitle: "Não foi possível carregar o usuário",
      onRetry: vi.fn(),
   };

   it("falha oferece nova tentativa; registro inexistente, não", () => {
      comHistorico("/users/7");
      const { rerender } = render(
         <DetailUnavailable {...props} notFound={false} />
      );
      expect(screen.getByRole("alert")).toBeTruthy();
      expect(screen.getByText("Tentar novamente")).toBeTruthy();
      rerender(<DetailUnavailable {...props} notFound />);
      expect(screen.getByText("Usuário não encontrado")).toBeTruthy();
      expect(screen.queryByText("Tentar novamente")).toBeNull();
      expect(screen.getByLabelText("Voltar para Usuários")).toBeTruthy();
   });
});

describe("PageHeader", () => {
   it("tem um h1 com o título e não tem voltar", () => {
      render(<PageHeader icon={HiPlus} section="Área" title="Operações" />);
      expect(
         screen.getByRole("heading", { level: 1, name: "Operações" })
      ).toBeTruthy();
      expect(screen.queryByRole("button")).toBeNull();
   });
});

describe("HeaderAction", () => {
   it("mantém o nome acessível e o troca enquanto ocupada", () => {
      const { rerender } = render(
         <HeaderAction icon={HiPlus} label="Salvar" />
      );
      expect(screen.getByRole("button", { name: "Salvar" })).toBeTruthy();
      rerender(
         <HeaderAction
            icon={HiPlus}
            label="Salvar"
            busy
            busyLabel="Salvando…"
         />
      );
      const botao = screen.getByRole("button", { name: "Salvando…" });
      expect(botao.getAttribute("aria-busy")).toBe("true");
   });

   it("com href é link, não botão", () => {
      render(<HeaderAction icon={HiPlus} label="Nova" href="/ops/om/nova" />);
      expect(
         screen.getByRole("link", { name: "Nova" }).getAttribute("href")
      ).toBe("/ops/om/nova");
      expect(screen.queryByRole("button")).toBeNull();
   });
});
