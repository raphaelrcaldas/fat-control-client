// @vitest-environment jsdom

/**
 * Aba do detalhe do tripulante na URL (`?tab=`): deeplink, voltar/avançar e o
 * que a aba "Horas anteriores" guarda enquanto está escondida.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
   within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { HorasAnteriores } from "services/routes/ops/horasAnteriores";

const { get, put, del, empilhar, estado } = vi.hoisted(() => ({
   get: vi.fn(),
   put: vi.fn(),
   del: vi.fn(),
   empilhar: vi.fn(),
   estado: { podeVer: true, carregando: false },
}));

vi.mock("next/navigation", async () => {
   const nav = (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/ops/trip/1"
   );
   const base = nav.useRouter();
   const router = {
      replace: base.replace,
      push: (url: string) => {
         empilhar(url);
         base.push(url);
      },
      back: vi.fn(),
   };
   return {
      ...nav,
      useRouter: () => router,
      useParams: () => ({ id: "1" }),
   };
});
vi.mock("services/routes/ops/horasAnteriores", () => ({
   getHorasAnteriores: get,
   putHorasAnteriores: put,
   deleteHorasAnteriores: del,
}));
vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({ activeOrg: "11gt" }),
}));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: vi.fn() }) }));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: () => null,
   usePermBased: () => ({
      hasPerm: (_: string, perm: string) => perm !== "view" || estado.podeVer,
   }),
}));
vi.mock("@/hooks/queries/useTrips", () => ({
   useTrip: () => ({
      data: estado.carregando
         ? undefined
         : {
              trig: "abc",
              active: true,
              user: { posto: { short: "1t" }, nome_guerra: "fulano" },
           },
      isLoading: estado.carregando,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
   }),
   usePatchTrip: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));
vi.mock("@/app/(home)/ops/trip/[id]/components/TripReadView", () => ({
   TripReadView: () => <p>conteúdo dados</p>,
}));
vi.mock("@/app/(home)/ops/trip/[id]/components/TripAudit", () => ({
   TripAudit: () => <p>conteúdo histórico</p>,
}));

import TripDetailsPage from "@/app/(home)/ops/trip/[id]/page";

import {
   comitarEAguardar,
   escritas,
   irPara,
   reiniciar,
} from "../helpers/navegacaoPendente";

const KC390 = { projeto: "C8", modelo: "kc-390", is_sim: false };
const CADASTRO: HorasAnteriores = {
   data_cadastro: "2026-06-01",
   obs: "extrato",
   linhas: [{ ...KC390, min_total: 600, min_ano: 0, ultimo_voo: null }],
   avisos: [],
   catalogo: [KC390, { projeto: "C1", modelo: "c-105", is_sim: false }],
};

// O jsdom não implementa.
Element.prototype.scrollIntoView = () => {};

let client: QueryClient;
const erros = vi.spyOn(console, "error");

beforeEach(() => {
   reiniciar();
   estado.podeVer = true;
   estado.carregando = false;
   client = new QueryClient();
   get.mockResolvedValue(CADASTRO);
});

afterEach(() => {
   cleanup();
   // Aviso do React (atualização no render, `act`) reprova.
   expect(erros).not.toHaveBeenCalled();
   vi.clearAllMocks();
});

/** Roda também as notificações do TanStack, que saem em `setTimeout`. */
const assentar = () => act(() => new Promise<void>((r) => setTimeout(r, 30)));

const arvore = () => (
   <QueryClientProvider client={client}>
      <TripDetailsPage />
   </QueryClientProvider>
);

async function abrir(query = "") {
   reiniciar(query);
   const tela = render(arvore());
   await assentar();
   return { ...tela, atualizar: () => tela.rerender(arvore()) };
}

/** Voltar/avançar do navegador: a URL muda por fora. */
async function navegar(query: string) {
   await act(async () => irPara(query));
   await assentar();
}

const nav = () =>
   screen.getByRole("navigation", { name: "Abas do tripulante" });
const aba = (nome: string) => within(nav()).getByRole("button", { name: nome });
const ativa = () =>
   within(nav())
      .getAllByRole("button")
      .filter((b) => b.getAttribute("aria-current") === "page")
      .map((b) => b.textContent);

async function clicar(el: HTMLElement) {
   await act(async () => {
      fireEvent.click(el);
   });
}

const botao = (nome: string) => screen.getByRole("button", { name: nome });
const noModal = () => within(screen.getByRole("dialog"));
const escondido = (el: Element) => !!el.closest("[hidden]");

describe("deeplink", () => {
   it.each([
      ["", "Dados Cadastrais"],
      ["tab=horas", "Horas anteriores"],
      ["tab=historico", "Histórico"],
      ["tab=nao-existe", "Dados Cadastrais"],
   ])("'%s' abre %s", async (query, nome) => {
      await abrir(query);

      expect(ativa()).toEqual([nome]);
      expect(!!screen.queryByText("conteúdo dados")).toBe(
         nome === "Dados Cadastrais"
      );
      expect(!!screen.queryByText("conteúdo histórico")).toBe(
         nome === "Histórico"
      );
      expect(!!screen.queryByText("extrato")).toBe(nome === "Horas anteriores");
   });

   it("aba sem permissão cai em dados; quando a permissão chega, abre", async () => {
      estado.podeVer = false;
      const tela = await abrir("tab=horas");

      expect(ativa()).toEqual(["Dados Cadastrais"]);
      screen.getByText("conteúdo dados");
      expect(get).not.toHaveBeenCalled();

      estado.podeVer = true;
      tela.atualizar();
      await assentar();

      expect(ativa()).toEqual(["Horas anteriores"]);
      expect(escondido(screen.getByText("extrato"))).toBe(false);
      expect(escritas).toEqual([]);
   });
});

describe("clique e histórico", () => {
   it("a aba clicada fica ativa antes do commit e empilha uma entrada", async () => {
      await abrir("origem=lista");
      await clicar(aba("Histórico"));

      expect(ativa()).toEqual(["Histórico"]);
      await clicar(aba("Histórico"));
      expect(empilhar.mock.calls).toEqual([
         ["/ops/trip/1?origem=lista&tab=historico"],
      ]);
      await comitarEAguardar();

      expect(ativa()).toEqual(["Histórico"]);
      screen.getByText("conteúdo histórico");
      await clicar(aba("Histórico"));
      expect(empilhar).toHaveBeenCalledTimes(1);
      expect(escritas).toHaveLength(1);
   });

   it("dados sai da URL e preserva os outros parâmetros", async () => {
      await abrir("origem=lista&tab=historico");
      await clicar(aba("Dados Cadastrais"));

      expect(empilhar.mock.calls).toEqual([["/ops/trip/1?origem=lista"]]);
   });

   it("voltar e avançar trocam a aba", async () => {
      await abrir();
      await navegar("tab=historico");
      expect(ativa()).toEqual(["Histórico"]);
      await navegar("tab=horas");
      expect(ativa()).toEqual(["Horas anteriores"]);
      expect(escondido(screen.getByText("extrato"))).toBe(false);
      await navegar("");
      expect(ativa()).toEqual(["Dados Cadastrais"]);
      expect(escondido(screen.getByText("extrato"))).toBe(true);
      expect(escritas).toEqual([]);
   });

   it("o campo aberto sobrevive à troca de aba", async () => {
      await abrir("tab=horas");
      await clicar(botao("Editar Observação"));
      fireEvent.change(screen.getByRole("textbox", { name: "Observação" }), {
         target: { value: "rascunho" },
      });
      await clicar(aba("Dados Cadastrais"));
      await comitarEAguardar();
      await clicar(aba("Horas anteriores"));
      await comitarEAguardar();

      expect(
         screen.getByRole<HTMLTextAreaElement>("textbox", {
            name: "Observação",
         }).value
      ).toBe("rascunho");
   });
});

describe("modal aberto ao voltar", () => {
   it("some com a aba e volta com o digitado", async () => {
      await abrir("tab=horas");
      await clicar(botao("Adicionar projeto"));
      fireEvent.change(noModal().getByLabelText("Projeto"), {
         target: { value: "C1" },
      });
      fireEvent.change(
         noModal().getByRole("textbox", { name: "Horas totais" }),
         { target: { value: "12:30" } }
      );

      await navegar("");

      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.body.style.overflow).toBe("");
      expect(put).not.toHaveBeenCalled();
      expect(escondido(document.activeElement!)).toBe(false);

      await navegar("tab=horas");

      expect(noModal().getByLabelText<HTMLSelectElement>("Projeto").value).toBe(
         "C1"
      );
      expect(
         noModal().getByRole<HTMLInputElement>("textbox", {
            name: "Horas totais",
         }).value
      ).toBe("12:30");
   });

   it.each([
      ["remover", "Remover KC-390", "Remover projeto?"],
      ["excluir", "Excluir", "Excluir horas anteriores?"],
   ])("a confirmação de %s some e volta", async (_, gatilho, titulo) => {
      await abrir("tab=horas");
      await clicar(botao(gatilho));
      noModal().getByText(titulo);

      await navegar("");
      expect(screen.queryByRole("dialog")).toBeNull();
      await navegar("tab=horas");
      noModal().getByText(titulo);
      expect(put).not.toHaveBeenCalled();
      expect(del).not.toHaveBeenCalled();
   });

   it("gravação que termina com a aba escondida não puxa o foco para ela", async () => {
      let responder!: () => void;
      put.mockImplementation(
         () =>
            new Promise((resolve) => {
               responder = () => resolve({ data: CADASTRO });
            })
      );
      await abrir("tab=horas");
      await clicar(botao("Editar KC-390"));
      await clicar(noModal().getByRole("button", { name: "Salvar" }));
      await assentar();
      await navegar("");
      await act(async () => responder());
      await assentar();

      expect(escondido(document.activeElement!)).toBe(false);

      await navegar("tab=horas");

      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.activeElement).toBe(botao("Editar KC-390"));
   });
});

describe("skeleton da página", () => {
   it("destaca a aba da URL e, em horas, usa o skeleton da aba", async () => {
      estado.carregando = true;
      const { container } = await abrir("tab=horas");

      const destacadas = container.querySelectorAll(".border-primary-500");
      expect([...destacadas].map((e) => e.textContent)).toEqual([
         "Horas anteriores",
      ]);
      screen.getByText("Carregando horas anteriores…");
      expect(screen.queryByTestId("skeleton-dados")).toBeNull();
   });

   it("sem aba na URL, mostra a seção de dados", async () => {
      estado.carregando = true;
      await abrir();

      screen.getByTestId("skeleton-dados");
      expect(screen.queryByText("Carregando horas anteriores…")).toBeNull();
   });
});
