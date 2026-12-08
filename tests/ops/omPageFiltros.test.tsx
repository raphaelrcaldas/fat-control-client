// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   screen,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
   comitarEAguardar,
   escritas,
   irPara,
   reiniciar,
} from "../helpers/navegacaoPendente";

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao("/ops/om")
);
const { etiquetas, aprovadas } = vi.hoisted(() => ({
   aprovadas: { placeholder: false },
   etiquetas: {
      data: [] as { id: number; nome: string; cor: string }[],
   },
}));
vi.mock("@/hooks/queries", () => ({
   useEtiquetas: () => etiquetas,
   // A consulta das aprovadas segue `aprovadas`; a dos rascunhos, não.
   useOrdens: (params: { status?: string[] }) => ({
      data: { items: [], total: 0, pages: 0 },
      isLoading: false,
      isError: false,
      isPlaceholderData:
         params.status?.[0] === "rascunho" ? false : aprovadas.placeholder,
   }),
   useDeleteOrdem: () => ({ mutate: vi.fn() }),
}));
vi.mock("@/app/context/auth", () => ({ useAuth: () => ({ activeOrg: null }) }));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: vi.fn() }) }));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("@/app/(home)/ops/om/components/ListaOrdens", () => ({
   ListaOrdens: () => null,
}));

import OrdensMissao from "@/app/(home)/ops/om/page";

// `act` assíncrono: o consumidor da URL suspende enquanto a transição está
// pendente e o `act` síncrono deixaria o render seguinte para depois.
const mudar = (el: HTMLElement, value: string) =>
   act(async () => {
      fireEvent.change(el, { target: { value } });
   });

const consulta = (url: string) => new URLSearchParams(url.split("?")[1] ?? "");

beforeEach(() => {
   etiquetas.data = [];
   aprovadas.placeholder = false;
   // Só os timers do debounce: o `act` assíncrono precisa do resto vivo.
   vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
   reiniciar();
});

afterEach(() => {
   cleanup();
   vi.useRealTimers();
});

function abrir() {
   render(
      <QueryClientProvider client={new QueryClient()}>
         <OrdensMissao />
      </QueryClientProvider>
   );
   fireEvent.click(screen.getByRole("button", { name: "Expandir filtros" }));
}

const inicio = () => screen.getByLabelText("Data Início") as HTMLInputElement;
const fim = () => screen.getByLabelText("Data Fim") as HTMLInputElement;

describe("ops/om — datas na URL com a navegação pendente", () => {
   it("a data digitada aparece na hora e só vai à URL quando completa", async () => {
      abrir();

      await mudar(inicio(), "");
      await act(async () => {
         vi.advanceTimersByTime(1000);
      });
      expect(escritas).toHaveLength(0);

      await mudar(inicio(), "2026-03-15");
      expect(inicio().value).toBe("2026-03-15");
      await act(async () => {
         vi.advanceTimersByTime(500);
      });
      expect(escritas).toHaveLength(1);
      expect(consulta(escritas[0]).get("inicio")).toBe("2026-03-15");

      // Navegação comita: o campo segue com a data.
      await comitarEAguardar();
      expect(inicio().value).toBe("2026-03-15");
   });

   it("mudar a segunda data antes de a primeira comitar não desfaz a primeira", async () => {
      abrir();

      await mudar(inicio(), "2026-03-15");
      await act(async () => {
         vi.advanceTimersByTime(500);
      });
      // Primeira escrita ainda pendente (sem `comitar`).
      await mudar(fim(), "2026-11-20");
      await act(async () => {
         vi.advanceTimersByTime(500);
      });

      const ultima = consulta(escritas.at(-1)!);
      expect(ultima.get("inicio")).toBe("2026-03-15");
      expect(ultima.get("fim")).toBe("2026-11-20");
   });

   it("a data entregue pelo campo já vale na tela: selo, 'Limpar' e min do outro campo, antes do commit", async () => {
      abrir();
      expect(screen.queryByText(/^Início:/)).toBeNull();
      expect(screen.queryByText("Limpar")).toBeNull();

      await mudar(inicio(), "2026-03-15");
      await act(async () => {
         vi.advanceTimersByTime(500);
      });

      // A navegação não comitou: a URL comitada ainda é a vazia.
      expect(escritas).toHaveLength(1);
      expect(screen.getByText("Início: 15/03/2026")).toBeTruthy();
      expect(screen.getByText("Limpar")).toBeTruthy();
      expect(fim().min).toBe("2026-03-15");
   });

   it("URL nova por fora realinha as datas", async () => {
      abrir();
      await act(async () => irPara("inicio=2026-02-02&fim=2026-04-04"));
      expect(inicio().value).toBe("2026-02-02");
      expect(fim().value).toBe("2026-04-04");
   });
});

describe("ops/om — desfazer e acumular antes do commit", () => {
   const clicar = (el: HTMLElement) =>
      act(async () => {
         fireEvent.click(el);
      });

   it("marcar e desmarcar um status antes do commit deixa a URL sem status", async () => {
      abrir();

      fireEvent.click(screen.getByRole("button", { name: "Status" }));
      await clicar(screen.getByRole("option", { name: "Aprovada" }));
      expect(consulta(escritas.at(-1)!).get("status")).toBe("aprovada");

      // Desfaz: a lista volta a `[]`, igual à URL comitada — e mesmo assim
      // precisa ser gravada, senão `status=aprovada` pendente prevalece.
      await clicar(screen.getByRole("option", { name: "Aprovada" }));
      await comitarEAguardar();

      expect(consulta(escritas.at(-1)!).has("status")).toBe(false);
   });

   it("mudar a data não regrava o status ainda pendente", async () => {
      abrir();

      fireEvent.click(screen.getByRole("button", { name: "Status" }));
      await clicar(screen.getByRole("option", { name: "Aprovada" }));
      await mudar(inicio(), "2026-03-15");
      await act(async () => {
         vi.advanceTimersByTime(500);
      });

      const ultima = consulta(escritas.at(-1)!);
      expect(ultima.get("status")).toBe("aprovada");
      expect(ultima.get("inicio")).toBe("2026-03-15");
   });

   it("dois chips de etiqueta antes do commit acumulam e aparecem na hora", async () => {
      etiquetas.data = [
         { id: 1, nome: "Alfa", cor: "#ff0000" },
         { id: 2, nome: "Bravo", cor: "#00ff00" },
      ];
      abrir();
      // O cabeçalho dos filtros também lista as etiquetas marcadas: só o chip
      // do painel tem `aria-pressed`.
      const chip = (nome: string) =>
         screen
            .getAllByRole("button", { name: new RegExp(nome) })
            .find((el) => el.hasAttribute("aria-pressed"))!;

      await clicar(chip("Alfa"));
      await clicar(chip("Bravo"));

      expect(chip("Alfa").getAttribute("aria-pressed")).toBe("true");
      expect(chip("Bravo").getAttribute("aria-pressed")).toBe("true");
      expect(consulta(escritas.at(-1)!).get("etiquetas")).toBe("1,2");

      await comitarEAguardar();
      expect(chip("Bravo").getAttribute("aria-pressed")).toBe("true");
   });
});

describe("ops/om — busca de texto e Limpar com a navegação pendente", () => {
   const clicar = (el: HTMLElement) =>
      act(async () => {
         fireEvent.click(el);
      });
   const passar = (ms: number) =>
      act(async () => {
         vi.advanceTimersByTime(ms);
      });
   const busca = () => document.getElementById("om-busca") as HTMLInputElement;

   it("digitar, esperar gravar e apagar antes do commit não ressuscita o valor apagado", async () => {
      abrir();

      await mudar(busca(), "ab");
      await passar(500);
      expect(consulta(escritas.at(-1)!).get("busca")).toBe("ab");

      await mudar(busca(), "");
      await passar(500);
      await comitarEAguardar();

      expect(busca().value).toBe("");
      expect(consulta(escritas.at(-1)!).has("busca")).toBe(false);
   });

   it("'Limpar' zera a busca digitada e ela não é gravada depois", async () => {
      reiniciar("status=aprovada");
      abrir();

      await mudar(busca(), "ab");
      await clicar(screen.getByRole("button", { name: "Limpar" }));
      expect(busca().value).toBe("");

      await passar(1000);
      await comitarEAguardar();

      expect(busca().value).toBe("");
      expect(escritas.some((url) => url.includes("busca=ab"))).toBe(false);
   });

   it("'Limpar' zera selos, status e datas na hora, com uma escrita só", async () => {
      reiniciar("status=aprovada&inicio=2026-03-15&fim=2026-11-20");
      abrir();
      expect(inicio().value).toBe("2026-03-15");
      expect(screen.getByText("Início: 15/03/2026")).toBeTruthy();
      expect(screen.getAllByText("Aprovada").length).toBeGreaterThan(0);

      await clicar(screen.getByRole("button", { name: "Limpar" }));

      // A navegação não comitou: o painel já mostra o estado limpo.
      expect(screen.queryByRole("button", { name: "Limpar" })).toBeNull();
      expect(screen.queryByText("Início: 15/03/2026")).toBeNull();
      expect(screen.queryByText("Aprovada")).toBeNull();
      expect(inicio().value).toBe(`${new Date().getFullYear()}-01-01`);
      expect(fim().value).not.toBe("2026-11-20");
      expect(escritas).toEqual(["/ops/om"]);

      await comitarEAguardar();
      expect(screen.queryByRole("button", { name: "Limpar" })).toBeNull();
      expect(inicio().value).not.toBe("2026-03-15");
   });
});

describe("ops/om — estado vazio depois do commit do 'Limpar'", () => {
   it("a lista vazia que é a da consulta anterior vira skeleton até a resposta chegar", async () => {
      reiniciar("status=aprovada");
      const { rerender } = render(
         <QueryClientProvider client={new QueryClient()}>
            <OrdensMissao />
         </QueryClientProvider>
      );
      expect(screen.queryByText("Carregando ordens de missão…")).toBeNull();

      // Consulta nova (sem filtro) em andamento: o dado em tela é o antigo.
      aprovadas.placeholder = true;
      rerender(
         <QueryClientProvider client={new QueryClient()}>
            <OrdensMissao />
         </QueryClientProvider>
      );
      expect(screen.getByText("Carregando ordens de missão…")).toBeTruthy();

      // A resposta chegou: sai o skeleton e vale o texto do vazio.
      aprovadas.placeholder = false;
      rerender(
         <QueryClientProvider client={new QueryClient()}>
            <OrdensMissao />
         </QueryClientProvider>
      );
      expect(screen.queryByText("Carregando ordens de missão…")).toBeNull();
   });
});
