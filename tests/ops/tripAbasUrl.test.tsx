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

const { get, put, del, patch, empilhar, estado } = vi.hoisted(() => ({
   get: vi.fn(),
   put: vi.fn(),
   del: vi.fn(),
   patch: vi.fn(),
   empilhar: vi.fn(),
   estado: { podeVer: true, carregando: false, unidade: "11gt" },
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
              func: "pil",
              oper: "in",
              proj: "kc-390",
              data_op: "2025-03-21",
              user: {
                 id: 7,
                 unidade: estado.unidade,
                 posto: { short: "1t" },
                 nome_guerra: "fulano",
                 nome_completo: "fulano de tal",
              },
           },
      isLoading: estado.carregando,
      isError: false,
      isFetching: false,
      refetch: vi.fn(),
   }),
   usePatchTrip: () => ({ mutateAsync: patch, isPending: false }),
}));
vi.mock("@/hooks/queries", () => ({
   useFuncoes: () => ({ label: (cod: string) => cod.toUpperCase() }),
}));
vi.mock("@/app/(home)/ops/trip/[id]/components/TripEditModal", () => ({
   TripEditModal: () => null,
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
   estado.unidade = "11gt";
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

const aba = (name: string) => screen.getByRole("tab", { name });
const ativa = () => screen.getByRole("tab", { selected: true }).textContent;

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
      ["", "Dados e horas"],
      // Link antigo: as horas passaram para a primeira aba.
      ["tab=horas", "Dados e horas"],
      ["tab=historico", "Histórico"],
      ["tab=nao-existe", "Dados e horas"],
   ])("'%s' abre %s", async (query, nome) => {
      await abrir(query);

      expect(ativa()).toBe(nome);
      expect(!!screen.queryByText("conteúdo histórico")).toBe(
         nome === "Histórico"
      );
      for (const texto of ["KC-390", "extrato"])
         expect(escondido(screen.getAllByText(texto)[0])).toBe(
            nome === "Histórico"
         );
   });

   it("sem permissão de ver, só os dados; quando ela chega, abre", async () => {
      estado.podeVer = false;
      const tela = await abrir("tab=historico");

      expect(ativa()).toBe("Dados cadastrais");
      expect(screen.getAllByRole("tab")).toHaveLength(1);
      expect(screen.queryByText("Horas anteriores")).toBeNull();
      expect(get).not.toHaveBeenCalled();

      estado.podeVer = true;
      tela.atualizar();
      await assentar();

      expect(ativa()).toBe("Histórico");
      expect(escritas).toEqual([]);
   });
});

describe("menu", () => {
   const abrirMenu = async () => {
      await clicar(botao("Mais ações"));
      await assentar();
   };
   const link = () =>
      screen.queryByRole("menuitem", { name: "Ver cadastro do usuário" });

   it("leva ao cadastro do usuário da própria unidade", async () => {
      await abrir();
      await abrirMenu();
      expect(link()?.getAttribute("href")).toBe("/users/7");
   });

   it("não oferece o cadastro de quem é de outra unidade", async () => {
      estado.unidade = "1gtt";
      await abrir();
      await abrirMenu();
      expect(link()).toBeNull();
   });

   it("só desativa depois de confirmar", async () => {
      await abrir();
      await abrirMenu();
      await clicar(
         screen.getByRole("menuitem", { name: "Desativar tripulante" })
      );
      await assentar();
      expect(patch).not.toHaveBeenCalled();

      await clicar(noModal().getByRole("button", { name: "Desativar" }));
      await assentar();
      expect(patch).toHaveBeenCalledExactlyOnceWith({
         id: 1,
         data: { active: false },
      });
   });
});

describe("clique e histórico", () => {
   it("a aba clicada fica ativa antes do commit e empilha uma entrada", async () => {
      await abrir("origem=lista");
      await clicar(aba("Histórico"));

      expect(ativa()).toBe("Histórico");
      await clicar(aba("Histórico"));
      expect(empilhar.mock.calls).toEqual([
         ["/ops/trip/1?origem=lista&tab=historico"],
      ]);
      await comitarEAguardar();

      expect(ativa()).toBe("Histórico");
      screen.getByText("conteúdo histórico");
      await clicar(aba("Histórico"));
      expect(empilhar).toHaveBeenCalledTimes(1);
      expect(escritas).toHaveLength(1);
   });

   it("dados sai da URL e preserva os outros parâmetros", async () => {
      await abrir("origem=lista&tab=historico");
      await clicar(aba("Dados e horas"));

      expect(empilhar.mock.calls).toEqual([["/ops/trip/1?origem=lista"]]);
   });

   it("voltar e avançar trocam a aba", async () => {
      await abrir();
      await navegar("tab=historico");
      expect(ativa()).toBe("Histórico");
      await navegar("");
      expect(ativa()).toBe("Dados e horas");
      expect(escondido(screen.getByText("extrato"))).toBe(false);
      expect(escritas).toEqual([]);
   });
});

describe("modal aberto ao voltar", () => {
   it("some com a aba e volta com o digitado", async () => {
      await abrir();
      await clicar(botao("Adicionar projeto"));
      fireEvent.change(noModal().getByLabelText("Projeto"), {
         target: { value: "C1" },
      });
      fireEvent.change(
         noModal().getByRole("textbox", { name: "Horas totais" }),
         { target: { value: "12:30" } }
      );

      await navegar("tab=historico");

      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.body.style.overflow).toBe("");
      expect(put).not.toHaveBeenCalled();
      expect(escondido(document.activeElement!)).toBe(false);

      await navegar("");

      expect(noModal().getByLabelText<HTMLSelectElement>("Projeto").value).toBe(
         "C1"
      );
      expect(
         noModal().getByRole<HTMLInputElement>("textbox", {
            name: "Horas totais",
         }).value
      ).toBe("12:30");
   });

   it("a confirmação de remover some e volta", async () => {
      await abrir();
      await clicar(botao("Remover KC-390"));
      noModal().getByText("Remover projeto?");

      await navegar("tab=historico");
      expect(screen.queryByRole("dialog")).toBeNull();
      await navegar("");
      noModal().getByText("Remover projeto?");
      expect(put).not.toHaveBeenCalled();
   });

   it("gravação que termina com a aba escondida não puxa o foco para ela", async () => {
      let responder!: () => void;
      put.mockImplementation(
         () =>
            new Promise((resolve) => {
               responder = () => resolve({ data: CADASTRO });
            })
      );
      await abrir();
      await clicar(botao("Editar KC-390"));
      await clicar(noModal().getByRole("button", { name: "Salvar" }));
      await assentar();
      await navegar("tab=historico");
      await act(async () => responder());
      await assentar();

      expect(escondido(document.activeElement!)).toBe(false);

      await navegar("");

      expect(screen.queryByRole("dialog")).toBeNull();
      expect(document.activeElement).toBe(botao("Editar KC-390"));
   });
});

describe("carregando", () => {
   it("mostra os rótulos e a aba da URL, sem buscar as horas", async () => {
      estado.carregando = true;
      await abrir("tab=historico");

      expect(ativa()).toBe("Histórico");
      screen.getByText("Carregando tripulante…");
      screen.getByText("Trigrama");
      expect(get).not.toHaveBeenCalled();
   });
});
