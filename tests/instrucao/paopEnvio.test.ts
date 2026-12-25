import { afterEach, describe, expect, it, vi } from "vitest";
import {
   setItemTripulantes,
   setPaopSubprogramas,
} from "services/routes/instrucao/paops";

afterEach(() => vi.unstubAllGlobals());

describe("PAOP: corpo da gravação", () => {
   it("leva o conjunto lido pela tela e devolve o status", async () => {
      const fetchFalso = vi.fn(
         async () =>
            new Response(JSON.stringify({ message: "O plano mudou" }), {
               status: 409,
            })
      );
      vi.stubGlobal("fetch", fetchFalso);

      const plano = await setPaopSubprogramas(1, [1, 2], [1]);
      await setItemTripulantes(1, 10, [7], [7, 8]);

      const corpos = (
         fetchFalso.mock.calls as unknown as [string, { body: string }][]
      ).map(([, opcoes]) => JSON.parse(opcoes.body));
      expect(corpos).toEqual([
         { subprograma_ids: [1, 2], subprograma_ids_atuais: [1] },
         { trip_ids: [7], trip_ids_atuais: [7, 8] },
      ]);
      expect(plano).toMatchObject({ ok: false, status: 409 });
   });
});
