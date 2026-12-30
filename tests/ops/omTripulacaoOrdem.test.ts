import { expect, it } from "vitest";
import { buildInitialState } from "@/app/(home)/ops/om/components/OrdemDetail/utils/ordemFormUtils";
import type { OrdemMissaoOut } from "services/routes/om/ordens";

const piloto = (id: number, antiguidade: number) => ({
   funcao: "pil",
   tripulante: { id, user: { antiguidade } },
});

// Salva com o 1 à frente; depois o 2 foi promovido e passou a ser o mais antigo.
const ordem = {
   id: 10,
   etapas: [],
   tripulacao: [piloto(1, 40), piloto(2, 7)],
} as unknown as OrdemMissaoOut;

const pilotos = (isCloning: boolean) =>
   buildInitialState(ordem, isCloning, ["pil"]).tripulacao.pil.map((t) => t.id);

it("a OM salva abre na ordem em que foi feita", () => {
   expect(pilotos(false)).toEqual([1, 2]);
});

it("o clone nasce na antiguidade de agora", () => {
   expect(pilotos(true)).toEqual([2, 1]);
});
