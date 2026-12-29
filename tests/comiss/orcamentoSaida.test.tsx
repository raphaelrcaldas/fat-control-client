// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   createEvent,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";

const m = vi.hoisted(() => ({
   voltar: vi.fn(),
   salvar: vi.fn(),
   provisorio: false,
   orcamento: {
      id: 1,
      ano_ref: 2026,
      total: 100,
      abertura: 50,
      fechamento: 50,
   },
}));
vi.mock("next/navigation", () => ({
   useRouter: () => ({ push: vi.fn() }),
   useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/hooks/useVoltar", () => ({
   useVoltar: () => ({ voltar: m.voltar, vaiParaHref: true }),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/hooks/queries/useOrcamento", () => ({
   useOrcamento: () => ({
      data: m.orcamento,
      isPlaceholderData: m.provisorio,
   }),
   useOrcamentoLogs: () => ({ data: [] }),
   useCreateOrcamento: () => ({ mutateAsync: m.salvar }),
   useUpdateOrcamento: () => ({ mutateAsync: m.salvar }),
}));

import Pagina from "@/app/(home)/cegep/comiss/orcamento/page";

const confirmar = vi.fn();
beforeEach(() => {
   confirmar.mockReset().mockReturnValue(false);
   vi.stubGlobal("confirm", confirmar);
});
afterEach(() => {
   cleanup();
   vi.clearAllMocks();
   vi.unstubAllGlobals();
});
function fecharAbaBloqueado() {
   const evento = createEvent("beforeunload", window, { cancelable: true });
   fireEvent(window, evento);
   return evento.defaultPrevented;
}

const voltar = () =>
   fireEvent.click(screen.getByRole("button", { name: /^Voltar/ }));
function alterar() {
   for (const rotulo of [/Orçamento total/, /^Aberturas/])
      fireEvent.change(screen.getByLabelText(rotulo), {
         target: { value: "20000" },
      });
   fireEvent.change(screen.getByLabelText(/^Fechamentos/), {
      target: { value: "0" },
   });
}

describe("saída do teto orçamentário", () => {
   it("sem alteração sai sem perguntar", () => {
      render(<Pagina />);
      expect(fecharAbaBloqueado()).toBe(false);
      voltar();
      expect(confirmar).not.toHaveBeenCalled();
      expect(m.voltar).toHaveBeenCalledTimes(1);
   });

   const cancelar = () =>
      fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));

   it("Cancelar sem alteração sai direto", () => {
      render(<Pagina />);
      cancelar();
      expect(confirmar).not.toHaveBeenCalled();
      expect(m.voltar).toHaveBeenCalledTimes(1);
   });

   it("Cancelar com alteração pergunta e, recusado, não sai", () => {
      render(<Pagina />);
      alterar();
      cancelar();
      expect(confirmar).toHaveBeenCalledTimes(1);
      expect(m.voltar).not.toHaveBeenCalled();
   });

   it("com alteração pergunta; depois de salvar, não", async () => {
      m.salvar.mockResolvedValue({});
      render(<Pagina />);
      alterar();
      expect(fecharAbaBloqueado()).toBe(true);
      voltar();
      expect(confirmar).toHaveBeenCalledTimes(1);
      expect(m.voltar).not.toHaveBeenCalled();
      await act(async () =>
         fireEvent.click(screen.getByRole("button", { name: /^Salvar$/ }))
      );
      expect(fecharAbaBloqueado()).toBe(false);
   });
});

describe("recarga do teto orçamentário", () => {
   const original = { ...m.orcamento };
   const nova = { ...original, total: 300, abertura: 150, fechamento: 150 };
   const total = () =>
      screen.getByLabelText<HTMLInputElement>(/Orçamento total/).value;
   function montar() {
      m.orcamento = original;
      m.provisorio = false;
      const { rerender } = render(<Pagina />);
      return (dados = m.orcamento, provisorio = false) => {
         m.orcamento = dados;
         m.provisorio = provisorio;
         rerender(<Pagina />);
      };
   }

   it("com alteração, o digitado fica", () => {
      const recarregar = montar();
      alterar();
      recarregar(nova);
      expect(total()).toBe("200,00");
      expect(fecharAbaBloqueado()).toBe(true);
   });

   it("sem alteração, os dados novos entram", () => {
      const recarregar = montar();
      recarregar(nova);
      expect(total()).toBe("300,00");
      expect(fecharAbaBloqueado()).toBe(false);
   });

   it("o dado provisório do ano anterior não entra", () => {
      const recarregar = montar();
      recarregar(nova, true);
      expect(total()).toBe("100,00");
      recarregar(nova, false);
      expect(total()).toBe("300,00");
   });

   it("depois de salvar, mostra o que o servidor devolveu", async () => {
      m.salvar.mockResolvedValue({});
      const recarregar = montar();
      alterar();
      await act(async () =>
         fireEvent.click(screen.getByRole("button", { name: /^Salvar$/ }))
      );
      recarregar(nova);
      expect(total()).toBe("300,00");
      expect(fecharAbaBloqueado()).toBe(false);
   });

   it("digitado durante o envio continua pendente", async () => {
      let concluir: (v: object) => void;
      m.salvar.mockReturnValue(new Promise((r) => (concluir = r)));
      montar();
      alterar();
      fireEvent.click(screen.getByRole("button", { name: /^Salvar$/ }));
      fireEvent.change(screen.getByLabelText(/Orçamento total/), {
         target: { value: "99900" },
      });
      await act(async () => concluir({}));
      expect(total()).toBe("999,00");
      expect(fecharAbaBloqueado()).toBe(true);
   });
});

describe("alterar e desfazer no teto", () => {
   const digitar = (rotulo: string | RegExp, value: string) =>
      fireEvent.change(screen.getByLabelText(rotulo), { target: { value } });
   beforeEach(() => {
      m.orcamento = {
         id: 1,
         ano_ref: 2026,
         total: 100,
         abertura: 50,
         fechamento: 50,
      };
      m.provisorio = false;
   });

   it("deixa de contar como alteração e libera o exercício", () => {
      render(<Pagina />);
      digitar(/Orçamento total/, "20000");
      expect(fecharAbaBloqueado()).toBe(true);
      digitar(/Orçamento total/, "10000");
      expect(fecharAbaBloqueado()).toBe(false);
      const ano = screen.getByLabelText<HTMLSelectElement>("Exercício");
      const outro = [...ano.options].find((o) => !o.selected)!.value;
      fireEvent.change(ano, { target: { value: outro } });
      expect(ano.value).toBe(outro);
   });
});
