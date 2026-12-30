// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, renderHook, screen } from "@testing-library/react";
import {
   collectPilotos,
   sortPilotos,
} from "@/app/(home)/instrucao/simulador/helpers/sessoes";
import { useSimuladorDuplas } from "@/app/(home)/instrucao/simulador/hooks/useSimuladorDuplas";
import { PilotoSessao } from "@/app/(home)/instrucao/simulador/components/PilotoSessao";
import type { DuplaPilot } from "@/app/(home)/instrucao/simulador/types";
import type { EtapaItem } from "services/routes/estatistica/etapas";

const mocks = vi.hoisted(() => ({ data: [] as unknown[] }));
vi.mock("@/hooks/queries", () => ({ useEtapas: () => ({ data: mocks.data }) }));
const piloto = (trip_id: number, antiguidade?: number): DuplaPilot => ({
   trip_id,
   antiguidade,
   trig: String(trip_id),
   nome_guerra: `Piloto ${trip_id}`,
   p_g: "CAP",
   func: "pil",
   func_bordo: "1P",
});
afterEach(cleanup);

describe("antiguidade no simulador", () => {
   it("ordena pela posição da API, sem posição no fim, preservando a entrada", () => {
      const pilots = [piloto(1), piloto(2, 30), piloto(3, 12), piloto(4, 5)];
      expect(sortPilotos(pilots).map((p) => p.trip_id)).toEqual([4, 3, 2, 1]);
      expect(pilots.map((p) => p.trip_id)).toEqual([1, 2, 3, 4]);
   });
   it("preserva a antiguidade ao coletar os pilotos de várias etapas", () => {
      const etapas = [
         { tripulantes: [piloto(1, 4), piloto(9, 1)] },
         { tripulantes: [piloto(9, 1)] },
      ] as EtapaItem[];
      expect(collectPilotos(etapas).map((p) => p.trip_id)).toEqual([9, 1]);
      expect(collectPilotos(etapas)[0].antiguidade).toBe(1);
   });
   it("exibe pilotos por antiguidade e fixa a função a bordo em 1P", () => {
      render(
         <PilotoSessao
            pilots={[piloto(1, 4), { ...piloto(9, 1), func_bordo: "2P" }]}
            erro={false}
            onAdd={vi.fn()}
            onRemove={vi.fn()}
         />
      );
      expect(screen.getAllByText("1P")).toHaveLength(2);
      expect(
         screen.getAllByText(/Piloto [91]/).map((el) => el.textContent)
      ).toEqual(["CAP Piloto 9", "CAP Piloto 1"]);
      expect(screen.queryByRole("combobox")).toBeNull();
   });
   it("ordena os nomes da dupla sem alterar a ordem da listagem por data", () => {
      mocks.data = [
         {
            id: 1,
            obs: null,
            etapas: [{ data: "2026-09-29", tripulantes: [piloto(1, 4)] }],
         },
         {
            id: 2,
            obs: null,
            etapas: [
               {
                  data: "2026-09-01",
                  tripulantes: [piloto(8, 3), piloto(9, 1)],
               },
            ],
         },
      ];
      const { result } = renderHook(() => useSimuladorDuplas(2026));
      expect(result.current.duplas.map((dupla) => dupla.missaoId)).toEqual([
         1, 2,
      ]);
      expect(result.current.duplas[1].pilots.map((p) => p.trip_id)).toEqual([
         9, 8,
      ]);
   });
});
