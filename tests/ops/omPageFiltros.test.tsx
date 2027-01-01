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
interface ParamsOrdens {
   status?: string[];
   data_inicio?: string;
   data_fim?: string;
}
const { etiquetas, aprovadas } = vi.hoisted(() => ({
   aprovadas: { placeholder: false, total: 0, params: {} as ParamsOrdens },
   etiquetas: {
      data: [] as { id: number; nome: string; cor: string }[],
   },
}));
vi.mock("@/hooks/queries", () => ({
   useEtiquetas: () => etiquetas,
   // A consulta das aprovadas segue `aprovadas`; a dos rascunhos, não.
   useOrdens: (params: ParamsOrdens) => {
      if (params.status?.[0] !== "rascunho") aprovadas.params = params;
      return {
         data: {
            items: [],
            total: params.status?.[0] === "rascunho" ? 0 : aprovadas.total,
            pages: 0,
         },
         isLoading: false,
         isError: false,
         isPlaceholderData:
            params.status?.[0] === "rascunho" ? false : aprovadas.placeholder,
      };
   },
   useDeleteOrdem: () => ({ mutate: vi.fn() }),
}));
vi.mock("@/app/context/auth", () => ({ useAuth: () => ({ activeOrg: null }) }));
vi.mock("@/app/context/toast", () => ({ useToast: () => ({ push: vi.fn() }) }));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: ({ children }: { children: React.ReactNode }) => children,
}));
vi.mock("@/app/(home)/ops/om/components/ListaOrdens", () => ({
   ListaOrdens: () => null,
   ListaOrdensSkeleton: () => <p>Carregando ordens de missão…</p>,
}));

import OrdensMissao from "@/app/(home)/ops/om/page";
import { formatDateFull, todayUtcIso } from "utils/dateHandler";

/** Largura da janela: `false` é abaixo de `lg`, com os filtros em painel. */
let largo = true;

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
   aprovadas.total = 0;
   largo = true;
   vi.stubGlobal("matchMedia", () => ({
      matches: largo,
      addEventListener: () => {},
      removeEventListener: () => {},
   }));
   // Só os timers do debounce: o `act` assíncrono precisa do resto vivo.
   vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
   reiniciar();
});

afterEach(() => {
   cleanup();
   vi.useRealTimers();
   vi.unstubAllGlobals();
});

function montar() {
   render(
      <QueryClientProvider client={new QueryClient()}>
         <OrdensMissao />
      </QueryClientProvider>
   );
}

const clicar = (el: HTMLElement) =>
   act(async () => {
      fireEvent.click(el);
   });
const passar = (ms: number) =>
   act(async () => {
      vi.advanceTimersByTime(ms);
   });
const botao = (name: string | RegExp) => screen.getByRole("button", { name });
const periodo = () => botao(/^Período/);
const busca = () => screen.getByRole("searchbox") as HTMLInputElement;
const campo = (nome: "Status" | "Etiquetas") =>
   screen.getByRole("combobox", { name: new RegExp(`^${nome}`) });
/** O item do seletor só aceita o clique que começou nele. */
const marcar = (nome: string) =>
   act(async () => {
      const item = screen.getByRole("option", { name: nome });
      fireEvent.pointerDown(item, { pointerType: "mouse" });
      fireEvent.click(item);
   });

/** Janela larga, com o balão do período aberto. */
function abrir() {
   montar();
   fireEvent.click(periodo());
}

const inicio = () => screen.getByLabelText("De") as HTMLInputElement;
const fim = () => screen.getByLabelText("Até") as HTMLInputElement;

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
      expect(screen.queryByText("Limpar filtros")).toBeNull();

      await mudar(inicio(), "2026-03-15");
      await act(async () => {
         vi.advanceTimersByTime(500);
      });

      // A navegação não comitou: a URL comitada ainda é a vazia.
      expect(escritas).toHaveLength(1);
      expect(screen.getByText("Início: 15/03/2026")).toBeTruthy();
      expect(screen.getByText("Limpar filtros")).toBeTruthy();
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
   it("marcar e desmarcar um status antes do commit deixa a URL sem status", async () => {
      montar();

      await clicar(campo("Status"));
      await marcar("Aprovada");
      expect(consulta(escritas.at(-1)!).get("status")).toBe("aprovada");

      // Desfaz: a lista volta a `[]`, igual à URL comitada — e mesmo assim
      // precisa ser gravada, senão `status=aprovada` pendente prevalece.
      await marcar("Aprovada");
      await comitarEAguardar();

      expect(consulta(escritas.at(-1)!).has("status")).toBe(false);
   });

   it("mudar a data não regrava o status ainda pendente", async () => {
      montar();

      await clicar(campo("Status"));
      await marcar("Aprovada");
      await clicar(periodo());
      await mudar(inicio(), "2026-03-15");
      await passar(500);

      const ultima = consulta(escritas.at(-1)!);
      expect(ultima.get("status")).toBe("aprovada");
      expect(ultima.get("inicio")).toBe("2026-03-15");
   });

   it("dois chips de etiqueta antes do commit acumulam e aparecem na hora", async () => {
      etiquetas.data = [
         { id: 1, nome: "Alfa", cor: "#ff0000" },
         { id: 2, nome: "Bravo", cor: "#00ff00" },
      ];
      largo = false;
      montar();
      await clicar(botao("Filtros"));
      const chip = (nome: string) => botao(nome);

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
      await clicar(botao("Limpar filtros"));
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

      await clicar(botao("Limpar filtros"));

      // A navegação não comitou: o painel já mostra o estado limpo.
      expect(
         screen.queryByRole("button", { name: "Limpar filtros" })
      ).toBeNull();
      expect(screen.queryByText("Início: 15/03/2026")).toBeNull();
      expect(screen.queryByText("Aprovada")).toBeNull();
      // O clique fora fechou o balão.
      await clicar(periodo());
      expect(inicio().value).toBe(todayUtcIso(-30));
      expect(fim().value).toBe("");
      expect(escritas).toEqual(["/ops/om"]);

      await comitarEAguardar();
      expect(
         screen.queryByRole("button", { name: "Limpar filtros" })
      ).toBeNull();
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

describe("ops/om — período padrão", () => {
   it("abre nos últimos 30 dias em diante, sem data fim na consulta", () => {
      montar();
      const de = todayUtcIso(-30);
      expect(periodo().textContent).toBe(`A partir de ${formatDateFull(de)}`);
      expect(aprovadas.params.data_inicio).toBe(de);
      expect(aprovadas.params.data_fim).toBeUndefined();
      expect(screen.queryByText("Limpar filtros")).toBeNull();
   });

   it("esvaziar o 'Até' volta ao período sem fim", async () => {
      reiniciar("fim=2099-11-20");
      abrir();
      await mudar(fim(), "");
      await comitarEAguardar();

      expect(consulta(escritas.at(-1)!).has("fim")).toBe(false);
      expect(fim().value).toBe("");
      expect(aprovadas.params.data_fim).toBeUndefined();
      expect(inicio().max).toBe("9999-12-31");
   });
});

describe("ops/om — período e etiquetas removíveis na janela larga", () => {
   it("o botão diz o período e a data pendente vale ao fechar por Esc", async () => {
      reiniciar("inicio=2026-01-01&fim=2027-01-28");
      montar();
      expect(periodo().textContent).toBe("01/01/2026 a 28/01/2027");
      expect(screen.queryByLabelText("De")).toBeNull();

      await clicar(periodo());
      act(() => inicio().focus());
      await mudar(inicio(), "2026-03-15");
      await act(async () => {
         fireEvent.keyDown(inicio(), { key: "Escape" });
      });

      expect(screen.queryByLabelText("De")).toBeNull();
      expect(consulta(escritas.at(-1)!).get("inicio")).toBe("2026-03-15");
      expect(periodo().textContent).toBe("15/03/2026 a 28/01/2027");
   });

   it("período invertido avisa no botão e no campo", async () => {
      reiniciar("inicio=2026-08-01&fim=2026-02-01");
      abrir();
      expect(periodo().title).toBe("Data fim anterior à data início");
      expect(screen.getByText("Data fim anterior à data início")).toBeTruthy();
      expect(inicio().getAttribute("aria-invalid")).toBe("true");
   });

   it("cada etiqueta removível tira só o seu filtro", async () => {
      etiquetas.data = [
         { id: 1, nome: "Alfa", cor: "#ff0000" },
         { id: 2, nome: "Bravo", cor: "#00ff00" },
      ];
      reiniciar(
         "status=aprovada,cancelada&etiquetas=1,2&inicio=2026-03-15&fim=2026-11-20"
      );
      montar();

      for (const [nome, chave, resta] of [
         ["Aprovada", "status", "cancelada"],
         ["Alfa", "etiquetas", "2"],
         ["Início: 15/03/2026", "inicio", null],
         ["Fim: 20/11/2026", "fim", null],
      ] as const) {
         await clicar(botao(`Remover filtro ${nome}`));
         expect(consulta(escritas.at(-1)!).get(chave)).toBe(resta);
      }
      expect(botao("Remover filtro Cancelada")).toBeTruthy();
      expect(botao("Remover filtro Bravo")).toBeTruthy();
   });

   it("o seletor de etiquetas grava os ids", async () => {
      etiquetas.data = [{ id: 7, nome: "Alfa", cor: "#ff0000" }];
      montar();
      await clicar(campo("Etiquetas"));
      await marcar("Alfa");
      expect(consulta(escritas.at(-1)!).get("etiquetas")).toBe("7");
   });
});

describe("ops/om — filtros em painel abaixo de lg", () => {
   it("o botão conta as escolhas e o painel tem datas, status, etiquetas, Limpar e o total", async () => {
      largo = false;
      aprovadas.total = 41;
      etiquetas.data = [{ id: 1, nome: "Alfa", cor: "#ff0000" }];
      reiniciar("status=aprovada&etiquetas=1");
      montar();
      expect(screen.queryByRole("button", { name: /^Período/ })).toBeNull();
      expect(screen.queryByText("Limpar filtros")).toBeNull();

      await clicar(botao("Filtros2"));
      const painel = within(screen.getByRole("dialog"));
      expect(painel.getByLabelText("De")).toBeTruthy();
      expect(painel.getByLabelText("Até")).toBeTruthy();
      expect(painel.getByRole("combobox", { name: /^Status/ })).toBeTruthy();
      expect(
         painel
            .getByRole("button", { name: "Alfa" })
            .getAttribute("aria-pressed")
      ).toBe("true");
      expect(
         painel.getByRole("button", { name: "Ver 41 ordens" })
      ).toBeTruthy();

      await clicar(painel.getByRole("button", { name: "Limpar" }));
      expect(escritas).toEqual(["/ops/om"]);
   });

   it("a data pendente vale ao fechar o painel por Esc", async () => {
      largo = false;
      montar();
      await clicar(botao("Filtros"));
      act(() => inicio().focus());
      await mudar(inicio(), "2026-03-15");
      await act(async () => {
         fireEvent.keyDown(inicio(), { key: "Escape" });
      });
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(consulta(escritas.at(-1)!).get("inicio")).toBe("2026-03-15");
   });
});

describe("ops/om — abas pela URL", () => {
   const aba = (nome: string) =>
      screen.getByRole("tab", { name: new RegExp(`^${nome}`) });

   it("trocar de aba preserva os filtros e zera a página; voltar/avançar acompanham", async () => {
      reiniciar("status=aprovada&page=3");
      aprovadas.total = 1;
      montar();
      expect(aba("Aprovadas").getAttribute("aria-selected")).toBe("true");
      expect(screen.getByText("1 missão encontrada").getAttribute("role")).toBe(
         "status"
      );
      // A página além do fim (a consulta diz 0 páginas) já foi corrigida.
      await comitarEAguardar();
      await act(async () => irPara("status=aprovada&page=3"));
      escritas.length = 0;

      await clicar(aba("Rascunhos"));
      const url = consulta(escritas.at(-1)!);
      expect(url.get("tab")).toBe("rascunho");
      expect(url.get("status")).toBe("aprovada");
      expect(url.has("page")).toBe(false);
      await comitarEAguardar();
      expect(aba("Rascunhos").getAttribute("aria-selected")).toBe("true");
      // Os filtros só valem em Aprovadas.
      expect(screen.queryByRole("searchbox")).toBeNull();
      expect(screen.getByText("0 rascunhos encontrados")).toBeTruthy();

      await act(async () => irPara("status=aprovada"));
      expect(aba("Aprovadas").getAttribute("aria-selected")).toBe("true");
      expect(busca()).toBeTruthy();
      await act(async () => irPara("tab=rascunho"));
      expect(aba("Rascunhos").getAttribute("aria-selected")).toBe("true");
   });

   it("a aba muda no clique, e dá para desistir antes do commit", async () => {
      montar();
      await clicar(aba("Rascunhos"));
      expect(aba("Rascunhos").getAttribute("aria-selected")).toBe("true");

      await clicar(aba("Aprovadas"));
      expect(aba("Aprovadas").getAttribute("aria-selected")).toBe("true");
      await comitarEAguardar();
      expect(aba("Aprovadas").getAttribute("aria-selected")).toBe("true");
      expect(consulta(escritas.at(-1)!).has("tab")).toBe(false);
   });
});
