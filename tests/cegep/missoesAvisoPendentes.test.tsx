// @vitest-environment jsdom

// Aviso das missões pendentes na área da lista de Registros. Só a API é
// simulada: a consulta, o filtro `status` e o estado de erro são os reais.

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
import { queryClientDoApp } from "../helpers/queryClientDoApp";
import { reiniciar } from "../helpers/navegacaoPendente";

vi.mock("next/navigation", async () =>
   (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/cegep/missoes"
   )
);

const api = vi.hoisted(() => ({ request: vi.fn() }));
vi.mock("services/Api", async (original) => ({
   ...(await original<typeof import("services/Api")>()),
   request: api.request,
   default: api.request,
}));
vi.mock("@/hooks/queries/useEtiquetasMissoes", () => {
   const resultado = {
      data: [],
      isError: false,
      isFetching: false,
      refetch: () => {},
   };
   return { useEtiquetasMissoes: () => resultado };
});

import { AvisoPendentes } from "@/app/(home)/cegep/missoes/registros/components/AvisoPendentes";
import { RegisPage } from "@/app/(home)/cegep/missoes/registros/register";
import { missaoKeys, useCreateUpdateMissao } from "@/hooks/queries/useMissoes";
import type { Missao } from "services/routes/cegep/missoes";

const pendente = (id: number, extra: Record<string, unknown> = {}) => ({
   id,
   tipo_doc: "om",
   n_doc: String(id),
   desc: "Apoio",
   users: [],
   afast: "2026-12-21T08:00:00",
   regres: "2026-12-23T18:00:00",
   status: "pendente",
   ...extra,
});
const pendentes = (n: number) =>
   Array.from({ length: n }, (_, i) => pendente(100 + i));
/** Regresso (e afastamento) no mesmo dia. */
const noDia = (id: number, dia: string) =>
   pendente(id, { afast: `${dia}T08:00:00`, regres: `${dia}T18:00:00` });

const resposta = (items: unknown[], total = items.length) =>
   new Response(
      JSON.stringify({
         status: "success",
         data: items,
         total,
         page: 1,
         per_page: 100,
         pages: 1,
      })
   );
const falha = () =>
   new Response(JSON.stringify({ message: "Sem permissão" }), { status: 403 });

const responder = (items: unknown[], total?: number) =>
   api.request.mockImplementation(async () => resposta(items, total));

let client: QueryClient;
const montar = (no: React.ReactNode = <AvisoPendentes />) =>
   render(<QueryClientProvider client={client}>{no}</QueryClientProvider>);
/** Parâmetros de cada consulta à lista de missões. */
const consultadas = () => api.request.mock.calls.map((c) => c[3]);
const botao = (nome: string) => screen.getByRole("button", { name: nome });
/** A linha fechada, que é o próprio botão. */
const linha = () => screen.getByRole("button", { name: /(Ver|Ocultar)$/ });
const carregar = async (texto: string) => {
   await screen.findByText(texto);
};
const abrir = () => fireEvent.click(linha());

beforeEach(() => {
   // Só o relógio do calendário: a consulta segue com os timers reais.
   vi.useFakeTimers({ toFake: ["Date"] });
   vi.setSystemTime(new Date(2027, 0, 1, 12, 0));
   client = queryClientDoApp();
   api.request.mockReset();
   window.matchMedia = (() => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
   })) as unknown as typeof window.matchMedia;
   reiniciar();
   window.localStorage.clear();
});
afterEach(() => {
   cleanup();
   client.clear();
   vi.useRealTimers();
});

describe("aviso das missões pendentes", () => {
   it("consulta só as pendentes, até 100", async () => {
      responder(pendentes(1));
      montar();
      await carregar("1 missão pendente");
      expect(consultadas()).toEqual([
         { status: "pendente", page: "1", per_page: "100" },
      ]);
   });

   it("começa numa linha fechada, que abre e recolhe e não grava", async () => {
      responder(pendentes(8));
      montar();
      await carregar("8 missões pendentes");
      const b = linha();
      const painel = document.getElementById(b.getAttribute("aria-controls")!)!;
      expect(b.getAttribute("aria-expanded")).toBe("false");
      expect(b.textContent).toContain("Ver");
      expect(painel.hidden).toBe(true);
      expect(screen.queryAllByRole("link")).toHaveLength(0);

      fireEvent.click(b);
      expect(b.getAttribute("aria-expanded")).toBe("true");
      expect(b.textContent).toContain("Ocultar");
      expect(painel.hidden).toBe(false);
      expect(screen.getAllByRole("link")).toHaveLength(8);
      expect(screen.queryByText(/mais recentes/)).toBeNull();
      expect(window.localStorage.length).toBe(0);

      fireEvent.click(b);
      expect(screen.queryAllByRole("link")).toHaveLength(0);
   });

   it("ordena da mais antiga para a mais nova, com id no empate", async () => {
      responder([
         noDia(5, "2026-12-20"),
         noDia(9, "2026-11-10"),
         noDia(3, "2026-12-20"),
         noDia(7, "2026-12-01"),
      ]);
      montar();
      await carregar("4 missões pendentes");
      expect(linha().textContent).toContain(
         "Mais antiga: OM 9, regresso há 52 dias"
      );
      abrir();
      expect(
         screen.getAllByRole("link").map((a) => a.getAttribute("href"))
      ).toEqual([9, 7, 3, 5].map((id) => `/cegep/missoes/${id}`));
   });

   it("cada linha traz documento, descrição, período, militares e dias", async () => {
      responder([
         pendente(1, { desc: "Apoio Proantar", users: [{}, {}] }),
         pendente(2, {
            afast: "2026-11-30T08:00:00",
            regres: "2026-12-02T18:00:00",
            users: [{}],
         }),
         noDia(3, "2026-11-10"),
         pendente(4, {
            afast: "2026-12-09T08:00:00",
            regres: "2026-12-11T18:00:00",
         }),
      ]);
      montar();
      await carregar("4 missões pendentes");
      abrir();
      const textos = Object.fromEntries(
         screen
            .getAllByRole("link")
            .map((a) => [
               a.getAttribute("href")!.split("/").at(-1),
               [...a.children].map((c) => c.textContent),
            ])
      );
      expect(textos).toEqual({
         1: [
            "om 1",
            "Apoio Proantar",
            "21 a 23 dez",
            "2 militares",
            "há 9 dias",
         ],
         2: ["om 2", "Apoio", "30 nov a 2 dez", "1 militar", "há 30 dias"],
         3: ["om 3", "Apoio", "10 nov", "0 militares", "há 52 dias"],
         4: ["om 4", "Apoio", "9 a 11 dez", "0 militares", "há 21 dias"],
      });
      expect(screen.getByTitle("APOIO PROANTAR")).toBeTruthy();
   });

   it.each([
      ["2027-01-01", "hoje", "regresso hoje"],
      ["2026-12-31", "há 1 dia", "regresso há 1 dia"],
   ])("regresso em %s: %s", async (dia, dias, resumo) => {
      responder([noDia(1, dia)]);
      montar();
      await carregar("1 missão pendente");
      expect(linha().textContent).toContain(`Mais antiga: OM 1, ${resumo}`);
      abrir();
      expect(screen.getByRole("link").textContent).toContain(dias);
   });

   it("regresso futuro: não regressou, e sem resumo da mais antiga", async () => {
      responder([noDia(1, "2027-01-05")]);
      montar();
      await carregar("1 missão pendente");
      expect(linha().textContent).not.toContain("Mais antiga");
      abrir();
      expect(screen.getByRole("link").textContent).toContain("não regressou");
   });

   it("acima do limite da API, conta o total e omite a mais antiga", async () => {
      responder(pendentes(100), 130);
      montar();
      await carregar("130 missões pendentes");
      expect(linha().textContent).not.toContain("Mais antiga");
      abrir();
      expect(screen.getAllByRole("link")).toHaveLength(100);
      expect(screen.getByText("Mostrando as 100 mais recentes")).toBeTruthy();
   });

   it("o nome do botão traz a contagem, e a lista não é região viva", async () => {
      responder(pendentes(8));
      montar();
      await carregar("8 missões pendentes");
      expect(
         screen.getByRole("button", { name: /^8 missões pendentes.*Ver$/ })
      ).toBe(linha());
      abrir();
      expect(screen.queryByRole("status")).toBeNull();
   });

   it("pisca fechado, para ao abrir e volta ao recolher", async () => {
      responder(pendentes(8));
      montar();
      await carregar("8 missões pendentes");
      const pisca = () => linha().classList.contains("animate-aviso-blink");
      expect(pisca()).toBe(true);
      abrir();
      expect(pisca()).toBe(false);
      fireEvent.click(linha());
      expect(pisca()).toBe(true);
   });

   it("sem pendentes não desenha nada", async () => {
      responder([]);
      const { container } = montar();
      await waitFor(() => expect(client.isFetching()).toBe(0));
      expect(api.request).toHaveBeenCalledTimes(1);
      expect(container.innerHTML).toBe("");
   });

   it("na primeira carga não desenha nada", () => {
      api.request.mockReturnValue(new Promise(() => {}));
      const { container } = montar();
      expect(container.innerHTML).toBe("");
   });

   it("erro sem dados avisa que não verificou e refaz a consulta", async () => {
      api.request.mockImplementation(async () => falha());
      montar();
      await screen.findByText(
         "Não foi possível verificar as missões pendentes"
      );
      expect(screen.getByRole("alert")).toBeTruthy();

      responder(pendentes(1));
      fireEvent.click(botao("Tentar novamente"));
      await screen.findByText("1 missão pendente");
      expect(screen.queryByRole("alert")).toBeNull();
      expect(api.request).toHaveBeenCalledTimes(2);
   });

   it("na nova tentativa o aviso fica, com o mesmo botão e o foco", async () => {
      api.request.mockImplementation(async () => falha());
      montar();
      await screen.findByText(
         "Não foi possível verificar as missões pendentes"
      );
      const tentar = botao("Tentar novamente");
      const retida = () => {
         let soltar!: (r: Response) => void;
         api.request.mockReturnValueOnce(
            new Promise<Response>((r) => (soltar = r))
         );
         return (r: Response) => act(async () => soltar(r));
      };
      const emVoo = async () => {
         tentar.focus();
         await act(async () => {
            fireEvent.click(tentar);
         });
         await waitFor(() =>
            expect(tentar.getAttribute("aria-disabled")).toBe("true")
         );
         expect(botao("Tentar novamente")).toBe(tentar);
         expect(document.activeElement).toBe(tentar);
         expect(screen.getByRole("alert")).toBeTruthy();
      };

      // Nova falha: continua o mesmo aviso, liberado para outra tentativa.
      let soltar = retida();
      await emVoo();
      await soltar(falha());
      await waitFor(() =>
         expect(tentar.getAttribute("aria-disabled")).toBe("false")
      );
      expect(botao("Tentar novamente")).toBe(tentar);

      soltar = retida();
      await emVoo();
      await soltar(resposta(pendentes(1)));
      await screen.findByText("1 missão pendente");
      expect(screen.queryByRole("alert")).toBeNull();
   });

   it("salvar a missão como regular refaz a consulta das pendentes", async () => {
      let lista = pendentes(1);
      api.request.mockImplementation(async (metodo: string) => {
         if (metodo !== "POST") return resposta(lista);
         lista = [];
         return new Response(JSON.stringify({ status: "success" }));
      });
      const Salvar = () => {
         const { mutate } = useCreateUpdateMissao();
         return (
            <button
               onClick={() => mutate({ id: 100, status: "regular" } as Missao)}
            >
               Salvar
            </button>
         );
      };
      montar(
         <>
            <AvisoPendentes />
            <Salvar />
         </>
      );
      await carregar("1 missão pendente");

      fireEvent.click(botao("Salvar"));

      await waitFor(() =>
         expect(screen.queryByText("1 missão pendente")).toBeNull()
      );
      expect(api.request.mock.calls.map((c) => c[0])).toEqual([
         "GET",
         "POST",
         "GET",
      ]);
      expect(api.request.mock.calls[1][2].status).toBe("regular");
   });

   it("erro com dados em tela mantém a lista", async () => {
      responder(pendentes(2));
      montar();
      await carregar("2 missões pendentes");

      api.request.mockImplementation(async () => falha());
      await act(() => client.refetchQueries({ queryKey: missaoKeys.lists() }));

      expect(screen.getByText("2 missões pendentes")).toBeTruthy();
      abrir();
      expect(screen.getAllByRole("link")).toHaveLength(2);
      await screen.findByText(
         "Não foi possível atualizar as missões pendentes"
      );
      expect(
         screen.queryByText("Não foi possível verificar as missões pendentes")
      ).toBeNull();
   });

   it("na área da lista, abaixo dos filtros, sem receber os filtros", async () => {
      reiniciar("tipo=tal&n_doc=12&page=3");
      api.request.mockImplementation(async (_m, _u, _b, p) =>
         resposta(p.status ? pendentes(2) : [])
      );
      montar(<RegisPage />);
      await carregar("2 missões pendentes");
      const filtro = document.getElementById("reg-internacional")!;
      const lista = await screen.findByText("Nenhuma missão encontrada");
      expect(
         linha().compareDocumentPosition(filtro) &
            Node.DOCUMENT_POSITION_PRECEDING
      ).toBeTruthy();
      expect(
         linha().compareDocumentPosition(lista) &
            Node.DOCUMENT_POSITION_FOLLOWING
      ).toBeTruthy();
      expect(consultadas().filter((p) => p.status)).toEqual([
         { status: "pendente", page: "1", per_page: "100" },
      ]);
      expect(consultadas().some((p) => p.tipo === "tal")).toBe(true);
   });
});
