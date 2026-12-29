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

import ComissPage from "@/app/(home)/cegep/comiss/page";

/** Largura da janela: `false` é abaixo dos breakpoints, com os filtros em painel. */
let largo = true;

let client: QueryClient;

beforeEach(() => {
   reiniciar();
   largo = true;
   vi.stubGlobal("matchMedia", () => ({
      matches: largo,
      addEventListener: () => {},
      removeEventListener: () => {},
   }));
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

// `act` assíncrono: o consumidor da URL suspende enquanto a transição está
// pendente e o `act` síncrono deixaria o render seguinte para depois.
const agir = (fn: () => void) => act(async () => fn());
const busca = () =>
   screen.getByRole("searchbox", {
      name: "Buscar militar",
      hidden: true,
   }) as HTMLInputElement;
const seletor = (nome: string) =>
   screen.getByRole("combobox", { name: new RegExp(`^${nome}`), hidden: true });
// O botão do celular: resumo da situação e contagem dos demais filtros.
const botaoFiltros = () =>
   screen.getByRole("button", { name: /^Filtros:/, hidden: true });
const query = () => new URLSearchParams(escritas.at(-1)!.split("?")[1]);
const fechados = () =>
   screen.getByRole("radio", { name: "Fechados" }) as HTMLInputElement;
/** Abre o seletor e marca a opção (o item só aceita o clique que começou nele). */
async function escolher(campo: string, opcao: string) {
   await agir(() => void fireEvent.click(seletor(campo)));
   await agir(() => {
      const item = screen.getByRole("option", { name: opcao });
      fireEvent.pointerDown(item, { pointerType: "mouse" });
      fireEvent.click(item);
   });
}

function montar() {
   render(
      <QueryClientProvider client={client}>
         <ComissPage />
      </QueryClientProvider>
   );
}

/** Celular, com o painel de filtros aberto. */
async function abrir() {
   largo = false;
   montar();
   await agir(() => void fireEvent.click(botaoFiltros()));
}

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
   const limpar = () =>
      screen.getByRole("button", { name: "Limpar" }) as HTMLButtonElement;

   it("escolher o tipo acende o contador de filtros na hora", async () => {
      await abrir();
      expect(botaoFiltros().textContent).toBe("Filtros: Abertos");

      await escolher("Tipo", "Período");

      // A URL ainda não comitou.
      expect(botaoFiltros().textContent).toBe("Filtros: Abertos1");
      expect(query().get("tipo")).toBe("periodo");
   });

   it("trocar a situação reflete no botão na hora, sem contar duas vezes", async () => {
      await abrir();

      await agir(() => void fireEvent.click(fechados()));
      expect(botaoFiltros().textContent).toBe("Filtros: Fechados");
      expect(limpar().disabled).toBe(false);
   });

   it("Limpar zera campo, selects e contador na hora, numa só escrita", async () => {
      reiniciar("status=fechado&tipo=periodo&modulo=sim&search=abc");
      await abrir();
      expect(botaoFiltros().textContent).toBe("Filtros: Fechados2");
      expect(busca().value).toBe("abc");

      await agir(() => void fireEvent.click(limpar()));

      // A URL ainda não comitou: o que o operador vê já é o estado limpo.
      const conferir = () => {
         expect(busca().value).toBe("");
         expect(seletor("Tipo").textContent).toBe("Tipo");
         expect(seletor("Módulo").textContent).toBe("Módulo");
         expect(botaoFiltros().textContent).toBe("Filtros: Abertos");
         expect(limpar().disabled).toBe(true);
      };
      conferir();
      expect(escritas).toHaveLength(1);
      expect(escritas[0]).toBe("/cegep/comiss");

      await comitarEAguardar();
      conferir();
   });

   it("escolher selects e a situação e Limpar antes do commit: os controles voltam ao vazio na hora", async () => {
      await abrir();

      await escolher("Tipo", "Período");
      await escolher("Módulo", "Com módulo");
      await agir(() => void fireEvent.click(fechados()));
      expect(seletor("Tipo").textContent).toBe("Período");

      await agir(() => void fireEvent.click(limpar()));

      // As transições das escolhas seguem pendentes: o resíduo delas não pode
      // segurar os controles no valor antigo.
      expect(seletor("Tipo").textContent).toBe("Tipo");
      expect(seletor("Módulo").textContent).toBe("Módulo");
      expect(fechados().checked).toBe(false);
      expect(botaoFiltros().textContent).toBe("Filtros: Abertos");

      await comitarEAguardar();
      expect(seletor("Tipo").textContent).toBe("Tipo");
   });

   it("na tela larga, 'Limpar filtros' e as etiquetas saem na hora", async () => {
      reiniciar("status=fechado&pg=cl,cb&modulo=nao");
      montar();
      await agir(() => {});
      const etiqueta = (nome: string) =>
         screen.queryByRole("button", { name: `Remover filtro ${nome}` });
      expect(etiqueta("Fechados")).not.toBeNull();
      expect(etiqueta("Sem módulo")).not.toBeNull();
      expect(
         screen.getAllByRole("button", { name: /^Remover filtro/ })
      ).toHaveLength(4);

      await agir(
         () =>
            void fireEvent.click(
               screen.getByRole("button", { name: "Limpar filtros" })
            )
      );
      expect(
         screen.queryAllByRole("button", { name: /^Remover filtro/ })
      ).toHaveLength(0);
      expect(escritas).toHaveLength(1);
   });
});
