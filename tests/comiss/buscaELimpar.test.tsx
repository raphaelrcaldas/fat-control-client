// @vitest-environment jsdom

// Busca e "Limpar" da listagem de comissionamentos com a navegação pendente
// (`replace` só comita depois, como a transição do App Router): a busca apagada
// não ressuscita, e o contador de filtros e o "Limpar" seguem o que o operador
// vê, não a URL comitada.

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

vi.mock("next/navigation", async () => {
   process.env.NEXT_PUBLIC_API_URL = "http://localhost/";
   return (await import("../helpers/navegacaoPendente")).moduloNavegacao(
      "/cegep/comiss"
   );
});
vi.mock("@/app/context/auth", () => ({
   useAuth: () => ({ roles: ["admin"] }),
}));

import { ListaPage } from "@/app/(home)/cegep/comiss/listaPage";

let client: QueryClient;

beforeEach(() => {
   reiniciar();
   vi.stubGlobal(
      "fetch",
      vi.fn(
         async () =>
            new Response(
               JSON.stringify({
                  status: "success",
                  data: [],
                  errors: null,
                  message: null,
                  timestamp: "2026-10-01T12:00:00",
               }),
               { headers: { "Content-Type": "application/json" } }
            )
      )
   );
   client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});

afterEach(() => {
   cleanup();
   client.clear();
   vi.unstubAllGlobals();
   vi.useRealTimers();
});

async function abrir() {
   render(
      <QueryClientProvider client={client}>
         <ListaPage />
      </QueryClientProvider>
   );
   // O botão de Filtros nomeia a situação vigente: o nome muda com os recortes.
   fireEvent.click(screen.getByRole("button", { name: /^Filtros: / }));
}

// `act` assíncrono: o consumidor da URL suspende enquanto a transição está
// pendente e o `act` síncrono deixaria o render seguinte para depois.
const agir = (fn: () => void) => act(async () => fn());
const busca = () => screen.getByLabelText("Militar") as HTMLInputElement;
const tipo = () => screen.getByLabelText("Tipo") as HTMLSelectElement;
const botaoFiltros = () =>
   screen.getByRole("button", { name: /^Filtros: / }) as HTMLButtonElement;
const query = () => new URLSearchParams(escritas.at(-1)!.split("?")[1]);

describe("cegep/comiss — busca com a navegação pendente", () => {
   beforeEach(() => {
      vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
   });

   const digitar = (value: string) =>
      agir(() => void fireEvent.change(busca(), { target: { value } }));
   const avancar = (ms: number) => agir(() => void vi.advanceTimersByTime(ms));

   it("apagar o campo antes do commit da gravação anterior não devolve o texto", async () => {
      await abrir();

      await digitar("ab");
      await avancar(500);
      expect(query().get("search")).toBe("ab");

      await digitar("");
      await avancar(500);

      await comitarEAguardar();
      expect(busca().value).toBe("");
      expect(query().has("search")).toBe(false);
   });

   it("não perde caractere digitado entre a gravação e o commit", async () => {
      await abrir();

      await digitar("ab");
      await avancar(500);
      await digitar("abc");

      await comitarEAguardar();
      expect(busca().value).toBe("abc");
   });

   it("voltar/avançar troca o texto do campo", async () => {
      await abrir();
      await digitar("ab");
      await avancar(500);
      await comitarEAguardar();

      await agir(() => irPara("search=xyz"));
      expect(busca().value).toBe("xyz");
   });
});

describe("cegep/comiss — contador e Limpar pelo exibido", () => {
   it("escolher o tipo acende o contador de filtros na hora", async () => {
      await abrir();
      expect(botaoFiltros().getAttribute("aria-label")).toBe(
         "Filtros: Abertos"
      );

      await agir(
         () => void fireEvent.change(tipo(), { target: { value: "periodo" } })
      );

      // A URL ainda não comitou.
      expect(botaoFiltros().getAttribute("aria-label")).toBe(
         "Filtros: Abertos, mais 1"
      );
      expect(query().get("tipo")).toBe("periodo");
   });

   it("trocar a situação reflete no botão de Filtros na hora", async () => {
      await abrir();

      await agir(
         () =>
            void fireEvent.click(
               screen.getByRole("radio", { name: "Fechados" })
            )
      );
      expect(botaoFiltros().getAttribute("aria-label")).toBe(
         "Filtros: Fechados"
      );
   });

   it("Limpar zera campo, selects e contador na hora, numa só escrita", async () => {
      reiniciar("status=fechado&tipo=periodo&modulo=sim&search=abc");
      await abrir();
      expect(botaoFiltros().getAttribute("aria-label")).toBe(
         "Filtros: Fechados, mais 3"
      );
      expect(busca().value).toBe("abc");

      await agir(
         () =>
            void fireEvent.click(screen.getByRole("button", { name: "Limpar" }))
      );

      // A URL ainda não comitou: o que o operador vê já é o estado limpo.
      expect(busca().value).toBe("");
      expect(tipo().value).toBe("");
      expect((screen.getByLabelText("Módulo") as HTMLSelectElement).value).toBe(
         ""
      );
      expect(botaoFiltros().getAttribute("aria-label")).toBe(
         "Filtros: Abertos"
      );
      expect(screen.queryByRole("button", { name: "Limpar" })).toBeNull();
      expect(escritas).toHaveLength(1);
      expect(escritas[0]).toBe("/cegep/comiss");

      await comitarEAguardar();
      expect(tipo().value).toBe("");
      expect(botaoFiltros().getAttribute("aria-label")).toBe(
         "Filtros: Abertos"
      );
   });

   it("escolher selects e a situação e Limpar antes do commit: os controles voltam ao vazio na hora", async () => {
      await abrir();

      await agir(
         () => void fireEvent.change(tipo(), { target: { value: "periodo" } })
      );
      await agir(
         () =>
            void fireEvent.change(screen.getByLabelText("Módulo"), {
               target: { value: "sim" },
            })
      );
      await agir(
         () =>
            void fireEvent.click(
               screen.getByRole("radio", { name: "Fechados" })
            )
      );
      expect(tipo().value).toBe("periodo");

      await agir(
         () =>
            void fireEvent.click(screen.getByRole("button", { name: "Limpar" }))
      );

      // As transições das escolhas seguem pendentes: o resíduo delas não pode
      // segurar os controles no valor antigo.
      expect(tipo().value).toBe("");
      expect((screen.getByLabelText("Módulo") as HTMLSelectElement).value).toBe(
         ""
      );
      expect(
         (screen.getByRole("radio", { name: "Abertos" }) as HTMLInputElement)
            .checked
      ).toBe(true);
      expect(botaoFiltros().getAttribute("aria-label")).toBe(
         "Filtros: Abertos"
      );

      await comitarEAguardar();
      expect(tipo().value).toBe("");
   });
});
