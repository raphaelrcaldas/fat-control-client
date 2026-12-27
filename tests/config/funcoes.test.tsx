// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

const api = vi.hoisted(() => ({
   getFuncoesCatalogo: vi.fn(),
   getFuncoesOrg: vi.fn(),
   setFuncoesOrg: vi.fn(),
   toast: vi.fn(),
   org: { ativa: "11gt" },
}));
vi.mock("services/routes/funcs", async (original) => ({
   ...(await original<object>()),
   getFuncoesCatalogo: api.getFuncoesCatalogo,
   getFuncoesOrg: api.getFuncoesOrg,
   setFuncoesOrg: api.setFuncoesOrg,
}));
vi.mock(
   "@/hooks/queries",
   async () => await import("@/hooks/queries/useFuncoes")
);
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: api.toast }),
}));
vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({ activeOrg: api.org.ativa, orgs: [] }),
}));
vi.mock("@/app/(home)/hooks/useRoleBased", () => ({
   useRoleBased: () => ({ hasRole: () => true }),
}));
vi.mock("@/app/components/permDenied", () => ({ default: () => null }));
vi.mock("@/app/(home)/config/components/CargosSection", () => ({
   CargosSection: () => null,
}));

import ConfigPage from "@/app/(home)/config/page";

const funcao = (cod: string, nome: string) => ({
   cod,
   nome,
   nome_curto: nome,
   cor: "blue",
   ordem: 1,
   esporadica: false,
   posicoes: [],
});
const CATALOGO = [funcao("pil", "Piloto"), funcao("lm", "Loadmaster")];

let client: QueryClient;
function montar() {
   client = new QueryClient({
      defaultOptions: { queries: { retry: false, staleTime: 60_000 } },
   });
   const tela = () => (
      <QueryClientProvider client={client}>
         <ConfigPage />
      </QueryClientProvider>
   );
   const { rerender } = render(tela());
   return () => rerender(tela());
}
const caixa = (nome: RegExp) => screen.findByRole("checkbox", { name: nome });
const marcada = (el: HTMLElement) => el.getAttribute("aria-checked");
const botao = (name: string | RegExp) => screen.getByRole("button", { name });
const barra = () => screen.queryByText("Alterações não salvas");
const renomear = (de: string, para: string) => {
   fireEvent.click(botao(`Renomear ${de}`));
   const campo = screen.getByRole("textbox");
   fireEvent.change(campo, { target: { value: para } });
   return campo;
};

beforeEach(() => {
   vi.clearAllMocks();
   api.org.ativa = "11gt";
   api.getFuncoesCatalogo.mockResolvedValue(CATALOGO);
   api.getFuncoesOrg.mockResolvedValue([funcao("pil", "Piloto")]);
});
afterEach(cleanup);

describe("funções operadas", () => {
   it("releitura no meio da edição não desfaz o que não foi salvo", async () => {
      montar();
      fireEvent.click(await caixa(/LM/i));
      renomear("Loadmaster", "Mestre");

      api.getFuncoesOrg.mockResolvedValue([funcao("pil", "Aviador")]);
      await act(() => client.invalidateQueries());

      expect(marcada(await caixa(/LM/i))).toBe("true");
      expect(screen.getByRole<HTMLInputElement>("textbox").value).toBe(
         "Mestre"
      );
      // o que não foi mexido acompanha o servidor
      await screen.findByText("Aviador");
   });

   it("salva o conjunto, e o foco fica na seção", async () => {
      api.setFuncoesOrg.mockImplementation(async () => {
         const data = [funcao("pil", "Piloto"), funcao("lm", "Mestre")];
         api.getFuncoesOrg.mockResolvedValue(data);
         return { ok: true, data };
      });
      montar();
      fireEvent.click(await caixa(/LM/i));
      renomear("Loadmaster", " Mestre ");
      fireEvent.click(botao("Salvar"));
      fireEvent.click(botao(/Salv/));

      await waitFor(() => expect(barra()).toBeNull());
      expect(api.setFuncoesOrg).toHaveBeenCalledOnce();
      expect(api.setFuncoesOrg).toHaveBeenCalledWith([
         { cod: "pil", nome_custom: null, ordem: 1 },
         { cod: "lm", nome_custom: "Mestre", ordem: 2 },
      ]);
      screen.getByText("Loadmaster no catálogo ·", { exact: false });
      expect(document.activeElement?.tagName).toBe("SECTION");
   });

   it("recusa mostra a mensagem da API e mantém a edição", async () => {
      api.setFuncoesOrg.mockResolvedValue({ ok: false, message: "Em uso" });
      montar();
      fireEvent.click(await caixa(/PIL/i));
      fireEvent.click(botao("Salvar"));

      await waitFor(() =>
         expect(api.toast).toHaveBeenCalledWith({
            type: "error",
            message: "Em uso",
         })
      );
      expect(marcada(await caixa(/PIL/i))).toBe("false");
      expect(barra()).not.toBeNull();

      fireEvent.click(botao("Descartar"));
      expect(marcada(await caixa(/PIL/i))).toBe("true");
      expect(barra()).toBeNull();
      expect(document.activeElement?.tagName).toBe("SECTION");
   });

   it("só espaço não é nome, e dá para voltar ao do catálogo", async () => {
      api.getFuncoesOrg.mockResolvedValue([funcao("pil", "Aviador")]);
      montar();
      await caixa(/PIL/i);
      renomear("Aviador", "Aviador ");
      expect(barra()).toBeNull();
      fireEvent.change(screen.getByRole("textbox"), {
         target: { value: "   " },
      });
      screen.getByText("Piloto");
      fireEvent.click(botao("Descartar"));

      fireEvent.click(botao("Renomear Aviador"));
      fireEvent.click(botao("Usar o do catálogo"));
      expect(screen.getByRole<HTMLInputElement>("textbox").value).toBe("");
      expect(barra()).not.toBeNull();
   });

   it("nome gravado com espaço na ponta não conta como edição", async () => {
      api.getFuncoesOrg.mockResolvedValue([funcao("pil", "Aviador ")]);
      montar();
      await caixa(/PIL/i);
      expect(barra()).toBeNull();
   });

   it("Enter fecha o campo, mas não rouba o do botão ao lado", async () => {
      api.getFuncoesOrg.mockResolvedValue([funcao("pil", "Aviador")]);
      montar();
      await caixa(/PIL/i);
      fireEvent.click(botao("Renomear Aviador"));
      // `true`: o padrão da tecla, que aciona o botão, não foi cancelado
      expect(
         fireEvent.keyDown(botao("Usar o do catálogo"), { key: "Enter" })
      ).toBe(true);
      const campo = screen.getByRole("textbox");
      fireEvent.keyDown(campo, { key: "Enter" });
      expect(screen.queryByRole("textbox")).toBeNull();
   });

   it("sair do campo não o fecha: o clique seguinte erraria o alvo", async () => {
      api.getFuncoesOrg.mockResolvedValue(CATALOGO);
      montar();
      await caixa(/PIL/i);
      const campo = renomear("Piloto", "Aviador");
      act(() => campo.blur());
      expect(screen.queryByRole("textbox")).not.toBeNull();
      fireEvent.click(botao("Renomear Loadmaster"));
      screen.getByRole("textbox", { name: /Loadmaster/ });
      screen.getByText("Aviador");
   });

   it("trocar de organização descarta a edição", async () => {
      const rerender = montar();
      fireEvent.click(await caixa(/LM/i));
      api.org.ativa = "22gt";
      rerender();

      await waitFor(async () =>
         expect(marcada(await caixa(/LM/i))).toBe("false")
      );
      expect(barra()).toBeNull();
   });

   it("sem as funções da unidade não há como salvar", async () => {
      api.getFuncoesOrg.mockRejectedValue(new Error("fora"));
      montar();
      await screen.findByText(
         "Não foi possível carregar as funções da unidade"
      );
      expect(screen.queryByRole("checkbox")).toBeNull();
      expect(screen.queryByRole("button", { name: "Salvar" })).toBeNull();
   });
});
