// @vitest-environment jsdom

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   act,
   cleanup,
   fireEvent,
   render,
   renderHook,
   screen,
} from "@testing-library/react";

// `replace` NÃO comita na hora: simula a transição do App Router, em que
// `useSearchParams` só reflete a URL nova depois do commit
// (`tests/helpers/navegacaoPendente.ts`).
const { useTrips } = vi.hoisted(() => ({ useTrips: vi.fn() }));
vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao("/ops/trip")
);
vi.mock("@/hooks/queries", () => ({
   useTrips,
   useFuncoes: () => ({
      funcoes: [],
      codigos: [],
      labelShort: (v: string) => v,
      label: (v: string) => v,
   }),
}));
vi.mock("@/hooks/useAbaixoDe", () => ({ useAbaixoDe: () => false }));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: () => null,
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/components/export/ExportColumnsModal", () => ({
   ExportColumnsModal: () => null,
}));
vi.mock("@/components/export/ExportCartDrawer", () => ({
   ExportCartDrawer: () => null,
}));
vi.mock("@/app/(home)/ops/trip/components/TripRow", () => ({
   TripRow: () => null,
}));
vi.mock("@/app/(home)/ops/trip/components/TripCard", () => ({
   TripCard: () => null,
}));

import TripPage from "@/app/(home)/ops/trip/page";
import { useTripList } from "@/app/(home)/ops/trip/hooks/useTripList";

import {
   comitarEAguardar,
   escritas,
   irPara,
   reiniciar,
} from "../helpers/navegacaoPendente";

function ultimaUrl() {
   return String(escritas[escritas.length - 1]);
}

// `act` assíncrono: o consumidor da URL suspende enquanto a transição está
// pendente e o `act` síncrono deixaria o render seguinte para depois.
const agir = (fn: () => void) => act(async () => fn());

beforeEach(() => {
   reiniciar();
   useTrips.mockReturnValue({
      data: {
         items: [{ id: 1, user: { posto: { short: "1T" } } }],
         page: 1,
         pages: 1,
         total: 1,
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      refetch: vi.fn(),
   });
});

afterEach(() => {
   cleanup();
   vi.clearAllMocks();
});

describe("useTripList escreve pelo setParams compartilhado", () => {
   it("duas escritas antes do commit se acumulam na URL", async () => {
      const { result } = renderHook(() => useTripList());

      await agir(() => {
         result.current.handlePerPageChange(100);
         result.current.updateFilter("active", false);
      });

      const url = new URL(ultimaUrl(), "http://x");
      expect(url.searchParams.get("per_page")).toBe("100");
      expect(url.searchParams.get("active")).toBe("false");
   });

   it("mudar filtro zera a página e os defaults saem da URL", async () => {
      reiniciar("page=3&per_page=25&active=true");
      const { result } = renderHook(() => useTripList());

      await agir(() => result.current.updateFilter("func", ["pil"]));

      const url = new URL(ultimaUrl(), "http://x");
      expect(url.searchParams.get("func")).toBe("pil");
      expect(url.searchParams.has("page")).toBe(false);
      expect(url.searchParams.has("per_page")).toBe(false);
      expect(url.searchParams.has("active")).toBe(false);
   });

   it("limpar filtros zera a query inteira, inclusive parâmetro desconhecido", async () => {
      reiniciar(
         "search=abc&pg=1T&func=pil&oper=op&active=false&page=2&per_page=100&outro=1"
      );
      const { result } = renderHook(() => useTripList());

      await agir(() => result.current.clearFilters());

      expect(ultimaUrl()).toBe("/ops/trip");
   });
});

describe("controles da lista de tripulantes com a navegação pendente", () => {
   const radio = (nome: string) =>
      screen.getByRole("radio", { name: nome }) as HTMLInputElement;
   const perPage = () =>
      screen.getByLabelText("Por página:") as HTMLSelectElement;

   it("per_page: o select exibe a escolha na hora e acompanha a URL por fora", async () => {
      render(<TripPage />);
      expect(perPage().value).toBe("25");

      await agir(() =>
         fireEvent.change(perPage(), { target: { value: "100" } })
      );

      expect(perPage().value).toBe("100");
      expect(ultimaUrl()).toContain("per_page=100");

      // Voltar/avançar muda a URL por fora: o select acompanha.
      await agir(() => irPara("per_page=50"));
      expect(perPage().value).toBe("50");
   });

   it("Por página e depois 'Limpar filtros' antes do commit: volta a 25 na hora", async () => {
      reiniciar("pg=2s");
      render(<TripPage />);
      await agir(() =>
         fireEvent.change(perPage(), { target: { value: "100" } })
      );
      expect(perPage().value).toBe("100");

      await agir(() =>
         fireEvent.click(screen.getAllByText("Limpar filtros")[0])
      );
      expect(perPage().value).toBe("25");
   });

   it("Inativos e depois 'Limpar filtros' com a escrita pendente: o recorte volta a Ativos", async () => {
      reiniciar("pg=2s");
      render(<TripPage />);

      await agir(() => fireEvent.click(radio("Inativos")));
      expect(radio("Inativos").checked).toBe(true);

      await agir(() =>
         fireEvent.click(screen.getAllByText("Limpar filtros")[0])
      );
      await comitarEAguardar();

      expect(ultimaUrl()).toBe("/ops/trip");
      expect(radio("Ativos").checked).toBe(true);
      expect(radio("Inativos").checked).toBe(false);
   });

   it("página 2 e depois um filtro que zera a página: depois do commit a paginação está em 1", async () => {
      useTrips.mockReturnValue({
         data: {
            items: [{ id: 1, user: { posto: { short: "1T" } } }],
            page: 1,
            pages: 5,
            total: 130,
         },
         isLoading: false,
         isFetching: false,
         isError: false,
         refetch: vi.fn(),
      });
      render(<TripPage />);
      const pagina = () =>
         (screen.getByLabelText("Ir para a página") as HTMLSelectElement).value;

      await agir(() =>
         fireEvent.click(screen.getAllByRole("button", { name: /próxima/i })[0])
      );
      expect(pagina()).toBe("2");

      await agir(() => fireEvent.click(radio("Inativos")));
      await comitarEAguardar();

      expect(pagina()).toBe("1");
      expect(ultimaUrl()).not.toContain("page=");
   });
});

describe("ops/trip — chips e defaults com a navegação pendente", () => {
   const radio = (nome: string) =>
      screen.getByRole("radio", { name: nome }) as HTMLInputElement;
   const chip = (nome: string) =>
      screen.queryByRole("button", { name: `Remover filtro ${nome}` });

   it("remover dois chips antes do commit remove os dois, e a escolha aparece na hora", async () => {
      reiniciar("pg=1s,2s,3s");
      render(<TripPage />);

      await agir(() => fireEvent.click(chip("2º Sgt")!));
      expect(chip("2º Sgt")).toBeNull();
      await agir(() => fireEvent.click(chip("3º Sgt")!));
      expect(chip("3º Sgt")).toBeNull();
      expect(chip("1º sgt")).not.toBeNull();

      expect(new URL(ultimaUrl(), "http://x").searchParams.get("pg")).toBe(
         "1s"
      );
      await comitarEAguardar();
      expect(chip("1º sgt")).not.toBeNull();
      expect(chip("2º Sgt")).toBeNull();
   });

   it("per_page escolhido e um filtro mudado antes do commit: o per_page fica", async () => {
      // `?per_page=25` é o default escrito por link: a limpeza de defaults
      // olhava a URL comitada e apagava o 50 que acabara de ser gravado.
      reiniciar("per_page=25");
      render(<TripPage />);

      await agir(() =>
         fireEvent.change(screen.getByLabelText("Por página:"), {
            target: { value: "50" },
         })
      );
      await agir(() => fireEvent.click(radio("Inativos")));

      const url = new URL(ultimaUrl(), "http://x");
      expect(url.searchParams.get("per_page")).toBe("50");
      expect(url.searchParams.get("active")).toBe("false");
   });
});

describe("ops/trip — paginação, busca e Limpar com a navegação pendente", () => {
   const radio = (nome: string) =>
      screen.getByRole("radio", { name: nome }) as HTMLInputElement;
   const chip = (nome: string) =>
      screen.queryByRole("button", { name: `Remover filtro ${nome}` });
   const busca = () =>
      screen.getByLabelText("Buscar tripulante") as HTMLInputElement;
   const passar = (ms: number) =>
      act(async () => {
         vi.advanceTimersByTime(ms);
      });
   const dadosDaPagina = (page: number) => ({
      data: {
         items: [{ id: 1, user: { posto: { short: "1T" } } }],
         page,
         per_page: 25,
         pages: 5,
         total: 130,
      },
      isLoading: false,
      isFetching: false,
      isError: false,
      refetch: vi.fn(),
   });

   it("a pastilha da paginação fica na página da URL até os dados chegarem", async () => {
      useTrips.mockReturnValue(dadosDaPagina(1));
      render(<TripPage />);
      const pagina = () =>
         (screen.getByLabelText("Ir para a página") as HTMLSelectElement).value;
      const proxima = () =>
         screen.getAllByRole("button", { name: /próxima/i })[0];
      const mostrando = () => screen.getByText(/Mostrando/).textContent;

      await agir(() => fireEvent.click(proxima()));
      await comitarEAguardar();

      // A URL comitou a página 2; a resposta (e as linhas) ainda é a da 1.
      expect(ultimaUrl()).toContain("page=2");
      expect(pagina()).toBe("2");
      expect(mostrando()).toContain("1–25");

      // Enter/próxima nessa janela parte da página 2, não da 1.
      await agir(() => fireEvent.click(proxima()));
      expect(ultimaUrl()).toContain("page=3");
   });

   describe("busca digitada", () => {
      beforeEach(() => {
         vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
      });
      afterEach(() => {
         vi.useRealTimers();
      });

      it("'Limpar filtros' zera a busca digitada e ela não é gravada depois", async () => {
         reiniciar("pg=2s");
         render(<TripPage />);

         await agir(() =>
            fireEvent.change(busca(), { target: { value: "ab" } })
         );
         await agir(() =>
            fireEvent.click(screen.getAllByText("Limpar filtros")[0])
         );
         expect(busca().value).toBe("");

         await passar(1000);
         await comitarEAguardar();

         expect(busca().value).toBe("");
         expect(escritas.some((url) => url.includes("search=ab"))).toBe(false);
         expect(ultimaUrl()).toBe("/ops/trip");
      });

      it("digitar, esperar gravar e apagar antes do commit não ressuscita o valor apagado", async () => {
         render(<TripPage />);

         await agir(() =>
            fireEvent.change(busca(), { target: { value: "ab" } })
         );
         await passar(350);
         expect(ultimaUrl()).toContain("search=ab");

         await agir(() => fireEvent.change(busca(), { target: { value: "" } }));
         await passar(350);
         await comitarEAguardar();

         expect(busca().value).toBe("");
         expect(
            useTrips.mock.calls[useTrips.mock.calls.length - 1][0].search
         ).toBeUndefined();
      });
   });

   it("'Limpar filtros' zera chips, contador e recorte na hora, com uma escrita só", async () => {
      reiniciar("pg=1s,2s&func=pil&active=false&per_page=50");
      render(<TripPage />);
      expect(chip("2º Sgt")).not.toBeNull();
      expect(radio("Inativos").checked).toBe(true);
      expect(
         (screen.getByLabelText("Por página:") as HTMLSelectElement).value
      ).toBe("50");

      await agir(() =>
         fireEvent.click(screen.getAllByText("Limpar filtros")[0])
      );

      // A navegação não comitou: tudo já mostra o estado limpo.
      expect(chip("2º Sgt")).toBeNull();
      expect(chip("1º sgt")).toBeNull();
      expect(screen.queryByText("Limpar filtros")).toBeNull();
      expect(radio("Ativos").checked).toBe(true);
      expect(
         (screen.getByLabelText("Por página:") as HTMLSelectElement).value
      ).toBe("25");
      expect(escritas).toEqual(["/ops/trip"]);

      await comitarEAguardar();
      expect(chip("2º Sgt")).toBeNull();
      expect(radio("Ativos").checked).toBe(true);
   });

   it("o contador do masthead e o estado vazio seguem a URL comitada, não o clique", async () => {
      reiniciar("active=false");
      useTrips.mockReturnValue({
         data: { items: [], page: 1, per_page: 25, pages: 1, total: 0 },
         isLoading: false,
         isFetching: false,
         isError: false,
         refetch: vi.fn(),
      });
      render(<TripPage />);
      expect(screen.getByText("0 inativos")).toBeTruthy();

      await agir(() => fireEvent.click(radio("ativos".replace("a", "A"))));

      // O recorte já mostra "Ativos", mas a lista em tela ainda é a dos inativos.
      expect(radio("Ativos").checked).toBe(true);
      expect(screen.getByText("0 inativos")).toBeTruthy();
      expect(screen.getByText("Nenhum tripulante encontrado")).toBeTruthy();
   });
});

describe("ops/trip — escolha no MultiSelect seguida de Limpar ou do X do chip", () => {
   // Parte SEM filtro na URL: o controle só mostra a escolha porque ela está no
   // valor exibido da tela. Se o MultiSelect guardasse um otimista próprio, ele
   // seguiria mostrando "2º Sgt" até o commit, com chip e botão já sumidos.
   const gatilho = () =>
      screen.getByRole("combobox", { name: /^Posto\/Graduação/ });
   const chip = (nome: string) =>
      screen.queryByRole("button", { name: `Remover filtro ${nome}` });

   async function escolherSgt() {
      render(<TripPage />);
      expect(gatilho().textContent).toContain("Posto/Graduação");
      await agir(() => fireEvent.click(gatilho()));
      await agir(() =>
         fireEvent.click(screen.getByRole("option", { name: "2º Sgt" }))
      );
      expect(gatilho().textContent).toContain("2º Sgt");
   }

   it("'Limpar filtros' antes do commit: o gatilho volta ao placeholder na hora e depois", async () => {
      await escolherSgt();

      await agir(() =>
         fireEvent.click(screen.getAllByText("Limpar filtros")[0])
      );
      expect(gatilho().textContent).toContain("Posto/Graduação");
      expect(screen.queryByText("Limpar filtros")).toBeNull();

      await comitarEAguardar();
      expect(gatilho().textContent).toContain("Posto/Graduação");
      expect(ultimaUrl()).toBe("/ops/trip");
   });

   it("X do chip antes do commit: o gatilho volta ao placeholder na hora e depois", async () => {
      await escolherSgt();

      await agir(() => fireEvent.click(chip("2º Sgt")!));
      expect(chip("2º Sgt")).toBeNull();
      expect(gatilho().textContent).toContain("Posto/Graduação");

      await comitarEAguardar();
      expect(gatilho().textContent).toContain("Posto/Graduação");
   });
});

describe("ops/trip — estado vazio depois do commit do 'Limpar'", () => {
   const vazio = (extra: Record<string, unknown> = {}) => ({
      data: { items: [], page: 1, per_page: 25, pages: 1, total: 0 },
      isLoading: false,
      isFetching: false,
      isPlaceholderData: false,
      isError: false,
      refetch: vi.fn(),
      ...extra,
   });

   it("lista filtrada vazia, Limpar e commit: enquanto a resposta nova não chega é skeleton, não 'cadastrado'", async () => {
      reiniciar("active=false");
      useTrips.mockReturnValue(vazio());
      const { rerender } = render(<TripPage />);
      expect(screen.getByText("Nenhum tripulante encontrado")).toBeTruthy();

      await agir(() =>
         fireEvent.click(screen.getAllByText("Limpar filtros")[0])
      );
      // A consulta nova ainda não respondeu: o dado em tela é o do filtro antigo.
      useTrips.mockReturnValue(
         vazio({ isFetching: true, isPlaceholderData: true })
      );
      await comitarEAguardar();

      expect(screen.queryByText("Nenhum tripulante cadastrado")).toBeNull();
      expect(screen.queryByText("Nenhum tripulante encontrado")).toBeNull();
      expect(screen.getByText("Carregando tripulantes…")).toBeTruthy();

      // A resposta chegou, vazia de verdade: agora vale o texto sem filtro.
      useTrips.mockReturnValue(vazio());
      rerender(<TripPage />);
      expect(screen.getByText("Nenhum tripulante cadastrado")).toBeTruthy();
   });
});
