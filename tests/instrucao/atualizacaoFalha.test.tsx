// @vitest-environment jsdom

// Atualização que falha com o dado em cache (`isError` e `data` juntos) não
// pode bloquear a tela nem perder o foco.

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
   cleanup,
   fireEvent,
   render,
   renderHook,
   screen,
} from "@testing-library/react";
import { useSessaoForm } from "@/app/(home)/instrucao/simulador/hooks/useSessaoForm";
import { useSimuladorMissaoDraft } from "@/app/(home)/instrucao/simulador/missao/hooks/useSimuladorMissaoDraft";
import { EstadoPlanoAviso } from "@/app/(home)/instrucao/paop/components/EstadoPlanoAviso";
import { etapa } from "./fixtures";

const mocks = vi.hoisted(() => ({
   esfAer: undefined as unknown,
   tipos: undefined as unknown,
}));
const consulta = (data: unknown) => ({
   data,
   isLoading: false,
   isFetching: false,
   isError: true,
   error: new Error("Falha de conexão"),
   refetch: vi.fn(),
});
vi.mock("@/app/context/toast", () => ({
   useToast: () => ({ push: vi.fn() }),
}));
vi.mock("@/hooks/queries/useEsfAer", () => ({
   useEsfAerList: () => consulta(mocks.esfAer),
}));
vi.mock("@/hooks/queries/useTiposMissao", () => ({
   useTiposMissao: () => consulta(mocks.tipos),
}));
vi.mock("@/hooks/queries/useEtapas", () => {
   const mutation = () => ({ mutateAsync: vi.fn(), isPending: false });
   return {
      useCreateMissaoWithEtapas: mutation,
      useUpdateMissaoWithEtapas: mutation,
   };
});

type Catalogos = () => {
   isDataError: boolean;
   dataErrorMessage: string;
};
const HOOKS: Record<string, Catalogos> = {
   lançamento: () => useSessaoForm({ anoRef: 2026 }),
   editor: () =>
      useSimuladorMissaoDraft({
         id: 1,
         titulo: "Simulador",
         obs: null,
         is_simulador: true,
         etapas: [etapa(1)],
      }).form!,
};

beforeEach(() => {
   mocks.esfAer = [{ id: 1, descricao: "SML" }];
   mocks.tipos = [{ id: 1, cod: "SIM", desc: "Simulador" }];
});
afterEach(cleanup);

describe.each(Object.entries(HOOKS))("catálogos no %s", (_, usar) => {
   it("com cache, a falha de atualização não bloqueia", () => {
      const { result } = renderHook(usar);
      expect(result.current.isDataError).toBe(false);
   });

   it("com cache, a configuração incompleta continua apontada", () => {
      mocks.esfAer = [];
      const { result } = renderHook(usar);
      expect(result.current.isDataError).toBe(true);
      expect(result.current.dataErrorMessage).toMatch(/SML/);
   });

   it("sem dado, bloqueia e diz que a carga falhou", () => {
      mocks.tipos = undefined;
      const { result } = renderHook(usar);
      expect(result.current.isDataError).toBe(true);
      expect(result.current.dataErrorMessage).toMatch(/Falha de conexão/);
   });
});

describe("aviso do plano no PAOP", () => {
   it("o foco não cai no body quando o botão some", () => {
      const tentar = vi.fn();
      const plano = {
         atualizado: false,
         falhou: true,
         buscando: false,
         tentar,
      };
      const { rerender } = render(<EstadoPlanoAviso plano={plano} />);
      const botao = screen.getByRole("button", { name: /tentar novamente/i });
      botao.focus();
      fireEvent.click(botao);
      expect(tentar).toHaveBeenCalledOnce();

      rerender(
         <EstadoPlanoAviso
            plano={{ ...plano, falhou: false, atualizado: true }}
         />
      );
      expect(document.activeElement).toBe(screen.getByRole("status"));
   });
});
