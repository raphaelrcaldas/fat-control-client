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
   fireEvent.click(
      await screen.findByRole("button", { name: /Filtros: Abertos/ })
   );
}

// `act` assíncrono: o consumidor da URL suspende enquanto a transição está
// pendente e o `act` síncrono deixaria o render seguinte para depois.
const mudar = (el: HTMLElement, value: string) =>
   act(async () => {
      fireEvent.change(el, { target: { value } });
   });

const tipo = () => screen.getByLabelText("Tipo") as HTMLSelectElement;
const modulo = () => screen.getByLabelText("Módulo") as HTMLSelectElement;

describe("cegep/comiss — selects e busca com a navegação pendente", () => {
   it("tipo e módulo mostram a escolha na hora, sem esperar a URL", async () => {
      await abrir();

      await mudar(tipo(), "periodo");
      expect(tipo().value).toBe("periodo");
      await mudar(modulo(), "sim");
      expect(modulo().value).toBe("sim");
      // A navegação ainda não comitou e os dois seguem como escolhidos.
      expect(tipo().value).toBe("periodo");

      const ultima = new URLSearchParams(escritas.at(-1)!.split("?")[1]);
      expect(ultima.get("tipo")).toBe("periodo");
      expect(ultima.get("modulo")).toBe("sim");

      await comitarEAguardar();
      expect(tipo().value).toBe("periodo");
      expect(modulo().value).toBe("sim");
   });

   it("URL nova por fora (voltar/avançar) realinha tipo e módulo", async () => {
      await abrir();
      await mudar(tipo(), "periodo");

      await act(async () => irPara("tipo=comparativo&modulo=nao"));
      expect(tipo().value).toBe("comparativo");
      expect(modulo().value).toBe("nao");
   });

   it("a busca digitada depois da gravação não é desfeita pelo commit atrasado", async () => {
      await abrir();
      const busca = () => screen.getByLabelText("Militar") as HTMLInputElement;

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
