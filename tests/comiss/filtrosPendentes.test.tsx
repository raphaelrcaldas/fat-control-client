// @vitest-environment jsdom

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

let client: QueryClient;

beforeEach(() => {
   reiniciar();
   vi.stubGlobal("matchMedia", () => ({
      matches: true,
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

async function abrir() {
   await act(async () => {
      render(
         <QueryClientProvider client={client}>
            <ComissPage />
         </QueryClientProvider>
      );
   });
}

// `act` assíncrono: o consumidor da URL suspende enquanto a transição está
// pendente e o `act` síncrono deixaria o render seguinte para depois.
const agir = (fn: () => void) => act(async () => fn());
const mudar = (el: HTMLElement, value: string) =>
   agir(() => void fireEvent.change(el, { target: { value } }));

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

const tipo = () => seletor("Tipo").textContent;
const modulo = () => seletor("Módulo").textContent;

describe("cegep/comiss — selects e busca com a navegação pendente", () => {
   it("tipo e módulo mostram a escolha na hora, sem esperar a URL", async () => {
      await abrir();

      await escolher("Tipo", "Período");
      expect(tipo()).toBe("Período");
      await escolher("Módulo", "Com módulo");
      expect(modulo()).toBe("Com módulo");
      // A navegação ainda não comitou e os dois seguem como escolhidos.
      expect(tipo()).toBe("Período");

      const ultima = new URLSearchParams(escritas.at(-1)!.split("?")[1]);
      expect(ultima.get("tipo")).toBe("periodo");
      expect(ultima.get("modulo")).toBe("sim");

      await comitarEAguardar();
      expect(tipo()).toBe("Período");
      expect(modulo()).toBe("Com módulo");
   });

   it("URL nova por fora (voltar/avançar) realinha tipo e módulo", async () => {
      await abrir();
      await escolher("Tipo", "Período");

      await act(async () => irPara("tipo=comparativo&modulo=nao"));
      expect(tipo()).toBe("Comparativo");
      expect(modulo()).toBe("Sem módulo");
   });

   it("a busca digitada depois da gravação não é desfeita pelo commit atrasado", async () => {
      await abrir();
      const busca = () =>
         screen.getByRole("searchbox", {
            name: "Buscar militar",
         }) as HTMLInputElement;

      await mudar(busca(), "abc");
      // Debounce de 500 ms: a escrita "abc" fica pendente.
      await waitFor(() => expect(escritas.length).toBeGreaterThan(0));
      expect(
         new URLSearchParams(escritas.at(-1)!.split("?")[1]).get("search")
      ).toBe("abc");
      await mudar(busca(), "abcde");

      await comitarEAguardar();
      expect(busca().value).toBe("abcde");
   });
});
