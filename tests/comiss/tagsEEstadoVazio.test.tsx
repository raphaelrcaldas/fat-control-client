// @vitest-environment jsdom

// Tags de filtro e estado vazio da listagem de comissionamentos com a
// navegação pendente (`replace` só comita depois, como a transição do App
// Router):
// - o X de uma tag, escolhido o filtro antes do commit, zera o controle na
//   hora (o resíduo da escolha não o segura no valor antigo);
// - o texto do vazio diz o que a LISTA em tela representa (a URL que a
//   consulta usou), não o que o "Limpar" já zerou nos controles; depois do
//   commit, com a resposta a caminho, vale o skeleton.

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
vi.mock("@/app/(home)/cegep/comiss/components/TableComissSkeleton", () => ({
   TableComissSkeleton: () => <div data-testid="skeleton" />,
}));

import ComissPage from "@/app/(home)/cegep/comiss/page";

let client: QueryClient;
// Respostas seguradas: cada consulta nova espera `liberar()` quando `segurar`.
let segurar = false;
let seguradas: Array<() => void> = [];

const resposta = () =>
   new Response(
      JSON.stringify({
         status: "success",
         data: [],
         errors: null,
         message: null,
         timestamp: "2026-10-01T12:00:00",
      }),
      { headers: { "Content-Type": "application/json" } }
   );

beforeEach(() => {
   reiniciar();
   vi.stubGlobal("matchMedia", () => ({
      matches: true,
      addEventListener: () => {},
      removeEventListener: () => {},
   }));
   segurar = false;
   seguradas = [];
   vi.stubGlobal(
      "fetch",
      vi.fn(
         () =>
            new Promise<Response>((resolve) => {
               if (segurar) seguradas.push(() => resolve(resposta()));
               else resolve(resposta());
            })
      )
   );
   client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
});

afterEach(() => {
   cleanup();
   client.clear();
   vi.unstubAllGlobals();
});

function montar() {
   return render(
      <QueryClientProvider client={client}>
         <ComissPage />
      </QueryClientProvider>
   );
}

async function abrir() {
   await act(async () => {
      montar();
   });
}

const agir = (fn: () => void) => act(async () => fn());
const query = () => new URLSearchParams(escritas.at(-1)!.split("?")[1]);
const seletor = (nome: string) =>
   screen.getByRole("combobox", { name: new RegExp(`^${nome}`), hidden: true });
/** Abre o seletor e marca a opção (o item só aceita o clique que começou nele). */
async function escolher(campo: string, opcao: string) {
   await agir(() => void fireEvent.click(seletor(campo)));
   await agir(() => {
      const item = screen.getByRole("option", { name: opcao });
      fireEvent.pointerDown(item, { pointerType: "mouse" });
      fireEvent.click(item);
   });
}
// O nome acessível diz o que o X remove: `Remover filtro <etiqueta>`.
const removerTag = (rotulo: string) =>
   agir(
      () =>
         void fireEvent.click(
            screen.getByRole("button", { name: `Remover filtro ${rotulo}` })
         )
   );

describe("cegep/comiss — X da tag a partir de uma URL sem filtro", () => {
   it("P/G escolhido e removido pela tag antes do commit: o seletor volta ao vazio na hora e depois do commit", async () => {
      await abrir();
      expect(seletor("Posto").textContent).toBe("Posto/Graduação");

      await escolher("Posto", "Ten Brig");
      expect(seletor("Posto").textContent).toBe("Ten Brig");

      await removerTag("Ten Brig");

      // A transição da escolha segue pendente: o resíduo dela não segura o
      // seletor no valor antigo.
      expect(seletor("Posto").textContent).toBe("Posto/Graduação");
      expect(query().has("pg")).toBe(false);

      await comitarEAguardar();
      expect(seletor("Posto").textContent).toBe("Posto/Graduação");
   });

   it("tipo escolhido e removido pela tag antes do commit volta ao vazio na hora", async () => {
      await abrir();

      await escolher("Tipo", "Período");
      expect(seletor("Tipo").textContent).toBe("Período");

      await removerTag("Período");
      expect(seletor("Tipo").textContent).toBe("Tipo");
      expect(query().has("tipo")).toBe(false);

      await comitarEAguardar();
      expect(seletor("Tipo").textContent).toBe("Tipo");
   });

   it("situação 'Fechados' escolhida e removida pela tag antes do commit volta a 'Abertos' na hora", async () => {
      await abrir();
      const aberto = () =>
         screen.getByRole("radio", { name: "Abertos" }) as HTMLInputElement;

      await agir(
         () =>
            void fireEvent.click(
               screen.getByRole("radio", { name: "Fechados" })
            )
      );
      expect(aberto().checked).toBe(false);

      await removerTag("Fechados");
      expect(aberto().checked).toBe(true);
      expect(query().has("status")).toBe(false);

      await comitarEAguardar();
      expect(aberto().checked).toBe(true);
   });
});

describe("cegep/comiss — estado vazio com a navegação pendente", () => {
   const textoSemFiltro = "Ainda não há comissionamentos cadastrados";
   const textoComFiltro = "Tente ajustar ou limpar os filtros ativos";

   it("sem filtro na URL, o vazio é 'cadastrados'", async () => {
      montar();
      expect(await screen.findByText(textoSemFiltro)).not.toBeNull();
   });

   it("Limpar não troca o texto do vazio antes do commit; depois dele, skeleton até a resposta", async () => {
      reiniciar("tipo=periodo");
      montar();
      expect(await screen.findByText(textoComFiltro)).not.toBeNull();

      await agir(
         () =>
            void fireEvent.click(
               screen.getByRole("button", { name: "Limpar filtros" })
            )
      );

      // Os controles já estão limpos, mas a lista em tela segue a do filtro
      // antigo: dizer "ainda não há cadastrados" aqui seria mentira.
      expect(screen.queryByText(textoComFiltro)).not.toBeNull();
      expect(screen.queryByText(textoSemFiltro)).toBeNull();

      // A URL comita e a consulta nova ainda não respondeu (o dado anterior,
      // vazio, segue como placeholder).
      segurar = true;
      await comitarEAguardar();
      expect(screen.getByTestId("skeleton")).not.toBeNull();
      expect(screen.queryByText(textoComFiltro)).toBeNull();
      expect(screen.queryByText(textoSemFiltro)).toBeNull();

      await agir(() => seguradas.forEach((liberar) => liberar()));
      expect(await screen.findByText(textoSemFiltro)).not.toBeNull();
      expect(screen.queryByTestId("skeleton")).toBeNull();
   });
});
