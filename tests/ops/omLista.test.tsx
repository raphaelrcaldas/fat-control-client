// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
   within,
} from "@testing-library/react";
import { ApiError } from "services/Api";

const mocks = vi.hoisted(() => ({
   excluir: vi.fn(),
   push: vi.fn(),
   dados: { items: [] as unknown[] },
   permitido: true,
}));
vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao("/ops/om")
);
vi.mock("@/hooks/queries", () => ({
   useEtiquetas: () => ({ data: [] }),
   useOrdens: () => ({
      data: { ...mocks.dados, total: mocks.dados.items.length, pages: 1 },
      isLoading: false,
      isError: false,
      isPlaceholderData: false,
   }),
   useDeleteOrdem: () => ({ mutateAsync: mocks.excluir, isPending: false }),
}));
vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({ activeOrg: "11gt" }),
}));
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: mocks.push }),
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: ({ children }: { children: React.ReactNode }) =>
      mocks.permitido ? children : null,
}));

import OrdensMissao from "@/app/(home)/ops/om/page";
import { reiniciar } from "../helpers/navegacaoPendente";

const rascunho = {
   id: 5,
   numero: "AUTO",
   status: "rascunho",
   data_saida: "2026-03-09",
   tipo: "APOIO PROANTAR",
   doc_ref: null,
   etiquetas: [{ id: 1, nome: "Alfa", cor: "#ff0000" }],
   etapas: [],
};

let largo = true;

beforeEach(() => {
   largo = true;
   vi.stubGlobal("matchMedia", () => ({
      matches: largo,
      addEventListener: () => {},
      removeEventListener: () => {},
   }));
   mocks.excluir.mockReset().mockResolvedValue("ok");
   mocks.push.mockReset();
   mocks.permitido = true;
   mocks.dados.items = [rascunho];
   reiniciar("tab=rascunho");
});

afterEach(() => {
   cleanup();
   vi.unstubAllGlobals();
});

const botao = (name: string) => screen.getByRole("button", { name });
describe("ops/om — lista", () => {
   it.each([
      ["tabela", true],
      ["bloco do celular", false],
   ])(
      "%s: abre a ordem, clona e mostra a descrição inteira no title",
      (_, l) => {
         largo = l;
         render(<OrdensMissao />);
         expect(screen.queryAllByRole("table")).toHaveLength(l ? 1 : 0);
         expect(
            screen
               .getByRole("link", {
                  name: "Abrir ordem de missão AUTO — status Rascunho",
               })
               .getAttribute("href")
         ).toBe("/ops/om/5");
         expect(
            screen
               .getByRole("link", { name: "Clonar ordem AUTO" })
               .getAttribute("href")
         ).toBe("/ops/om/5/clonar");
         expect(screen.getByText("APOIO PROANTAR").title).toBe(
            "APOIO PROANTAR"
         );
         expect(screen.getByText("Alfa")).toBeTruthy();
      }
   );

   it("a rota traz uma linha por dia, com a data em texto", () => {
      const etapa = (dia: string, origem: string, dest: string) => ({
         dt_dep: `2026-12-${dia}T10:00:00Z`,
         origem,
         dest,
      });
      mocks.dados.items = [
         {
            ...rascunho,
            etapas: [
               etapa("30", "SBGL", "SBBR"),
               etapa("30", "SBBR", "SBSP"),
               etapa("31", "SBSP", "SBGL"),
            ],
         },
      ];
      render(<OrdensMissao />);
      const dia = (data: string) => screen.getByText(data).parentElement;
      expect(dia("30/12")?.textContent).toBe("30/12SBGL SBBR SBSP");
      expect(dia("31/12")?.textContent).toBe("31/12SBSP SBGL");
   });

   it("clicar na linha segue o link; nos botões, não", () => {
      render(<OrdensMissao />);
      const link = screen.getByRole("link", { name: /^Abrir ordem/ });
      const seguiu = vi.fn((e: Event) => e.preventDefault());
      link.addEventListener("click", seguiu);
      fireEvent.click(screen.getByText("APOIO PROANTAR"));
      expect(seguiu).toHaveBeenCalledTimes(1);
      fireEvent.click(botao("Excluir rascunho AUTO"));
      expect(seguiu).toHaveBeenCalledTimes(1);
   });

   it("vazio sem filtro oferece criar, só para quem pode", () => {
      mocks.dados.items = [];
      render(<OrdensMissao />);
      expect(screen.getByText("Nenhum rascunho encontrado")).toBeTruthy();
      // O do cabeçalho e o do vazio.
      expect(
         screen.getAllByRole("link", { name: "Nova Ordem de Missão" })
      ).toHaveLength(2);
      cleanup();
      mocks.permitido = false;
      render(<OrdensMissao />);
      expect(
         screen.queryByRole("link", { name: "Nova Ordem de Missão" })
      ).toBeNull();
   });

   it("vazio com filtro oferece limpá-los", () => {
      mocks.dados.items = [];
      reiniciar("status=aprovada");
      render(<OrdensMissao />);
      expect(
         screen.getByText("Nenhum resultado para os filtros aplicados")
      ).toBeTruthy();
      const limpar = screen.getAllByRole("button", { name: "Limpar filtros" });
      expect(limpar).toHaveLength(2);
      // O do vazio some com ele: o foco vai para a aba.
      fireEvent.click(limpar[1]);
      expect(document.activeElement).toBe(
         screen.getByRole("tab", { name: /^Aprovadas/ })
      );
   });
});

describe("ops/om — exclusão de rascunho", () => {
   const pedir = async () => {
      render(<OrdensMissao />);
      const excluir = botao("Excluir rascunho AUTO");
      excluir.focus();
      await act(async () => {
         fireEvent.click(excluir);
      });
      return within(screen.getByRole("dialog"));
   };
   const confirmar = (janela: ReturnType<typeof within>) =>
      act(async () => {
         fireEvent.click(janela.getByRole("button", { name: "Sim, excluir" }));
      });

   it("com sucesso, avisa, fecha e leva o foco à aba", async () => {
      const janela = await pedir();
      expect(janela.getByText("AUTO/11gt/090326")).toBeTruthy();
      expect(mocks.excluir).not.toHaveBeenCalled();

      await confirmar(janela);

      expect(mocks.excluir).toHaveBeenCalledWith(5);
      expect(mocks.push).toHaveBeenCalledWith(
         expect.objectContaining({ message: "Rascunho excluído" })
      );
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      await waitFor(() =>
         expect(document.activeElement).toBe(
            screen.getByRole("tab", { name: /^Rascunhos/ })
         )
      );
   });

   it("na falha, mostra o motivo do servidor e a janela continua", async () => {
      mocks.excluir.mockRejectedValue(
         new ApiError("Ordem aprovada não pode ser excluída", {}, 409)
      );
      const janela = await pedir();
      await confirmar(janela);

      expect(mocks.push).toHaveBeenCalledWith(
         expect.objectContaining({
            type: "error",
            message: "Ordem aprovada não pode ser excluída",
         })
      );
      expect(screen.getByRole("dialog")).toBeTruthy();

      await act(async () => {
         fireEvent.click(janela.getByRole("button", { name: "Cancelar" }));
      });
      await waitFor(() =>
         expect(document.activeElement).toBe(botao("Excluir rascunho AUTO"))
      );
   });
});
