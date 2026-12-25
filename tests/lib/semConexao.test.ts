// @vitest-environment jsdom

// Sem rede, com o `QueryClient` do app: consulta e mutation falham (não ficam
// `paused`), a mensagem chega em português e a volta da conexão relê.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   MutationObserver,
   QueryObserver,
   onlineManager,
} from "@tanstack/react-query";
import { getQueryClient } from "@/lib/queryClient";
import request from "services/Api";

const MENSAGEM = /Não foi possível falar com o servidor/;
const fetchMock = vi.fn();
const client = getQueryClient();

beforeEach(() => {
   fetchMock.mockReset().mockRejectedValue(new TypeError("Failed to fetch"));
   vi.stubGlobal("fetch", fetchMock);
   client.mount();
   onlineManager.setOnline(false);
});
afterEach(() => {
   client.clear();
   client.unmount();
   onlineManager.setOnline(true);
   vi.unstubAllGlobals();
});

describe("falha de rede em `request`", () => {
   it("vira `TypeError` com mensagem em português", async () => {
      const erro = await request("GET", "x").catch((e) => e);
      expect(erro).toBeInstanceOf(TypeError);
      expect(erro.message).toMatch(MENSAGEM);
   });

   it("cancelamento passa como está", async () => {
      fetchMock.mockRejectedValue(new DOMException("x", "AbortError"));
      await expect(request("GET", "x")).rejects.toMatchObject({
         name: "AbortError",
      });
   });
});

describe("sem conexão", () => {
   it("consulta sem cache vira erro; a volta da rede relê", async () => {
      const observador = new QueryObserver(client, {
         queryKey: ["x"],
         queryFn: async () => (await request("GET", "x")).json(),
      });
      const sair = observador.subscribe(() => {});
      await vi.waitFor(
         () => expect(observador.getCurrentResult().isError).toBe(true),
         { timeout: 4000 }
      );
      expect(observador.getCurrentResult().error?.message).toMatch(MENSAGEM);

      fetchMock.mockResolvedValue(new Response('{"data":1}'));
      onlineManager.setOnline(true);
      await vi.waitFor(() =>
         expect(observador.getCurrentResult().data).toEqual({ data: 1 })
      );
      sair();
   });

   it("mutation termina em erro e não é enviada depois", async () => {
      const envio = new MutationObserver(client, {
         mutationFn: () => request("POST", "x", { a: 1 }),
      });
      const resultado = vi.fn();
      envio.mutate().catch(resultado);
      await vi.waitFor(() => expect(resultado).toHaveBeenCalled());
      expect(resultado.mock.calls[0][0].message).toMatch(MENSAGEM);

      onlineManager.setOnline(true);
      await client.resumePausedMutations();
      expect(fetchMock).toHaveBeenCalledTimes(1);
   });
});
