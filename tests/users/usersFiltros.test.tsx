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
const { queryUsers } = vi.hoisted(() => ({ queryUsers: vi.fn() }));
vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao("/users")
);
vi.mock("@/hooks/queries", () => ({
   useUsers: queryUsers,
   useUnidadeOptions: () => [],
}));
vi.mock("@/app/(home)/hooks/usePermBased", () => ({
   PermBased: ({ children }: { children: React.ReactNode }) => children,
   usePermBased: () => ({ hasPerm: () => true }),
}));
vi.mock("@/hooks/useAbaixoDe", () => ({ useAbaixoDe: () => false }));
vi.mock("@/components/export/ExportColumnsModal", () => ({
   ExportColumnsModal: () => null,
}));
vi.mock("@/components/export/ExportCartDrawer", () => ({
   ExportCartDrawer: () => null,
}));
vi.mock("@/app/(home)/users/components/UserTable", () => ({
   UserTable: () => null,
   UserTableSkeleton: () => null,
}));
vi.mock("@/app/(home)/users/components/UserCard", () => ({
   UserCard: () => null,
}));
vi.mock("@/app/(home)/users/components/UserCreateModal", () => ({
   UserCreateModal: () => null,
}));

import UsersPage from "@/app/(home)/users/page";
import { useUsersFilters } from "@/app/(home)/users/hooks/useUsersFilters";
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

/** O item do seletor só aceita o clique que começou nele. */
async function escolher(nome: string) {
   const item = await screen.findByRole("option", { name: nome });
   await agir(() => {
      fireEvent.pointerDown(item, { pointerType: "mouse" });
      fireEvent.mouseDown(item);
      fireEvent.click(item);
   });
}

beforeEach(() => {
   reiniciar();
   queryUsers.mockReturnValue({
      data: {
         items: [{ id: 1, p_g: "1T", nome_guerra: "Fulano" }],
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

describe("useUsersFilters escreve pelo setParams compartilhado", () => {
   it("duas escritas antes do commit se acumulam na URL", async () => {
      const { result } = renderHook(() => useUsersFilters());

      await agir(() => {
         result.current.setPerPage(100);
         result.current.setActive(false);
      });

      const url = new URL(ultimaUrl(), "http://x");
      expect(url.searchParams.get("per_page")).toBe("100");
      expect(url.searchParams.get("active")).toBe("false");
   });

   it("mudar filtro zera a página; os defaults não vão à URL", async () => {
      reiniciar("page=3&per_page=50&active=true");
      const { result } = renderHook(() => useUsersFilters());

      await agir(() => result.current.setQuadro("QOCON"));

      const url = new URL(ultimaUrl(), "http://x");
      expect(url.searchParams.get("quadro")).toBe("QOCON");
      expect(url.searchParams.has("page")).toBe(false);
      expect(url.searchParams.has("per_page")).toBe(false);
      expect(url.searchParams.has("active")).toBe(false);
   });

   it("trocar de página mantém os filtros e não zera a página", async () => {
      reiniciar("quadro=QOCON");
      const { result } = renderHook(() => useUsersFilters());

      await agir(() => result.current.setPage(2));

      const url = new URL(ultimaUrl(), "http://x");
      expect(url.searchParams.get("page")).toBe("2");
      expect(url.searchParams.get("quadro")).toBe("QOCON");
   });

   it("limpar filtros remove busca, P/G, quadro, especialidade e status", async () => {
      reiniciar(
         "search=abc&pg=1T&quadro=QOCON&esp=AV&active=false&per_page=100"
      );
      const { result } = renderHook(() => useUsersFilters());

      await agir(() => result.current.clearFilters());

      const url = new URL(ultimaUrl(), "http://x");
      expect([...url.searchParams.keys()]).toEqual(["per_page"]);
   });
});

describe("filtros da lista de usuários mostram a escolha antes da URL comitar", () => {
   it("quadro: o campo mostra a escolha na hora, depois do commit, e acompanha a URL por fora", async () => {
      render(<UsersPage />);

      fireEvent.click(screen.getByRole("combobox", { name: "Quadro" }));
      await escolher("QOMED");

      expect(
         screen.getByRole("combobox", { name: "Quadro, QOMED" })
      ).toBeTruthy();
      expect(ultimaUrl()).toContain("quadro=QOMED");

      await comitarEAguardar();
      expect(
         screen.getByRole("combobox", { name: "Quadro, QOMED" })
      ).toBeTruthy();

      // Voltar/avançar: a URL por fora com outro quadro muda o campo.
      await agir(() => irPara("quadro=QOFARM"));
      expect(
         screen.getByRole("combobox", { name: "Quadro, QOFARM" })
      ).toBeTruthy();
   });

   it("quadro e depois 'Limpar filtros': depois do commit o campo volta ao default", async () => {
      reiniciar("quadro=QOFARM");
      // Lista vazia com filtro: é onde a tela oferece "Limpar filtros".
      queryUsers.mockReturnValue({
         data: { items: [], pages: 1, total: 0 },
         isLoading: false,
         isFetching: false,
         isError: false,
         refetch: vi.fn(),
      });
      render(<UsersPage />);

      fireEvent.click(screen.getByRole("combobox", { name: "Quadro, QOFARM" }));
      await escolher("QOMED");
      await agir(() =>
         fireEvent.click(
            screen.getAllByRole("button", { name: "Limpar filtros" })[0]
         )
      );
      await comitarEAguardar();

      expect(screen.getByRole("combobox", { name: "Quadro" })).toBeTruthy();
   });

   it("per_page: o select exibe a escolha na hora e acompanha a URL por fora", async () => {
      reiniciar("per_page=25");
      render(<UsersPage />);
      const select = () =>
         screen.getByLabelText("Por página:") as HTMLSelectElement;
      expect(select().value).toBe("25");

      await agir(() =>
         fireEvent.change(select(), { target: { value: "100" } })
      );

      expect(select().value).toBe("100");
      expect(ultimaUrl()).toContain("per_page=100");

      // URL nova por fora (voltar/avançar) realinha.
      await agir(() => irPara("per_page=50"));
      expect(select().value).toBe("50");
   });

   it("página 2 e depois um filtro: depois do commit a paginação está em 1", async () => {
      queryUsers.mockReturnValue({
         data: {
            items: [{ id: 1, p_g: "1T", nome_guerra: "Fulano" }],
            pages: 5,
            total: 130,
         },
         isLoading: false,
         isFetching: false,
         isError: false,
         refetch: vi.fn(),
      });
      render(<UsersPage />);
      const pagina = () =>
         (screen.getByLabelText("Ir para a página") as HTMLSelectElement).value;

      await agir(() =>
         fireEvent.click(screen.getAllByRole("button", { name: /próxima/i })[0])
      );
      expect(pagina()).toBe("2");

      fireEvent.click(screen.getByRole("combobox", { name: "Quadro" }));
      await escolher("QOMED");
      await comitarEAguardar();

      expect(pagina()).toBe("1");
      expect(ultimaUrl()).not.toContain("page=");
   });

   it("dois cliques em próxima andam duas páginas", async () => {
      queryUsers.mockReturnValue({
         data: {
            items: [{ id: 1, p_g: "1T", nome_guerra: "Fulano" }],
            pages: 5,
            total: 130,
         },
         isLoading: false,
         isFetching: false,
         isError: false,
         refetch: vi.fn(),
      });
      render(<UsersPage />);
      const proxima = () =>
         screen.getAllByRole("button", { name: /próxima/i })[0];

      await agir(() => fireEvent.click(proxima()));
      await agir(() => fireEvent.click(proxima()));
      await comitarEAguardar();

      expect(ultimaUrl()).toContain("page=3");
      expect(
         (screen.getByLabelText("Ir para a página") as HTMLSelectElement).value
      ).toBe("3");
   });
});

describe("users — limpeza de defaults com a escrita pendente", () => {
   it("per_page escolhido e um filtro mudado antes do commit: o per_page fica", async () => {
      // `?per_page=50` é o default escrito por link: a limpeza de defaults
      // olhava a URL comitada e apagava o 100 que acabara de ser gravado.
      reiniciar("per_page=50");
      const { result } = renderHook(() => useUsersFilters());

      await agir(() => {
         result.current.setPerPage(100);
         result.current.setQuadro("QOCON");
      });

      const url = new URL(ultimaUrl(), "http://x");
      expect(url.searchParams.get("per_page")).toBe("100");
      expect(url.searchParams.get("quadro")).toBe("QOCON");
   });
});

// A busca vai à URL com pausa; `useFakeTimers` só nos timers do debounce (o
// `act` assíncrono precisa do resto vivo).
const passar = (ms: number) =>
   act(async () => {
      vi.advanceTimersByTime(ms);
   });

describe("users — busca de texto com a navegação pendente", () => {
   beforeEach(() => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
   });
   afterEach(() => {
      vi.useRealTimers();
   });

   const busca = () =>
      screen.getByLabelText("Buscar usuário") as HTMLInputElement;
   const buscaConsultada = () =>
      queryUsers.mock.calls[queryUsers.mock.calls.length - 1][0].search;

   it("digitar, esperar gravar e apagar antes do commit não ressuscita o valor apagado", async () => {
      render(<UsersPage />);

      await agir(() => fireEvent.change(busca(), { target: { value: "ab" } }));
      await passar(350);
      expect(ultimaUrl()).toContain("search=ab");

      await agir(() => fireEvent.change(busca(), { target: { value: "" } }));
      await passar(350);
      await comitarEAguardar();

      expect(busca().value).toBe("");
      expect(buscaConsultada()).toBeUndefined();
   });

   it("voltar para um valor da busca gravado e superado realinha o campo", async () => {
      render(<UsersPage />);

      await agir(() => fireEvent.change(busca(), { target: { value: "ab" } }));
      await passar(350);
      await agir(() => fireEvent.change(busca(), { target: { value: "" } }));
      await passar(350);
      await comitarEAguardar();

      await agir(() => irPara("search=ab"));
      expect(busca().value).toBe("ab");
      expect(buscaConsultada()).toBe("ab");
   });

   it("'Limpar filtros' zera a busca digitada e cancela a gravação dela", async () => {
      queryUsers.mockReturnValue({
         data: { items: [], pages: 1, total: 0 },
         isLoading: false,
         isFetching: false,
         isError: false,
         refetch: vi.fn(),
      });
      reiniciar("quadro=QOFARM");
      render(<UsersPage />);

      await agir(() => fireEvent.change(busca(), { target: { value: "ab" } }));
      await agir(() =>
         fireEvent.click(
            screen.getAllByRole("button", { name: "Limpar filtros" })[0]
         )
      );
      expect(busca().value).toBe("");
      await passar(1000);
      await comitarEAguardar();

      expect(busca().value).toBe("");
      expect(escritas.some((url) => url.includes("search=ab"))).toBe(false);
   });
});

describe("users — 'Limpar filtros' pelo exibido, antes do commit", () => {
   it("zera os controles e as etiquetas na hora, com uma escrita só", async () => {
      queryUsers.mockReturnValue({
         data: { items: [], pages: 1, total: 0 },
         isLoading: false,
         isFetching: false,
         isError: false,
         refetch: vi.fn(),
      });
      reiniciar("pg=CAP&quadro=QOFARM&esp=AV&active=false");
      render(<UsersPage />);

      const etiquetas = () =>
         screen.queryAllByRole("button", { name: /^Remover filtro/ }).length;
      expect(etiquetas()).toBe(3);
      expect(
         screen.getByRole("combobox", { name: "Quadro, QOFARM" })
      ).toBeTruthy();

      await agir(() =>
         fireEvent.click(
            screen.getAllByRole("button", { name: "Limpar filtros" })[0]
         )
      );

      // A navegação não comitou: os controles já mostram o estado limpo.
      expect(etiquetas()).toBe(0);
      expect(screen.getByRole("combobox", { name: "Quadro" })).toBeTruthy();
      expect(
         screen.getByRole("combobox", { name: "Posto/Graduação" })
      ).toBeTruthy();
      expect(
         (screen.getByRole("radio", { name: "Ativos" }) as HTMLInputElement)
            .checked
      ).toBe(true);
      expect(escritas).toEqual(["/users"]);

      await comitarEAguardar();
      expect(etiquetas()).toBe(0);
   });

   it("o estado vazio segue a URL comitada: não vira 'Nenhum usuário cadastrado' antes do commit", async () => {
      queryUsers.mockReturnValue({
         data: { items: [], pages: 1, total: 0 },
         isLoading: false,
         isFetching: false,
         isError: false,
         refetch: vi.fn(),
      });
      reiniciar("quadro=QOFARM");
      render(<UsersPage />);

      await agir(() =>
         fireEvent.click(
            screen.getAllByRole("button", { name: "Limpar filtros" })[0]
         )
      );

      expect(screen.getByText("Nenhum usuário encontrado")).toBeTruthy();
   });
});

describe("users — 'Mostrando' segue as linhas em tela", () => {
   it("trocar de página não muda o intervalo antes de a resposta chegar", async () => {
      queryUsers.mockReturnValue({
         data: {
            items: [{ id: 1, p_g: "1T", nome_guerra: "Fulano" }],
            page: 1,
            per_page: 50,
            pages: 3,
            total: 136,
         },
         isLoading: false,
         isFetching: false,
         isError: false,
         refetch: vi.fn(),
      });
      render(<UsersPage />);
      const mostrando = () => screen.getByText(/Mostrando/).textContent;
      expect(mostrando()).toContain("1–50");

      await agir(() =>
         fireEvent.click(screen.getAllByRole("button", { name: /próxima/i })[0])
      );
      await comitarEAguardar();

      // A URL já está na página 2 e o paginador também; as linhas, não.
      expect(
         (screen.getByLabelText("Ir para a página") as HTMLSelectElement).value
      ).toBe("2");
      expect(mostrando()).toContain("1–50");
   });
});

describe("users — estado vazio depois do commit do 'Limpar'", () => {
   const vazio = (extra: Record<string, unknown> = {}) => ({
      data: { items: [], pages: 1, total: 0 },
      isLoading: false,
      isFetching: false,
      isPlaceholderData: false,
      isError: false,
      refetch: vi.fn(),
      ...extra,
   });

   it("lista filtrada vazia, Limpar e commit: enquanto a resposta nova não chega é skeleton, não 'cadastrado'", async () => {
      queryUsers.mockReturnValue(vazio());
      reiniciar("quadro=QOFARM");
      const { rerender } = render(<UsersPage />);
      expect(screen.getByText("Nenhum usuário encontrado")).toBeTruthy();

      await agir(() =>
         fireEvent.click(
            screen.getAllByRole("button", { name: "Limpar filtros" })[0]
         )
      );
      // A consulta nova ainda não respondeu: o dado em tela é o do filtro antigo.
      queryUsers.mockReturnValue(
         vazio({ isFetching: true, isPlaceholderData: true })
      );
      await comitarEAguardar();

      expect(screen.queryByText("Nenhum usuário cadastrado")).toBeNull();
      expect(screen.queryByText("Nenhum usuário encontrado")).toBeNull();
      expect(screen.getByText("Carregando usuários…")).toBeTruthy();

      // A resposta chegou, vazia de verdade: agora vale o texto sem filtro.
      queryUsers.mockReturnValue(vazio());
      rerender(<UsersPage />);
      expect(screen.getByText("Nenhum usuário cadastrado")).toBeTruthy();
   });
});
